import type { ServerToClientEvents } from "@codey-x/shared-types";

const REALTIME_GATEWAY_URL = process.env.REALTIME_GATEWAY_URL ?? "http://localhost:4001";

function internalSecret(): string {
  const value = process.env.INTERNAL_SECRET;
  if (!value) throw new Error("INTERNAL_SECRET is not set");
  return value;
}

/** Best-effort: a broadcast failure shouldn't fail the caller's request, who already has their own result. */
export async function broadcastToRoom<E extends keyof ServerToClientEvents>(
  roomId: string,
  event: E,
  payload: Parameters<ServerToClientEvents[E]>[0],
): Promise<void> {
  try {
    await fetch(`${REALTIME_GATEWAY_URL}/internal/broadcast`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-internal-secret": internalSecret() },
      body: JSON.stringify({ roomId, event, payload }),
    });
  } catch (err) {
    console.error(`[api] failed to broadcast "${String(event)}"`, err);
  }
}
