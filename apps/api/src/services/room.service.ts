import { customAlphabet } from "nanoid";
import type { RoomSummary } from "@codey-x/shared-types";
import type { Membership, Room } from "@prisma/client";
import { prisma } from "../db/client.js";

const generateJoinCode = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 6);

export function newJoinCode(): string {
  return generateJoinCode();
}

export function toRoomSummary(room: Room): RoomSummary {
  return {
    id: room.id,
    title: room.title,
    joinCode: room.joinCode,
    language: room.language as RoomSummary["language"],
    status: room.status,
    instructorId: room.instructorId,
  };
}

export class RoomAccessError extends Error {
  constructor(public status: 404 | 403, message: string) {
    super(message);
  }
}

/** Loads a room + the caller's membership in it, or throws a RoomAccessError with the right HTTP status. */
export async function requireMembership(roomId: string, userId: string): Promise<{ room: Room; membership: Membership }> {
  const [room, membership] = await Promise.all([
    prisma.room.findUnique({ where: { id: roomId } }),
    prisma.membership.findUnique({ where: { roomId_userId: { roomId, userId } } }),
  ]);
  if (!room || room.status !== "ACTIVE") {
    throw new RoomAccessError(404, "Room not found or has ended");
  }
  if (!membership) {
    throw new RoomAccessError(403, "You are not a member of this room");
  }
  return { room, membership };
}
