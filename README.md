# Community Appeal Hub

Starter workspace for the three S3T Lab 5 assignments. The screenshots show a shared product domain, but do not explicitly require one repository. This scaffold keeps the web app, API, and shared contracts together so the work can evolve in one place; it can be split later if the course requires separate repositories.

## Workspace

- `apps/web`: React + TypeScript client (reels, telemetry HUD, WebMCP, rooms).
- `apps/api`: Express 5 + TypeScript API (MongoDB/Mongoose, Firebase token guard, realtime boundary).
- `packages/contracts`: shared Zod input schemas and TypeScript types.
- `docs/`: assignment map, architecture notes, and later code contracts.

## Getting started

Install Node.js 20+ and have a MongoDB URI ready (local MongoDB or hosted). In PowerShell:

```powershell
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
# Fill Firebase and Pusher settings in the matching ignored .env files.
# For Change Streams, use MongoDB Atlas or a local replica set.
npm.cmd install
npm.cmd run dev
```

Open the Vite URL printed in the terminal. API health endpoint: `http://localhost:4000/api/health`. The API validates `PORT`, `MONGODB_URI`, and `WEB_ORIGIN` at startup and reports missing/invalid settings without printing secret values.

Firebase and Pusher credentials stay in the ignored `.env` files; never commit secrets. The web `.env` contains only Firebase client settings and Pusher's public key/cluster. The API `.env` contains Admin and Pusher secrets.

## Deploy

`render.yaml` describes a single Render web service that builds the React client and serves it from the Express API. Create the service from this repository, then enter the listed MongoDB, Firebase, and Pusher environment values in Render. MongoDB must be a replica set for Change Streams. Firebase Authentication must have Google enabled and the deployed domain allowlisted. Pusher must use the same app/key/cluster on both sides. The health check does not establish that those external services are configured; use `docs/task-decompose.md` and `AI_FAILURE_AUDIT.md` for the live acceptance record.

## Assignment progression

1. Homework 1: evidence reels, telemetry/filtering, and idempotent endorse endpoint.
2. Homework 2: read-only WebMCP tools and consent-gated appeal draft tool.
3. Homework 3: Firebase auth, scoped chat rooms, realtime updates, responsive polish, and deployment.

The exact submission boundaries and contract details still need to be checked against Part 2 slides 30–32 and the instructor's repository requirements.
