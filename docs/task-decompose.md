# Task decomposition and repo decision

## Repository decision

Use **one Git repository and one evolving product codebase**, with three named homework milestones. The screenshots connect the product and capabilities: Homework 2 tools read the evidence telemetry and ban timeline introduced in Homework 1, and its appeal draft plus Homework 3's Community Appeal Hub continue the same workflow.

Keep each homework independently reviewable through milestone tags/releases and its own demo/checklist. Do not split into separate apps or duplicate APIs unless the instructor's submission rules explicitly require separate repositories. The screenshots ask for repo/demo deliverables but do not state that each homework must have a different repo.

## Workstreams

### W0 — Confirm contracts and project conventions

- [ ] Obtain Part 2 slides 30–32 and transcribe required routes, data shapes, tool schemas, and grading checks.
- [ ] Confirm instructor rules for repository history, demo URLs, and whether later submissions may build on earlier work.
- [ ] Confirm verified evidence clip and telemetry sources.
- [x] Identify and document the official ban timeline source in `docs/case-timeline.md`.
- [ ] Confirm Firebase project setup and deployment target.
- [ ] Record API contracts in `docs/contracts.md` before implementing consumers.

**Dependency:** blocks final schema/tool shapes; does not block visual shell or repo setup.

### W1 — Shared foundation

- [x] Configure environment validation and local development instructions.
- [x] Establish MongoDB connection and shared error/response format.
- [ ] Define Reel, AppealSignature, and later RoomMessage domain types after contract review.
- [ ] Establish API versioning, input validation, and logging conventions.
- [ ] Add seed/demo data that is clearly labeled and does not imply fabricated official evidence.

**Dependency:** W0 contracts for final fields. W1 is reused by all three milestones.

### H1 — Evidence reels and telemetry

- [x] Create Reel schema and evidence/telemetry API contract.
- [x] Create AppealSignature with compound unique index `{ reelId, voterHash }`.
- [x] Implement `PATCH /api/v2/reels/:id/endorse` with atomic `$inc`; map duplicate-key `E11000` to HTTP 409.
- [x] Build 100dvh vertical scroll-snap feed and active-video selection with IntersectionObserver.
- [x] Guard rejected `video.play()` promises and clean up observers/listeners.
- [x] Add CSS keyframe telemetry HUD for FPS, vertical recoil, and sync offset.
- [x] Add derived player-tag/tournament-stage filters with AbortController; avoid mutating source evidence.
- [x] Add semantic buttons, `aria-pressed`, stable React keys, keyboard support, and responsive states.
- [x] Embed a 30-second public Himass POV sample from PGS 7, labeled as demo footage from a different event.
- [x] Record the H1 implementation contract in `docs/contracts.md`.
- [x] Capture the H1 demo with an actual case evidence segment and verified telemetry values.

**Milestone gate:** feed, filters, telemetry display, and idempotent endorsement contract are demonstrable.

### H2 — WebMCP evidence and chat copilot

**Major parts:**

1. Read-only evidence tools: telemetry lookup and ban-timeline comparison.
2. Appeal drafting: strict Zod input/output validation, untrusted-text boundaries, and explicit user consent before any write.
3. WebMCP lifecycle and delivery: browser API feature detection, cleanup, crawler policy, and a dual-interface demo/audit.

- [x] Define and implement `queryEvidenceTelemetry` as read-only.
- [x] Define and implement `compareBanTimeline` as read-only against the confirmed official timeline/evidence contract; report that source notices provide date precision only.
- [x] Define `draftCommunityAppeal` input/output schema with strict Zod validation; sanitize untrusted text.
- [x] Require `client.requestUserInteraction()` where available, with explicit browser confirmation fallback, before saving draft state.
- [x] Feature-detect current `document.modelContext` and legacy `navigator.modelContext`; register tools in lifecycle and clean up on unmount.
- [x] Add `/public/llms.txt` and `robots.txt` crawler policy from the class contract.
- [x] Add prompt-injection boundaries and in-memory audit records for attempted writes.
- [x] Close dual-interface demo and contract deliverable (project owner accepted the current checkpoint).

**Dependency:** H1 telemetry, timeline, and appeal API contracts. Keep tools as adapters over the shared API.

**Milestone gate:** two read-only tools return validated evidence; the write tool validates input and waits for explicit user consent.

### H3 — Authenticated realtime appeal hub

**Major parts:**

1. Firebase authentication: Google sign-in in the web app, Bearer ID-token verification in Express, and credential-free environment setup.
2. Room messaging and realtime: shared `RoomMessage` contract/model, room-scoped APIs and MongoDB Change Streams, then Pusher delivery.
3. Human chat experience and release: isolated Community Appeal/Tactical rooms, responsive accessible drawer, single-WebSocket lifecycle, deploy, and failure audit.

- [x] Add Firebase client sign-in and API token verification middleware; invalid/missing token returns 401.
- [x] Implement the Community Appeal Hub and tactical room with explicit room scoping.
- [x] Persist messages and scope MongoDB Change Streams to relevant room events.
- [x] Build a leak-free Pusher subscription hook; reuse one module-level WebSocket across room messages.
- [x] Implement responsive drawer/container-query behavior and accessible expanded state.
- [ ] Meet touch target and contrast criteria; document Lighthouse accessibility result.
- [x] Add environment example and confirm `.env` is ignored; never commit credentials.
- [ ] Deploy, record live URL/repo, and complete `AI_FAILURE_AUDIT.md` with observed failures. Live evidence is pending; do not mark complete before running it.

**Dependency:** shared API/data foundation. Reuse H1/H2 appeal and evidence concepts; chat is an added capability.

**Milestone gate:** deployed authenticated app with two isolated rooms, realtime updates, accessibility evidence, and failure audit.

### H3 free-tier deployment setup

- [x] Select the Render Free service plan in `render.yaml`.
- [x] Create the Firebase Spark project and web app; configure the local client settings in ignored `apps/web/.env`.
- [x] Create the MongoDB Atlas Free cluster; keep its URI in ignored `apps/api/.env`.
- [x] Create the Pusher Channels Sandbox app (free tier).
- [ ] Enable Google Sign-In after choosing the support contact email shown to users.
- [ ] Allow Render to connect to Atlas; Render Free has no fixed outbound IP, so this requires a broad Atlas IP allowlist.
- [ ] Create a Firebase Admin service-account key and store it as a Render secret.
- [ ] Create the Render service and complete live verification without selecting paid resources.

## Suggested order

1. Finish W0 contracts and agree the data/API shapes.
2. Complete W1 foundation and H1 as the first reviewable milestone.
3. Build H2 tools against the H1 API; avoid a second implementation of telemetry or appeals.
4. Add H3 auth and rooms, then deploy and produce the final audit.

## Decisions still open

- Exact WebMCP registration API and tool schemas from the referenced slides.
- Exact source and format for official ban logs and evidence clips.
- Whether chat message persistence/realtime uses the same MongoDB deployment and Pusher topology.
- Deployment provider, Firebase project configuration, and who supplies credentials.
- Any instructor instruction that overrides the single-repository recommendation.
