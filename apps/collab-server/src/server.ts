import "./load-env.js";

const port = Number(process.env.COLLAB_SERVER_PORT ?? 1234);
console.log(`[collab-server] scaffold — will listen on :${port}`);
