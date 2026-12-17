import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { connectDatabase, disconnectDatabase } from './db/connect.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { reelsRouter } from './routes/reels.js';

const app = express();

app.use(cors({ origin: config.WEB_ORIGIN }));
app.use(express.json({ limit: '32kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'appeal-hub-api' });
});
app.use('/api/v2/reels', reelsRouter);

app.use(notFound);
app.use(errorHandler);

async function start(): Promise<void> {
  await connectDatabase();
  const server = app.listen(config.PORT, () => {
    console.log(`Appeal Hub API listening on http://localhost:${config.PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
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
