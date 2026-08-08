import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from "@codey-x/shared-types";
import { useAuth } from "../features/auth/AuthContext";
import { createSession } from "../features/rooms/api";

export default function CreateSessionPage() {
  const { user, accessToken } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<SupportedLanguage>("python");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) navigate("/login");
  }, [user, navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setError(null);
    setSubmitting(true);
    try {
      const room = await createSession(title, language, accessToken);
      navigate(`/room/${room.joinCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create session");
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) return null;

  return (
    <div className="page">
      <h1>Create a classroom session</h1>
      <form onSubmit={onSubmit}>
        <label>
          Session title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Intro to Python" />
        </label>
        <label>
          Language
          <select value={language} onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}>
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="error-text">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? "Creating…" : "Create session"}
        </button>
      </form>
    </div>
  );
}
