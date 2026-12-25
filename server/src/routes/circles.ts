import { randomBytes } from "node:crypto";
import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { authMiddleware } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { prisma } from "../config/database.js";
import { serializable } from "../services/transactions.js";
import type { RoomManager } from "../game/roomManager.js";

const id = z.string().uuid();
const input = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    name: z
      .string()
      .trim()
      .min(2)
      .max(36)
      .regex(/^[\p{L}\p{M}\p{N} '&.-]+$/u),
  }),
  z.object({
    action: z.literal("join"),
    key: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-F0-9]{16}$/),
  }),
  z.object({ action: z.literal("leave"), id }),
  z.object({ action: z.literal("rotate"), id }),
  z.object({
    action: z.literal("schedule"),
    id,
    night: z
      .object({
        day: z.number().int().min(0).max(6),
        time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        zone: z
          .string()
          .max(64)
          .regex(/^[A-Za-z0-9_+/-]+$/)
          .refine((timeZone) => {
            try {
              new Intl.DateTimeFormat("en", { timeZone });
              return true;
            } catch {
              return false;
            }
          }),
      })
      .nullable(),
  }),
  z.object({
    action: z.literal("publish"),
    id,
    code: z
      .string()
      .regex(/^[A-Z0-9]{6}$/)
      .nullable(),
  }),
  z.object({
    action: z.literal("felt"),
    felt: z.enum(["classic", "plum", "lagoon"]),
  }),
]);
const invite = () => randomBytes(8).toString("hex").toUpperCase();
class Invalid extends Error {}

export function circlesRouter(rooms: RoomManager) {
  const router = Router();
  router.use(authMiddleware);
  router.get("/", async (req, res) => {
    const userId = req.user!.userId;
    const [memberships, progress, recent] = await Promise.all([
      prisma.clubMember.findMany({
        where: { userId, club: { inviteKey: { not: null } } },
        orderBy: { joinedAt: "desc" },
        select: {
          role: true,
          club: {
            select: {
              id: true,
              name: true,
              inviteKey: true,
              nightDay: true,
              nightTime: true,
              nightZone: true,
              tableCode: true,
              tableId: true,
              members: {
                orderBy: { joinedAt: "asc" },
                select: { role: true, user: { select: { username: true } } },
              },
            },
          },
        },
      }),
      prisma.socialDay.aggregate({
        where: { userId },
        _count: true,
        _sum: { hands: true },
      }),
      prisma.socialDay.findMany({
        where: { userId },
        orderBy: { day: "desc" },
        take: 7,
      }),
    ]);
    res.set("Cache-Control", "no-store").json({
      hands: progress._sum.hands || 0,
      days: progress._count,
      recent: recent.map((d) => d.day.toISOString().slice(0, 10)),
      circles: memberships.map(({ role, club: c }) => {
        const room = c.tableCode ? rooms.getRoomByCode(c.tableCode) : undefined;
        return {
          id: c.id,
          name: c.name,
          owner: role === "OWNER",
          key: role === "OWNER" ? c.inviteKey : undefined,
          members: c.members.map((m) => m.user.username),
          night:
            c.nightDay === null
              ? null
              : { day: c.nightDay, time: c.nightTime, zone: c.nightZone },
          code:
            room && room.id === c.tableId && room.players.has(room.createdBy)
              ? room.roomCode
              : null,
        };
      }),
    });
  });

  router.post(
    "/",
    rateLimit({ windowMs: 60_000, max: 30, name: "circle" }),
    async (req, res) => {
      const parsed = input.safeParse(req.body);
      if (!parsed.success) {
        res
          .status(400)
          .json({ error: "Check your circle name, invitation or schedule." });
        return;
      }
      const data = parsed.data;
      const userId = req.user!.userId;
      try {
        await serializable(async (tx) => {
          if (data.action === "felt") {
            await tx.user.update({
              where: { id: userId },
              data: { felt: data.felt },
            });
            return;
          }
          if (data.action === "create" || data.action === "join") {
            const count = await tx.clubMember.count({
              where: { userId, club: { inviteKey: { not: null } } },
            });
            if (count >= 10)
              throw new Invalid("You can belong to ten circles.");
            if (data.action === "create") {
              await tx.club.create({
                data: {
                  name: data.name,
                  isPublic: false,
                  inviteKey: invite(),
                  maxMembers: 9,
                  members: { create: { userId, role: "OWNER" } },
                },
              });
              return;
            }
            const club = await tx.club.findUnique({
              where: { inviteKey: data.key },
              include: { members: true },
            });
            if (!club || club.isPublic)
              throw new Invalid("This invitation is no longer valid.");
            if (club.members.some((m) => m.userId === userId)) return;
            if (club.members.length >= club.maxMembers)
              throw new Invalid("This circle is full.");
            await tx.clubMember.create({ data: { userId, clubId: club.id } });
            return;
          }
          const member = await tx.clubMember.findUnique({
            where: { clubId_userId: { clubId: data.id, userId } },
            include: { club: true },
          });
          if (!member?.club.inviteKey) throw new Invalid("Circle unavailable.");
          if (data.action === "leave") {
            if (member.role === "OWNER") {
              await tx.clubMember.deleteMany({ where: { clubId: data.id } });
              await tx.club.delete({ where: { id: data.id } });
            } else await tx.clubMember.delete({ where: { id: member.id } });
            return;
          }
          if (member.role !== "OWNER")
            throw new Invalid("Only the circle host can do this.");
          const where = { id: data.id };
          if (data.action === "rotate")
            await tx.club.update({ where, data: { inviteKey: invite() } });
          if (data.action === "schedule")
            await tx.club.update({
              where,
              data: {
                nightDay: data.night?.day ?? null,
                nightTime: data.night?.time ?? null,
                nightZone: data.night?.zone ?? null,
              },
            });
          if (data.action === "publish") {
            const room = data.code ? rooms.getRoomByCode(data.code) : null;
            if (
              data.code &&
              (!room?.isPrivate ||
                room.createdBy !== userId ||
                !room.players.has(userId))
            )
              throw new Invalid("Open your own private table first.");
            await tx.club.update({
              where,
              data: { tableCode: data.code, tableId: room?.id ?? null },
            });
          }
        });
        res.json({ success: true });
      } catch (e) {
        if (e instanceof Invalid) res.status(400).json({ error: e.message });
        else if (
          e instanceof Prisma.PrismaClientKnownRequestError &&
          e.code === "P2002"
        )
          res
            .status(409)
            .json({ error: "That name or membership already exists." });
        else throw e;
      }
    },
  );
  return router;
}
