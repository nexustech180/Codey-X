import type { ChatMessageDTO, QuestionDTO } from "@codey-x/shared-types";
import { api } from "../../lib/api";

export function getChatHistory(roomId: string, accessToken: string) {
  return api.get<ChatMessageDTO[]>(`/rooms/${roomId}/chat`, accessToken);
}

export function sendChatMessage(roomId: string, body: string, accessToken: string) {
  return api.post<ChatMessageDTO>(`/rooms/${roomId}/chat`, { body }, accessToken);
}

export function getQuestions(roomId: string, accessToken: string) {
  return api.get<QuestionDTO[]>(`/rooms/${roomId}/questions`, accessToken);
}

export function askQuestion(roomId: string, body: string, accessToken: string) {
  return api.post<QuestionDTO>(`/rooms/${roomId}/questions`, { body }, accessToken);
}

export function upvoteQuestion(roomId: string, questionId: string, accessToken: string) {
  return api.post<QuestionDTO>(`/rooms/${roomId}/questions/${questionId}/upvote`, undefined, accessToken);
}

export function resolveQuestion(roomId: string, questionId: string, accessToken: string) {
  return api.post<QuestionDTO>(`/rooms/${roomId}/questions/${questionId}/resolve`, undefined, accessToken);
}
