# Current H1 API contract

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
