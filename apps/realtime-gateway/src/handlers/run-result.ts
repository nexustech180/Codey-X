import type { Express } from "express";
import type { Server } from "socket.io";
import type { ExecuteResult } from "@codey-x/shared-types";
import { roomName } from "../namespaces/room.js";

function internalSecret(): string {
  const value = process.env.INTERNAL_SECRET;
  if (!value) throw new Error("INTERNAL_SECRET is not set");
  return value;
}

/** Internal, service-to-service only: apps/api calls this after a successful /execute. */
export function registerRunResultBroadcast(app: Express, io: Server) {
  app.post("/internal/run-result", (req, res) => {
    if (req.headers["x-internal-secret"] !== internalSecret()) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { roomId, result } = req.body as { roomId?: string; result?: ExecuteResult };
    if (!roomId || !result) {
      res.status(400).json({ error: "roomId and result are required" });
      return;
    }
    io.to(roomName(roomId)).emit("run:result", result);
    res.status(204).end();
  });
}
