import "./load-env.js";
import { createServer } from "node:http";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import { registerRoomNamespace } from "./namespaces/room.js";
import { registerRunResultBroadcast } from "./handlers/run-result.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: "*" } });

registerRoomNamespace(io);
registerRunResultBroadcast(app, io);

const port = Number(process.env.REALTIME_GATEWAY_PORT ?? 4001);
httpServer.listen(port, () => {
  console.log(`[realtime-gateway] listening on :${port}`);
});
