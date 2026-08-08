import "dotenv/config";

const port = Number(process.env.REALTIME_GATEWAY_PORT ?? 4001);
console.log(`[realtime-gateway] scaffold — will listen on :${port}`);
