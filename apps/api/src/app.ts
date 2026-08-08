import "express-async-errors";
import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { authRouter } from "./routes/auth/index.js";
import { sessionsRouter } from "./routes/sessions/index.js";
import { executeRouter } from "./routes/execute/index.js";
import { roomDataRouter } from "./routes/chat-history/index.js";

export const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN ?? "*" }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/auth", authRouter);
app.use("/sessions", sessionsRouter);
app.use("/execute", executeRouter);
app.use("/rooms", roomDataRouter);

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};
app.use(errorHandler);
