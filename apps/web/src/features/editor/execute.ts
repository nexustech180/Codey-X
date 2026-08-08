import type { ExecuteResult } from "@codey-x/shared-types";
import { api } from "../../lib/api";

export function runCode(roomId: string, code: string, accessToken: string) {
  return api.post<ExecuteResult>("/execute", { roomId, code }, accessToken);
}
