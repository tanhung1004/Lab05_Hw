import 'dotenv/config';
import { z } from 'zod';

const optionalEnvString = z.preprocess(
  (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().trim().min(1).optional(),
);
const optionalEnvEmail = z.preprocess(
  (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().email().optional(),
);

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  WEB_ORIGIN: z.url().default('http://localhost:5173'),
  FIREBASE_PROJECT_ID: optionalEnvString,
  FIREBASE_ADMIN_CLIENT_EMAIL: optionalEnvEmail,
  FIREBASE_ADMIN_PRIVATE_KEY: optionalEnvString,
  PUSHER_APP_ID: optionalEnvString,
  PUSHER_KEY: optionalEnvString,
  PUSHER_SECRET: optionalEnvString,
  PUSHER_CLUSTER: optionalEnvString,
}).refine((value) => Boolean(value.FIREBASE_ADMIN_CLIENT_EMAIL) === Boolean(value.FIREBASE_ADMIN_PRIVATE_KEY), {
  message: 'FIREBASE_ADMIN_CLIENT_EMAIL and FIREBASE_ADMIN_PRIVATE_KEY must be set together.',
  path: ['FIREBASE_ADMIN_CLIENT_EMAIL'],
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Invalid API environment configuration:');
  for (const issue of parsedEnv.error.issues) {
    console.error(`- ${issue.path.join('.') || 'environment'}: ${issue.message}`);
  }
  process.exit(1);
}

export const config = parsedEnv.data;
