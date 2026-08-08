import { useParams, useSearchParams } from "react-router-dom";
import { RoomSessionProvider, useRoomSession } from "../features/rooms/RoomSessionContext";
import CodeEditor from "../features/editor/CodeEditor";

function ClassroomShell() {
  const { session, error, loading } = useRoomSession();

  if (loading) return <p className="page">Joining session…</p>;
  if (error) return <p className="page error-text">{error}</p>;
  if (!session) return null;

  const { room, currentUser } = session;

  return (
    <div>
      <nav className="topbar">
        <span>
          <strong>{room.title}</strong> <span className="muted">({room.language})</span>
        </span>
        <span className="muted">
          {currentUser.displayName} · {currentUser.role.toLowerCase()} · code {room.joinCode}
        </span>
      </nav>
      <div className="classroom-grid">
        <section className="panel">
          <h2>Editor</h2>
          <CodeEditor roomId={room.id} collabToken={session.tokens.collabToken} language={room.language} />
        </section>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <section className="panel">
            <h2>Video</h2>
            <p className="muted">Video, audio, and screen share land here.</p>
          </section>
          <section className="panel">
            <h2>Chat &amp; Q&amp;A</h2>
            <p className="muted">Chat and hand-raise/question queue land here.</p>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function ClassroomPage() {
  const { joinCode } = useParams<{ joinCode: string }>();
  const [searchParams] = useSearchParams();
  const guestDisplayName = searchParams.get("name") ?? undefined;

  if (!joinCode) return null;

  return (
    <RoomSessionProvider joinCode={joinCode} guestDisplayName={guestDisplayName}>
      <ClassroomShell />
    </RoomSessionProvider>
  );
}
