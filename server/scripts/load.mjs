// Run with node --import tsx scripts/load.mjs against a disposable local database.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { io } from "socket.io-client";
import {
  requestAck,
  commandId,
} from "../../packages/shared/src/rules/protocol.js";

const db = new URL(process.env.DATABASE_URL);
assert(
  process.env.NODE_ENV === "test" &&
    db.hostname === "127.0.0.1" &&
    /^\/tp_load_test[0-9]*$/.test(db.pathname) &&
    !db.search,
  "Use an isolated loopback tp_load_test database",
);
const count = Number(process.argv[2] || 10);
const staggerMs = Number(process.argv[4] || 0);
assert(Number.isInteger(staggerMs) && staggerMs >= 0 && staggerMs <= 1000);
const hands = Number(process.argv[3] || 3);
assert(Number.isInteger(count) && count >= 1 && count <= 100);
assert(Number.isInteger(hands) && hands >= 1 && hands <= 6);
const { prisma } = await import("../src/config/database.ts");
const { issueSession } = await import("../src/services/authSessions.ts");
const { app, httpServer, roomManager } = await import("../src/index.ts");
assert.equal(await prisma.runtimeRoom.count(), 0);
const before = await prisma.handSettlement.count();
const prefix = randomUUID().slice(0, 8);
const samples = new Map();
const clients = [];
const states = new Map();
const accounts = [];
const wait = async (fn) => {
  const end = Date.now() + 15000;
  while (!fn()) {
    if (Date.now() > end)
      throw Error("Timed out waiting for synchronized hand");
    await new Promise((r) => setTimeout(r, 5));
  }
};
async function send(s, event, input) {
  const start = performance.now();
  const reply = await requestAck(s, event, input);
  assert(reply.success, reply.error);
  const name = input?.action || event;
  if (!samples.has(name)) samples.set(name, []);
  samples.get(name).push(performance.now() - start);
  return reply;
}
function summarize(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  const p = (n) => Math.round(sorted[Math.ceil(n * sorted.length) - 1]);
  return {
    n: sorted.length,
    p50: p(0.5),
    p95: p(0.95),
    p99: p(0.99),
    max: p(1),
  };
}
async function together(tasks) {
  const outcomes = await Promise.allSettled(tasks);
  const errors = outcomes.filter((x) => x.status === "rejected");
  if (errors.length)
    throw Error(errors.length + " failed: " + errors[0].reason);
}
try {
  await roomManager.initialize();
  httpServer.listen(0, "127.0.0.1");
  await once(httpServer, "listening");
  const endpoint = "http://127.0.0.1:" + httpServer.address().port;
  for (let i = 0; i < count * 2; i++) {
    const user = await prisma.user.create({
      data: {
        username: prefix + "_" + i,
        isGuest: true,
        adultConfirmedAt: new Date(),
      },
    });
    const { token } = await issueSession({
      userId: user.id,
      username: user.username,
      isGuest: true,
    });
    accounts.push(user.id);
    const s = io(endpoint, {
      auth: { token },
      transports: ["websocket"],
      forceNew: true,
      reconnection: false,
    });
    clients.push(s);
    s.on("game:state", (g) => states.set(s, g));
  }
  await wait(() => clients.every((s) => s.connected));
  const tables = Array.from({ length: count }, (_, i) =>
    clients.slice(i * 2, i * 2 + 2),
  );
  await together(
    tables.map(async ([a, b], index) => {
      if (staggerMs)
        await new Promise((resolve) => setTimeout(resolve, index * staggerMs));
      const { room } = await send(a, "room:create", {
        name: "Local load",
        variant: "CLASSIC",
        bootAmount: 50,
        minBuyIn: 500,
        maxBuyIn: 5000,
        maxPlayers: 2,
        isPrivate: true,
        buyIn: 5000,
      });
      await send(b, "room:join_by_code", { code: room.roomCode, buyIn: 5000 });
    }),
  );
  const start = performance.now();
  for (let round = 0; round < hands; round++) {
    await together(
      tables.map(async (pair) => {
        const prev = states.get(pair[0])?.sessionId;
        await Promise.all(
          pair.map((s) => send(s, "room:ready", { ready: true })),
        );
        await wait(() =>
          pair.every(
            (s) =>
              states.get(s)?.status === "playing" &&
              states.get(s).sessionId !== prev,
          ),
        );
        const sessionId = states.get(pair[0]).sessionId;
        for (const action of ["blind", "see_cards", "chaal", "pack"]) {
          const actor = pair.find((s) =>
            states.get(s).availableActions.includes("pack"),
          );
          const version = states.get(actor).version;
          await send(actor, "game:action", {
            sessionId,
            expectedVersion: version,
            commandId: commandId(),
            action,
          });
          await wait(() =>
            pair.every(
              (s) =>
                states.get(s).version > version ||
                states.get(s).status === "finished",
            ),
          );
          for (const s of pair) {
            const g = states.get(s);
            assert.equal(g.sessionId, sessionId);
            if (g.status === "playing")
              assert(
                g.players.every(
                  (p) => p.id === g.viewerPlayerId || !p.cards?.length,
                ),
              );
          }
        }
        assert(pair.every((s) => states.get(s).status === "finished"));
      }),
    );
  }
  const seconds = (performance.now() - start) / 1000;
  await together(clients.map((s) => send(s, "room:leave")));
  const ids = { in: accounts };
  assert.equal(await prisma.tableReservation.count(), 0);
  assert.equal(await prisma.runtimeRoom.count(), 0);
  assert.equal((await prisma.handSettlement.count()) - before, count * hands);
  assert.equal(
    (await prisma.user.aggregate({ where: { id: ids }, _sum: { chips: true } }))
      ._sum.chips,
    BigInt(count * 20000),
  );
  assert.equal(
    (
      await prisma.socialDay.aggregate({
        where: { userId: ids },
        _sum: { hands: true },
      })
    )._sum.hands,
    count * hands * 2,
  );
  assert.equal(roomManager.stats.timeouts, 0);
  assert.equal(roomManager.stats.failedCommands, 0);
  const play = [...samples]
    .filter(([k]) => !k.startsWith("room:"))
    .flatMap(([, v]) => v);
  console.log(
    "LOAD_RESULT " +
      JSON.stringify({
        tables: count,
        staggerMs,
        clients: clients.length,
        hands: count * hands,
        seconds: +seconds.toFixed(2),
        handsPerSecond: +((count * hands) / seconds).toFixed(2),
        actionMs: summarize(play),
        byCommandMs: Object.fromEntries(
          [...samples].map(([k, v]) => [k, summarize(v)]),
        ),
        stats: roomManager.stats,
      }),
  );
} finally {
  clients.forEach((s) => s.disconnect());
  await roomManager.close();
  await new Promise((resolve) => app.get("io").close(resolve));
  await prisma.$disconnect();
}
