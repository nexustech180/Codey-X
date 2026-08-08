import type { Server } from "socket.io";
import { authenticateSocket, type RoomScopedClaims } from "../socket-auth.js";

export function roomName(roomId: string): string {
  return `room:${roomId}`;
}

export function registerRoomNamespace(io: Server) {
  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    const claims = socket.data.claims as RoomScopedClaims;
    socket.join(roomName(claims.roomId));

    socket.on("disconnect", () => {
      // Presence/chat handlers (added alongside chat & Q&A) hook into this
      // same connection lifecycle; nothing else to clean up yet.
    });
  });
}
