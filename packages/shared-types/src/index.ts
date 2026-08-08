export type Role = "INSTRUCTOR" | "STUDENT";

export type RoomStatus = "ACTIVE" | "ENDED";

export interface RoomSummary {
  id: string;
  title: string;
  joinCode: string;
  language: SupportedLanguage;
  status: RoomStatus;
  instructorId: string;
}

export const SUPPORTED_LANGUAGES = [
  "javascript",
  "typescript",
  "python",
  "java",
  "c",
  "cpp",
  "go",
  "rust",
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export interface SessionTokens {
  accessToken: string;
  collabToken: string;
  realtimeToken: string;
  liveKit: {
    url: string;
    token: string;
  } | null;
}

export interface ExecuteRequest {
  roomId: string;
  code: string;
  stdin?: string;
}

export interface ExecuteResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
  language: SupportedLanguage;
  ranAt: string;
}

export interface ChatMessageDTO {
  id: string;
  roomId: string;
  authorId: string;
  authorName: string;
  role: Role;
  body: string;
  createdAt: string;
}

export type QuestionStatus = "OPEN" | "RESOLVED";

export interface QuestionDTO {
  id: string;
  roomId: string;
  authorId: string;
  authorName: string;
  body: string;
  status: QuestionStatus;
  upvotes: number;
  createdAt: string;
}

export interface PresenceDTO {
  userId: string;
  displayName: string;
  role: Role;
  handRaised: boolean;
}

/** Socket.IO event contracts for the realtime-gateway "room" namespace. */
export interface ClientToServerEvents {
  "chat:send": (body: string) => void;
  "question:ask": (body: string) => void;
  "question:upvote": (questionId: string) => void;
  "question:resolve": (questionId: string) => void;
  "hand:raise": () => void;
  "hand:lower": () => void;
  "run:trigger": (payload: ExecuteRequest) => void;
}

export interface ServerToClientEvents {
  "chat:message": (message: ChatMessageDTO) => void;
  "question:new": (question: QuestionDTO) => void;
  "question:updated": (question: QuestionDTO) => void;
  "presence:update": (presence: PresenceDTO[]) => void;
  "run:result": (result: ExecuteResult) => void;
  "run:error": (message: string) => void;
}
