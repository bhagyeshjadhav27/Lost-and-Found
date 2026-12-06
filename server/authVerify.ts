import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const DEFAULT_ADMIN_EMAIL = 'nitinjadhav2553@gmail.com';

let cachedCerts: Record<string, string> = {};
let cacheExpiresAt = 0;

function decodeBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLength), 'base64');
}

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < cacheExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }

  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public keys (${res.status})`);
  }

  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/.exec(cacheControl);
  const ttlSeconds = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : 3600;

  cachedCerts = (await res.json()) as Record<string, string>;
  cacheExpiresAt = now + ttlSeconds * 1000;
  return cachedCerts;
}

export function getAllowedAdminEmails(): Set<string> {
  const emails = new Set<string>([DEFAULT_ADMIN_EMAIL.toLowerCase()]);
  const raw = process.env.ADMIN_EMAILS?.trim();
  if (raw) {
    for (const entry of raw.split(',')) {
      const cleaned = entry.trim().toLowerCase();
      if (cleaned) emails.add(cleaned);
    }
  }
  return emails;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

export async function verifyFirebaseIdToken(
  token: string,
  projectId: string
): Promise<VerifiedFirebaseUser> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
    admin?: boolean;
    role?: string;
  };
  try {
    header = JSON.parse(decodeBase64Url(headerB64).toString('utf8'));
    payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8'));
  } catch {
    throw new Error('Malformed Firebase ID token.');
  }

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid token signature algorithm.');
  }

  const certs = await getGooglePublicCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Unknown Firebase signing key.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const signature = decodeBase64Url(signatureB64);
  if (!verifier.verify(cert, signature)) {
    throw new Error('Invalid Firebase ID token signature.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Firebase session expired. Please sign in again.');
  }
  if (payload.aud !== projectId) {
    throw new Error('Firebase token project mismatch.');
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Firebase token issuer mismatch.');
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new Error('Firebase token missing subject.');
  }

  const email = typeof payload.email === 'string' ? payload.email.trim() : undefined;
  const emailVerified = payload.email_verified === true;
  const hasAdminClaim = payload.admin === true || payload.role === 'admin';
  const isBootstrapAdmin = Boolean(
    email && getAllowedAdminEmails().has(email.toLowerCase())
  );

  return {
    uid: payload.sub,
    email,
    emailVerified,
    isAdmin: emailVerified && (hasAdminClaim || isBootstrapAdmin),
  };
}

export interface AuthenticatedRequest extends Request {
  firebaseUid?: string;
  firebaseEmail?: string;
  firebaseEmailVerified?: boolean;
  firebaseIsAdmin?: boolean;
}

function resolveFirebaseProjectId(): string | undefined {
  const envId = process.env.VITE_FIREBASE_PROJECT_ID?.trim();
  if (envId && !envId.startsWith('YOUR_')) {
    return envId;
  }
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
        projectId?: string;
      };
      if (parsed.projectId && !parsed.projectId.startsWith('YOUR_')) {
        return parsed.projectId.trim();
      }
    }
  } catch {
    // Ignore malformed file
  }
  return undefined;
}

export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const projectId = resolveFirebaseProjectId();
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in to use this feature.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  if (!projectId) {
    res.status(503).json({
      error: 'Authentication verification service is unavailable.',
    });
    return;
  }

  try {
    const verified = await verifyFirebaseIdToken(token, projectId);
    req.firebaseUid = verified.uid;
    req.firebaseEmail = verified.email;
    req.firebaseEmailVerified = verified.emailVerified;
    req.firebaseIsAdmin = verified.isAdmin;
    next();
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? err.message : 'Invalid or expired authentication token.',
    });
  }
}

export function requireVerifiedEmail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.firebaseEmailVerified) {
    res.status(403).json({
      error: 'Please verify your email address before performing this action.',
    });
    return;
  }
  next();
}

export function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.firebaseUid || !req.firebaseEmailVerified || !req.firebaseIsAdmin) {
    res.status(403).json({
      error: 'Administrator privileges with a verified account are required.',
    });
    return;
  }
  next();
}
