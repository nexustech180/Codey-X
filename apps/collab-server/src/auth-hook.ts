import jwt from "jsonwebtoken";
import type { onAuthenticatePayload } from "@hocuspocus/server";
import type { Role } from "@codey-x/shared-types";

export interface RoomScopedClaims {
  typ: "collab";
  sub: string;
  displayName: string;
  role: Role;
  roomId: string;
}

export function docNameForRoom(roomId: string): string {
  return `room:${roomId}`;
}

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is not set");
  return value;
}

/**
 * Validates the per-room JWT minted by apps/api and scopes the connection
 * to that room's document — a token for room A can never attach to room B's
 * Yjs document, even if the caller changes the requested documentName.
 */
export async function authenticate({ token, documentName }: onAuthenticatePayload) {
  let claims: RoomScopedClaims;
  try {
    claims = jwt.verify(token, secret()) as RoomScopedClaims;
  } catch {
    throw new Error("Invalid or expired token");
  }

  if (claims.typ !== "collab") {
    throw new Error("Not a collab token");
  }
  if (documentName !== docNameForRoom(claims.roomId)) {
    throw new Error("Token is not scoped to this document");
  }

  return {
    user: {
      id: claims.sub,
      displayName: claims.displayName,
      role: claims.role,
    },
  };
}
