import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type AuthenticatedRequest,
  requireFirebaseAuth,
  requireVerifiedEmail,
} from './server/authVerify.ts';
import {
  askCampusAssistant,
  checkGeminiHealth,
  findSemanticMatches,
  generateItemDescriptionFromImage,
  type ChatHistoryMessage,
  type SanitizedItemForAI,
} from './server/geminiService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const UPLOADS_ROOT = path.resolve(__dirname, 'uploads');
const SAFE_UID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const SAFE_UPLOAD_FILE_RE = /^[a-zA-Z0-9_-]+\.(jpg|png|webp|gif)$/;

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const ALLOWED_MIME_TYPES = new Set(Object.keys(MIME_TO_EXT));

function hasMatchingImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  switch (mimeType) {
    case 'image/jpeg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case 'image/png':
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case 'image/gif': {
      const header = buf.subarray(0, 6).toString('ascii');
      return header === 'GIF87a' || header === 'GIF89a';
    }
    case 'image/webp':
      return (
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    default:
      return false;
  }
}

// Sliding-window rate limiter keyed by IP and/or authenticated Firebase UID
const rateBucket = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;

function checkRateLimit(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction
): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const key = req.firebaseUid ? `uid:${req.firebaseUid}` : `ip:${ip}`;
  const now = Date.now();
  const timestamps = (rateBucket.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    res.setHeader('Retry-After', '60');
    res.status(429).json({
      error: 'Too many requests. Please wait a minute before trying again.',
    });
    return;
  }
  timestamps.push(now);
  rateBucket.set(key, timestamps);
  next();
}

function sanitizePublicError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const msg = err.message || '';
  if (msg.includes('GEMINI_API_KEY is not configured')) {
    return 'AI service is not configured on the server.';
  }
  if (msg.includes('AIza') || msg.includes('sk-') || msg.includes('ENOENT')) {
    return fallback;
  }
  return fallback;
}

