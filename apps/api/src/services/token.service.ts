import jwt from "jsonwebtoken";
import type { Role } from "@codey-x/shared-types";

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value) {
    throw new Error("JWT_SECRET is not set");
  }
  return value;
}

export interface AccessTokenClaims {
  typ: "access";
  sub: string;
  displayName: string;
  isGuest: boolean;
}

export interface RoomScopedClaims {
  typ: "collab" | "realtime";
  sub: string;
  displayName: string;
  role: Role;
  roomId: string;
}

export function signAccessToken(user: { id: string; displayName: string; isGuest: boolean }): string {
  const payload: AccessTokenClaims = {
    typ: "access",
    sub: user.id,
    displayName: user.displayName,
    isGuest: user.isGuest,
  };
  return jwt.sign(payload, secret(), { expiresIn: "7d" });
}

export function verifyAccessToken(token: string): AccessTokenClaims {
  const claims = jwt.verify(token, secret()) as AccessTokenClaims;
  if (claims.typ !== "access") {
    throw new Error("Not an access token");
  }
  return claims;
}

export function signRoomScopedToken(
  typ: "collab" | "realtime",
  params: { userId: string; displayName: string; role: Role; roomId: string },
): string {
  const payload: RoomScopedClaims = {
    typ,
    sub: params.userId,
    displayName: params.displayName,
    role: params.role,
    roomId: params.roomId,
  };
  return jwt.sign(payload, secret(), { expiresIn: "4h" });
}

export function verifyRoomScopedToken(typ: "collab" | "realtime", token: string): RoomScopedClaims {
  const claims = jwt.verify(token, secret()) as RoomScopedClaims;
  if (claims.typ !== typ) {
    throw new Error(`Expected a ${typ} token`);
  }
  return claims;
}
