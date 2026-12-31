import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Shared server-side Gemini clients (API key stays strictly on the server)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Audio transcription requires v1beta
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

type MistakeCategory = 'word' | 'hesitation' | 'swap' | 'skip';

interface AyahPayload {
  surahName: string;
  numberInSurah: number;
  text: string;
}

interface DetectedMistake {
  category: MistakeCategory;
  wordIndex: number;
  expectedWord: string;
  spokenWord: string;
  note: string;
}

interface DetectionResult {
  transcript: string;
  score: number;
  summary: string;
  mistakes: DetectedMistake[];
  correctIndices: number[];
}

function splitWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

function isValidMimeType(mime: string): boolean {
  const allowed = [
    'audio/webm',
    'audio/mp4',
    'audio/m4a',
    'audio/mpeg',
    'audio/mp3',
    'audio/ogg',
    'audio/wav',
    'audio/x-wav',
    'audio/aac',
    'audio/flac',
  ];
  const base = mime.split(';')[0].trim().toLowerCase();
  return allowed.includes(base);
}

function normalizeMimeType(mime: string): string {
  const base = mime.split(';')[0].trim().toLowerCase();
  if (base === 'audio/m4a') return 'audio/mp4';
  if (base === 'audio/x-wav') return 'audio/wav';
  if (base === 'audio/mpeg') return 'audio/mp3';
  return base || 'audio/webm';
}

function clampScore(val: unknown): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

async function runWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      if (attempt < retries && (status === 429 || (status && status >= 500))) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

const app = express();
app.set('trust proxy', true);
// Reject oversized payloads targeting /api/feedback before the global 14MB audio parser runs
app.use('/api/feedback', (req, res, next) => {
  if (req.method === 'POST') {
    const contentLength = Number(req.headers['content-length'] || '0');
    if (Number.isFinite(contentLength) && contentLength > 16 * 1024) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.status(413).json({ ok: false, code: 'PAYLOAD_TOO_LARGE' });
      return;
    }
  }
  next();
});
app.use(express.json({ limit: '14mb' }));

