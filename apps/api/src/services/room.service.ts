import { customAlphabet } from "nanoid";
import type { RoomSummary } from "@codey-x/shared-types";
import type { Room } from "@prisma/client";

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
