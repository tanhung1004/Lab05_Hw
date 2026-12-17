import type { NextFunction, Request, Response } from 'express';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { config } from '../config.js';

type AuthenticatedUser = { uid: string; email?: string; name?: string };

function getFirebaseAuth() {
  if (!config.FIREBASE_PROJECT_ID) return null;
  const credential = config.FIREBASE_ADMIN_CLIENT_EMAIL && config.FIREBASE_ADMIN_PRIVATE_KEY
    ? cert({
      projectId: config.FIREBASE_PROJECT_ID,
      clientEmail: config.FIREBASE_ADMIN_CLIENT_EMAIL,
      privateKey: config.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, '\n'),
    })
    : applicationDefault();
  const app = getApps().find((candidate) => candidate.name === 'appeal-hub-auth')
    ?? initializeApp({ credential, projectId: config.FIREBASE_PROJECT_ID }, 'appeal-hub-auth');
  return getAuth(app);
}

export async function requireFirebaseUser(req: Request, res: Response, next: NextFunction) {
  const authorization = req.get('authorization');
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'A Firebase Bearer token is required.' });
    return;
  }

  try {
    const auth = getFirebaseAuth();
    if (!auth) {
      res.status(503).json({ error: 'Firebase authentication is not configured on this server.' });
      return;
    }
    const decoded = await auth.verifyIdToken(match[1]);
    const user: AuthenticatedUser = { uid: decoded.uid };
    if (decoded.email) user.email = decoded.email;
    if (decoded.name) user.name = decoded.name;
    res.locals.auth = user;
    next();
  } catch {
    res.status(401).json({ error: 'The Firebase ID token is invalid or expired.' });
  }
}
