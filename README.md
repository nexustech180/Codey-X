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

All four services plus a managed Postgres database deploy from a single
**Render** blueprint (`render.yaml` at the repo root) — no other platform
involved. Render runs each service as the same kind of persistent Node
process it already is locally (unlike Vercel's serverless functions, which
can't hold the long-lived WebSocket connections `apps/collab-server` and
`apps/realtime-gateway` need, or Cloudflare Workers, which don't run a
standard Node.js/Prisma/raw-Postgres stack without a real rewrite).

`CORS_ORIGIN`, `REALTIME_GATEWAY_URL`, and the `VITE_*` service URLs are
hardcoded in `render.yaml` to each service's predictable
`codey-x-*.onrender.com` hostname, so there's no post-deploy "note the URL
and go back and fill it in" step. That assumes those names aren't already
taken by another Render account (a global namespace) — if Render renames
one on you, update its `name:` in `render.yaml` and every hardcoded URL
that references it to match, then redeploy.

1. **Render:** New → Blueprint, connect this repo. Render reads
   `render.yaml` and shows a plan: four services (`codey-x-web`,
   `codey-x-api`, `codey-x-collab-server`, `codey-x-realtime-gateway`) plus
   a Postgres database (`codey-x-db`).
2. Generate two secrets: `openssl rand -hex 32` twice. During "Apply", paste
   the **same** `JWT_SECRET` value into all three services that ask for it,
   and the **same** `INTERNAL_SECRET` value into both services that ask for
   it — a mismatch anywhere produces confusing 401s that look like
   connectivity bugs, not secret-mismatch bugs. Everything else
   (`DATABASE_URL`, `CORS_ORIGIN`, `REALTIME_GATEWAY_URL`, the non-LiveKit
   `VITE_*` vars) is already wired up in the blueprint — no manual entry
   needed. Optionally fill in `LIVEKIT_URL`/`LIVEKIT_API_KEY`/
   `LIVEKIT_API_SECRET` and `VITE_LIVEKIT_URL` for video/audio/screen share;
   leave them blank to skip for now (degrades gracefully, see below).
3. Apply, and wait for all five resources to provision/build.
4. Run the migration once, either from a Render Shell on the `codey-x-api`
   service, or locally against the database's external connection string
   (from its dashboard page):
   ```bash
   DATABASE_URL="<connection-string>" pnpm --filter @codey-x/api exec prisma migrate deploy
   ```
5. Smoke test against `https://codey-x-web.onrender.com` using the same
   steps as the local [manual smoke test](#manual-smoke-test) above.

`codey-x-collab-server` and `codey-x-realtime-gateway` must stay
single-instance — both hold in-memory state (Yjs documents, and the
presence Map in `apps/realtime-gateway/src/namespaces/room.ts`) that
wouldn't be shared across replicas.

Everything runs on Render's **free** plan by default (no card required).
Trade-offs that come with that: the three Node services spin down after 15
min idle and take ~30-50s to wake on the next request — noticeable if it
happens mid-class, especially for `codey-x-collab-server`/
`codey-x-realtime-gateway`'s WebSocket connections — and `codey-x-db` (free
Postgres) auto-deletes after 90 days, so back up anything you care about
before then. Bump any/all of these to Render's `starter` plan in
`render.yaml` (and add a payment method) if the cold starts or the 90-day
expiry become a problem — nothing else in the file needs to change.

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
  store — correct as long as `apps/api` stays single-instance (see the
  single-instance note in Deployment above); scaling it to multiple
  instances would need a shared store (e.g. Redis) for the limiter to work
  correctly.
- Voice masking is a generic client-side pitch-shift effect for
  anonymity/fun — it does not attempt to mimic any specific person's voice.
  The instructor's "Enable mic" button (not the video control bar's mic
  toggle, which is mic-less by design) captures the microphone directly so
  the app can route it through an AudioWorklet pitch shifter before
  publishing; switching presets swaps the published track in place via
  `replaceTrack`, so it never triggers a reconnect.
