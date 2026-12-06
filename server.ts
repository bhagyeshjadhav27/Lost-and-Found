import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireFirebaseAuth } from './server/authVerify.ts';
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
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

// Simple sliding-window per-IP rate limiter for AI endpoints
const rateBucket = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;

function checkRateLimit(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const timestamps = (rateBucket.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many AI requests. Please wait a minute before trying again.',
    });
    return;
  }
  timestamps.push(now);
  rateBucket.set(ip, timestamps);
  next();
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
  app.use(express.json({ limit: '8mb' }));

  // Health & Gemini connectivity check
  app.get('/api/ai/health', async (req, res) => {
    const probe = req.query.probe === '1';
    const status = await checkGeminiHealth(probe);
    res.status(status.connected || !probe ? 200 : 503).json(status);
  });

  // AI Image Description Generator (authenticated)
  app.post(
    '/api/ai/describe-image',
    checkRateLimit,
    requireFirebaseAuth,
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

        const byteSize = Buffer.byteLength(base64Data, 'base64');
        if (byteSize > MAX_IMAGE_BYTES) {
          res.status(400).json({
            error: 'Image exceeds the 5 MB upload limit.',
          });
          return;
        }

        const result = await generateItemDescriptionFromImage({
          mimeType,
          base64Data,
        });
        res.json(result);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to analyze item image.';
        res.status(500).json({ error: message });
      }
    }
  );

  // AI Smart Item Matching (authenticated)
  app.post(
    '/api/ai/match-items',
    checkRateLimit,
    requireFirebaseAuth,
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
        const message =
          err instanceof Error ? err.message : 'Failed to run smart item matching.';
        res.status(500).json({ error: message });
      }
    }
  );

  // Campus Assistant Chatbot (uses sanitized public catalog only)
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
      const message =
        err instanceof Error ? err.message : 'Campus Assistant failed to respond.';
      res.status(500).json({ error: message });
    }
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
    console.log(`Campus Lost & Found server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
