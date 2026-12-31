import asyncio, os, random, secrets, time
from typing import Literal
from contextlib import contextmanager, suppress
from fastapi import WebSocketDisconnect
import psycopg, redis
from psycopg.types.json import Jsonb
from fastapi import FastAPI, Request, HTTPException, WebSocket, Response
from fastapi.middleware.cors import CORSMiddleware
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from pydantic import BaseModel, Field
from celery import Celery
import numpy as np
from sklearn.ensemble import IsolationForest

origin = os.getenv("WEB_ORIGIN", "http://localhost:3000")
hosted = bool(os.getenv("DATABASE_URL"))
if hosted and (not origin.startswith("https://") or origin.endswith("/")):
    raise RuntimeError(
        "Set WEB_ORIGIN to the HTTPS frontend origin without a trailing slash"
    )
cache = (
    redis.Redis.from_url(os.environ["REDIS_URL"], decode_responses=True)
    if hosted
    else redis.Redis(host="cache", decode_responses=True)
)
jobs = Celery("pulse", broker=os.getenv("REDIS_URL", "redis://cache:6379/1"))
jobs.conf.beat_schedule = {
    "sample": {"task": "pulse.tick", "schedule": 1.0, "options": {"expires": 2}}
}
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
ph = PasswordHasher()
accounts = {
    r: ph.hash(os.environ[r.upper()]) for r in ["admin", "doctor", "senior", "nurse"]
}
model = IsolationForest(n_estimators=40, random_state=4).fit(
    np.random.default_rng(4).normal([80, 97, 120], [12, 2, 12], (800, 3))
)


def sample(p):
    k = p["level"]
    return [
        [133, 109, 84, 72][k] + random.randint(-4, 4),
        min(100, [88, 94, 97, 98][k] + random.randint(-1, 1)),
        [92, 147, 122, 115][k] + random.randint(-5, 5),
        random.randint(65, 83),
    ]


def admit(s, k):
    s["count"] += 1
    p = dict(id=s["count"], level=k, at=int(time.time()), score=0)
    p["v"] = [sample(p) for _ in range(30)]
    s["queue"].append(p)
    s["queue"].sort(key=lambda p: p["level"])
    s["arrivals"].append(p["at"])
    assign(s)


def assign(s):
    for b in s["beds"]:
        if s["queue"] and not b["off"] and not b["p"]:
            b["p"] = s["queue"].pop(0)


def seed():
    s = dict(
        count=0,
        queue=[],
        alerts=[],
        arrivals=[],
        trend=[],
        updated=0,
        beds=[dict(id=i + 1, off=False, p=None) for i in range(12)],
    )
    for k in [0, 2, 1, 3, 2, 1, 2, 3]:
        admit(s, k)
    return s


@contextmanager
def state():
    with psycopg.connect(
        os.environ["DATABASE_URL"] if hosted else "",
        **(
            {}
            if hosted
            else dict(host="db", user="postgres", password=os.environ["DB_PASS"])
        )
    ) as db:
        db.execute("select pg_advisory_xact_lock(42)")
        db.execute("create table if not exists unit(id int primary key, data jsonb)")
        row = db.execute("select data from unit where id=1").fetchone()
        s = row[0] if row else seed()
        s.setdefault("calls", [])
        yield s
        db.execute(
            "insert into unit values(1,%s) on conflict(id) do update set data=excluded.data",
            (Jsonb(s),),
        )


def escalate(alerts, now):
    for a in alerts:
        if not a["by"] and now - a["at"] >= 300:
            a["senior"] = True


def dispatch(s, p, reason, targets, now):
    for role in targets:
        if any(
            c["case"] == p["id"]
            and c["target"] == role
            and c["reason"] == reason
            and not c["closed"]
            for c in s["calls"]
        ):
            continue
        s["calls"].insert(
            0,
            dict(
                id=len(s["calls"]) + 1,
                case=p["id"],
                target=role,
                reason=reason,
                at=now,
                ack=0,
                closed=0,
                outcome="",
            ),
        )


def monitor(s, p, now):
    # Synthetic scenario limits only. Re-arm after a return to baseline.
    hr, o2, *_ = p["v"][-1]
    for flag, trigger, reason in [
        ("fast", hr > 145, "HR above 145 bpm"),
        ("low", o2 < 85, "SpO₂ below 85%"),
    ]:
        if trigger and not p.get(flag):
            dispatch(s, p, reason, ["doctor", "nurse"], now)
        p[flag] = trigger


def respond(c, role, op, now):
    if c["target"] != role:
        raise HTTPException(403)
    if c["closed"] or (op == "accept") == bool(c["ack"]):
        raise HTTPException(409)
    if op == "accept":
        c["ack"] = now
    else:
        c.update(closed=now, outcome="Completed")


def overdue(s, now):
    for c in list(s["calls"]):
        if (
            c["target"] != "senior"
            and not c["closed"]
            and not c["ack"]
            and now - c["at"] >= 300
            and not c.get("sent")
        ):
            c["sent"] = True
            dispatch(
                s,
                {"id": c["case"]},
                "Overdue " + c["target"] + " · " + c["reason"],
                ["senior"],
                now,
            )


