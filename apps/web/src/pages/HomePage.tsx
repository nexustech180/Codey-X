import { Link } from "react-router-dom";
import { useAuth } from "../features/auth/AuthContext";

export default function HomePage() {
  const { user, logout } = useAuth();

  return (
    <div className="page">
      <h1>Codey-X</h1>
      <p className="muted">Live coding classroom — code together, run it, talk it through.</p>

      {user ? (
        <>
          <p>
            Signed in as <strong>{user.displayName}</strong>.{" "}
            <button type="button" onClick={logout}>
              Sign out
            </button>
          </p>
          <p>
            <Link to="/create">Create a classroom session →</Link>
          </p>
        </>
      ) : (
        <p>
          <Link to="/login">Sign in</Link> or <Link to="/register">create an instructor account</Link> to start a
          session.
        </p>
      )}

      <p>
        <Link to="/join">Join a session with a code →</Link>
      </p>
    </div>
  );
}
