import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth.js";
import { executeCode, ExecutionUnavailableError } from "../../services/piston.service.js";
import { broadcastToRoom } from "../../services/realtime.service.js";
import { requireMembership, RoomAccessError } from "../../services/room.service.js";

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

  let room;
  try {
    ({ room } = await requireMembership(roomId, req.user!.sub));
  } catch (err) {
    if (err instanceof RoomAccessError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    throw err;
  }

  try {
    const result = await executeCode(room.language as Parameters<typeof executeCode>[0], code, stdin);
    res.json(result);
    void broadcastToRoom(roomId, "run:result", result);
  } catch (err) {
    if (err instanceof ExecutionUnavailableError) {
      res.status(502).json({ error: err.message });
      return;
    }
    throw err;
  }
});
