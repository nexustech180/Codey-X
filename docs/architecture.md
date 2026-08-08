# Architecture

## Services

- **apps/web** — React + TypeScript + Vite SPA. Features: `auth`, `rooms`,
  `editor` (Monaco + Yjs), `video` (LiveKit), `chat` (chat + Q&A), and
  `voice-mask` (AudioWorklet pitch shift).
- **apps/api** — Express REST control plane. Owns auth, room/session CRUD,
  join-code resolution, and is the single writer of room membership/roles.
  Mints three short-lived, scoped tokens on join: a collab-server JWT, a
  realtime-gateway auth token, and (when LiveKit env vars are configured) a
  LiveKit access token. Also proxies `/execute` to the Piston API with
  per-room rate limiting and output/time caps.
- **apps/collab-server** — Hocuspocus (Yjs-native WebSocket) server. One Yjs
  document per room (`room:{roomId}`). An auth hook validates the JWT minted
  by `apps/api` and can enforce read-only access for students if a room is
  configured that way. Documents are evicted from memory when the last
  participant disconnects.
- **apps/realtime-gateway** — Socket.IO server, single `room` namespace.
  Handles chat, hand-raise, question queue (ask/upvote/resolve), presence,
  and broadcasting `/execute` results to everyone in a room.
- **PostgreSQL** — persistence for users, rooms, chat history, and the
  question queue.

## External hosted services

- **LiveKit Cloud** — WebRTC SFU for video/audio/screen share. Chosen over
  self-hosting to avoid UDP/TURN networking constraints in constrained/dev
  container environments. `apps/api` only ever hands out short-lived,
  role-scoped tokens (instructor: publish AV + screen; student:
  subscribe-only by default).
- **Piston public API** (`emkc.org/api/v2/piston`) — sandboxed multi-language
  code execution, called only from `apps/api` (never directly from the
  browser) so rate limiting and output caps are enforced server-side. The
  Piston client is isolated in `apps/api/src/services/piston.service.ts` so
  swapping to a self-hosted Piston instance later is a one-line config
  change.

## Room / session model

1. Instructor creates a room (`POST /sessions`) → `{id, title, instructorId,
   joinCode, language, status}`.
2. Students join via link or join-code; anonymous display-name join is
   allowed for the MVP.
3. On join, `apps/api` mints the three scoped tokens described above.
4. Roles (`INSTRUCTOR` / `STUDENT`) are enforced independently in each
   service using the token's claims — `apps/api` never delegates writing
   role state elsewhere.
5. "Run" sends the current Yjs document content plus the room's configured
   language to `apps/api`, which calls Piston and broadcasts the result to
   the whole room via `realtime-gateway`.

## MVP scope decisions

- One language per room, fixed at creation.
- Voice masking is a generic, client-side pitch-shift effect (privacy/fun),
  not an attempt to reproduce a specific person's voice.
- Redis is deferred until a service needs to scale beyond one instance.
