import { useEffect, useState } from "react";
import type { ExecuteResult } from "@codey-x/shared-types";
import { useRealtimeSocket } from "../realtime/RealtimeSocketContext";
import { runCode } from "./execute";
import { ApiError } from "../../lib/api";

interface Props {
  roomId: string;
  accessToken: string;
  getCode: () => string;
}

export default function RunPanel({ roomId, accessToken, getCode }: Props) {
  const socket = useRealtimeSocket();
  const [result, setResult] = useState<ExecuteResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!socket) return;
    const onResult = (r: ExecuteResult) => {
      setResult(r);
      setError(null);
    };
    socket.on("run:result", onResult);
    return () => {
      socket.off("run:result", onResult);
    };
  }, [socket]);

  async function onRun() {
    setRunning(true);
    setError(null);
    try {
      const r = await runCode(roomId, getCode(), accessToken);
      setResult(r);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not run code");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={onRun} disabled={running}>
        {running ? "Running…" : "Run"}
      </button>
      {error && <p className="error-text">{error}</p>}
      {result && (
        <pre
          style={{
            marginTop: "0.75rem",
            padding: "0.5rem",
            background: "rgba(128,128,128,0.1)",
            borderRadius: 6,
            whiteSpace: "pre-wrap",
            maxHeight: 200,
            overflowY: "auto",
          }}
        >
          {result.stdout}
          {result.stderr && <span className="error-text">{result.stderr}</span>}
          {result.timedOut && "\n(execution timed out)"}
        </pre>
      )}
    </div>
  );
}
