import cors from 'cors';
import express from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from './config.js';
import { connectDatabase, disconnectDatabase } from './db/connect.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { requireFirebaseUser } from './middleware/firebaseAuth.js';
import { reelsRouter } from './routes/reels.js';
import { roomsRouter } from './routes/rooms.js';
import { startRoomMessageStream, stopRoomMessageStream } from './services/roomMessageStream.js';

const app = express();

app.use(cors({ origin: config.WEB_ORIGIN }));
app.use(express.json({ limit: '32kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'appeal-hub-api' });
});
app.use('/api/v2/reels', reelsRouter);
app.get('/api/v3/auth/session', requireFirebaseUser, (_req, res) => {
  res.json({ uid: res.locals.auth.uid, email: res.locals.auth.email ?? null });
});
app.use('/api/v3/rooms', roomsRouter);

const webDist = [resolve(process.cwd(), 'apps/web/dist'), resolve(process.cwd(), '../web/dist')]
  .find((candidate) => existsSync(resolve(candidate, 'index.html')));
if (webDist) {
  app.use(express.static(webDist));
  app.get(/^(?!\/api\/).*/, (_req, res, next) => {
    res.sendFile(resolve(webDist, 'index.html'), (error) => { if (error) next(error); });
  });
}

app.use(notFound);
app.use(errorHandler);

async function start(): Promise<void> {
  await connectDatabase();
  startRoomMessageStream();
  const server = app.listen(config.PORT, () => {
    console.log(`Appeal Hub API listening on http://localhost:${config.PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await stopRoomMessageStream();
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start().catch((error: unknown) => {
  console.error('API startup failed. Check MongoDB availability and MONGODB_URI.');
  if (error instanceof Error) console.error(error.name);
  process.exitCode = 1;
});
