import { Router } from "express";
import { z } from "zod";
import type { ChatMessage, Question, User } from "@prisma/client";
import type { ChatMessageDTO, QuestionDTO } from "@codey-x/shared-types";
import { prisma } from "../../db/client.js";
import { requireAuth } from "../../middleware/auth.js";
import { broadcastToRoom } from "../../services/realtime.service.js";
import { requireMembership, RoomAccessError } from "../../services/room.service.js";

export const roomDataRouter = Router();

const HISTORY_LIMIT = 200;

function toChatMessageDTO(message: ChatMessage & { author: Pick<User, "displayName"> }, role: "INSTRUCTOR" | "STUDENT"): ChatMessageDTO {
  return {
    id: message.id,
    roomId: message.roomId,
    authorId: message.authorId,
    authorName: message.author.displayName,
    role,
    body: message.body,
    createdAt: message.createdAt.toISOString(),
  };
}

function toQuestionDTO(question: Question & { author: Pick<User, "displayName"> }): QuestionDTO {
  return {
    id: question.id,
    roomId: question.roomId,
    authorId: question.authorId,
    authorName: question.author.displayName,
    body: question.body,
    status: question.status,
    upvotes: question.upvotes,
    createdAt: question.createdAt.toISOString(),
  };
}

roomDataRouter.use("/:roomId", requireAuth, async (req, res, next) => {
  try {
    const { membership } = await requireMembership(req.params.roomId, req.user!.sub);
    res.locals.role = membership.role;
    next();
  } catch (err) {
    if (err instanceof RoomAccessError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    next(err);
  }
});

roomDataRouter.get("/:roomId/chat", async (req, res) => {
  const messages = await prisma.chatMessage.findMany({
    where: { roomId: req.params.roomId },
    include: { author: { select: { displayName: true } } },
    orderBy: { createdAt: "asc" },
    take: HISTORY_LIMIT,
  });
  // Historical author roles aren't tracked per-message; using the caller's own
  // role here is a simplification — chat display treats it as informational only.
  res.json(messages.map((m) => toChatMessageDTO(m, res.locals.role)));
});

const postChatSchema = z.object({ body: z.string().trim().min(1).max(2000) });

roomDataRouter.post("/:roomId/chat", async (req, res) => {
  const parsed = postChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const message = await prisma.chatMessage.create({
    data: { roomId: req.params.roomId, authorId: req.user!.sub, body: parsed.data.body },
    include: { author: { select: { displayName: true } } },
  });
  const dto = toChatMessageDTO(message, res.locals.role);
  res.status(201).json(dto);
  void broadcastToRoom(req.params.roomId, "chat:message", dto);
});

roomDataRouter.get("/:roomId/questions", async (req, res) => {
  const questions = await prisma.question.findMany({
    where: { roomId: req.params.roomId },
    include: { author: { select: { displayName: true } } },
    orderBy: { createdAt: "asc" },
    take: HISTORY_LIMIT,
  });
  res.json(questions.map(toQuestionDTO));
});

const askQuestionSchema = z.object({ body: z.string().trim().min(1).max(1000) });

roomDataRouter.post("/:roomId/questions", async (req, res) => {
  const parsed = askQuestionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const question = await prisma.question.create({
    data: { roomId: req.params.roomId, authorId: req.user!.sub, body: parsed.data.body },
    include: { author: { select: { displayName: true } } },
  });
  const dto = toQuestionDTO(question);
  res.status(201).json(dto);
  void broadcastToRoom(req.params.roomId, "question:new", dto);
});

async function findQuestionInRoom(roomId: string, questionId: string) {
  const question = await prisma.question.findUnique({ where: { id: questionId } });
  return question && question.roomId === roomId ? question : null;
}

roomDataRouter.post("/:roomId/questions/:questionId/upvote", async (req, res) => {
  if (!(await findQuestionInRoom(req.params.roomId, req.params.questionId))) {
    res.status(404).json({ error: "Question not found in this room" });
    return;
  }
  const question = await prisma.question.update({
    where: { id: req.params.questionId },
    data: { upvotes: { increment: 1 } },
    include: { author: { select: { displayName: true } } },
  });
  const dto = toQuestionDTO(question);
  res.json(dto);
  void broadcastToRoom(req.params.roomId, "question:updated", dto);
});

roomDataRouter.post("/:roomId/questions/:questionId/resolve", async (req, res) => {
  if (res.locals.role !== "INSTRUCTOR") {
    res.status(403).json({ error: "Only the instructor can resolve questions" });
    return;
  }
  if (!(await findQuestionInRoom(req.params.roomId, req.params.questionId))) {
    res.status(404).json({ error: "Question not found in this room" });
    return;
  }
  const question = await prisma.question.update({
    where: { id: req.params.questionId },
    data: { status: "RESOLVED" },
    include: { author: { select: { displayName: true } } },
  });
  const dto = toQuestionDTO(question);
  res.json(dto);
  void broadcastToRoom(req.params.roomId, "question:updated", dto);
});
