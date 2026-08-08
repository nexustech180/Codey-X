import "./load-env.js";
import { createServer } from "node:http";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import { registerRoomNamespace } from "./namespaces/room.js";
import { registerBroadcastEndpoint } from "./handlers/broadcast.js";

const corsOrigin = process.env.CORS_ORIGIN ?? "*";

const app = express();
app.use(cors({ origin: corsOrigin }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

const httpServer = createServer(app);
// Socket.IO's CORS handshake is independent of Express's cors() middleware
// above — both need the same origin or the socket connection itself gets
// rejected even though plain HTTP routes like /health work fine.
const io = new Server(httpServer, { cors: { origin: corsOrigin } });

registerRoomNamespace(io);
registerBroadcastEndpoint(app, io);

const port = Number(process.env.PORT ?? process.env.REALTIME_GATEWAY_PORT ?? 4001);
httpServer.listen(port, () => {
  console.log(`[realtime-gateway] listening on :${port}`);
});
