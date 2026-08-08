/** Decodes a JWT payload for display purposes only — never trust this for authorization. */
export function decodeJwtPayload<T>(token: string): T {
  const [, payload] = token.split(".");
  const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(json) as T;
}
