import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../features/auth/AuthContext";
import { getSessionByCode } from "../features/rooms/api";

export default function JoinPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const params = useParams<{ joinCode?: string }>();
  const [joinCode, setJoinCode] = useState(params.joinCode ?? "");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const code = joinCode.trim().toUpperCase();
      await getSessionByCode(code); // validates the room exists before navigating
      const search = !user && displayName ? `?name=${encodeURIComponent(displayName)}` : "";
      navigate(`/room/${code}${search}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not find that session");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <h1>Join a session</h1>
      <form onSubmit={onSubmit}>
        <label>
          Join code
          <input
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            required
            placeholder="47YE9G"
            style={{ textTransform: "uppercase" }}
          />
        </label>
        {!user && (
          <label>
            Your name
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
          </label>
        )}
        {error && <p className="error-text">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? "Joining…" : "Join session"}
        </button>
      </form>
    </div>
  );
}
