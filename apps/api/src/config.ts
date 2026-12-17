import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  WEB_ORIGIN: z.url().default('http://localhost:5173'),
  FIREBASE_PROJECT_ID: z.string().min(1).optional(),
  FIREBASE_ADMIN_CLIENT_EMAIL: z.string().email().optional(),
  FIREBASE_ADMIN_PRIVATE_KEY: z.string().min(1).optional(),
  PUSHER_APP_ID: z.string().min(1).optional(),
  PUSHER_KEY: z.string().min(1).optional(),
  PUSHER_SECRET: z.string().min(1).optional(),
  PUSHER_CLUSTER: z.string().min(1).optional(),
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
