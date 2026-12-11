import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, Check, ChevronDown, Copy, Users } from "lucide-react";
import {
  api,
  type Circle,
  type CircleAction,
  type Social,
} from "../services/api";
import { useAuthStore } from "../stores/authStore";
import { useGameStore } from "../stores/gameStore";
import { socketService } from "../services/socket";
import { calendarEvent } from "./night";
import "./circles.css";

import { canPush, togglePush } from "../services/pushNotifications";

function Reminders() {
  const [status, setStatus] = useState<{
    enabled: boolean;
    publicKey?: string | null;
  }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (canPush)
      api
        .reminders()
        .then(setStatus)
        .catch(() =>
          setError("Could not check reminders. Reopen Circles to retry."),
        );
  }, []);
  async function toggle() {
    if (!status) return;
    setBusy(true);
    setError("");
    try {
      await togglePush(!status.enabled, status.publicKey ?? null);
      setStatus({ ...status, enabled: !status.enabled });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update reminders.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      {status && (status.enabled || status.publicKey) ? (
        <button
          type="button"
          disabled={busy}
          aria-pressed={status.enabled}
          onClick={toggle}
        >
          {busy
            ? "Updating…"
            : status.enabled
              ? "Turn off game night reminders"
              : "Remind me 30 min before game nights"}
        </button>
      ) : (
        (!canPush || status) && (
          <small>
            Use Add to calendar for game night reminders on this device.
          </small>
        )
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

const week = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const levels = [
  [0, "New face"],
  [1, "Tablemate"],
  [3, "Regular"],
  [7, "Mainstay"],
  [15, "Veteran"],
  [30, "Club legend"],
] as const;
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

function Schedule({
  circle: c,
  save,
}: {
  circle: Circle;
  save: (action: CircleAction) => void;
}) {
  const n = c.night;
  const [day, setDay] = useState(n?.day ?? 5);
  const [time, setTime] = useState(n?.time ?? "20:00");
  return (
    <div className="night">
      <div className="flex items-center gap-2 font-semibold">
        <CalendarDays size={17} />
        {n ? `Every ${week[n.day]} · ${n.time}` : "Weekly game night"}
      </div>
      {n && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>{n.zone}</span>
          <a
            download="game-night.ics"
            href={
              "data:text/calendar;charset=utf-8," +
              encodeURIComponent(calendarEvent(c, n))
            }
          >
            Add to calendar ↓
          </a>
        </div>
      )}
      {c.owner && (
        <details open={!n}>
          <summary>{n ? "Edit schedule" : "Set a weekly time"}</summary>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Weekday"
              value={day}
              onChange={(e) => setDay(Number(e.target.value))}
            >
              {week.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
            <input
              aria-label="Game time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </div>
          <p className="my-2 text-xs">
            {n?.zone ?? zone} · The host opens the table each week.
          </p>
          <button
            disabled={!time}
            onClick={() =>
              save({
                action: "schedule",
                id: c.id,
                night: { day, time, zone: n?.zone ?? zone },
              })
            }
          >
            Save schedule
          </button>
          {n && (
            <button
              onClick={() =>
                save({ action: "schedule", id: c.id, night: null })
              }
            >
              Cancel series
            </button>
          )}
        </details>
      )}
      {!n && !c.owner && <p>No weekly time yet.</p>}
    </div>
  );
}

export function CircleHub({ onCreateTable }: { onCreateTable: () => void }) {
  const { user, updateUser } = useAuthStore();
  const room = useGameStore((s) => s.currentRoom);
  const [open, setOpen] = useState(() =>
    new URLSearchParams(location.search).has("circles"),
  );
  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (e.data === "open-circles") setOpen(true);
    };
    navigator.serviceWorker?.addEventListener("message", receive);
    return () =>
      navigator.serviceWorker?.removeEventListener("message", receive);
  }, []);
  const [data, setData] = useState<Social>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"create" | "join">("create");
  const [value, setValue] = useState("");
  const sequence = useRef(0);
  const load = useCallback(async () => {
    const ticket = ++sequence.current;
    try {
      const response = await api.getSocial();
      if (ticket === sequence.current) {
        setData(response);
        setError("");
      }
    } catch (e) {
      if (ticket === sequence.current)
        setError(e instanceof Error ? e.message : "Could not load circles");
    }
  }, []);
  useEffect(() => {
    if (!user || !api.getToken()) return;
    void load();
    if (!open) return;
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 20000);
    return () => {
      clearInterval(timer);
      sequence.current++;
    };
  }, [open, load, user?.id, room?.id]);
  async function run(work: () => Promise<void>, message: string) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await work();
      setNotice(message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function save(input: CircleAction) {
    void run(
      async () => {
        await api.changeCircle(input);
        if (input.action === "felt") updateUser({ felt: input.felt });
        if (input.action === "create" || input.action === "join") setValue("");
        await load();
      },
      input.action === "join" ? "Circle joined." : "Changes saved.",
    );
  }
  const days = data?.days ?? 0;
  const level = levels.filter(([d]) => d <= days).pop()!;
  const next = levels.find(([d]) => d > days);
  const active = data?.circles.filter((c) => c.code).length;
  const today = new Date();
  return (
    <section className="circles" aria-label="Friend circles">
      <button
        className="circle-trigger"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Users size={18} />{" "}
        <strong>
          My circles{data?.circles.length ? ` · ${data.circles.length}` : ""}
        </strong>
        <span className="ml-auto text-xs">
          {active ? `${active} open` : data ? level[1] : "Game nights"}
        </span>
        <ChevronDown size={16} className={open ? "rotate-180" : ""} />
      </button>
      {open && (
        <div className="circle-content">
          {user && <Reminders key={user.id} />}
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Your clubhouse</h2>
            <button onClick={() => void load()}>Refresh</button>
          </div>
          {error ? (
            <p role="alert" className="text-red-200">
              {error}
            </p>
          ) : (
            <p role="status">{notice}</p>
          )}
          {user?.isGuest && !room && (
            <details className="mb-3">
              <summary>Save your guest progress</summary>
              <p>
                Keep your circles, table style and play history when you switch
                devices.
              </p>
              <form
                className="mt-2 flex flex-wrap gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  void run(async () => {
                    await useAuthStore.getState().upgradeAccount({
                      username: String(form.get("username")),
                      email: String(form.get("email")),
                      password: String(form.get("password")),
                    });
                    const state = useAuthStore.getState();
                    if (state.error) throw new Error(state.error);
                    socketService.disconnect();
                    await socketService.connect();
                    await load();
                  }, "Account saved.");
                }}
              >
                <input
                  aria-label="Player name"
                  name="username"
                  autoComplete="username"
                  required
                  pattern="[a-zA-Z0-9_]{3,20}"
                  placeholder="Player name"
                  title="3 to 20 letters, numbers or underscores"
                />
                <input
                  aria-label="Account email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="Email"
                />
                <input
                  aria-label="New password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  placeholder="12+ character password"
                />
                <button disabled={busy}>Save account</button>
              </form>
            </details>
          )}
          <fieldset disabled={busy} className="circle-columns">
            <div className="space-y-4">
              {data && (
                <article>
                  <div className="flex justify-between">
                    <strong>{level[1]}</strong>
                    <span>
                      {data.hands} social {data.hands === 1 ? "hand" : "hands"}
                    </span>
                  </div>
                  <progress
                    aria-label="Social level"
                    max={next?.[0] ?? days}
                    value={days}
                  />
                  <p>
                    {days} active {days === 1 ? "day" : "days"}
                    {next
                      ? ` · ${next[0] - days} until ${next[1]}`
                      : " · Highest level"}
                  </p>
                  <div
                    className="my-3 flex justify-between"
                    aria-label="Last seven UTC days"
                  >
                    {Array.from({ length: 7 }, (_, i) => {
                      const d = new Date(today.getTime() - (6 - i) * 86400000);
                      const iso = d.toISOString().slice(0, 10);
                      const played = data.recent.includes(iso);
                      return (
                        <span
                          key={iso}
                          className="day"
                          title={iso}
                          aria-label={iso + (played ? " played" : " no play")}
                        >
                          {played ? (
                            <Check size={15} />
                          ) : (
                            week[d.getUTCDay()][0]
                          )}
                        </span>
                      );
                    })}
                  </div>
                  <small>
                    Finish a hand with another person. Each UTC day counts once.
                  </small>
                </article>
              )}
              <article>
                <strong>Table felt</strong>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(["classic", "plum", "lagoon"] as const).map((f) => (
                    <button
                      key={f}
                      data-felt={f}
                      aria-pressed={(user?.felt ?? "classic") === f}
                      onClick={() => save({ action: "felt", felt: f })}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </article>
              <article>
                <div className="mb-3 flex gap-2">
                  {(["create", "join"] as const).map((m) => (
                    <button
                      key={m}
                      aria-pressed={mode === m}
                      onClick={() => {
                        setMode(m);
                        setValue("");
                      }}
                    >
                      {m === "create" ? "New circle" : "Join circle"}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    save(
                      mode === "create"
                        ? { action: mode, name: value }
                        : { action: mode, key: value },
                    );
                  }}
                >
                  <label>
                    {mode === "create" ? "Circle name" : "Private invite key"}
                    <input
                      required
                      value={value}
                      minLength={mode === "create" ? 2 : 16}
                      maxLength={mode === "create" ? 36 : 16}
                      onChange={(e) => setValue(e.target.value)}
                      className="my-2 w-full"
                      placeholder={
                        mode === "create" ? "Friday friends" : "16 characters"
                      }
                    />
                  </label>
                  <button className="gold">
                    {mode === "create" ? "Create circle" : "Accept invitation"}
                  </button>
                </form>
              </article>
            </div>
            <div
              className={
                data?.circles.length ? "space-y-4 circle-list" : "space-y-4"
              }
            >
              {data && !data.circles.length && (
                <article>
                  <h3 className="font-display text-2xl">
                    Keep your usual seats.
                  </h3>
                  <p className="mt-2">
                    Bring up to nine people together. Pick a weekly time, share
                    a private invite key and post your open table here.
                  </p>
                </article>
              )}
              {data?.circles.map((c) => (
                <article key={c.id}>
                  <h3 className="font-display text-2xl break-words">
                    {c.name}
                  </h3>
                  <p className="my-2 break-words">
                    {c.owner ? "You host · " : ""}
                    {c.members.length}/9 · {c.members.join(", ")}
                  </p>
                  {c.owner && (
                    <details>
                      <summary>Invite friends</summary>
                      <code className="block select-all tracking-widest">
                        {c.key}
                      </code>
                      <button
                        onClick={() =>
                          void run(
                            () => navigator.clipboard.writeText(c.key!),
                            "Key copied. Friends can paste it in Join circle.",
                          )
                        }
                      >
                        <Copy size={15} /> Copy key
                      </button>
                      <button
                        onClick={() => {
                          if (confirm("Invalidate the previous invite key?"))
                            save({ action: "rotate", id: c.id });
                        }}
                      >
                        Replace key
                      </button>
                    </details>
                  )}
                  <Schedule
                    key={JSON.stringify(c.night)}
                    circle={c}
                    save={save}
                  />
                  {c.code && (
                    <p className="mb-2 text-emerald-200">
                      Table open · {c.code}
                    </p>
                  )}
                  {c.code && !room && (
                    <button
                      className="gold"
                      onClick={() =>
                        void run(async () => {
                          if (!socketService.isConnected)
                            await socketService.connect();
                          const result = await socketService.joinByCode(
                            c.code!,
                          );
                          if (!result.success)
                            throw new Error(
                              result.error || "Table unavailable",
                            );
                          setOpen(false);
                        }, "Joined table")
                      }
                    >
                      Join open table
                    </button>
                  )}
                  {c.owner && !room && !c.code && (
                    <button className="gold" onClick={onCreateTable}>
                      Create a private table
                    </button>
                  )}
                  {c.owner &&
                    room?.roomCode &&
                    room.createdBy === user?.id &&
                    c.code !== room.roomCode && (
                      <button
                        className="gold"
                        onClick={() =>
                          save({
                            action: "publish",
                            id: c.id,
                            code: room.roomCode!,
                          })
                        }
                      >
                        Share this table with circle
                      </button>
                    )}
                  {c.owner && c.code && (
                    <button
                      onClick={() =>
                        save({ action: "publish", id: c.id, code: null })
                      }
                    >
                      Unlist table
                    </button>
                  )}
                  <div>
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            c.owner
                              ? "Disband this circle for everyone?"
                              : "Leave this circle?",
                          )
                        )
                          save({ action: "leave", id: c.id });
                      }}
                    >
                      {c.owner ? "Disband circle" : "Leave circle"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </fieldset>
        </div>
      )}
    </section>
  );
}
