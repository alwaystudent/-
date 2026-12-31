import crypto from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';

type FeedbackKind = 'rating' | 'message';
type FeedbackCategory = 'suggestion' | 'bug' | 'praise' | 'other';

interface ChallengePayload {
  n: string;
  t: number;
  a: number;
  b: number;
  h: string;
}

interface ServerlessRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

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

const IS_PROD = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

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

function getSigningSecret(): string {
  const explicit = (process.env.FEEDBACK_SIGNING_SECRET || '').trim();
  if (explicit) return explicit;
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (smtpPass || resendKey) {
    // Domain-separated HMAC derivation keeps tokens verifiable across serverless cold starts
    return crypto
      .createHmac('sha256', smtpPass || resendKey)
      .update('quran-mastery-feedback-challenge-v1')
      .digest('hex');
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

function getHeader(req: ServerlessRequest, name: string): string {
  const val = req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return (val[0] || '').trim();
  return typeof val === 'string' ? val.trim() : '';
}

function normalizeHost(host: string): string {
  return host
    .trim()
    .toLowerCase()
    .replace(/:(443|80)$/, '');
}

function getClientIp(req: ServerlessRequest): string {
  const vercelIp = getHeader(req, 'x-vercel-forwarded-for').split(',')[0]?.trim();
  const forwardedIp = getHeader(req, 'x-forwarded-for').split(',')[0]?.trim();
  const realIp = getHeader(req, 'x-real-ip').trim();
  const socketIp = (req.socket?.remoteAddress || '').trim();
  const raw = vercelIp || forwardedIp || realIp || socketIp || 'unknown';
  return raw.replace(/^::ffff:/, '').slice(0, 64) || 'unknown';
}

function hashShort(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex').slice(0, 16);
}

function signChallengePayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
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

function isAllowedSameOrigin(req: ServerlessRequest): boolean {
  const allowedHosts = new Set<string>();
  const forwardedHost = getHeader(req, 'x-forwarded-host').split(',')[0]?.trim();
  const hostHeader = getHeader(req, 'host');
  if (forwardedHost) allowedHosts.add(normalizeHost(forwardedHost));
  if (hostHeader) allowedHosts.add(normalizeHost(hostHeader));
  if (allowedHosts.size === 0) return false;

  const extractNormalizedHost = (rawUrl: string): string | null => {
    try {
      return normalizeHost(new URL(rawUrl).host);
    } catch {
      return null;
    }
  };

  const origin = getHeader(req, 'origin');
  if (origin) {
    const originHost = extractNormalizedHost(origin);
    return Boolean(originHost && allowedHosts.has(originHost));
  }

  const referer = getHeader(req, 'referer');
  if (referer) {
    const refererHost = extractNormalizedHost(referer);
    return Boolean(refererHost && allowedHosts.has(refererHost));
  }

  const secFetchSite = getHeader(req, 'sec-fetch-site').toLowerCase();
  if (secFetchSite === 'cross-site') return false;
  if (secFetchSite === 'same-origin') return true;

  // Same-origin GET requests often omit Origin/Referer on browsers and PWAs;
  // custom X-Requested-With header still blocks cross-origin requests without CORS.
  if ((req.method || '').toUpperCase() === 'GET') {
    return true;
  }

  return !IS_PROD;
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

  const nodemailer = (await import('nodemailer')).default;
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

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(
  req: ServerlessRequest
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; code: string }> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_FEEDBACK_BODY_BYTES) {
        return { ok: false, status: 413, code: 'PAYLOAD_TOO_LARGE' };
      }
      try {
        return { ok: true, data: JSON.parse(req.body) };
      } catch {
        return { ok: false, status: 400, code: 'INVALID_PAYLOAD' };
      }
    }
    if (typeof req.body === 'object' && req.body !== null) {
      if (Buffer.byteLength(JSON.stringify(req.body), 'utf8') > MAX_FEEDBACK_BODY_BYTES) {
        return { ok: false, status: 413, code: 'PAYLOAD_TOO_LARGE' };
      }
      return { ok: true, data: req.body };
    }
    return { ok: false, status: 400, code: 'INVALID_PAYLOAD' };
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    const finish = (
      result: { ok: true; data: unknown } | { ok: false; status: number; code: string }
    ) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > MAX_FEEDBACK_BODY_BYTES) {
        req.destroy();
        finish({ ok: false, status: 413, code: 'PAYLOAD_TOO_LARGE' });
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        finish({ ok: true, data: text ? JSON.parse(text) : {} });
      } catch {
        finish({ ok: false, status: 400, code: 'INVALID_PAYLOAD' });
      }
    });

    req.on('error', () => {
      finish({ ok: false, status: 400, code: 'INVALID_PAYLOAD' });
    });
  });
}

