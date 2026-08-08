import type { Server, Socket } from "socket.io";
import type { PresenceDTO } from "@codey-x/shared-types";
import { authenticateSocket, type RoomScopedClaims } from "../socket-auth.js";

export function roomName(roomId: string): string {
  return `room:${roomId}`;
}

// socketId -> presence entry, grouped by roomId. In-memory only: presence is
// ephemeral and doesn't need to survive a restart or be shared across
// instances for this single-instance MVP.
const presenceByRoom = new Map<string, Map<string, PresenceDTO>>();

function emitPresence(io: Server, roomId: string) {
  const entries = presenceByRoom.get(roomId);
  io.to(roomName(roomId)).emit("presence:update", entries ? Array.from(entries.values()) : []);
}

export function registerRoomNamespace(io: Server) {
  io.use(authenticateSocket);

  io.on("connection", (socket: Socket) => {
    const claims = socket.data.claims as RoomScopedClaims;
    const { roomId } = claims;
    socket.join(roomName(roomId));

    if (!presenceByRoom.has(roomId)) presenceByRoom.set(roomId, new Map());
    presenceByRoom.get(roomId)!.set(socket.id, {
      userId: claims.sub,
      displayName: claims.displayName,
      role: claims.role,
      handRaised: false,
    });
    emitPresence(io, roomId);

    socket.on("hand:raise", () => setHandRaised(io, roomId, socket.id, true));
    socket.on("hand:lower", () => setHandRaised(io, roomId, socket.id, false));

    socket.on("disconnect", () => {
      presenceByRoom.get(roomId)?.delete(socket.id);
      emitPresence(io, roomId);
    });
  });
}

function setHandRaised(io: Server, roomId: string, socketId: string, handRaised: boolean) {
  const entry = presenceByRoom.get(roomId)?.get(socketId);
  if (!entry) return;
  entry.handRaised = handRaised;
  emitPresence(io, roomId);
}
