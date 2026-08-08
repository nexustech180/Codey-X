# Codey-X — Live Coding Classroom

A virtual classroom: instructor and students collaboratively edit code in real
time, run it and see shared output, see/hear each other over live
video/audio, share screens, chat, ask/upvote questions, and optionally mask
their voice before it's broadcast.

## Architecture

| Service | Purpose |
|---|---|
| `apps/web` | React + Vite SPA — editor, video grid, chat/Q&A, voice-mask toggle |
| `apps/api` | REST control plane — auth, rooms, token minting, code execution proxy |
| `apps/collab-server` | Hocuspocus (Yjs) WebSocket server — collaborative editor sync |
| `apps/realtime-gateway` | Socket.IO server — chat, hand-raise/Q&A, presence, run-result broadcast |
| `packages/shared-types` | Shared TypeScript types / socket event contracts |

External hosted services (no local infra needed):

- **LiveKit Cloud** — video/audio/screen-share SFU. Free dev tier at https://cloud.livekit.io
- **Piston public API** — sandboxed multi-language code execution at https://emkc.org/api/v2/piston (free, rate-limited; swappable for a self-hosted instance later by changing `PISTON_API_URL`)

Only PostgreSQL runs locally via Docker.

## Prerequisites

- Node.js >= 20
- pnpm (`corepack enable` or `npm i -g pnpm`)
- Docker (for Postgres)
- A free [LiveKit Cloud](https://cloud.livekit.io) project (API key + secret) if you want to test video/audio/screen share

## Setup

```bash
cp .env.example .env
# edit .env: set LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET / VITE_LIVEKIT_URL
# from your LiveKit Cloud project settings. Everything else works out of the box.

docker compose -f infra/docker-compose.yml up -d

pnpm install
pnpm --filter api db:migrate

pnpm dev
```

This starts `web`, `api`, `collab-server`, and `realtime-gateway` concurrently
with hot reload (via Turborepo). Open the web app URL printed by Vite
(typically http://localhost:5173).

## Manual smoke test

Open two browser tabs/windows (one as instructor, one as a joined student)
against the same room:

1. **Editor** — type in one tab, confirm it appears live in the other.
2. **Run** — click Run, confirm stdout/stderr appears in both tabs.
3. **Video** — instructor enables camera/mic/screen share, confirm the
   student tab renders the tracks (requires LiveKit env vars to be set).
4. **Chat/Q&A** — send a chat message and raise a hand from the student tab,
   confirm both appear for the instructor and vice versa.
5. **Voice mask** — toggle the voice mask on, confirm the other tab hears a
   pitch-shifted voice; toggle off and confirm audio reverts without a
   reconnect.

## Deployment

`apps/web` and `apps/api` deploy to **Vercel**; `apps/collab-server` and
`apps/realtime-gateway` deploy to **Render** — Vercel's serverless functions
can't hold the persistent WebSocket connections those two services need
(Hocuspocus's Yjs docs and the presence Map in
`apps/realtime-gateway/src/namespaces/room.ts` are both in-memory, single-
instance state). All the config for this is already in the repo
(`apps/web/vercel.json`, `apps/api/vercel.json`, `render.yaml`) — the steps
below are what's left to do in each platform's dashboard.

**Prerequisites:** a [Neon](https://neon.tech) (or other serverless-friendly)
Postgres project, and two random secrets (`openssl rand -hex 32`) for
`JWT_SECRET` and `INTERNAL_SECRET` — the same two values get pasted into
every service below; a mismatch anywhere produces confusing 401s that look
like connectivity bugs rather than config bugs.

1. Run the migration once against Neon's **direct** (non-pooled) connection
   string:
   ```bash
   DATABASE_URL="<neon-direct-connection-string>" pnpm --filter @codey-x/api exec prisma migrate deploy
   ```
2. **Render:** New → Blueprint, connect this repo (picks up `render.yaml`).
   Fill in `JWT_SECRET`, `INTERNAL_SECRET`, and `CORS_ORIGIN` (leave
   `CORS_ORIGIN` blank until step 4) for both services. Note the two
   `*.onrender.com` URLs once live. Both services must stay single-instance
   — do not enable autoscaling without also adding shared state (e.g. a
   Redis Socket.IO adapter) for the presence map. Pick at least the
   `starter` plan, not free — free tier spins down on idle, which is a bad
   experience for a WebSocket server mid-classroom-session.
3. **Vercel — apps/api project:** New Project, Root Directory `apps/api`.
   Env vars: `DATABASE_URL` (Neon's **pooled** connection string —
   different from the direct one used for migrations),
   `JWT_SECRET`, `INTERNAL_SECRET`, `REALTIME_GATEWAY_URL` (from step 2),
   optionally `LIVEKIT_URL`/`LIVEKIT_API_KEY`/`LIVEKIT_API_SECRET` and
   `PISTON_API_URL`. Deploy, note the resulting URL.
4. **Vercel — apps/web project:** New Project, Root Directory `apps/web`.
   Env vars (all `VITE_*`, inlined at build time — changing them later
   needs a redeploy): `VITE_API_URL` (from step 3),
   `VITE_COLLAB_SERVER_URL` (`wss://` + the collab-server Render host from
   step 2), `VITE_REALTIME_GATEWAY_URL` (`https://` + the realtime-gateway
   Render host from step 2), `VITE_LIVEKIT_URL` if using LiveKit. Deploy,
   note the resulting URL.
5. Go back and set `CORS_ORIGIN` on the apps/api Vercel project and both
   Render services to the apps/web URL from step 4; redeploy those three.
6. Smoke test against the deployed URLs using the same steps as the local
   [manual smoke test](#manual-smoke-test) below.

## Notes / known MVP limitations

- One programming language is chosen per room at creation; multi-file/
  multi-language editing is out of scope for the MVP.
- The Piston public API is free but rate-limited — not intended for heavy
  concurrent classroom use. `apps/api` proxies it with its own per-room
  rate limiting and timeouts; swap `PISTON_API_URL` to a self-hosted
  instance for production load.
- Video/audio/screen share requires a LiveKit Cloud project; without the
  env vars set, those features are disabled with a clear in-app message
  rather than failing silently.
- `/execute`'s per-room rate limiting uses `express-rate-limit`'s in-memory
  store, which doesn't share state across concurrent Vercel serverless
  invocations. Acceptable for this MVP's scale — same category of
  limitation as realtime-gateway's in-memory presence.
- Voice masking is a generic client-side pitch-shift effect for
  anonymity/fun — it does not attempt to mimic any specific person's voice.
  The instructor's "Enable mic" button (not the video control bar's mic
  toggle, which is mic-less by design) captures the microphone directly so
  the app can route it through an AudioWorklet pitch shifter before
  publishing; switching presets swaps the published track in place via
  `replaceTrack`, so it never triggers a reconnect.
