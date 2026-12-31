"""Single-process, temporary portfolio deployment of Pulse."""
import asyncio
import os
import time
from contextlib import asynccontextmanager, contextmanager
from threading import RLock
from urllib.parse import urlsplit

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles

url = os.environ["RENDER_EXTERNAL_URL"].rstrip("/")
if urlsplit(url).scheme != "https" or not urlsplit(url).hostname:
    raise ValueError("Use the public HTTPS Render origin")
os.environ["WEB_ORIGIN"] = url
if os.getenv("DATABASE_URL") or os.getenv("REDIS_URL"):
    raise ValueError("This temporary service does not use external databases")
keys = [os.environ[r] for r in ("ADMIN","DOCTOR","NURSE","SENIOR")]
if min(map(len, keys)) < 16 or len(set(keys)) != 4:
    raise ValueError("Use four distinct passwords of at least 16 characters")

import main

lock = RLock()
unit = main.seed()
unit["calls"] = []


@contextmanager
def memory_state():
    with lock:
        yield unit


class TemporaryCache:
    def __init__(self):
        self.items = {}

    def get(self, key):
        with lock:
            value, deadline = self.items.get(key, (None, 0))
            if deadline <= time.monotonic():
                self.items.pop(key, None)
                return None
            return value

    def exists(self, key):
        return self.get(key) is not None

    def set(self, key, value, ex):
        with lock:
            self.items[key] = (value, time.monotonic() + ex)

    def setex(self, key, seconds, value):
        self.set(key, value, seconds)

    def delete(self, key):
        with lock:
            self.items.pop(key, None)

    def incr(self, key):
        with lock:
            count = int(self.get(key) or 0) + 1
            deadline = self.items.get(key, (None, time.monotonic()+60))[1]
            self.items[key] = (count, deadline)
            return count

    def expire(self, key, seconds):
        with lock:
            self.set(key, self.get(key), seconds)

    def cleanup(self):
        with lock:
            for key in list(self.items):
                self.get(key)


main.state = memory_state
main.cache = TemporaryCache()
main.hosted = True


def advance():
    with lock:
        main.tick.run()
        main.cache.cleanup()


async def simulate():
    while True:
        await asyncio.sleep(1)
        await asyncio.to_thread(advance)


@asynccontextmanager
async def lifespan(app):
    await asyncio.to_thread(advance)
    task = asyncio.create_task(simulate())
    try:
        yield
    finally:
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
login_gate = asyncio.Semaphore(1)


@app.middleware("http")
async def protect(request, call_next):
    if request.url.path == "/api/login":
        async with login_gate:
            response = await call_next(request)
    else:
        response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/ready")
def ready():
    if not main.cache.exists("snapshot"):
        raise HTTPException(503)
    return {"ready": True}


app.mount("/api", main.app)
app.mount("/", StaticFiles(directory="out", html=True), name="site")
