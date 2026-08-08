import { useEffect, useState, type FormEvent } from "react";
import type { ChatMessageDTO, PresenceDTO, QuestionDTO, Role } from "@codey-x/shared-types";
import { useRealtimeSocket } from "../realtime/RealtimeSocketContext";
import {
  askQuestion,
  getChatHistory,
  getQuestions,
  resolveQuestion,
  sendChatMessage,
  upvoteQuestion,
} from "./api";

interface Props {
  roomId: string;
  accessToken: string;
  currentUser: { id: string; role: Role };
}

export default function ChatPanel({ roomId, accessToken, currentUser }: Props) {
  const socket = useRealtimeSocket();
  const [messages, setMessages] = useState<ChatMessageDTO[]>([]);
  const [questions, setQuestions] = useState<QuestionDTO[]>([]);
  const [presence, setPresence] = useState<PresenceDTO[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [questionInput, setQuestionInput] = useState("");

  useEffect(() => {
    getChatHistory(roomId, accessToken).then(setMessages).catch(() => {});
    getQuestions(roomId, accessToken).then(setQuestions).catch(() => {});
  }, [roomId, accessToken]);

  useEffect(() => {
    if (!socket) return;
    const onMessage = (m: ChatMessageDTO) => setMessages((prev) => [...prev, m]);
    const onNewQuestion = (q: QuestionDTO) => setQuestions((prev) => [...prev, q]);
    const onUpdatedQuestion = (q: QuestionDTO) =>
      setQuestions((prev) => prev.map((existing) => (existing.id === q.id ? q : existing)));
    const onPresence = (p: PresenceDTO[]) => setPresence(p);

    socket.on("chat:message", onMessage);
    socket.on("question:new", onNewQuestion);
    socket.on("question:updated", onUpdatedQuestion);
    socket.on("presence:update", onPresence);
    return () => {
      socket.off("chat:message", onMessage);
      socket.off("question:new", onNewQuestion);
      socket.off("question:updated", onUpdatedQuestion);
      socket.off("presence:update", onPresence);
    };
  }, [socket]);

  const myHandRaised = presence.find((p) => p.userId === currentUser.id)?.handRaised ?? false;
  const raisedHands = presence.filter((p) => p.handRaised);

  async function onSendChat(e: FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const body = chatInput;
    setChatInput("");
    await sendChatMessage(roomId, body, accessToken).catch(() => setChatInput(body));
  }

  async function onAskQuestion(e: FormEvent) {
    e.preventDefault();
    if (!questionInput.trim()) return;
    const body = questionInput;
    setQuestionInput("");
    await askQuestion(roomId, body, accessToken).catch(() => setQuestionInput(body));
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <button type="button" onClick={() => socket?.emit(myHandRaised ? "hand:lower" : "hand:raise")}>
          {myHandRaised ? "Lower hand" : "Raise hand"}
        </button>
        {raisedHands.length > 0 && (
          <p className="muted">Hands raised: {raisedHands.map((p) => p.displayName).join(", ")}</p>
        )}
      </div>

      <div>
        <h3 style={{ marginBottom: "0.5rem" }}>Chat</h3>
        <div style={{ maxHeight: 180, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.25rem" }}>
          {messages.map((m) => (
            <div key={m.id}>
              <strong>{m.authorName}:</strong> {m.body}
            </div>
          ))}
        </div>
        <form onSubmit={onSendChat} style={{ flexDirection: "row", marginTop: "0.5rem" }}>
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Say something…"
            style={{ flex: 1 }}
          />
          <button type="submit">Send</button>
        </form>
      </div>

      <div>
        <h3 style={{ marginBottom: "0.5rem" }}>Questions</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          {questions.map((q) => (
            <div key={q.id} className={q.status === "RESOLVED" ? "muted" : undefined}>
              <span>
                {q.body} — <em>{q.authorName}</em> ({q.upvotes} upvotes)
                {q.status === "RESOLVED" && " ✓ resolved"}
              </span>
              {q.status === "OPEN" && (
                <>
                  {" "}
                  <button type="button" onClick={() => upvoteQuestion(roomId, q.id, accessToken)}>
                    Upvote
                  </button>
                  {currentUser.role === "INSTRUCTOR" && (
                    <button type="button" onClick={() => resolveQuestion(roomId, q.id, accessToken)}>
                      Resolve
                    </button>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={onAskQuestion} style={{ flexDirection: "row", marginTop: "0.5rem" }}>
          <input
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder="Ask a question…"
            style={{ flex: 1 }}
          />
          <button type="submit">Ask</button>
        </form>
      </div>
    </div>
  );
}
