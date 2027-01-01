import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const defaultJsonParser = express.json({ limit: '1mb' });
const fileJsonParser = express.json({ limit: '16mb' });

app.use((req, res, next) => {
  if (req.path === '/api/ai/transcribe-file' || req.path === '/api/ai/transcribe-image') {
    next();
    return;
  }
  defaultJsonParser(req, res, next);
});

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MODEL_NAME = 'gemini-helium';

function ensureApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Check your Settings > Secrets panel.',
    });
    return false;
  }
  return true;
}

function safeJsonTruncate(value: unknown, maxChars = 14000): string {
  const str = JSON.stringify(value ?? {});
  return str.length > maxChars ? str.slice(0, maxChars) : str;
}

function extractErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait a moment or check your API quota in Settings > Secrets.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message: 'API key was rejected. Please verify your key in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unable to reach AI advisor right now.',
  };
}

function normalizeTextKey(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/['"`“”‘’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function normalizeSpecificUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return '';
  try {
    const parsed = new URL(trimmed);
    const pathname = parsed.pathname.replace(/\/+$/, '');
    if (
      !pathname ||
      /\.pdf$|\/(catalog|courses|simulations|certifications?|training|learn)$/i.test(pathname)
    ) {
      return '';
    }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const kept: string[] = [];
    parsed.searchParams.forEach((v, k) => {
      if (!/^(utm_|ref$|fbclid$|gclid$|igsh)/i.test(k)) {
        kept.push(`${k.toLowerCase()}=${v}`);
      }
    });
    kept.sort();
    return `${host}${pathname}${kept.length ? `?${kept.join('&')}` : ''}`.toLowerCase();
  } catch {
    return '';
  }
}

function dedupeParsedList<T extends { title?: unknown; url?: unknown; notes?: unknown }>(
  items: T[],
): T[] {
  const result: T[] = [];
  for (const item of items) {
    const titleKey = normalizeTextKey(item?.title);
    if (!titleKey) continue;
    const urlKey = normalizeSpecificUrl(item?.url);
    const existingIdx = result.findIndex((prev) => {
      if (normalizeTextKey(prev.title) === titleKey) return true;
      const prevUrl = normalizeSpecificUrl(prev.url);
      return Boolean(urlKey && prevUrl && urlKey === prevUrl);
    });
    if (existingIdx === -1) {
      result.push(item);
    } else {
      const prev = result[existingIdx];
      const prevHasUrl = typeof prev.url === 'string' && prev.url.trim().startsWith('https://');
      const curHasUrl = typeof item.url === 'string' && item.url.trim().startsWith('https://');
      const prevNotesLen = typeof prev.notes === 'string' ? prev.notes.length : 0;
      const curNotesLen = typeof item.notes === 'string' ? item.notes.length : 0;
      if ((!prevHasUrl && curHasUrl) || (prevHasUrl === curHasUrl && curNotesLen > prevNotesLen)) {
        result[existingIdx] = item;
      }
    }
  }
  return result;
}

app.post('/api/ai/briefing', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const contextJson = safeJsonTruncate(req.body?.context);
    const focus = typeof req.body?.focus === 'string' ? req.body.focus.slice(0, 300) : 'overall balance';

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: [
        'Analyze this user\'s LARP and personal life tracker data and return a practical quest briefing.',
        `Today's date: ${new Date().toISOString().slice(0, 10)}.`,
        `Requested focus: ${focus}.`,
        `Workspace snapshot JSON: ${contextJson}`,
      ].join('\n'),
      system_instruction:
        'You are a concise, grounded personal planning assistant for a LARP player balancing character prep, gear inventory, events, reading, certificates, classes, and personal projects. Avoid cheesy roleplay jargon—write in clear, sharp everyday language with specific references to their real items, deadlines, and dates. Keep headlines under 10 words and every bullet concise and actionable.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            summary: { type: 'string' },
            priorities: {
              type: 'array',
              items: { type: 'string' },
            },
            suggestions: {
              type: 'array',
              items: { type: 'string' },
            },
            larpPrepTip: { type: 'string' },
            studyBalanceTip: { type: 'string' },
          },
          required: ['headline', 'summary', 'priorities', 'suggestions', 'larpPrepTip', 'studyBalanceTip'],
        },
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(text);
    res.json(parsed);
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/ask', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim().slice(0, 800) : '';
    if (!question) {
      res.status(400).json({ error: 'Please enter a question for the advisor.' });
      return;
    }
    const contextJson = safeJsonTruncate(req.body?.context);

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: [
        `Today's date: ${new Date().toISOString().slice(0, 10)}.`,
        `User question: ${question}`,
        `Workspace snapshot JSON: ${contextJson}`,
      ].join('\n'),
      system_instruction:
        'You are a sharp, helpful planning coach for someone juggling LARP campaigns, costume/gear prep, books, certificates, class assignments, and personal projects. Answer directly using concrete names, weights, progress numbers, and dates from their snapshot. Provide 3 to 5 clear action items.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            answer: { type: 'string' },
            actionItems: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['title', 'answer', 'actionItems'],
        },
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
      return;
    }

    res.json(JSON.parse(text));
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/character-hooks', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const charJson = safeJsonTruncate(req.body?.character, 4000);
    const inventoryJson = safeJsonTruncate(req.body?.inventory, 2500);

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: [
        'Suggest practical next-event plot hooks, personal side quests, and costume/prop upgrades for this LARP character.',
        `Character JSON: ${charJson}`,
        `Assigned Inventory JSON: ${inventoryJson}`,
      ].join('\n'),
      system_instruction:
        'You help LARP players prepare memorable, grounded character arcs and physical kit upgrades. Return specific, practical ideas tied to the character role, faction, skills, and existing gear.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            hookSummary: { type: 'string' },
            sideQuests: {
              type: 'array',
              items: { type: 'string' },
            },
            propIdeas: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['hookSummary', 'sideQuests', 'propIdeas'],
        },
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
      return;
    }

    res.json(JSON.parse(text));
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/parse-certificates', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 24000) : '';
    if (!rawText) {
      res.status(400).json({ error: 'Paste a list of courses or certificates to extract.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: [
        'Extract every distinct course, job simulation, or certification mentioned in the text below.',
        'Rules:',
        '- Preserve exact https:// URLs from the text whenever a link is attached to that item. Do NOT invent or guess URLs; if an item has no explicit link in the text, set url to "".',
        '- Deduplicate items that refer to the exact same course/certification (e.g., if a Claude Certification exam is listed twice, keep one clean entry with the best URL).',
        '- Keep costNote short (e.g., "Free", "$100 exam", "$70.50 exam", "Free prep / Paid exam").',
        '- Keep category short (e.g., "AI Agents", "Robotics", "Omniverse", "Data", "Cybersecurity", "Cloud", "Enterprise").',
        '- Keep notes to one concise sentence summarizing what it covers or any caveats (e.g., whether a certificate is included).',
        'Text to parse:',
        rawText,
      ].join('\n'),
      system_instruction:
        'You accurately parse pasted markdown notes and links into structured certificate tracker rows without inventing fake URLs or omitting real items.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            certificates: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  provider: { type: 'string' },
                  category: { type: 'string' },
                  url: { type: 'string' },
                  costNote: { type: 'string' },
                  notes: { type: 'string' },
                },
                required: ['title', 'provider', 'category', 'url', 'costNote', 'notes'],
              },
            },
          },
          required: ['certificates'],
        },
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(text);
    const rawItems = Array.isArray(parsed?.certificates) ? parsed.certificates : [];
    const items = dedupeParsedList(rawItems);
    res.json({ certificates: items });
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/parse-projects', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 24000) : '';
    if (!rawText) {
      res.status(400).json({ error: 'Paste a list of project ideas to extract.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: [
        'Extract every distinct coding, AI, hardware, or creative project idea mentioned in the text below.',
        'Rules:',
        '- Preserve exact https:// URLs from the text whenever a link is attached to that project. Do NOT invent or guess URLs; if none is listed, set url to "".',
        '- Deduplicate items referring to the same project.',
        '- Keep category short (e.g., "AI Agents", "Web App", "Robotics", "Data", "CLI", "Automation", "Game Dev").',
        '- Keep stack concise (comma-separated tools/languages if mentioned, or a sensible short guess based on the text, max 80 chars).',
        '- Set difficulty to exactly one of: "beginner", "intermediate", "advanced".',
        '- Keep notes to one crisp sentence explaining what to build or key features.',
        'Text to parse:',
        rawText,
      ].join('\n'),
      system_instruction:
        'You accurately parse pasted markdown notes, reels, and lists into structured project-to-build tracker rows without inventing fake URLs.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            projects: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  category: { type: 'string' },
                  stack: { type: 'string' },
                  difficulty: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
                  url: { type: 'string' },
                  notes: { type: 'string' },
                },
                required: ['title', 'category', 'stack', 'difficulty', 'url', 'notes'],
              },
            },
          },
          required: ['projects'],
        },
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(text);
    const rawItems = Array.isArray(parsed?.projects) ? parsed.projects : [];
    const items = dedupeParsedList(rawItems);
    res.json({ projects: items });
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const ALLOWED_DOCUMENT_MIMES = new Set(['application/pdf']);
const MAX_DECODED_IMAGE_BYTES = 6 * 1024 * 1024;
const MAX_DECODED_PDF_BYTES = 10 * 1024 * 1024;
const BASE64_PATTERN = /^[A-Za-z0-9+/=\s]+$/;