function sanitizeItemInput(raw: unknown): SanitizedItemForAI | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;

  return {
    id: obj.id.slice(0, 128),
    type: obj.type === 'found' ? 'found' : 'lost',
    itemName: typeof obj.itemName === 'string' ? obj.itemName.slice(0, 160) : '',
    category: typeof obj.category === 'string' ? obj.category.slice(0, 60) : '',
    description: typeof obj.description === 'string' ? obj.description.slice(0, 2000) : '',
    distinguishingFeatures:
      typeof obj.distinguishingFeatures === 'string'
        ? obj.distinguishingFeatures.slice(0, 500)
        : '',
    location: typeof obj.location === 'string' ? obj.location.slice(0, 100) : '',
    locationDetail:
      typeof obj.locationDetail === 'string' ? obj.locationDetail.slice(0, 200) : '',
    date: typeof obj.date === 'string' ? obj.date.slice(0, 20) : '',
    status: typeof obj.status === 'string' ? obj.status.slice(0, 30) : 'open',
    pickupDesk: typeof obj.pickupDesk === 'string' ? obj.pickupDesk.slice(0, 200) : '',
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

  // Defensive security headers across all routes (iframe-safe for preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    next();
  });

  // Health & Gemini connectivity check (never exposes internal secrets/errors)
  app.get('/api/ai/health', async (req, res) => {
    const probe = req.query.probe === '1';
    const status = await checkGeminiHealth(probe);
    res.status(status.connected || !probe ? 200 : 503).json({
      geminiConfigured: status.geminiConfigured,
      connected: status.connected,
      model: status.model,
    });
  });

  // Server-verified role inspection endpoint (derives admin strictly from verified JWT)
  app.get('/api/auth/role', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      uid: req.firebaseUid,
      emailVerified: Boolean(req.firebaseEmailVerified),
      isAdmin: Boolean(req.firebaseIsAdmin),
    });
  });

  // AI Image Description Generator (authenticated + verified email)
  app.post(
    '/api/ai/describe-image',
    requireFirebaseAuth,
    requireVerifiedEmail,
    checkRateLimit,
    async (req, res) => {
      try {
        const { mimeType, base64Data } = req.body as {
          mimeType?: string;
          base64Data?: string;
        };

        if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
          res.status(400).json({
            error: 'Unsupported image format. Please upload JPG, PNG, WebP, or GIF.',
          });
          return;
        }

        if (typeof base64Data !== 'string' || base64Data.length === 0) {
          res.status(400).json({ error: 'Missing image payload.' });
          return;
        }

        const cleanedBase64 = base64Data.replace(/\s+/g, '');
        if (!/^[A-Za-z0-9+/=]+$/.test(cleanedBase64)) {
          res.status(400).json({ error: 'Malformed base64 image payload.' });
          return;
        }

        const buffer = Buffer.from(cleanedBase64, 'base64');
        if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
          res.status(400).json({
            error: 'Image must be non-empty and under 5 MB.',
          });
          return;
        }

        if (!hasMatchingImageMagicBytes(buffer, mimeType)) {
          res.status(400).json({
            error: 'Image file contents do not match the declared image format.',
          });
          return;
        }

        const result = await generateItemDescriptionFromImage({
          mimeType,
          base64Data: cleanedBase64,
        });
        res.json(result);
      } catch (err) {
        res.status(500).json({
          error: sanitizePublicError(err, 'Failed to analyze item image. Please try again.'),
        });
      }
    }
  );

  // AI Smart Item Matching (authenticated + verified email)
  app.post(
    '/api/ai/match-items',
    requireFirebaseAuth,
    requireVerifiedEmail,
    checkRateLimit,
    async (req, res) => {
      try {
        const body = req.body as {
          targetItem?: unknown;
          candidates?: unknown[];
        };

        const targetItem = sanitizeItemInput(body.targetItem);
        if (!targetItem) {
          res.status(400).json({ error: 'Valid targetItem is required.' });
          return;
        }

        const rawCandidates = Array.isArray(body.candidates) ? body.candidates : [];
        const candidates = rawCandidates
          .map(sanitizeItemInput)
          .filter((item): item is SanitizedItemForAI => item !== null)
          .slice(0, 30);

        const matches = await findSemanticMatches({ targetItem, candidates });
        res.json({ matches });
      } catch (err) {
        res.status(500).json({
          error: sanitizePublicError(err, 'Failed to run smart item matching.'),
        });
      }
    }
  );

  // Campus Assistant Chatbot (uses sanitized public catalog only; strict rate limit)
  app.post('/api/ai/chat', checkRateLimit, async (req, res) => {
    try {
      const body = req.body as {
        messages?: Array<{ role?: string; text?: string }>;
        portalCatalog?: unknown[];
      };

      if (!Array.isArray(body.messages) || body.messages.length === 0) {
        res.status(400).json({ error: 'Conversation messages are required.' });
        return;
      }

      const sanitizedMessages: ChatHistoryMessage[] = body.messages
        .filter(
          (m): m is { role: 'user' | 'assistant'; text: string } =>
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0
        )
        .slice(-12)
        .map((m) => ({
          role: m.role,
          text: m.text.trim().slice(0, 1000),
        }));

      if (
        sanitizedMessages.length === 0 ||
        sanitizedMessages[sanitizedMessages.length - 1].role !== 'user'
      ) {
        res.status(400).json({ error: 'A user message is required.' });
        return;
      }

      const rawCatalog = Array.isArray(body.portalCatalog) ? body.portalCatalog : [];
      const portalCatalog = rawCatalog
        .map(sanitizeItemInput)
        .filter((item): item is SanitizedItemForAI => item !== null)
        .slice(0, 60);

      const reply = await askCampusAssistant({
        messages: sanitizedMessages,
        portalCatalog,
      });

      res.json({ reply });
    } catch (err) {
      res.status(500).json({
        error: sanitizePublicError(err, 'Campus Assistant is temporarily unavailable.'),
      });
    }
  });

  // Authenticated & verified item image upload fallback (used when Firebase Storage bucket returns 404)
  app.post(
    '/api/uploads/item-image',
    requireFirebaseAuth,
    requireVerifiedEmail,
    checkRateLimit,
    async (req: AuthenticatedRequest, res) => {
      try {
        const uid = req.firebaseUid;
        if (!uid || !SAFE_UID_RE.test(uid)) {
          res.status(401).json({ error: 'Invalid authenticated user identifier.' });
          return;
        }

        const { mimeType, base64Data } = req.body as {
          mimeType?: string;
          base64Data?: string;
        };

        if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
          res.status(400).json({
            error: 'Unsupported image format. Please upload JPG, PNG, WebP, or GIF.',
          });
          return;
        }

        if (typeof base64Data !== 'string' || base64Data.trim().length === 0) {
          res.status(400).json({ error: 'Missing image payload.' });
          return;
        }

        const cleanedBase64 = base64Data.replace(/\s+/g, '');
        if (!/^[A-Za-z0-9+/=]+$/.test(cleanedBase64)) {
          res.status(400).json({ error: 'Malformed base64 image payload.' });
          return;
        }

        const buffer = Buffer.from(cleanedBase64, 'base64');
        if (buffer.length === 0) {
          res.status(400).json({ error: 'Uploaded image file is empty.' });
          return;
        }
        if (buffer.length > MAX_IMAGE_BYTES) {
          res.status(400).json({ error: 'Image exceeds the 5 MB upload limit.' });
          return;
        }

        if (!hasMatchingImageMagicBytes(buffer, mimeType)) {
          res.status(400).json({
            error: 'Image file contents do not match the declared image format.',
          });
          return;
        }

        const ext = MIME_TO_EXT[mimeType];
        const userDir = path.resolve(UPLOADS_ROOT, uid);
        if (!userDir.startsWith(UPLOADS_ROOT + path.sep)) {
          res.status(400).json({ error: 'Invalid upload directory.' });
          return;
        }

        await fs.promises.mkdir(userDir, { recursive: true });
        const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
        const targetPath = path.resolve(userDir, fileName);
        if (!targetPath.startsWith(userDir + path.sep)) {
          res.status(400).json({ error: 'Invalid upload file path.' });
          return;
        }

        await fs.promises.writeFile(targetPath, buffer);
        res.status(200).json({ url: `/api/uploads/${uid}/${fileName}` });
      } catch (err) {
        res.status(500).json({
          error: sanitizePublicError(err, 'Failed to store uploaded item image.'),
        });
      }
    }
  );

  // Authenticated & ownership-checked image deletion endpoint
  app.delete(
    '/api/uploads/:userId/:fileName',
    requireFirebaseAuth,
    requireVerifiedEmail,
    checkRateLimit,
    async (req: AuthenticatedRequest, res) => {
      const { userId, fileName } = req.params;
      if (!SAFE_UID_RE.test(userId) || !SAFE_UPLOAD_FILE_RE.test(fileName)) {
        res.status(404).json({ error: 'Image not found.' });
        return;
      }

      if (req.firebaseUid !== userId && !req.firebaseIsAdmin) {
        res.status(403).json({ error: 'You are not authorized to delete this image.' });
        return;
      }

      const targetPath = path.resolve(UPLOADS_ROOT, userId, fileName);
      if (!targetPath.startsWith(UPLOADS_ROOT + path.sep)) {
        res.status(404).json({ error: 'Image not found.' });
        return;
      }

      if (fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()) {
        await fs.promises.unlink(targetPath);
      }

      res.status(200).json({ deleted: true });
    }
  );

  // Serve validated uploaded item photos safely
  app.get('/api/uploads/:userId/:fileName', (req, res) => {
    const { userId, fileName } = req.params;
    if (!SAFE_UID_RE.test(userId) || !SAFE_UPLOAD_FILE_RE.test(fileName)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }

    const targetPath = path.resolve(UPLOADS_ROOT, userId, fileName);
    if (!targetPath.startsWith(UPLOADS_ROOT + path.sep)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }

    if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(targetPath);
  });

  // Never allow unknown /api/* routes (including malformed upload traversal paths) to fall through to SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lost & Found server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
