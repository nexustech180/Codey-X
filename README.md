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
- Voice masking is a generic client-side pitch-shift effect for
  anonymity/fun — it does not attempt to mimic any specific person's voice.
  The instructor's "Enable mic" button (not the video control bar's mic
  toggle, which is mic-less by design) captures the microphone directly so
  the app can route it through an AudioWorklet pitch shifter before
  publishing; switching presets swaps the published track in place via
  `replaceTrack`, so it never triggers a reconnect.
