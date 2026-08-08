import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../../db/client.js";
import { requireAuth } from "../../middleware/auth.js";
import { executeCode, ExecutionUnavailableError } from "../../services/piston.service.js";
import { broadcastRunResult } from "../../services/realtime.service.js";

export const executeRouter = Router();

const executeLimiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (typeof req.body?.roomId === "string" ? `room:${req.body.roomId}` : req.ip ?? "unknown"),
  message: { error: "Too many run requests for this room — slow down and try again shortly." },
});

const executeSchema = z.object({
  roomId: z.string().min(1),
  code: z.string().max(50_000),
  stdin: z.string().max(10_000).optional(),
});

executeRouter.post("/", requireAuth, executeLimiter, async (req, res) => {
  const parsed = executeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { roomId, code, stdin } = parsed.data;

  const [room, membership] = await Promise.all([
    prisma.room.findUnique({ where: { id: roomId } }),
    prisma.membership.findUnique({ where: { roomId_userId: { roomId, userId: req.user!.sub } } }),
  ]);
  if (!room || room.status !== "ACTIVE") {
    res.status(404).json({ error: "Room not found or has ended" });
    return;
  }
  if (!membership) {
    res.status(403).json({ error: "You are not a member of this room" });
    return;
  }

  try {
    const result = await executeCode(room.language as Parameters<typeof executeCode>[0], code, stdin);
    res.json(result);
    void broadcastRunResult(roomId, result);
  } catch (err) {
    if (err instanceof ExecutionUnavailableError) {
      res.status(502).json({ error: err.message });
      return;
    }
    throw err;
  }
});
