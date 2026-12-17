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
# Edit apps/api/.env and set MONGODB_URI to your local or hosted MongoDB URI.
npm.cmd install
npm.cmd run dev
```

Open the Vite URL printed in the terminal. API health endpoint: `http://localhost:4000/api/health`. The API validates `PORT`, `MONGODB_URI`, and `WEB_ORIGIN` at startup and reports missing/invalid settings without printing secret values.

Firebase and Pusher are optional in this starter. Add their credentials only to the local ignored `.env`; never commit secrets.

## Assignment progression

1. Homework 1: evidence reels, telemetry/filtering, and idempotent endorse endpoint.
2. Homework 2: read-only WebMCP tools and consent-gated appeal draft tool.
3. Homework 3: Firebase auth, scoped chat rooms, realtime updates, responsive polish, and deployment.

The exact submission boundaries and contract details still need to be checked against Part 2 slides 30–32 and the instructor's repository requirements.