app.post('/api/recitation/detect-mistakes', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'خدمة الذكاء الاصطناعي غير مفعّلة حالياً (مفتاح الخدمة غير متوفر على الخادم).',
      });
      return;
    }

    const body = req.body as {
      audioBase64?: unknown;
      mimeType?: unknown;
      transcript?: unknown;
      ayahs?: unknown;
    };

    if (!Array.isArray(body?.ayahs) || body.ayahs.length === 0 || body.ayahs.length > 40) {
      res.status(400).json({ error: 'بيانات الآيات غير صالحة للتحليل.' });
      return;
    }

    const ayahs: AyahPayload[] = body.ayahs
      .map((item) => {
        const a = item as Partial<AyahPayload>;
        return {
          surahName: typeof a.surahName === 'string' ? a.surahName.slice(0, 80) : '',
          numberInSurah: typeof a.numberInSurah === 'number' ? a.numberInSurah : 0,
          text: typeof a.text === 'string' ? a.text.slice(0, 1200) : '',
        };
      })
      .filter((a) => a.text.trim().length > 0);

    if (ayahs.length === 0) {
      res.status(400).json({ error: 'لم يُعثر على نص الآيات المطلوب مقارنتها.' });
      return;
    }

    const flatWords: string[] = [];
    ayahs.forEach((a) => {
      splitWords(a.text).forEach((w) => flatWords.push(w));
    });

    if (flatWords.length === 0 || flatWords.length > 500) {
      res.status(400).json({ error: 'طول المقطع القرآني خارج النطاق المسموح للتحليل.' });
      return;
    }

    let heardTranscript = '';

    const hasAudio =
      typeof body.audioBase64 === 'string' && body.audioBase64.trim().length > 100;
    const hasTranscript =
      typeof body.transcript === 'string' && body.transcript.trim().length > 0;

    if (!hasAudio && !hasTranscript) {
      res.status(400).json({
        error: 'لا يوجد تسجيل صوتي أو نص مسموع لتحليله. سجّل تلاوتك أو شغّل السرد أولاً.',
      });
      return;
    }

    if (hasAudio) {
      const rawBase64 = (body.audioBase64 as string).trim();
      if (rawBase64.length > 11_000_000) {
        res.status(413).json({
          error: 'حجم التسجيل الصوتي كبير جداً للتحليل السريع. حاول تسجيل مقطع أقصر.',
        });
        return;
      }

      const rawMime = typeof body.mimeType === 'string' ? body.mimeType : 'audio/webm';
      if (!isValidMimeType(rawMime)) {
        res.status(400).json({ error: 'صيغة الملف الصوتي غير مدعومة للتحليل.' });
        return;
      }
      const cleanMime = normalizeMimeType(rawMime);

      const transcription = await runWithRetry(() =>
        audioAi.interactions.create({
          model: 'gemini-3.5-transcribe',
          input: [
            {
              type: 'audio',
              data: rawBase64,
              mime_type: cleanMime,
            },
            {
              type: 'text',
              text: 'فرّغ هذه التلاوة القرآنية العربية بدقة حرفية كما نُطقت تماماً دون تصحيح أي خطأ أو إضافة كلمات غير منطوقة.',
            },
          ],
          store: false,
        })
      );

      heardTranscript = transcription.output_text?.trim() ?? '';
      if (!heardTranscript && hasTranscript) {
        heardTranscript = (body.transcript as string).trim().slice(0, 2000);
      }
      if (!heardTranscript) {
        res.status(422).json({
          error: 'لم يتمكن النموذج من سماع كلام واضح في التسجيل. حاول التحدث بصوت أوضح وأقرب للميكروفون.',
        });
        return;
      }
    } else {
      heardTranscript = (body.transcript as string).trim().slice(0, 2500);
    }

    const indexedReference = flatWords
      .map((w, i) => `[${i}] ${w}`)
      .join(' ');
    const referenceText = ayahs
      .map((a) => `${a.text} (${a.numberInSurah})`)
      .join(' ');

    const analysisPrompt = `أنت معلم قرآن كريم خبير بالتلاوة والتسميع.
قارن بدقة بين **التلاوة المسموعة من الطالب** وبين **النص القرآني الصحيح بالرسم العثماني (مفهرس بأرقام الكلمات)**.

قواعد صارمة:
1. لا تعتبر اختلافات الرسم الإملائي عن العثماني (مثل: الرحمن/الرحمان، السموات/السماوات، الصلوة/الصلاة، الزكوة/الزكاة، الحيوة/الحياة، على/علىٰ، إلى/إلىٰ، الهمزات أ/إ/آ/ٱ) أخطاءً أبداً.
2. لا تعتبر عدم كتابة التشكيل في النص المسموع خطأً.
3. ارصد فقط الأخطاء الحقيقية في التلاوة:
   - "skip": كلمة حُذفت أو سقطت من تلاوة الطالب.
   - "word": كلمة استُبدلت بكلمة أخرى أو نُطقت خطأً واضحاً.
   - "swap": تبديل آية أو لفظ بمتشابه من موضع آخر أو تقديم وتأخير.
   - "hesitation": تكرار متردد أو زيادة كلمة غير موجودة.
4. لكل كلمة صحيحة، أضف رقمها (من 0 إلى ${flatWords.length - 1}) في مصفوفة correctIndices.
5. لكل خطأ، حدّد wordIndex (أقرب رقم كلمة بين 0 و ${flatWords.length - 1}) و expectedWord و spokenWord (اكتب "محذوفة" عند الحذف) و note (ملاحظة عربية مختصرة ومشجعة).
6. اجعل summary سطراً أو سطرين فقط باللغة العربية الهادئة المشجعة.
7. احسب score من 0 إلى 100 بدقة وعدل.

السورة/المقطع الصحيح:
${referenceText}

الكلمات المفهرسة (0 إلى ${flatWords.length - 1}):
${indexedReference}

التلاوة المسموعة من الطالب:
${heardTranscript}`;

    const analysis = await runWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'أنت مدقق تسميع قرآن كريم دقيق ومنصف. التزم بإرجاع JSON مطابق للمخطط المطلوب فقط.',
        input: analysisPrompt,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              score: { type: 'number', description: 'درجة الإتقان من 0 إلى 100' },
              summary: { type: 'string', description: 'ملخص تقييم عربي مختصر ومشجع' },
              correctIndices: {
                type: 'array',
                items: { type: 'integer' },
                description: 'أرقام الكلمات التي تليت بشكل صحيح',
              },
              mistakes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: {
                      type: 'string',
                      description: 'نوع الخطأ: word أو hesitation أو swap أو skip',
                    },
                    wordIndex: { type: 'integer', description: 'رقم الكلمة المفهرسة' },
                    expectedWord: { type: 'string', description: 'الكلمة الصحيحة' },
                    spokenWord: { type: 'string', description: 'ما نطقه الطالب أو محذوفة' },
                    note: { type: 'string', description: 'سبب الخطأ باختصار' },
                  },
                  required: ['category', 'wordIndex', 'expectedWord', 'spokenWord', 'note'],
                },
              },
            },
            required: ['score', 'summary', 'correctIndices', 'mistakes'],
          },
        },
        store: false,
      })
    );

    const rawJson = analysis.output_text?.trim() || '{}';
    const parsed = JSON.parse(rawJson) as Partial<DetectionResult>;

    const validCategories = new Set<MistakeCategory>(['word', 'hesitation', 'swap', 'skip']);
    const maxIdx = flatWords.length - 1;

    const cleanMistakes: DetectedMistake[] = Array.isArray(parsed.mistakes)
      ? parsed.mistakes
          .map((m) => {
            const rawCat = typeof m.category === 'string' ? m.category.trim() : 'word';
            const category: MistakeCategory = validCategories.has(rawCat as MistakeCategory)
              ? (rawCat as MistakeCategory)
              : 'word';
            const idx = Math.max(0, Math.min(maxIdx, Math.round(Number(m.wordIndex) || 0)));
            return {
              category,
              wordIndex: idx,
              expectedWord:
                typeof m.expectedWord === 'string' && m.expectedWord.trim()
                  ? m.expectedWord.trim()
                  : flatWords[idx] ?? '',
              spokenWord:
                typeof m.spokenWord === 'string' && m.spokenWord.trim()
                  ? m.spokenWord.trim()
                  : 'محذوفة',
              note: typeof m.note === 'string' ? m.note.trim().slice(0, 180) : '',
            };
          })
          .slice(0, 60)
      : [];

    const errorIndexSet = new Set(cleanMistakes.map((m) => m.wordIndex));
    const cleanCorrect: number[] = Array.isArray(parsed.correctIndices)
      ? Array.from(
          new Set(
            parsed.correctIndices
              .map((n) => Math.round(Number(n)))
              .filter((n) => Number.isFinite(n) && n >= 0 && n <= maxIdx && !errorIndexSet.has(n))
          )
        )
      : [];

    const responsePayload: DetectionResult = {
      transcript: heardTranscript,
      score: clampScore(parsed.score),
      summary:
        typeof parsed.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim()
          : 'تم تحليل التلاوة بنجاح.',
      mistakes: cleanMistakes,
      correctIndices: cleanCorrect,
    };

    res.json(responsePayload);
  } catch (err) {
    const status = (err as { status?: number })?.status;
    console.error('[AI Mistake Detection Error]', err);
    if (status === 401 || status === 403) {
      res.status(403).json({
        error: 'تعذر التحقق من صلاحية مفتاح الذكاء الاصطناعي على الخادم.',
      });
      return;
    }
    if (status === 429) {
      res.status(429).json({
        error: 'تم تجاوز الحد المؤقت لطلبات التحليل. انتظر قليلاً ثم أعد المحاولة.',
      });
      return;
    }
    res.status(500).json({
      error: 'تعذر إتمام رصد الأخطاء بالذكاء الاصطناعي حالياً. حاول مرة أخرى.',
    });
  }
});

