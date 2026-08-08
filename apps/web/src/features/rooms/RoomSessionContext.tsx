import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Role, RoomSummary, SessionTokens } from "@codey-x/shared-types";
import { useAuth } from "../auth/AuthContext";
import { joinSession } from "./api";
import { decodeJwtPayload } from "../../lib/jwt";

interface RoomScopedClaims {
  sub: string;
  displayName: string;
  role: Role;
}

export interface RoomSession {
  room: RoomSummary;
  tokens: SessionTokens;
  currentUser: { id: string; displayName: string; role: Role };
}

interface RoomSessionState {
  session: RoomSession | null;
  error: string | null;
  loading: boolean;
}

const RoomSessionContext = createContext<RoomSessionState | null>(null);

interface Props {
  joinCode: string;
  guestDisplayName?: string;
  children: ReactNode;
}

export function RoomSessionProvider({ joinCode, guestDisplayName, children }: Props) {
  const { accessToken } = useAuth();
  const [state, setState] = useState<RoomSessionState>({ session: null, error: null, loading: true });

  useEffect(() => {
    let cancelled = false;
    setState({ session: null, error: null, loading: true });

    joinSession(joinCode, accessToken ? undefined : guestDisplayName, accessToken ?? undefined)
      .then(({ room, tokens }) => {
        if (cancelled) return;
        const claims = decodeJwtPayload<RoomScopedClaims>(tokens.realtimeToken);
        setState({
          session: {
            room,
            tokens,
            currentUser: { id: claims.sub, displayName: claims.displayName, role: claims.role },
          },
          error: null,
          loading: false,
        });
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setState({ session: null, error: err.message, loading: false });
      });

    return () => {
      cancelled = true;
    };
  }, [joinCode, accessToken, guestDisplayName]);

  return <RoomSessionContext.Provider value={state}>{children}</RoomSessionContext.Provider>;
}

export function useRoomSession(): RoomSessionState {
  const ctx = useContext(RoomSessionContext);
  if (!ctx) throw new Error("useRoomSession must be used within RoomSessionProvider");
  return ctx;
}
