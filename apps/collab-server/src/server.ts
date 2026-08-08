import "./load-env.js";
import { Server } from "@hocuspocus/server";
import { authenticate } from "./auth-hook.js";

const port = Number(process.env.PORT ?? process.env.COLLAB_SERVER_PORT ?? 1234);

const server = Server.configure({
  port,
  onAuthenticate: authenticate,
});

server.listen();
console.log(`[collab-server] listening on :${port}`);
