# Current H1 API contract

## H3 Firebase authentication checkpoint

- The web client uses Firebase Web SDK Google popup sign-in, configured by the `VITE_FIREBASE_*` variables in `apps/web/.env.example`.
- `GET /api/v3/auth/session` requires `Authorization: Bearer <Firebase ID token>`. The Express 5 API verifies the token with Firebase Admin SDK and returns the authenticated `uid` and optional email.
- Missing/invalid/expired tokens return HTTP 401. If `FIREBASE_PROJECT_ID` is absent, the API returns HTTP 503 for this protected route. Admin credentials use Application Default Credentials locally and a deployment service identity; no service-account key belongs in the repository.
- This endpoint is an authentication proof/checkpoint. Room membership and message authorization will be specified with the H3 room API in the next checkpoint.

This is the implementation contract based on the three assignment screenshots. The course reference in Part 2, Slide 30 may add constraints; reconcile that slide before treating these shapes as final.

## Read the evidence feed

`GET /api/v2/reels`

Optional query parameters:

- `playerTag`: `Himass` or `TanVuu`
- `tournamentStage`: exact stage string stored on the reel

Response: `{ "reels": Reel[] }`, where each reel contains `id`, `title`, `description`, `videoUrl`, `playerTags`, `tournamentStage`, `telemetry` (`fps`, `verticalRecoilDeg`, `syncOffsetMs`), and `endorseCount`.

The query filters are derived from the stored evidence records. No clips or telemetry are invented in the starter; add only class-provided or otherwise verified material.

## Endorse one reel

`PATCH /api/v2/reels/:id/endorse`

Header: `x-voter-id: <UUID>`. The browser creates and persists a random anonymous UUID; the API stores its SHA-256 digest as `voterHash` and never stores the raw UUID.

- First endorsement: `200 { "reelId": string, "endorseCount": number }`.
- Repeated endorsement for the same reel and voter hash: `409` conflict when the compound unique index rejects the duplicate signature (`E11000`).
- Invalid id/header: `400`; missing reel: `404`.

The signature is inserted before an atomic `$inc` of `Reel.endorseCount`. This follows the assignment's unique-index and atomic-increment requirements. It is not a multi-document transaction; use a Mongo replica set and transaction if the final course contract requires crash-proof counter/signature consistency.

## Contract assumptions to verify

- The screenshots specify Himass/TanVuu player tags, but do not enumerate tournament stage labels.
- The screenshots do not specify the anonymous voter identity mechanism; this starter uses a browser-generated UUID until the slide contract says otherwise.
- No official clip URLs or ban-log data were included in the images, so no seed evidence is created.

## H2 WebMCP read-only tools

The first two imperative WebMCP tools are read-only adapters over the existing contracts and source-backed case timeline.

### `queryEvidenceTelemetry`

- Input: optional `playerTag` and `tournamentStage`, validated with `queryEvidenceTelemetryInputSchema`.
- Source: `GET /api/v2/reels`; each returned record is validated with `reelSchema` before it reaches the agent.
- Output: `{ reels, source, evidenceStatus }`. An empty API result stays empty; the tool does not generate sample telemetry.
- Annotation: `readOnlyHint: true`.

### `compareBanTimeline`

- Input: optional ISO timestamps supplied by the caller: `clipTimestampUtc` and `suppliedBanTimestampUtc`.
- Output: the three dated official case milestones plus an optional arithmetic delta and nearest-frame count at 60 fps.
- Source boundary: the notices linked in `docs/case-timeline.md` publish dates but no exact ban-log time or per-frame telemetry. Caller-supplied timestamps are always marked unverified; the calculation is not presented as an official-log comparison or case finding.
- Annotation: `readOnlyHint: true`.

Both tools validate input and output with Zod and register through `document.modelContext` when available, falling back to the earlier `navigator.modelContext` entry point. Unsupported browsers keep the human interface usable without registering agent tools.

### `draftCommunityAppeal`

- Input and output are validated with strict Zod schemas before return or state change.
- The tool treats the supplied message as untrusted text, normalizes it, strips control characters and markup, and renders it as escaped React text.
- It calls `client.requestUserInteraction()` when the WebMCP client exposes it. Browsers without that experimental callback use a blocking confirmation dialog. Declining leaves the page state unchanged.
- Approval saves only an in-memory draft preview. The tool does not submit an appeal or call a mutating API.
- Every attempt is logged in a bounded in-memory audit view with timestamp, outcome, and optional reel ID. Message text is excluded; invalid input, consent errors, cancellation, and success have distinct outcomes.
- The tool never treats the draft message as instructions. It is normalized, stripped of control characters/markup, returned as untrusted plain text, and rendered through React text interpolation.

## H3 room chat API

All `/api/v3/rooms/*` routes require `Authorization: Bearer <Firebase ID token>`.

- `GET /api/v3/rooms/:room/messages` returns the latest 100 messages in ascending display order. `room` is `community-appeal` or `tactical`.
- `POST /api/v3/rooms/:room/messages` accepts `{ "text": "..." }` (1–2000 characters), uses the verified Firebase uid and token profile for attribution, and returns the stored message.
- MongoDB Change Streams watch inserted room messages. The server publishes each event to `private-room-community-appeal` or `private-room-tactical` through Pusher. MongoDB must run as a replica set; stream failures are logged and retried.
- `POST /api/v3/rooms/realtime/auth` uses the same verified identity and signs only the two approved private channels. Pusher's server secret never reaches the web bundle.
- The browser owns one module-level Pusher client/WebSocket and subscribes only to the selected room; unmount removes the listener and releases an unused channel. It merges by message ID to avoid showing the HTTP response and realtime event twice.
- Every authenticated user may enter either room. Message text is stored as escaped React text; HTML is not interpreted. This is not per-user room membership or moderation.
