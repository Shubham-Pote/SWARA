# Deploying SWARA

## API

Set `MONGODB_URI` and a strong, unique `JWT_SECRET` in the service environment. Configure `GEMINI_API_KEY` for generated content and conversations, plus the optional ElevenLabs variables for voice. See the [backend environment template](../backend/.env.example) for the full list.

### Render

The root [Render Blueprint](../render.yaml) defines a Node web service named `swara-api`. Once that file is on the branch Render will use, choose **New → Blueprint** in the Render Dashboard and connect this repository. Supply `MONGODB_URI` and `GEMINI_API_KEY` when prompted. The Blueprint generates `JWT_SECRET` on creation. When migrating an existing deployment, set its current JWT secret if existing sessions should remain valid. [Render Blueprint reference](https://render.com/docs/blueprint-spec)

For an existing or manually configured Render web service, use these settings.

| Setting | Value |
| --- | --- |
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/ready` |
| Environment | `NODE_ENV=production`, `NODE_VERSION=22.23.5`, and the API variables above |

Render provides `PORT`. The server binds to `0.0.0.0`. Use the service’s outbound IP ranges in the MongoDB Atlas access list and include the intended database name in `MONGODB_URI`. If the browser calls the API directly, set `CORS_ORIGIN` to the exact frontend origin. For the Bun proxy, set the Client’s `SWARA_API_ORIGIN` to the Render HTTPS origin without an `/api` suffix. [Render web services](https://render.com/docs/web-services) · [Render outbound IP addresses](https://render.com/docs/outbound-ip-addresses)

The Blueprint uses Render’s Free plan, which sleeps when idle. A cold request can delay sign-in and the first conversation. Use an always-on plan for a public app that needs a predictable first response. [Render Free service behavior](https://render.com/docs/free)

### Other hosts

- **Node server** Run `npm ci --include=dev` and `npm run build` in `backend/`, then run `npm start`. The server listens on `PORT` (5000 by default). Production startup requires explicit database and JWT settings.
- **Vercel** The repository includes [an API configuration](../backend/vercel.json) with `backend/` as the project root. Its [entry point](../backend/api/index.ts) exports the same Express app used by the Node server.

Use `GET /ready` to verify MongoDB connectivity. It returns `200` after a successful ping or `503` when the database is unavailable. `GET /health` reports process health and the current connection state for diagnostics. [Render health checks](https://render.com/docs/health-checks)

## Client

### Render web service

Create a separate **Web Service** linked to `main`. The Client serves the built app, handles deep links, and proxies API requests to the existing backend, so the browser uses one origin.

| Setting | Value |
| --- | --- |
| Name | `swara-client` |
| Runtime | Node ([Render includes Bun](https://render.com/docs/bun-version)) |
| Root Directory | `Client` |
| Build Command | `bun install --frozen-lockfile && bun run build` |
| Start Command | `bun run start` |
| Health Check Path | `/healthz` |
| Environment | `BUN_VERSION=1.3.14`, `SWARA_API_ORIGIN=https://swara-api-72mu.onrender.com` |

Leave `PORT` unset so the Client uses Render's port. Set `SWARA_API_ORIGIN` without `/api`. The API remains a separate Render service. After deploying the Client, open its `/sign-in` page and verify that a request to `/api/auth/profile` without a token returns a JSON `401`.

### Other hosts

- **Bun server** Run `bun install --frozen-lockfile`, `bun run build`, and `bun run start` in `Client/`. Set `SWARA_API_ORIGIN` to the API origin, without an `/api` suffix. Requests from the browser stay on the Client origin and the Bun server proxies the app’s API calls.
- **Static hosting** Run `bun install --frozen-lockfile` and `bun run build` in `Client/` and publish `Client/dist/`. Route same-origin `/api/*` to the API, or set `BUN_PUBLIC_API_BASE` to the public API URL ending in `/api` before building. For a separate API origin, add the exact Client origin to the backend’s `CORS_ORIGIN` list. Enable an SPA fallback to `index.html` for Client routes such as `/reading/<articleId>`. Give API and static asset routes precedence over that fallback.

Use HTTPS. Keep provider credentials out of all public Client variables. The checkout contains deployment configuration, and a deployment still needs its own environment and smoke checks.

## Smoke checks

Sign in, switch practice language, reload a reading link, and save and reopen a test note. Send a short Companion prompt and confirm the text arrives incrementally. If enabling speech, repeat with voice on. Proxies must pass through server-sent events and allow long enough requests for model and audio streaming. The default hourly Companion rate limit uses memory within each API instance.
