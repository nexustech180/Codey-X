import type { Express } from "express";
import type { Server } from "socket.io";
import type { ServerToClientEvents } from "@codey-x/shared-types";
import { roomName } from "../namespaces/room.js";

function internalSecret(): string {
  const value = process.env.INTERNAL_SECRET;
  if (!value) throw new Error("INTERNAL_SECRET is not set");
  return value;
}

/** Internal, service-to-service only: apps/api calls this to fan an event out to everyone in a room. */
export function registerBroadcastEndpoint(app: Express, io: Server) {
  app.post("/internal/broadcast", (req, res) => {
    if (req.headers["x-internal-secret"] !== internalSecret()) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { roomId, event, payload } = req.body as {
      roomId?: string;
      event?: keyof ServerToClientEvents;
      payload?: unknown;
    };
    if (!roomId || !event) {
      res.status(400).json({ error: "roomId and event are required" });
      return;
    }
    io.to(roomName(roomId)).emit(event, payload as never);
    res.status(204).end();
  });
}
