import "./load-env.js";
import "express-async-errors";
import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { authRouter } from "./routes/auth/index.js";
import { sessionsRouter } from "./routes/sessions/index.js";
import { executeRouter } from "./routes/execute/index.js";
import { roomDataRouter } from "./routes/chat-history/index.js";

const app = express();
app.use(cors());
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

const port = Number(process.env.API_PORT ?? 4000);
app.listen(port, () => {
  console.log(`[api] listening on :${port}`);
});
