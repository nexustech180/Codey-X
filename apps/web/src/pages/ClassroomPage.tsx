import { useRef } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import type { editor as monacoEditor } from "monaco-editor";
import { RoomSessionProvider, useRoomSession } from "../features/rooms/RoomSessionContext";
import { RealtimeSocketProvider } from "../features/realtime/RealtimeSocketContext";
import CodeEditor from "../features/editor/CodeEditor";
import RunPanel from "../features/editor/RunPanel";
import VideoPanel from "../features/video/VideoPanel";
import ChatPanel from "../features/chat/ChatPanel";

function ClassroomShell() {
  const { session, error, loading } = useRoomSession();
  const editorRef = useRef<monacoEditor.IStandaloneCodeEditor | null>(null);

  if (loading) return <p className="page">Joining session…</p>;
  if (error) return <p className="page error-text">{error}</p>;
  if (!session) return null;

  const { room, currentUser, tokens } = session;

  return (
    <RealtimeSocketProvider realtimeToken={tokens.realtimeToken}>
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
            <CodeEditor
              roomId={room.id}
              collabToken={tokens.collabToken}
              language={room.language}
              onEditorReady={(editor) => {
                editorRef.current = editor;
              }}
            />
            <RunPanel roomId={room.id} accessToken={tokens.accessToken} getCode={() => editorRef.current?.getValue() ?? ""} />
          </section>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <section className="panel">
              <h2>Video</h2>
              <VideoPanel liveKit={tokens.liveKit} role={currentUser.role} />
            </section>
            <section className="panel">
              <h2>Chat &amp; Q&amp;A</h2>
              <ChatPanel roomId={room.id} accessToken={tokens.accessToken} currentUser={currentUser} />
            </section>
          </div>
        </div>
      </div>
    </RealtimeSocketProvider>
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
