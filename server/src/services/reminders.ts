import { createHash } from "node:crypto";
import { Router } from "express";
import webpush from "web-push";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { env } from "../config/env.js";
import { authMiddleware } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";

const publicKey = process.env.VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const configured = Boolean(publicKey && privateKey);
const deviceSchema = z.union([
  z.object({
    token: z.string().regex(/^(Expo|Exponent)PushToken\[[\w-]{10,200}\]$/),
  }),
  z.object({
    endpoint: z
      .string()
      .max(2048)
      .url()
      .refine((value) => {
        if (!URL.canParse(value)) return false;
        const u = new URL(value);
        return (
          u.protocol === "https:" &&
          !u.port &&
          !u.username &&
          !u.password &&
          /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(
            u.hostname,
          )
        );
      }),
    keys: z.object({
      auth: z.string().regex(/^[\w-]{22}$/),
      p256dh: z.string().regex(/^[\w-]{87}$/),
    }),
  }),
]);
type Device = z.infer<typeof deviceSchema>;

export const reminders = Router();
reminders.use(authMiddleware);
reminders.get("/", async (req, res) => {
  const row = await prisma.reminderDevice.findUnique({
    where: { sessionId: req.user!.sessionId! },
    select: { id: true },
  });
  res
    .set("Cache-Control", "no-store")
    .json({ enabled: !!row, publicKey: configured ? publicKey : null });
});
reminders.delete("/", async (req, res) => {
  await prisma.reminderDevice.deleteMany({
    where: { sessionId: req.user!.sessionId! },
  });
  res.json({ enabled: false });
});
reminders.post(
  "/",
  rateLimit({ name: "reminders", windowMs: 60000, max: 15 }),
  async (req, res) => {
    const parsed = deviceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Unsupported notification subscription" });
      return;
    }
    const subscription = parsed.data;
    if ("endpoint" in subscription && !configured) {
      res.status(503).json({ error: "Browser reminders unavailable" });
      return;
    }
    const id = createHash("sha256")
      .update(
        "token" in subscription ? subscription.token : subscription.endpoint,
      )
      .digest("hex");
    const sessionId = req.user!.sessionId!;
    await prisma.$transaction([
      prisma.reminderDevice.deleteMany({ where: { sessionId, NOT: { id } } }),
      prisma.reminderDevice.upsert({
        where: { id },
        create: { id, sessionId, subscription },
        update: { sessionId, subscription },
      }),
    ]);
    res.json({ enabled: true });
  },
);

type Schedule = {
  nightZone: string | null;
  nightDay: number | null;
  nightTime: string | null;
};
const formatters = new Map<string, Intl.DateTimeFormat>();
// Walk real instants instead of assuming all local days have 24 hours.
// A repeated wall-clock time during fall-back shares a single delivery key.
export function dueNight(c: Schedule, now: Date) {
  if (!c.nightZone || !c.nightTime || c.nightDay === null) return null;
  let fmt = formatters.get(c.nightZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: c.nightZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(c.nightZone, fmt);
  }
  for (let minutes = 30; minutes >= 25; minutes--) {
    const parts = Object.fromEntries(
      fmt
        .formatToParts(new Date(now.getTime() + minutes * 60000))
        .map((p) => [p.type, p.value]),
    );
    const date = parts.year + "-" + parts.month + "-" + parts.day;
    if (
      parts.hour + ":" + parts.minute === c.nightTime &&
      new Date(date).getUTCDay() === c.nightDay
    )
      return date + "T" + c.nightTime + "@" + c.nightZone;
  }
  return null;
}

async function deliver(device: Device, tag: string) {
  const title = "Game night",
    body =
      "Your circle meets in about 30 minutes. Open Teen Patti Social to find your table.";
  if ("token" in device) {
    const reply = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        "Content-Type": "application/json",
        ...(process.env.EXPO_PUSH_ACCESS_TOKEN
          ? { Authorization: "Bearer " + process.env.EXPO_PUSH_ACCESS_TOKEN }
          : {}),
      },
      body: JSON.stringify([
        {
          to: device.token,
          title,
          body,
          sound: "default",
          channelId: "game-nights",
          data: { screen: "circles" },
          ttl: 1200,
        },
      ]),
    });
    if (!reply.ok) throw Error("Expo unavailable");
    const ticket = (
      (await reply.json()) as {
        data?: { status: string; details?: { error: string } }[];
      }
    ).data?.[0];
    if (ticket?.details?.error === "DeviceNotRegistered") return "expired";
    if (ticket?.status !== "ok") throw Error("Expo rejected notification");
  } else {
    if (!publicKey || !privateKey) throw Error("Push not configured");
    try {
      await webpush.sendNotification(
        device,
        JSON.stringify({ title, body, tag }),
        {
          TTL: 1200,
          timeout: 8000,
          vapidDetails: { subject: env.publicAppUrl, publicKey, privateKey },
        },
      );
    } catch (error) {
      if (
        error instanceof webpush.WebPushError &&
        [404, 410].includes(error.statusCode)
      )
        return "expired";
      throw error;
    }
  }
  return "accepted";
}

export async function dispatchNights(now = new Date(), send = deliver) {
  const clubs = await prisma.club.findMany({
    where: { nightDay: { not: null }, inviteKey: { not: null } },
    select: { id: true, nightDay: true, nightTime: true, nightZone: true },
  });
  for (const club of clubs) {
    const occurrence = dueNight(club, now);
    if (!occurrence) continue;
    const members = await prisma.clubMember.findMany({
      where: { clubId: club.id, user: { isBanned: false } },
      select: { userId: true },
    });
    const devices = await prisma.reminderDevice.findMany({
      where: {
        session: {
          userId: { in: members.map((m) => m.userId) },
          revokedAt: null,
          expiresAt: { gt: now },
        },
        deliveries: { none: { clubId: club.id, occurrence } },
      },
    });
    await Promise.all(
      devices.map(async (d) => {
        const key = { deviceId: d.id, clubId: club.id, occurrence };
        const claim = await prisma.nightDelivery.createMany({
          data: [key],
          skipDuplicates: true,
        });
        if (!claim.count) return;
        try {
          const result = await send(
            deviceSchema.parse(d.subscription),
            club.id + occurrence,
          );
          if (result === "expired")
            await prisma.reminderDevice.deleteMany({
              where: { id: d.id, sessionId: d.sessionId },
            });
        } catch {
          console.warn(
            "Game night push failed. Retrying within reminder window.",
          );
          await prisma.nightDelivery.deleteMany({ where: key });
        }
      }),
    );
  }
}
export function startReminders() {
  let busy = false,
    cleanup = 0;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      if (Date.now() > cleanup) {
        await prisma.reminderDevice.deleteMany({
          where: {
            session: {
              OR: [
                { revokedAt: { not: null } },
                { expiresAt: { lte: new Date() } },
              ],
            },
          },
        });
        await prisma.nightDelivery.deleteMany({
          where: { createdAt: { lt: new Date(Date.now() - 8 * 86400000) } },
        });
        cleanup = Date.now() + 3600000;
      }
      await dispatchNights();
    } catch {
      console.error("Game night reminder sweep failed");
    } finally {
      busy = false;
    }
  };
  void tick();
  const timer = setInterval(tick, 60000);
  timer.unref();
  return timer;
}
