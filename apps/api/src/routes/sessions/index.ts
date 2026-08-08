import { Router } from "express";
import { z } from "zod";
import { SUPPORTED_LANGUAGES, type SessionTokens } from "@codey-x/shared-types";
import { prisma } from "../../db/client.js";
import { requireAuth, optionalAuth } from "../../middleware/auth.js";
import { newJoinCode, toRoomSummary } from "../../services/room.service.js";
import { signAccessToken, signRoomScopedToken } from "../../services/token.service.js";
import { mintLiveKitToken } from "../../services/livekit-token.service.js";

export const sessionsRouter = Router();

const createSchema = z.object({
  title: z.string().trim().min(1).max(120),
  language: z.enum(SUPPORTED_LANGUAGES),
});

sessionsRouter.post("/", requireAuth, async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const room = await prisma.room.create({
    data: {
      title: parsed.data.title,
      language: parsed.data.language,
      joinCode: newJoinCode(),
      instructorId: req.user!.sub,
    },
  });

  await prisma.membership.create({
    data: { roomId: room.id, userId: req.user!.sub, role: "INSTRUCTOR" },
  });

  res.status(201).json(toRoomSummary(room));
});

sessionsRouter.get("/:joinCode", async (req, res) => {
  const room = await prisma.room.findUnique({
    where: { joinCode: req.params.joinCode.toUpperCase() },
    include: { instructor: { select: { displayName: true } } },
  });
  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }
  res.json({ ...toRoomSummary(room), instructorName: room.instructor.displayName });
});

const joinSchema = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
});

sessionsRouter.post("/:joinCode/join", optionalAuth, async (req, res) => {
  const parsed = joinSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const room = await prisma.room.findUnique({ where: { joinCode: req.params.joinCode.toUpperCase() } });
  if (!room || room.status !== "ACTIVE") {
    res.status(404).json({ error: "Room not found or has ended" });
    return;
  }

  let userId: string;
  let displayName: string;
  let accessToken: string | undefined;

  if (req.user) {
    userId = req.user.sub;
    displayName = req.user.displayName;
  } else {
    if (!parsed.data.displayName) {
      res.status(400).json({ error: "displayName is required to join without an account" });
      return;
    }
    const guest = await prisma.user.create({
      data: { displayName: parsed.data.displayName, isGuest: true },
    });
    userId = guest.id;
    displayName = guest.displayName;
    accessToken = signAccessToken(guest);
  }

  const role = userId === room.instructorId ? "INSTRUCTOR" : "STUDENT";

  await prisma.membership.upsert({
    where: { roomId_userId: { roomId: room.id, userId } },
    create: { roomId: room.id, userId, role },
    update: {},
  });

  const tokens: SessionTokens = {
    accessToken: accessToken ?? req.headers.authorization!.slice("Bearer ".length),
    collabToken: signRoomScopedToken("collab", { userId, displayName, role, roomId: room.id }),
    realtimeToken: signRoomScopedToken("realtime", { userId, displayName, role, roomId: room.id }),
    liveKit: await mintLiveKitToken({ userId, displayName, role, roomId: room.id }),
  };

  res.json({ room: toRoomSummary(room), tokens });
});