// ---------------------------------------------------------------------------
// Confidential server-side feedback & rating email endpoint
// The developer recipient email lives strictly in process.env.DEVELOPER_EMAIL
// and is never returned, logged, or bundled into client code.
// ---------------------------------------------------------------------------
type FeedbackKind = 'rating' | 'message';
type FeedbackCategory = 'suggestion' | 'bug' | 'praise' | 'other';

const FEEDBACK_LANGS = new Set(['ar', 'en', 'fr', 'ml', 'ur']);
const FEEDBACK_CATEGORIES = new Set<FeedbackCategory>(['suggestion', 'bug', 'praise', 'other']);
const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  suggestion: 'اقتراح تطوير (Suggestion)',
  bug: 'بلاغ عن مشكلة (Bug)',
  praise: 'شكر وثناء (Praise)',
  other: 'موضوع آخر (Other)',
};
const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
const VERSION_REGEX = /^[0-9a-zA-Z.\-]{1,24}$/;
const URL_REGEX = /(?:https?:\/\/|www\.)\S+/gi;

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getFeedbackSigningSecret(): string {
  const explicit = (process.env.FEEDBACK_SIGNING_SECRET || '').trim();
  if (explicit) return explicit;
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (smtpPass || resendKey) {
    return crypto
      .createHmac('sha256', smtpPass || resendKey)
      .update('quran-mastery-feedback-challenge-v1')
      .digest('hex');
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

const MAX_FEEDBACK_BODY_BYTES = 16 * 1024;
const MAX_URLS_IN_MESSAGE = 2;

const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 4;
const RATE_COOLDOWN_MS = 30 * 1000;
const GLOBAL_HOUR_MS = 60 * 60 * 1000;
const GLOBAL_MAX_PER_HOUR = 40;
const CHALLENGE_WINDOW_MS = 10 * 60 * 1000;
const CHALLENGE_MAX_PER_WINDOW = 20;
const CHALLENGE_MIN_AGE_MS = 3 * 1000;
const CHALLENGE_MAX_AGE_MS = 30 * 60 * 1000;
const DUPLICATE_TTL_MS = 30 * 60 * 1000;

const MAX_TRACKED_IPS = 2000;
const MAX_USED_NONCES = 5000;
const MAX_FINGERPRINTS = 2000;

const feedbackRateMap = new Map<string, number[]>();
const challengeRateMap = new Map<string, number[]>();
const usedChallengeNonces = new Map<string, number>();
const recentFingerprints = new Map<string, number>();
let globalSentTimestamps: number[] = [];

function normalizeHost(host: string): string {
  return host
    .trim()
    .toLowerCase()
    .replace(/:(443|80)$/, '');
}

function getClientIp(req: express.Request): string {
  const vercelIp = (req.headers['x-vercel-forwarded-for'] || '').toString().split(',')[0]?.trim();
  const forwardedIp = (req.headers['x-forwarded-for'] || '').toString().split(',')[0]?.trim();
  const realIp = (req.headers['x-real-ip'] || '').toString().trim();
  const raw = (vercelIp || forwardedIp || realIp || req.ip || req.socket.remoteAddress || 'unknown').trim();
  return raw.replace(/^::ffff:/, '').slice(0, 64) || 'unknown';
}

function hashShort(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex').slice(0, 16);
}

function signChallengePayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getFeedbackSigningSecret())
    .update(payloadB64)
    .digest('base64url');
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function pruneExpiredMap(map: Map<string, number>, now: number, maxSize: number): void {
  if (map.size < maxSize) return;
  for (const [k, exp] of map.entries()) {
    if (exp <= now) map.delete(k);
  }
  while (map.size >= maxSize) {
    const firstKey = map.keys().next().value;
    if (!firstKey) break;
    map.delete(firstKey);
  }
}

function pruneRateMap(
  map: Map<string, number[]>,
  cutoff: number,
  maxSize: number
): void {
  if (map.size < maxSize) return;
  for (const [key, timestamps] of map.entries()) {
    const fresh = timestamps.filter((t) => t > cutoff);
    if (fresh.length === 0) {
      map.delete(key);
    } else {
      map.set(key, fresh);
    }
  }
  while (map.size >= maxSize) {
    const firstKey = map.keys().next().value;
    if (!firstKey) break;
    map.delete(firstKey);
  }
}

function checkFeedbackRateLimit(ip: string): 'ok' | 'cooldown' | 'limited' | 'global' {
  const now = Date.now();
  const windowCutoff = now - RATE_WINDOW_MS;
  const hourCutoff = now - GLOBAL_HOUR_MS;

  globalSentTimestamps = globalSentTimestamps.filter((t) => t > hourCutoff);
  if (globalSentTimestamps.length >= GLOBAL_MAX_PER_HOUR) {
    return 'global';
  }

  pruneRateMap(feedbackRateMap, windowCutoff, MAX_TRACKED_IPS);
  const recent = (feedbackRateMap.get(ip) ?? []).filter((t) => t > windowCutoff);

  const last = recent[recent.length - 1];
  if (last && now - last < RATE_COOLDOWN_MS) {
    feedbackRateMap.set(ip, recent);
    return 'cooldown';
  }
  if (recent.length >= RATE_MAX_REQUESTS) {
    feedbackRateMap.set(ip, recent);
    return 'limited';
  }
  return 'ok';
}

function recordFeedbackAttempt(ip: string): void {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  pruneRateMap(feedbackRateMap, cutoff, MAX_TRACKED_IPS);
  const recent = (feedbackRateMap.get(ip) ?? []).filter((t) => t > cutoff);
  recent.push(now);
  feedbackRateMap.set(ip, recent);
  globalSentTimestamps.push(now);
}

function isChallengeRateLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - CHALLENGE_WINDOW_MS;
  pruneRateMap(challengeRateMap, cutoff, MAX_TRACKED_IPS);
  const recent = (challengeRateMap.get(ip) ?? []).filter((t) => t > cutoff);
  if (recent.length >= CHALLENGE_MAX_PER_WINDOW) {
    challengeRateMap.set(ip, recent);
    return true;
  }
  recent.push(now);
  challengeRateMap.set(ip, recent);
  return false;
}

