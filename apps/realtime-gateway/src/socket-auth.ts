import jwt from "jsonwebtoken";
import type { Socket } from "socket.io";
import type { Role } from "@codey-x/shared-types";

export interface RoomScopedClaims {
  typ: "realtime";
  sub: string;
  displayName: string;
  role: Role;
  roomId: string;
}

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is not set");
  return value;
}

export function authenticateSocket(socket: Socket, next: (err?: Error) => void) {
  const token = socket.handshake.auth?.token as string | undefined;
  if (!token) {
    next(new Error("Missing realtime token"));
    return;
  }
  try {
    const claims = jwt.verify(token, secret()) as RoomScopedClaims;
    if (claims.typ !== "realtime") {
      next(new Error("Not a realtime token"));
      return;
    }
    socket.data.claims = claims;
    next();
  } catch {
    next(new Error("Invalid or expired token"));
  }
}