async function handleTranscribeFile(req: Request, res: Response) {
  if (!ensureApiKey(res)) return;
  try {
    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
    const isImage = ALLOWED_IMAGE_MIMES.has(rawMime);
    const isPdf = ALLOWED_DOCUMENT_MIMES.has(rawMime);
    if (!isImage && !isPdf) {
      res.status(400).json({ error: 'Unsupported file format. Upload a PNG, JPG, WebP, GIF, or PDF.' });
      return;
    }

    const rawPayload =
      typeof req.body?.fileBase64 === 'string'
        ? req.body.fileBase64
        : typeof req.body?.imageBase64 === 'string'
          ? req.body.imageBase64
          : '';
    let base64 = rawPayload.trim();
    if (base64.startsWith('data:')) {
      const commaIdx = base64.indexOf(',');
      if (commaIdx === -1) {
        res.status(400).json({ error: 'Invalid file payload.' });
        return;
      }
      const header = base64.slice(5, commaIdx).toLowerCase();
      const headerMime = header.split(';')[0].trim();
      if (headerMime !== rawMime || !header.includes('base64')) {
        res.status(400).json({ error: 'File header does not match declared MIME type.' });
        return;
      }
      base64 = base64.slice(commaIdx + 1).trim();
    }

    if (!base64 || !BASE64_PATTERN.test(base64)) {
      res.status(400).json({ error: 'Missing or invalid file data.' });
      return;
    }

    const compactBase64 = base64.replace(/\s+/g, '');
    const padding = compactBase64.endsWith('==') ? 2 : compactBase64.endsWith('=') ? 1 : 0;
    const decodedBytes = Math.floor((compactBase64.length * 3) / 4) - padding;
    const maxBytes = isPdf ? MAX_DECODED_PDF_BYTES : MAX_DECODED_IMAGE_BYTES;
    if (decodedBytes <= 0 || decodedBytes > maxBytes) {
      res.status(413).json({
        error: isPdf
          ? 'PDF must be between 1 byte and 10 MB.'
          : 'Image must be between 1 byte and 6 MB.',
      });
      return;
    }

    if (isPdf) {
      const magic = Buffer.from(compactBase64.slice(0, 12), 'base64').subarray(0, 5).toString('ascii');
      if (magic !== '%PDF-') {
        res.status(400).json({ error: 'The uploaded file does not appear to be a valid PDF document.' });
        return;
      }
    }

    const mode = req.body?.mode === 'list' ? 'list' : 'verbatim';
    const promptText = isPdf
      ? mode === 'list'
        ? 'Transcribe all readable text from every page of this PDF document accurately, preserving course/project titles, providers, prices, durations, difficulty, bullet points, and any visible or hyperlinked URLs verbatim. Do not invent missing words or links. Return only the transcribed text.'
        : 'Transcribe all visible text across every page of this PDF document accurately and faithfully, preserving headings, bullet points, tables, line breaks, and URLs verbatim. Separate pages with a blank line. If parts are illegible, mark them as [unclear]. Return only the transcription with no commentary.'
      : mode === 'list'
        ? 'Transcribe all readable text from this image accurately, preserving course/project titles, providers, prices, durations, difficulty, bullet points, and any visible URLs verbatim. Do not invent missing words or links. Return only the transcribed text.'
        : 'Transcribe all visible text in this image accurately and faithfully, preserving headings, bullet points, tables, line breaks, and URLs verbatim. If parts are illegible, mark them as [unclear]. Return only the transcription with no commentary.';

    const mediaPart = isPdf
      ? ({ type: 'document', mime_type: 'application/pdf', data: compactBase64 } as const)
      : ({ type: 'image', mime_type: rawMime, data: compactBase64 } as const);

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: [
        mediaPart,
        {
          type: 'text',
          text: promptText,
        },
      ],
      system_instruction:
        'You are a precise OCR and document transcription tool. Copy every word, number, label, and URL visible in the file accurately without adding explanations, summaries, or markdown code fences.',
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const transcript = interaction.output_text?.trim() ?? '';
    if (!transcript) {
      res.status(502).json({
        error: isPdf
          ? 'No readable text could be transcribed from this PDF.'
          : 'No readable text could be transcribed from this image.',
      });
      return;
    }

    res.json({ transcript });
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
}

app.post('/api/ai/transcribe-file', fileJsonParser, handleTranscribeFile);
app.post('/api/ai/transcribe-image', fileJsonParser, handleTranscribeFile);

app.use((err: { type?: string; status?: number }, _req: Request, res: Response, next: (e?: unknown) => void) => {
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    res.status(413).json({ error: 'Uploaded file is too large (max 6 MB for images, 10 MB for PDFs).' });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid request body.' });
    return;
  }
  next(err);
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Questline server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