function isDuplicateFeedback(fingerprint: string): boolean {
  const now = Date.now();
  pruneExpiredMap(recentFingerprints, now, MAX_FINGERPRINTS);
  const exp = recentFingerprints.get(fingerprint);
  return Boolean(exp && exp > now);
}

function markFeedbackFingerprint(fingerprint: string): void {
  const now = Date.now();
  pruneExpiredMap(recentFingerprints, now, MAX_FINGERPRINTS);
  recentFingerprints.set(fingerprint, now + DUPLICATE_TTL_MS);
}

function isAllowedSameOrigin(req: express.Request): boolean {
  const allowedHosts = new Set<string>();
  const forwardedHost = (req.headers['x-forwarded-host'] || '').toString().split(',')[0]?.trim();
  const hostHeader = (req.headers.host || '').toString().trim();
  if (forwardedHost) allowedHosts.add(normalizeHost(forwardedHost));
  if (hostHeader) allowedHosts.add(normalizeHost(hostHeader));
  if (allowedHosts.size === 0) return false;

  const extractHostname = (rawUrl: string): string | null => {
    try {
      return normalizeHost(new URL(rawUrl).host);
    } catch {
      return null;
    }
  };

  const origin = (req.headers.origin || '').toString().trim();
  if (origin) {
    const originHost = extractHostname(origin);
    return Boolean(originHost && allowedHosts.has(originHost));
  }

  const referer = (req.headers.referer || '').toString().trim();
  if (referer) {
    const refererHost = extractHostname(referer);
    return Boolean(refererHost && allowedHosts.has(refererHost));
  }

  const secFetchSite = (req.headers['sec-fetch-site'] || '').toString().trim().toLowerCase();
  if (secFetchSite === 'cross-site') return false;
  if (secFetchSite === 'same-origin') return true;

  // Same-origin GET requests often omit Origin/Referer in browsers and PWAs
  if (req.method.toUpperCase() === 'GET') {
    return true;
  }

  return !IS_PROD;
}