function isChallengeRequest(req: ServerlessRequest): boolean {
  const url = new URL(req.url || '/', 'http://localhost');
  if (url.pathname.endsWith('/challenge')) return true;
  if (url.searchParams.get('action') === 'challenge') return true;
  const qAction = req.query?.action;
  if (qAction === 'challenge' || (Array.isArray(qAction) && qAction[0] === 'challenge')) {
    return true;
  }
  return false;
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerResponse
): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'GET' && isChallengeRequest(req)) {
    if (getHeader(req, 'x-requested-with') !== 'fetch-feedback' || !isAllowedSameOrigin(req)) {
      sendJson(res, 403, { ok: false, code: 'FORBIDDEN_ORIGIN' });
      return;
    }

    const clientIp = getClientIp(req);
    if (isChallengeRateLimited(clientIp)) {
      sendJson(res, 429, { ok: false, code: 'RATE_LIMITED' });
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

    sendJson(res, 200, {
      ok: true,
      token: `${payloadB64}.${sig}`,
      question: `${a} + ${b}`,
    });
    return;
  }

  if (method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED' });
    return;
  }

  try {
    if (getHeader(req, 'x-requested-with') !== 'fetch-feedback' || !isAllowedSameOrigin(req)) {
      sendJson(res, 403, { ok: false, code: 'FORBIDDEN_ORIGIN' });
      return;
    }

    const contentType = getHeader(req, 'content-type').toLowerCase();
    if (!contentType.includes('application/json')) {
      sendJson(res, 400, { ok: false, code: 'INVALID_CONTENT_TYPE' });
      return;
    }

    const declaredLength = Number(getHeader(req, 'content-length') || '0');
    if (Number.isFinite(declaredLength) && declaredLength > MAX_FEEDBACK_BODY_BYTES) {
      sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE' });
      return;
    }

    const parsedBody = await readJsonBody(req);
    if (!parsedBody.ok) {
      sendJson(res, parsedBody.status, { ok: false, code: parsedBody.code });
      return;
    }

    const raw = parsedBody.data as Record<string, unknown>;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      sendJson(res, 400, { ok: false, code: 'INVALID_PAYLOAD' });
      return;
    }

    const clientIp = getClientIp(req);
    const rateStatus = checkFeedbackRateLimit(clientIp);
    if (rateStatus === 'global') {
      sendJson(res, 429, { ok: false, code: 'GLOBAL_LIMIT' });
      return;
    }
    if (rateStatus === 'cooldown') {
      sendJson(res, 429, { ok: false, code: 'COOLDOWN_ACTIVE' });
      return;
    }
    if (rateStatus === 'limited') {
      sendJson(res, 429, { ok: false, code: 'RATE_LIMITED' });
      return;
    }

    // Silent honeypot drop for automated spam submissions
    if (typeof raw.website === 'string' && raw.website.trim().length > 0) {
      recordFeedbackAttempt(clientIp);
      sendJson(res, 200, { ok: true });
      return;
    }

    const challengeToken = typeof raw.challengeToken === 'string' ? raw.challengeToken : '';
    const challengeResult = verifyFeedbackChallenge(
      challengeToken,
      raw.challengeAnswer,
      clientIp
    );
    if (challengeResult === 'too_fast') {
      sendJson(res, 400, { ok: false, code: 'TOO_FAST' });
      return;
    }
    if (challengeResult === 'expired') {
      sendJson(res, 400, { ok: false, code: 'CHALLENGE_EXPIRED' });
      return;
    }
    if (challengeResult === 'wrong') {
      sendJson(res, 400, { ok: false, code: 'WRONG_CHALLENGE_ANSWER' });
      return;
    }
    if (challengeResult !== 'ok') {
      sendJson(res, 400, { ok: false, code: 'INVALID_CHALLENGE' });
      return;
    }

    const kind: FeedbackKind = raw.kind === 'rating' ? 'rating' : 'message';
    const rawStars = typeof raw.stars === 'number' && Number.isFinite(raw.stars) ? raw.stars : 0;
    const stars = Math.round(rawStars);
    if (stars < 0 || stars > 5 || (kind === 'rating' && stars < 1)) {
      sendJson(res, 400, { ok: false, code: 'INVALID_STARS' });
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
        sendJson(res, 400, { ok: false, code: 'SUBJECT_TOO_SHORT' });
        return;
      }
      if (message.length < 5) {
        sendJson(res, 400, { ok: false, code: 'MESSAGE_TOO_SHORT' });
        return;
      }
    }

    if (countUrls(message) > MAX_URLS_IN_MESSAGE || countUrls(subject) > 1) {
      sendJson(res, 400, { ok: false, code: 'TOO_MANY_LINKS' });
      return;
    }

    let replyTo = '';
    if (typeof raw.replyTo === 'string' && raw.replyTo.trim().length > 0) {
      const candidate = stripControlAndBidiChars(raw.replyTo, false);
      if (!isValidEmail(candidate)) {
        sendJson(res, 400, { ok: false, code: 'INVALID_REPLY_EMAIL' });
        return;
      }
      replyTo = candidate;
    }

    const fingerprint = hashShort(
      `${kind}|${stars}|${category}|${subject.toLowerCase()}|${message.toLowerCase()}`
    );
    if (isDuplicateFeedback(fingerprint)) {
      sendJson(res, 429, { ok: false, code: 'DUPLICATE_FEEDBACK' });
      return;
    }

    if (!isMailConfigured()) {
      sendJson(res, 503, { ok: false, code: 'MAIL_NOT_CONFIGURED' });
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
    sendJson(res, 200, { ok: true });
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'MAIL_NOT_CONFIGURED') {
      sendJson(res, 503, { ok: false, code: 'MAIL_NOT_CONFIGURED' });
      return;
    }
    console.error('[Feedback Mail Error]', code || 'SEND_FAILED');
    sendJson(res, 502, { ok: false, code: 'MAIL_SEND_FAILED' });
  }
}
