import type { RoomSummary, SessionTokens, SupportedLanguage } from "@codey-x/shared-types";
import { api } from "../../lib/api";

export interface RoomWithInstructor extends RoomSummary {
  instructorName: string;
}

export function createSession(title: string, language: SupportedLanguage, accessToken: string) {
  return api.post<RoomSummary>("/sessions", { title, language }, accessToken);
}

export function getSessionByCode(joinCode: string) {
  return api.get<RoomWithInstructor>(`/sessions/${joinCode}`);
}

export interface JoinResponse {
  room: RoomSummary;
  tokens: SessionTokens;
}

export function joinSession(joinCode: string, displayName: string | undefined, accessToken: string | undefined) {
  return api.post<JoinResponse>(`/sessions/${joinCode}/join`, displayName ? { displayName } : {}, accessToken);
}