interface ChallengePayload {
  n: string;
  t: number;
  a: number;
  b: number;
  h: string;
}

function verifyFeedbackChallenge(
  token: string,
  answerRaw: unknown,
  ip: string
): 'ok' | 'invalid' | 'expired' | 'too_fast' | 'wrong' {
  const now = Date.now();
  if (!token || typeof token !== 'string' || token.length > 512) {
    return 'invalid';
  }
  const parts = token.split('.');
  if (parts.length !== 2) return 'invalid';
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return 'invalid';

  const expectedSig = signChallengePayload(payloadB64);
  if (!safeEqualString(expectedSig, providedSig)) {
    return 'invalid';
  }

  let parsed: ChallengePayload;
  try {
    parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as ChallengePayload;
  } catch {
    return 'invalid';
  }

  if (
    !parsed ||
    typeof parsed.n !== 'string' ||
    parsed.n.length < 16 ||
    typeof parsed.t !== 'number' ||
    typeof parsed.a !== 'number' ||
    typeof parsed.b !== 'number' ||
    typeof parsed.h !== 'string'
  ) {
    return 'invalid';
  }

  if (!safeEqualString(parsed.h, hashShort(ip))) {
    return 'invalid';
  }

  const age = now - parsed.t;
  if (age > CHALLENGE_MAX_AGE_MS || age < -5000) {
    return 'expired';
  }
  if (age < CHALLENGE_MIN_AGE_MS) {
    return 'too_fast';
  }

  pruneExpiredMap(usedChallengeNonces, now, MAX_USED_NONCES);
  const usedExp = usedChallengeNonces.get(parsed.n);
  if (usedExp && usedExp > now) {
    return 'expired';
  }

  const numericAnswer =
    typeof answerRaw === 'number'
      ? Math.round(answerRaw)
      : typeof answerRaw === 'string' && /^\s*\d{1,3}\s*$/.test(answerRaw)
        ? Number(answerRaw.trim())
        : NaN;

  // Consume nonce on every verification attempt to prevent brute-force guessing
  usedChallengeNonces.set(parsed.n, now + CHALLENGE_MAX_AGE_MS);

  if (!Number.isInteger(numericAnswer) || numericAnswer !== parsed.a + parsed.b) {
    return 'wrong';
  }
  return 'ok';
}