@jobs.task(name="pulse.tick")
def tick():
    now = int(time.time())
    with state() as s:
        if s["updated"] >= now:
            return
        s["updated"] = now
        patients = [b["p"] for b in s["beds"] if b["p"]]
        for p in patients:
            p["v"] = p["v"][-29:] + [sample(p)]
            if p.get("until", 0) > now:
                p["v"][-1][0] = 158
            monitor(s, p, now)
        overdue(s, now)
        if patients:
            scores = -model.score_samples(
                [np.mean(p["v"][-10:], axis=0)[:3] for p in patients]
            )
            for p, x in zip(patients, scores):
                p["score"] = round(float(x) * 100)
                if p["score"] >= 65 and not any(
                    a["id"] == p["id"] for a in s["alerts"]
                ):
                    s["alerts"].insert(0, dict(id=p["id"], at=now, senior=False, by=""))
            s["trend"] = (s["trend"] + [round(float(scores.mean()) * 100)])[-60:]
        escalate(s["alerts"], now)
    cache.set("snapshot", JsonbToString(s), ex=5)


def JsonbToString(s):
    import json

    return json.dumps(s)


@app.get("/health")
def health():
    return dict(api=True, stream=bool(cache.exists("snapshot")))


def check(req):
    if req.headers.get("origin") != origin:
        raise HTTPException(403)
    return "user:" + req.cookies.get("pulse", "")


class Login(BaseModel):
    role: str
    password: str = Field(max_length=128)


@app.post("/login")
def login(data: Login, request: Request, response: Response):
    check(request)
    key = "attempt:" + request.client.host
    if cache.incr(key) == 1:
        cache.expire(key, 60)
    if int(cache.get(key) or 0) > 10:
        raise HTTPException(429)
    try:
        ph.verify(accounts.get(data.role, accounts["admin"]), data.password)
    except VerifyMismatchError:
        raise HTTPException(401)
    if data.role not in accounts:
        raise HTTPException(401)
    token = secrets.token_urlsafe(32)
    cache.setex("user:" + token, 3600, data.role)
    response.set_cookie(
        "pulse", token, httponly=True, secure=hosted, samesite="strict", max_age=3600
    )
    return data.role


@app.post("/logout")
def logout(request: Request, response: Response):
    cache.delete(check(request))
    response.delete_cookie("pulse")


class Action(BaseModel):
    op: Literal[
        "doctor",
        "nurse",
        "team",
        "spike",
        "accept",
        "finish",
        "labs",
        "transfer",
        "admit",
        "release",
        "toggle",
        "ack",
    ]
    value: int = Field(ge=0)


@app.post("/action")
def action(data: Action, request: Request):
    role = cache.get(check(request))
    if not role:
        raise HTTPException(401)
    op, i = data.op, data.value
    if (op == "toggle" and role != "admin") or (op == "release" and role == "nurse"):
        raise HTTPException(403)
    with state() as s:
        now = int(time.time())
        if op in ("accept", "finish"):
            for c in s["calls"]:
                if c["id"] == i:
                    respond(c, role, op, now)
                    return True
            raise HTTPException(409)
        if op in ("doctor", "nurse", "team", "spike", "labs", "transfer"):
            if role != "admin":
                raise HTTPException(403)
            p = next((b["p"] for b in s["beds"] if b["p"] and b["p"]["id"] == i), None)
            if not p:
                raise HTTPException(409)
            if op == "spike":
                p["until"] = now + 30
            else:
                reason = {
                    "labs": "Follow up lab results",
                    "transfer": "Prepare transfer",
                }.get(op, "Bedside review")
                targets = {
                    "team": ["doctor", "nurse"],
                    "labs": ["doctor"],
                    "transfer": ["nurse"],
                }.get(op, [op])
                dispatch(s, p, reason, targets, now)
            return True
        if op == "admit" and i < 4:
            admit(s, i)
            return s["count"]
        if op == "ack":
            for a in s["alerts"]:
                if a["id"] == i and not a["by"]:
                    a["by"] = role
                    return True
        for b in s["beds"]:
            if op == "toggle" and b["id"] == i and not b["p"]:
                b["off"] = not b["off"]
                assign(s)
                return True
            if op == "release" and b["p"] and b["p"]["id"] == i:
                for c in s["calls"]:
                    if c["case"] == i and not c["closed"]:
                        c.update(closed=now, outcome="Discharged")
                b["p"] = None
                for a in s["alerts"]:
                    if a["id"] == i and not a["by"]:
                        a["by"] = "closed on discharge"
                assign(s)
                return True
        raise HTTPException(409)


@app.post("/snapshot")
def snapshot(request: Request):
    if not cache.get(check(request)):
        raise HTTPException(401)
    return Response(
        cache.get("snapshot") or "null",
        media_type="application/json",
        headers={"Cache-Control": "private, no-store"},
    )


@app.websocket("/live")
async def live(ws: WebSocket):
    if ws.headers.get("origin") != origin:
        return await ws.close()
    await ws.accept()
    key = "user:" + ws.cookies.get("pulse", "")
    with suppress(WebSocketDisconnect):
        while await asyncio.to_thread(cache.get, key):
            await ws.send_text(await asyncio.to_thread(cache.get, "snapshot") or "null")
            await asyncio.sleep(1)
        await ws.close(4401)
