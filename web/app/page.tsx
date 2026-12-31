"use client";
import { useState, useEffect, useRef } from "react";
import {
  Activity,
  LayoutGrid,
  Users,
  Bell,
  ChartNoAxesCombined,
  LogOut,
  Plus,
  Search,
  BedDouble,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
const hosted = process.env.NEXT_PUBLIC_PULSE_MODE === "hosted";
const api = hosted ? "/api" : "http://localhost:8000";
const levels = ["Critical", "High", "Medium", "Low"],
  wards = ["Trauma", "Cardiac", "General", "Pediatric"];
const pages = ["Bed board", "Waiting room", "Alerts", "Analytics"];
const tag = (n: number) => "B" + String(n).padStart(2, "0");
const patient = (n: number) => "Case " + String(n).padStart(3, "0");
type Case = {
  id: number;
  level: number;
  v: number[][];
  score: number;
  at: number;
};
type Bed = { id: number; p: Case | null; off: boolean };
type Call = {
  id: number;
  case: number;
  target: string;
  reason: string;
  at: number;
  ack: number;
  closed: number;
  outcome: string;
};
const profile = (id: number) => {
  const i = (id - 1) % 12;
  return {
    name: [
      "Maya Rao",
      "Noah Reed",
      "Asha Patel",
      "Leo Park",
      "Zara Khan",
      "Eli Chen",
      "Sara Roy",
      "Ivan Bell",
      "Lina Ali",
      "Sam Ford",
      "Mira Sen",
      "Alex Cole",
    ][i],
    age: [34, 48, 39, 57, 41, 62, 28, 33, 46, 12, 9, 14][i],
    sex: ["Female", "Male"][i % 2],
    reason: [
      "Road collision",
      "Fall at home",
      "Abdominal pain",
      "Chest discomfort",
      "Palpitations",
      "Shortness of breath",
      "Persistent fever",
      "Wrist injury",
      "Dizziness",
      "Sports injury",
      "Wheezing",
      "Dehydration",
    ][i],
  };
};
const stamp = (n: number) => new Date(n * 1000).toLocaleString();
type Unit = {
  calls?: Call[];

  beds: Bed[];
  queue: Case[];
  alerts: { id: number; at: number; senior: boolean; by: string }[];
  trend: number[];
  arrivals: number[];
  updated: number;
};
function Line({ values }: { values: number[] }) {
  const min = Math.min(...values),
    span = Math.max(10, Math.max(...values) - min);
  return (
    <svg
      className="line"
      viewBox="0 0 300 48"
      preserveAspectRatio="none"
      aria-label="Recent samples"
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        points={values
          .map((v, i) =>
            [
              (300 * i) / Math.max(1, values.length - 1),
              41 - (34 * (v - min)) / span,
            ].join(","),
          )
          .join(" ")}
      />
    </svg>
  );
}
export default function Home() {
  const [role, R] = useState(""),
    [s, S] = useState<Unit | null>(null),
    [page, P] = useState(0),
    [message, M] = useState(""),
    [search, Q] = useState(""),
    [filter, F] = useState("All"),
    [selected, B] = useState(0),
    [history, H] = useState(false),
    [busy, W] = useState(false);
  const [muted, mute] = useState<number[]>([]);
  const [focusCase, focusOn] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  function reset() {
    mute([]);
    R("");
    S(null);
    P(0);
    B(0);
    Q("");
    F("All");
    H(false);
  }
  useEffect(() => {
    if (!role) return;
    let done = false,
      ws: WebSocket,
      t: ReturnType<typeof setTimeout>,
      watch: ReturnType<typeof setTimeout>;
    function connect() {
      ws = new WebSocket("ws://localhost:8000/live");
      ws.onmessage = (e) => {
        if (!done) {
          S(JSON.parse(e.data));
          clearTimeout(watch);
          watch = setTimeout(() => {
            S(null);
            ws.close();
          }, 4500);
        }
      };
      ws.onclose = (e) => {
        clearTimeout(watch);
        if (done) return;
        S(null);
        if (e.code === 4401) {
          reset();
          M("Session expired. Sign in again.");
        } else t = setTimeout(connect, 2000);
      };
    }
    if (hosted) {
      async function poll() {
        try {
          const res = await fetch("/api/snapshot", {
            method: "POST", cache: "no-store", signal: AbortSignal.timeout(5000)
          });
          if (done) return;
          if (res.status === 401) {
            reset();
            M("Session expired. Sign in again.");
            return;
          }
          if (!res.ok) throw Error();
          const unit = await res.json();
          if (!done) S(unit);
        } catch {
          if (!done) S(null);
        }
        if (!done) t = setTimeout(poll, 2000);
      }
      poll();
      return () => {done = true; clearTimeout(t);};
    }
    connect();
    return () => {
      done = true;
      clearTimeout(t);
      clearTimeout(watch);
      ws.close();
    };
  }, [role]);
  async function post(path: string, data: object) {
    W(true);
    M("");
    try {
      const res = await fetch(api + "/" + path, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        if (res.status === 401) reset();
        M(
          res.status === 429
            ? "Too many attempts. Wait one minute."
            : res.status === 401
              ? "Check account and password."
              : "Action unavailable. Check your role or refresh.",
        );
        return;
      }
      if (path === "login") R(await res.json());
      else if (path === "logout") reset();
      else {
        M("Saved. The board updates automatically.");
        dialog.current?.close();
      }
    } catch {
      M("Cannot reach the server. Try again shortly.");
    } finally {
      W(false);
    }
  }
  const act = (op: string, value: number) => post("action", { op, value });
  const logo = (
    <strong>
      <Activity /> Pulse
    </strong>
  );
  if (!role)
    return (
      <main className="login">
        <section>
          {logo}
          <p>EMERGENCY DEPARTMENT　 /　 SIMULATION</p>
          <h1>
            Every bed.
            <br />
            <em>One live view.</em>
          </h1>
          <svg viewBox="0 0 500 100">
            <path
              d="M0 55H80L92 43L102 55H134L144 68L159 6L173 94L184 55H213Q235 21 255 55H340L350 44L360 55H380L390 67L403 8L418 90L428 55H500"
              fill="none"
              stroke="#49e3c0"
              strokeWidth="3"
            />
          </svg>
        </section>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            post("login", Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          <ShieldCheck />
          <h2>Staff sign in</h2>
          <p>Use your local simulation account.</p>
          <label>
            Account
            <select name="role">
              {["admin", "doctor", "senior", "nurse"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button disabled={busy}>
            Sign in <ArrowRight size={18} />
          </button>
          <p role="alert">{message}</p>
          <small>Training only · Never enter patient data</small>
        </form>
      </main>
    );
  const beds = s?.beds || [],
    used = beds.filter((b) => b.p),
    alerts = s?.alerts.filter((a) => !a.by) || [],
    current = beds.find((b) => b.id === selected);
  const calls = s?.calls || [],
    active = calls.filter((c) => !c.closed),
    incoming = active.filter(
      (c) => c.target === role && !c.ack && !muted.includes(c.id),
    ),
    total = alerts.length + active.length;
  const bedFor = (id: number) => beds.find((b) => b.p?.id === id);
  function response(c: Call) {
    return c.target === role && !c.closed ? (
      <button
        disabled={busy}
        onClick={() => act(c.ack ? "finish" : "accept", c.id)}
      >
        {c.ack ? "Complete task" : "Accept call"}
      </button>
    ) : null;
  }
  const first = incoming[0];
  const notice = first ? (
    <aside className="notice" role="alert">
      <small>
        INCOMING · {role.toUpperCase()}　 /　 {incoming.length} PENDING
      </small>
      <b>
        {tag(bedFor(first.case)?.id || 0)} · {profile(first.case).name}
      </b>
      {first.reason} · {patient(first.case)}
      <div className="row">
        {response(first)}
        <button onClick={() => mute([...muted, first.id])}>Dismiss</button>
      </div>
    </aside>
  ) : null;
  function task(c: Call) {
    const bed = bedFor(c.case);
    return (
      <article key={c.id} className="task">
        <div>
          <small>
            {c.target.toUpperCase()} · {patient(c.case)} · {stamp(c.at)}
          </small>
          <b>
            {profile(c.case).name} · {c.reason}
          </b>
          {c.ack
            ? "Accepted " + stamp(c.ack)
            : c.closed
              ? ""
              : "Awaiting response"}{" "}
          {c.closed ? c.outcome + " " + stamp(c.closed) : ""}
        </div>
        {bed && (
          <button onClick={() => open(bed.id)}>View {tag(bed.id)}</button>
        )}
        {response(c)}
      </article>
    );
  }
  function detail(p: Case) {
    const info = profile(p.id),
      v = p.v[p.v.length - 1],
      list = calls.filter((c) => c.case === p.id);
    return (
      <section className="detail">
        <small>
          {patient(p.id)} · {info.sex} · {info.age} years
        </small>
        <h2>{info.name}</h2>
        <div className="facts">
          <div>
            <small>Reason for visit</small>
            <b>{info.reason}</b>
          </div>
          <div>
            <small>Condition · simulation</small>
            <b>
              {levels[p.level]} ·{" "}
              {v[0] > 145 ? "High HR" : v[1] < 85 ? "Low SpO₂" : "Monitoring"}
            </b>
          </div>
          <div>
            <small>Admitted / registered</small>
            <b>{stamp(p.at)}</b>
          </div>
          <div>
            <small>Time since arrival</small>
            <b>{Math.floor(Math.max(0, (s?.updated || 0) - p.at) / 60)} min</b>
          </div>
        </div>
        <div className="signals">
          {["HR · bpm", "SpO₂ · %", "BP · mmHg"].map((x, i) => (
            <div key={x}>
              <small>{x}</small>
              <b>{i === 2 ? v.slice(2).join("/") : v[i]}</b>
              <Line values={p.v.map((row) => row[i])} />
            </div>
          ))}
        </div>
        <small>
          30 samples · BP trace shows systolic pressure · Anomaly index{" "}
          {p.score}
        </small>
        {role === "admin" && (
          <>
            <h3>Request assistance</h3>
            <div className="actions">
              {[
                ["team", "Call doctor + nurse"],
                ["doctor", "Call doctor"],
                ["nurse", "Call nurse"],
                ["labs", "Lab follow-up"],
                ["transfer", "Prepare transfer"],
                ["spike", "Simulate HR spike"],
              ].map(([op, label]) => (
                <button key={op} disabled={busy} onClick={() => act(op, p.id)}>
                  {label}
                </button>
              ))}
            </div>
            <p>
              Demo triggers · HR above 145 bpm or SpO₂ below 85%. A spike lasts
              30 seconds.
            </p>
          </>
        )}
        {list.length > 0 && (
          <>
            <h3>Response history</h3>
            {list.map(task)}
          </>
        )}
      </section>
    );
  }
  const shown = beds.filter(
    (b) =>
      (filter === "All" ||
        (filter === "Available"
          ? !b.off && !b.p
          : b.p && levels[b.p.level] === filter)) &&
      [
        tag(b.id),
        wards[Math.floor((b.id - 1) / 3)],
        b.p ? patient(b.p.id) + " " + profile(b.p.id).name : "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  function open(id: number) {
    focusOn(beds.find((b) => b.id === id)?.p?.id || 0);
    B(id);
    if (!dialog.current?.open) dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  return (
    <>
      <header>
        {logo}
        <nav>
          {[LayoutGrid, Users, Bell, ChartNoAxesCombined].map((Icon, i) => (
            <button
              key={i}
              aria-pressed={page === i}
              onClick={() => {
                P(i);
                M("");
              }}
            >
              <Icon size={17} />
              {pages[i]}
              {i === 2 && total > 0 ? " " + total : ""}
            </button>
          ))}
        </nav>
        <button onClick={() => post("logout", {})}>
          {role}
          <LogOut size={16} />
        </button>
      </header>
      <main>
        <small>ER　 /　 SIMULATION ONLY　 ·　 FICTIONAL DATA</small>
        <div className="row">
          <h2>{pages[page]}</h2>
          <em>
            {s
              ? "● Live　" + new Date(s.updated * 1000).toLocaleTimeString()
              : "Connecting…"}
          </em>
          <button disabled={!s} onClick={() => open(0)}>
            <Plus size={17} />
            Admit case
          </button>
        </div>
        {notice}
        <div role="status">{message}</div>
        {role === "senior" && alerts.some((a) => a.senior) && (
          <article role="alert">
            Senior review requested
            <button onClick={() => P(2)}>Review alerts</button>
          </article>
        )}
        {!s ? (
          <p>
            Waiting for live data. Controls paused. Check API and worker logs if
            this continues.
          </p>
        ) : (
          <>
            <div className="stats">
              {["Occupied", "Available", "Waiting", "Open alerts"].map(
                (name, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      P([0, 0, 1, 2][i]);
                      Q("");
                      F(i === 1 ? "Available" : "All");
                      H(false);
                    }}
                  >
                    {name}
                    <b>
                      {
                        [
                          used.length + " / 12",
                          beds.filter((b) => !b.off && !b.p).length,
                          s.queue.length,
                          total,
                        ][i]
                      }
                    </b>
                  </button>
                ),
              )}
            </div>
            {page === 0 && (
              <>
                <div className="tools">
                  <Search size={18} />
                  <input
                    aria-label="Search"
                    placeholder="Find bed, ward or case"
                    value={search}
                    onChange={(e) => Q(e.target.value)}
                  />
                  <select
                    aria-label="Filter"
                    value={filter}
                    onChange={(e) => F(e.target.value)}
                  >
                    {["All", "Available", ...levels].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </div>
                <div className="grid">
                  {shown.map((b) => {
                    const p = b.p,
                      v = p?.v.at(-1);
                    return (
                      <button
                        key={b.id}
                        className={"card l" + p?.level}
                        onClick={() => open(b.id)}
                      >
                        <div className="row">
                          <b>{tag(b.id)}</b>
                          {wards[Math.floor((b.id - 1) / 3)]}
                          <span>
                            {p
                              ? levels[p.level]
                              : b.off
                                ? "Offline"
                                : "Available"}
                          </span>
                        </div>
                        {p && v ? (
                          <>
                            <p>
                              {profile(p.id).name} · {patient(p.id)}{" "}
                              {active.some((c) => c.case === p.id) && (
                                <strong className="flag">
                                  Staff requested
                                </strong>
                              )}
                            </p>
                            <Line values={p.v.map((x) => x[0])} />
                            <div className="row">
                              {["HR · bpm", "SpO₂ · %", "BP · mmHg"].map(
                                (x, i) => (
                                  <div key={x}>
                                    <small>{x}</small>
                                    <b>
                                      {i === 2 ? v.slice(2).join("/") : v[i]}
                                    </b>
                                  </div>
                                ),
                              )}
                            </div>
                          </>
                        ) : (
                          <center>
                            <BedDouble />
                            <p>
                              {b.off ? "Maintenance" : "Ready for admission"}
                            </p>
                          </center>
                        )}
                      </button>
                    );
                  })}
                </div>
                {!shown.length && (
                  <p>No matches. Clear search or select All.</p>
                )}
              </>
            )}
            {page === 1 &&
              (s.queue.length ? (
                s.queue.map((p, i) => (
                  <article key={p.id}>
                    #{i + 1}　{profile(p.id).name} · {patient(p.id)} ·{" "}
                    {Math.max(0, Math.floor((s.updated - p.at) / 60))} min
                    waiting · {levels[p.level]} ·{" "}
                    {new Date(p.at * 1000).toLocaleTimeString()}
                  </article>
                ))
              ) : (
                <article>
                  No one waiting. New cases go to the first available bed.
                </article>
              ))}
            {page === 2 && (
              <>
                <button onClick={() => H(!history)}>
                  {history ? "Show open" : "Include history"}
                </button>
                <h3>Staff requests · {active.length} open</h3>
                {(history ? calls : active).map(task)}
                <h3>Anomaly alerts</h3>
                {(history ? s.alerts : alerts).map((a) => (
                  <article key={a.id}>
                    {patient(a.id)} · Unusual readings ·{" "}
                    {new Date(a.at * 1000).toLocaleTimeString()}{" "}
                    {a.senior ? " · Escalated to senior" : ""}
                    {a.by ? (
                      " · " + a.by
                    ) : (
                      <button disabled={busy} onClick={() => act("ack", a.id)}>
                        Acknowledge
                      </button>
                    )}
                  </article>
                ))}
                {!alerts.length && <p>No open anomaly alerts</p>}
              </>
            )}
            {page === 3 && (
              <>
                <article>
                  Mean anomaly index · last 60 occupied samples
                  <Line values={s.trend} />
                </article>
                <article>
                  Current severity mix
                  {levels.map((x, i) => (
                    <p key={x}>
                      {x}　{used.filter((b) => b.p?.level === i).length}
                    </p>
                  ))}
                </article>
                <article>
                  Admissions per hour · newest first
                  {Array.from({ length: 6 }, (_, i) => {
                    const h = Math.floor(s.updated / 3600) - i;
                    return (
                      <p key={h}>
                        {new Date(h * 3600000).toLocaleTimeString()}　
                        {
                          s.arrivals.filter((x) => Math.floor(x / 3600) === h)
                            .length
                        }
                      </p>
                    );
                  })}
                </article>
              </>
            )}
          </>
        )}
        <dialog ref={dialog} className={selected ? "record" : ""}>
          {notice}
          <div role="status">{message}</div>
          <button className="close" onClick={() => dialog.current?.close()}>
            Close
          </button>
          {!s ? (
            "Reconnecting…"
          ) : selected === 0 ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act(
                  "admit",
                  Number(new FormData(e.currentTarget).get("level")),
                );
              }}
            >
              <h2>New case</h2>
              <p>Automatic bed assignment or priority queue.</p>
              <label>
                Simulation severity
                <select name="level">
                  {levels.map((x, i) => (
                    <option key={x} value={i}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>
              <button disabled={busy}>Confirm admission</button>
            </form>
          ) : (
            current && (
              <>
                <h2>Bed {tag(selected)}</h2>
                {(current.p?.id || 0) !== focusCase ? (
                  <p>Bed assignment changed. Close and reopen this bed.</p>
                ) : current.p ? (
                  <>
                    {detail(current.p)}
                    {role !== "nurse" && (
                      <button
                        disabled={busy}
                        onClick={() => {
                          const id = current.p!.id;
                          if (confirm("Discharge " + patient(id) + "?"))
                            act("release", id);
                        }}
                      >
                        Discharge
                      </button>
                    )}
                  </>
                ) : role === "admin" ? (
                  <button
                    disabled={busy}
                    onClick={() => act("toggle", selected)}
                  >
                    {current.off ? "Restore bed" : "Start maintenance"}
                  </button>
                ) : (
                  "Only admins can change bed availability."
                )}
              </>
            )
          )}
        </dialog>
      </main>
    </>
  );
}
