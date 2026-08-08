import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "@codey-x/shared-types";

const REALTIME_GATEWAY_URL = import.meta.env.VITE_REALTIME_GATEWAY_URL ?? "http://localhost:4001";

export type RealtimeSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const RealtimeSocketContext = createContext<RealtimeSocket | null>(null);

export function RealtimeSocketProvider({ realtimeToken, children }: { realtimeToken: string; children: ReactNode }) {
  const [socket, setSocket] = useState<RealtimeSocket | null>(null);

  useEffect(() => {
    const next: RealtimeSocket = io(REALTIME_GATEWAY_URL, { auth: { token: realtimeToken } });
    setSocket(next);

    return () => {
      next.close();
      setSocket(null);
    };
  }, [realtimeToken]);

  return <RealtimeSocketContext.Provider value={socket}>{children}</RealtimeSocketContext.Provider>;
}

/** Returns null until the socket has been created (connection may still be in progress). */
export function useRealtimeSocket(): RealtimeSocket | null {
  return useContext(RealtimeSocketContext);
}