function stripControlAndBidiChars(value: string, preserveNewlines: boolean): string {
  const withoutBidi = value.replace(/[\u202A-\u202E\u2066-\u2069\u200B-\u200F\uFEFF]/g, '');
  if (preserveNewlines) {
    return withoutBidi
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim();
  }
  return withoutBidi
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function stripHeaderBreaks(value: string): string {
  return stripControlAndBidiChars(value, false);
}

function countUrls(value: string): number {
  const matches = value.match(URL_REGEX);
  return matches ? matches.length : 0;
}

function isValidEmail(value: string): boolean {
  return (
    value.length > 3 &&
    value.length <= 160 &&
    !/[\r\n]/.test(value) &&
    EMAIL_REGEX.test(value)
  );
}

function isMailConfigured(): boolean {
  const recipient = (process.env.DEVELOPER_EMAIL || '').trim();
  if (!isValidEmail(recipient)) return false;
  const hasResend = Boolean((process.env.RESEND_API_KEY || '').trim());
  const hasSmtp = Boolean(
    (process.env.SMTP_USER || '').trim() && (process.env.SMTP_PASS || '').trim()
  );
  return hasResend || hasSmtp;
}

async function sendDeveloperEmail(params: {
  subject: string;
  text: string;
  replyTo?: string;
}): Promise<void> {
  const to = (process.env.DEVELOPER_EMAIL || '').trim();
  if (!isValidEmail(to)) {
    throw new Error('MAIL_NOT_CONFIGURED');
  }

  const cleanSubject = stripHeaderBreaks(params.subject).slice(0, 180);
  const cleanReplyTo =
    params.replyTo && isValidEmail(params.replyTo) ? params.replyTo : undefined;

  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    const fromAddr =
      stripHeaderBreaks(process.env.FEEDBACK_FROM_EMAIL || '') ||
      'App Feedback <onboarding@resend.dev>';
    const payload: Record<string, unknown> = {
      from: fromAddr,
      to: [to],
      subject: cleanSubject,
      text: params.text,
    };
    if (cleanReplyTo) {
      payload.reply_to = cleanReplyTo;
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error('MAIL_SEND_FAILED');
    }
    return;
  }

  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  if (!smtpUser || !smtpPass) {
    throw new Error('MAIL_NOT_CONFIGURED');
  }

  const smtpHost = stripHeaderBreaks(process.env.SMTP_HOST || '') || 'smtp.gmail.com';
  const smtpPortRaw = Number(process.env.SMTP_PORT || '465');
  const smtpPort =
    Number.isInteger(smtpPortRaw) && smtpPortRaw > 0 && smtpPortRaw < 65536
      ? smtpPortRaw
      : 465;
  const fromAddr = stripHeaderBreaks(process.env.FEEDBACK_FROM_EMAIL || '') || smtpUser;

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.sendMail({
    from: fromAddr,
    to,
    subject: cleanSubject,
    text: params.text,
    replyTo: cleanReplyTo,
  });
}

app.get('/api/feedback/challenge', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.headers['x-requested-with'] !== 'fetch-feedback' || !isAllowedSameOrigin(req)) {
    res.status(403).json({ ok: false, code: 'FORBIDDEN_ORIGIN' });
    return;
  }

  const clientIp = getClientIp(req);
  if (isChallengeRateLimited(clientIp)) {
    res.status(429).json({ ok: false, code: 'RATE_LIMITED' });
    return;
  }

  const a = crypto.randomInt(1, 10);
  const b = crypto.randomInt(1, 10);
  const payload: ChallengePayload = {
    n: crypto.randomBytes(12).toString('hex'),
    t: Date.now(),
    a,
    b,
    h: hashShort(clientIp),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signChallengePayload(payloadB64);

  res.json({
    ok: true,
    token: `${payloadB64}.${sig}`,
    question: `${a} + ${b}`,
  });
});

