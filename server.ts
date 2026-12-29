import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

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
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
