# Architecture notes

## Confirmed by the assignment screenshots

- Express 5 and Mongoose 8 are named in Homework 1; MongoDB is implied by Mongoose and the unique-index/atomic-update requirements.
- Homework 1 endorse identity is unique on `{ reelId, voterHash }`; duplicate key `E11000` maps to HTTP 409.
- Homework 2 defines two read-only WebMCP tools and one mutating draft tool. The mutating action requires schema validation and `client.requestUserInteraction()` before committing.
- Homework 3 names Firebase v10+, Express 5, MongoDB Change Streams, and a Pusher hook.

## Deliberate implementation boundaries

- The web client is React + TypeScript as a scaffold choice; verify if the class mandates a different frontend stack.
- API routes own authorization, validation, and persistence. Browser tools must call the same API rather than write directly to MongoDB.
- Realtime is behind a small service boundary so Change Streams can feed Pusher without coupling room UI to database details.
- Keep room subscriptions scoped by room and clean up subscriptions on unmount.
- Do not add real OAuth, production secrets, or deployment configuration until credentials and target platform are known.

## Candidate data concepts

- `Reel`: video/evidence metadata, player tags, tournament stage, telemetry summary.
- `AppealSignature`: reel reference and voter hash with compound unique index.
- `RoomMessage`: room, authenticated sender, content, timestamp.

These are starting concepts, not finalized schemas. Match them to the referenced code contract before implementing the full domain model.