app.post('/api/feedback', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  try {
    // Block cross-site form posts and unauthorized third-party origins
    if (req.headers['x-requested-with'] !== 'fetch-feedback' || !isAllowedSameOrigin(req)) {
      res.status(403).json({ ok: false, code: 'FORBIDDEN_ORIGIN' });
      return;
    }

    const contentType = (req.headers['content-type'] || '').toString().toLowerCase();
    if (!contentType.includes('application/json')) {
      res.status(400).json({ ok: false, code: 'INVALID_CONTENT_TYPE' });
      return;
    }

    const declaredLength = Number(req.headers['content-length'] || '0');
    if (Number.isFinite(declaredLength) && declaredLength > MAX_FEEDBACK_BODY_BYTES) {
      res.status(413).json({ ok: false, code: 'PAYLOAD_TOO_LARGE' });
      return;
    }

    const raw = (req.body ?? {}) as Record<string, unknown>;
    if (typeof raw !== 'object' || Array.isArray(raw)) {
      res.status(400).json({ ok: false, code: 'INVALID_PAYLOAD' });
      return;
    }

    if (Buffer.byteLength(JSON.stringify(raw), 'utf8') > MAX_FEEDBACK_BODY_BYTES) {
      res.status(413).json({ ok: false, code: 'PAYLOAD_TOO_LARGE' });
      return;
    }

    const clientIp = getClientIp(req);
    const rateStatus = checkFeedbackRateLimit(clientIp);
    if (rateStatus === 'global') {
      res.status(429).json({ ok: false, code: 'GLOBAL_LIMIT' });
      return;
    }
    if (rateStatus === 'cooldown') {
      res.status(429).json({ ok: false, code: 'COOLDOWN_ACTIVE' });
      return;
    }
    if (rateStatus === 'limited') {
      res.status(429).json({ ok: false, code: 'RATE_LIMITED' });
      return;
    }

    // Silent honeypot drop for automated spam submissions
    if (typeof raw.website === 'string' && raw.website.trim().length > 0) {
      recordFeedbackAttempt(clientIp);
      res.json({ ok: true });
      return;
    }

    const challengeToken = typeof raw.challengeToken === 'string' ? raw.challengeToken : '';
    const challengeResult = verifyFeedbackChallenge(
      challengeToken,
      raw.challengeAnswer,
      clientIp
    );
    if (challengeResult === 'too_fast') {
      res.status(400).json({ ok: false, code: 'TOO_FAST' });
      return;
    }
    if (challengeResult === 'expired') {
      res.status(400).json({ ok: false, code: 'CHALLENGE_EXPIRED' });
      return;
    }
    if (challengeResult === 'wrong') {
      res.status(400).json({ ok: false, code: 'WRONG_CHALLENGE_ANSWER' });
      return;
    }
    if (challengeResult !== 'ok') {
      res.status(400).json({ ok: false, code: 'INVALID_CHALLENGE' });
      return;
    }

    const kind: FeedbackKind = raw.kind === 'rating' ? 'rating' : 'message';
    const rawStars = typeof raw.stars === 'number' && Number.isFinite(raw.stars) ? raw.stars : 0;
    const stars = Math.round(rawStars);
    if (stars < 0 || stars > 5 || (kind === 'rating' && stars < 1)) {
      res.status(400).json({ ok: false, code: 'INVALID_STARS' });
      return;
    }

    const rawCat = typeof raw.category === 'string' ? raw.category.trim() : 'other';
    const category: FeedbackCategory = FEEDBACK_CATEGORIES.has(rawCat as FeedbackCategory)
      ? (rawCat as FeedbackCategory)
      : 'other';

    const rawLang = typeof raw.lang === 'string' ? raw.lang.trim() : 'ar';
    const lang = FEEDBACK_LANGS.has(rawLang) ? rawLang : 'ar';

    const rawVersion = typeof raw.appVersion === 'string' ? raw.appVersion.trim() : '1.0.0';
    const appVersion = VERSION_REGEX.test(rawVersion) ? rawVersion : '1.0.0';

    const rawSubject = typeof raw.subject === 'string' ? stripHeaderBreaks(raw.subject) : '';
    const subject =
      kind === 'rating'
        ? rawSubject.slice(0, 120) || `تقييم التطبيق (${stars}/5)`
        : rawSubject.slice(0, 120);

    const rawMessage =
      typeof raw.message === 'string' ? stripControlAndBidiChars(raw.message, true) : '';
    const message =
      kind === 'rating' ? rawMessage.slice(0, 500) : rawMessage.slice(0, 2000);

    if (kind === 'message') {
      if (subject.length < 2) {
        res.status(400).json({ ok: false, code: 'SUBJECT_TOO_SHORT' });
        return;
      }
      if (message.length < 5) {
        res.status(400).json({ ok: false, code: 'MESSAGE_TOO_SHORT' });
        return;
      }
    }

    if (countUrls(message) > MAX_URLS_IN_MESSAGE || countUrls(subject) > 1) {
      res.status(400).json({ ok: false, code: 'TOO_MANY_LINKS' });
      return;
    }

    let replyTo = '';
    if (typeof raw.replyTo === 'string' && raw.replyTo.trim().length > 0) {
      const candidate = stripControlAndBidiChars(raw.replyTo, false);
      if (!isValidEmail(candidate)) {
        res.status(400).json({ ok: false, code: 'INVALID_REPLY_EMAIL' });
        return;
      }
      replyTo = candidate;
    }

    const fingerprint = hashShort(
      `${kind}|${stars}|${category}|${subject.toLowerCase()}|${message.toLowerCase()}`
    );
    if (isDuplicateFeedback(fingerprint)) {
      res.status(429).json({ ok: false, code: 'DUPLICATE_FEEDBACK' });
      return;
    }

    if (!isMailConfigured()) {
      res.status(503).json({ ok: false, code: 'MAIL_NOT_CONFIGURED' });
      return;
    }

    const starBar = stars > 0 ? `${'★'.repeat(stars)}${'☆'.repeat(5 - stars)} (${stars}/5)` : '—';
    const emailSubject =
      kind === 'rating'
        ? `[تقييم جديد ${stars}/5] خطة التثبيت والإتقان`
        : `[ملاحظة جديدة - ${CATEGORY_LABELS[category]}] ${subject}`;

    const lines = [
      kind === 'rating' ? 'تقييم جديد لتطبيق خطة التثبيت والإتقان' : 'ملاحظة جديدة من مستخدم التطبيق',
      '--------------------------------------------------',
      `الإصدار: v${appVersion}`,
      `اللغة: ${lang.toUpperCase()}`,
      `التقييم: ${starBar}`,
    ];
    if (kind === 'message') {
      lines.push(`النوع: ${CATEGORY_LABELS[category]}`);
      lines.push(`العنوان: ${subject}`);
    }
    if (replyTo) {
      lines.push(`بريد المرسل للرد (اختياري): ${replyTo}`);
    }
    lines.push('--------------------------------------------------');
    lines.push(message || '(بدون تعليق إضافي)');

    await sendDeveloperEmail({
      subject: emailSubject,
      text: lines.join('\n'),
      replyTo: replyTo || undefined,
    });

    recordFeedbackAttempt(clientIp);
    markFeedbackFingerprint(fingerprint);
    res.json({ ok: true });
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'MAIL_NOT_CONFIGURED') {
      res.status(503).json({ ok: false, code: 'MAIL_NOT_CONFIGURED' });
      return;
    }
    console.error('[Feedback Mail Error]', code || 'SEND_FAILED');
    res.status(502).json({ ok: false, code: 'MAIL_SEND_FAILED' });
  }
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      plugins: [
        {
          name: 'disable-vite-client-ws',
          apply: 'serve',
          enforce: 'post',
          transform(code, id) {
            if (id.replace(/\\/g, '/').includes('/vite/dist/client/client.mjs')) {
              return code
                .replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* HMR WebSocket disabled in middleware mode */'
                )
                .replace(
                  /this\.transport\.send\(payload\)\.catch\(\(err\)\s*=>\s*\{\s*this\.logger\.error\(err\);\s*\}\);/,
                  '/* HMR send disabled in middleware mode */'
                );
            }
          },
        },
      ],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          const normalized = filePath.replace(/\\/g, '/');
          const base = path.basename(normalized);
          if (
            base === 'index.html' ||
            base === 'sw.js' ||
            base === 'registerSW.js' ||
            base === 'manifest.webmanifest' ||
            base === 'version.json'
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (/^workbox-.*\.js$/.test(base)) {
            res.setHeader('Cache-Control', 'no-cache, must-revalidate');
          } else if (normalized.includes('/assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get(
      /^(?!\/(?:api\/|assets\/|sw\.js$|workbox-.*\.js$|registerSW\.js$|manifest\.webmanifest$|version\.json$)).*/,
      (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.sendFile(path.join(distDir, 'index.html'));
      }
    );
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
