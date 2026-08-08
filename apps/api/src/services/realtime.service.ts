import type { ExecuteResult } from "@codey-x/shared-types";

const REALTIME_GATEWAY_URL = process.env.REALTIME_GATEWAY_URL ?? "http://localhost:4001";

function internalSecret(): string {
  const value = process.env.INTERNAL_SECRET;
  if (!value) throw new Error("INTERNAL_SECRET is not set");
  return value;
}

/** Best-effort: a broadcast failure shouldn't fail the run for the caller, who already has the result. */
export async function broadcastRunResult(roomId: string, result: ExecuteResult): Promise<void> {
  try {
    await fetch(`${REALTIME_GATEWAY_URL}/internal/run-result`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-internal-secret": internalSecret() },
      body: JSON.stringify({ roomId, result }),
    });
  } catch (err) {
    console.error("[api] failed to broadcast run result", err);
  }
}
