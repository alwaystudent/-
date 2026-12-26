// Real-time Arabic Quranic normalization & sliding-window word alignment utility
// Used for live recitation ("سرد") matching inside RecitationTestView.

export type AlignmentSensitivity = 'strict' | 'balanced' | 'flexible';

export type WordMark = 'hidden' | 'correct' | 'error' | 'hinted' | 'revealed';

export type MistakeCategory = 'word' | 'hesitation' | 'swap' | 'skip';

export const MISTAKE_CATEGORY_LABELS: Record<MistakeCategory, string> = {
  word: 'خطأ لفظي / تشكيل',
  hesitation: 'تردد / نسيان',
  swap: 'تبديل / متشابه',
  skip: 'حذف / تخطي كلمة',
};

// Common Uthmani -> Imla'i orthographic replacements after diacritic stripping
const UTHMANI_MAP: Array<[RegExp, string]> = [
  [/الصلوه/g, 'الصلاه'],
  [/صلوه/g, 'صلاه'],
  [/الزكوه/g, 'الزكاه'],
  [/زكوه/g, 'زكاه'],
  [/الحيوه/g, 'الحياه'],
  [/حيوه/g, 'حياه'],
  [/الربوا/g, 'الربا'],
  [/الغدوه/g, 'الغداه'],
  [/السموت/g, 'السماوات'],
  [/سموت/g, 'سماوات'],
  [/السموات/g, 'السماوات'],
  [/سموات/g, 'سماوات'],
  [/الرحمن/g, 'الرحمان'],
  [/ابرهيم/g, 'ابراهيم'],
  [/اسمعيل/g, 'اسماعيل'],
  [/اسحق/g, 'اسحاق'],
  [/سليمن/g, 'سليمان'],
  [/هرون/g, 'هارون'],
  [/داود/g, 'داوود'],
  [/اوليك/g, 'اولئك'],
  [/اولاءك/g, 'اولئك'],
  [/هذا/g, 'هاذا'],
  [/هؤلاء/g, 'هاولاء'],
  [/هولاء/g, 'هاولاء'],
  [/هكذا/g, 'هاكذا'],
  [/ذلك/g, 'ذالك'],
  [/لكن/g, 'لاكن'],
  [/الاه/g, 'اله'],
  [/اله/g, 'اله'],
  [/يايها/g, 'ياايها'],
  [/يأيها/g, 'ياايها'],
  [/ياايها/g, 'ياايها'],
  [/يبني/g, 'يابني'],
  [/يأدم/g, 'ياادم'],
  [/يرب/g, 'يارب'],
  [/رحمت/g, 'رحمه'],
  [/نعمت/g, 'نعمه'],
  [/سنت/g, 'سنه'],
  [/امرات/g, 'امراه'],
  [/شجرت/g, 'شجره'],
  [/لعنت/g, 'لعنه'],
  [/قرت/g, 'قره'],
  [/فطرت/g, 'فطره'],
  [/بقيت/g, 'بقيه'],
  [/جنت/g, 'جنه'],
  [/كلمت/g, 'كلمه'],
  [/ملاك/g, 'ملئك'],
  [/ملائكه/g, 'ملئكه'],
  [/شيا/g, 'شيئا'],
  [/شيء/g, 'شي'],
  [/اليل/g, 'الليل'],
  [/الذى/g, 'الذي'],
  [/التى/g, 'التي'],
  [/باسم/g, 'بسم'],
  [/اسمه/g, 'اسمه'],
  [/السموات/g, 'السماوات'],
  [/سماوات/g, 'سماوات'],
  [/صراط/g, 'سراط'],
  [/الصرط/g, 'الصراط'],
  [/يبسط/g, 'يبصط'],
  [/بسطه/g, 'بصطه'],
  [/مسيطر/g, 'مصيطر'],
  [/ايها/g, 'ايها'],
  [/انما/g, 'انما'],
  [/عما/g, 'عن ما'],
  [/مما/g, 'من ما'],
];

/**
 * Strips Quranic tashkeel, tatweel, pause signs, and normalizes Arabic letter variants
 * so Web Speech API output matches Uthmani Mushaf text accurately.
 *
 * IMPORTANT: Handle `ىٰ` (e.g. عَلَىٰ، إِلَىٰ، مُوسَىٰ، هُدَىٰ) and `وٰ` (e.g. صَلَوٰة، زَكَوٰة)
 * BEFORE converting remaining standalone dagger alifs (`\u0670`) to regular `ا`.
 */
export function normalizeArabicWord(raw: string): string {
  if (!raw) return '';

  let s = raw
    // First remove tatweel and pause/annotation signs, keep dagger alif & letters
    .replace(/[\u0610-\u061A\u06D6-\u06ED\u0640]/g, '')
    // Remove regular harakat EXCEPT dagger alif (\u0670)
    .replace(/[\u064B-\u065F]/g, '')
    // Now fix Uthmani alif-maqsura + dagger-alif (عَلَىٰ -> علي، مُوسَىٰ -> موسي)
    .replace(/ى\u0670/g, 'ي')
    // Fix Uthmani waw + dagger-alif (ٱلصَّلَوٰة -> الصلاه، ٱلزَّكَوٰة -> الزكاه، ٱلْحَيَوٰة -> الحياه)
    .replace(/و\u0670/g, 'ا')
    // Convert remaining standalone dagger alif (ٱلرَّحْمَٰنِ، ذَٰلِكَ، هَٰذَا، سَمَٰوَٰت) to regular alif
    .replace(/\u0670/g, 'ا')
    // Normalize alef variants including alef wasla (ٱ)
    .replace(/[أإآٱٲٳٵ]/g, 'ا')
    // Normalize hamza-on-carrier variants for spoken matching
    .replace(/[ؤ]/g, 'و')
    .replace(/[ئ]/g, 'ي')
    // Normalize ta marbuta and alif maqsura
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    // Keep only Arabic letters & digits
    .replace(/[^\u0621-\u063A\u0641-\u064A0-9]/g, '')
    .trim();

  for (const [pattern, replacement] of UTHMANI_MAP) {
    s = s.replace(pattern, replacement);
  }
  return s.replace(/\s+/g, '');
}

/**
 * Secondary relaxed form that strips a leading "ال" or silent trailing "ا"
 * to reduce false negatives from live speech recognition.
 */
function relaxedArabicForm(norm: string): string {
  return norm
    .replace(/^ال/, '')
    .replace(/وا$/, 'و')
    .replace(/ا$/, '');
}

/** Standard Levenshtein distance between two short strings. */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

/** Returns similarity ratio in [0, 1] between two normalized words. */
export function wordSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const dist = levenshteinDistance(a, b);
  return 1 - dist / maxLen;
}

export function getSimilarityThreshold(sensitivity: AlignmentSensitivity): number {
  switch (sensitivity) {
    case 'strict':
      return 0.88;
    case 'flexible':
      return 0.58;
    case 'balanced':
    default:
      return 0.72;
  }
}

export interface WordMatchResult {
  matched: boolean;
  score: number;
}

/** Checks if a spoken Arabic token matches a target Quranic word under chosen sensitivity. */
export function matchArabicWords(
  spokenRaw: string,
  targetRaw: string,
  sensitivity: AlignmentSensitivity = 'balanced'
): WordMatchResult {
  const spoken = normalizeArabicWord(spokenRaw);
  const target = normalizeArabicWord(targetRaw);
  if (!spoken || !target) return { matched: false, score: 0 };

  if (spoken === target) return { matched: true, score: 1 };

  const threshold = getSimilarityThreshold(sensitivity);
  let score = wordSimilarity(spoken, target);

  // Relaxed comparison helps with "ال" elision or final madd alef in speech-to-text
  if (score < threshold) {
    const rs = relaxedArabicForm(spoken);
    const rt = relaxedArabicForm(target);
    if (rs && rt) {
      if (rs === rt && rs.length >= 2) {
        score = Math.max(score, 0.92);
      } else {
        score = Math.max(score, wordSimilarity(rs, rt) - 0.04);
      }
    }
  }

  // Handle single-word prefix/substring fusion from fast recitation
  if (score < threshold && target.length >= 3 && spoken.length >= target.length) {
    if (spoken.includes(target) && spoken.length - target.length <= 2) {
      score = Math.max(score, 0.82);
    }
  }

  // Short 1-2 letter words need stricter matching unless exact
  if (target.length <= 2 && score < 0.9) {
    return { matched: spoken === target, score: spoken === target ? 1 : score };
  }

  return { matched: score >= threshold, score };
}

export interface AlignmentTargetWord {
  key: string; // e.g. "0-3"
  ayahIdx: number;
  wordIdx: number;
  raw: string;
  normalized: string;
}

export interface AlignmentStepResult {
  nextCursor: number;
  matchedKeys: string[];
  skippedKeys: string[];
  unmatchedTokens: string[];
  matchedIndices: number[];
}

/**
 * Aligns a batch of newly spoken Arabic words sequentially against target words
 * starting at `cursor` using a bounded lookahead window.
 */
export function alignSpokenTokens(
  tokens: string[],
  targetWords: AlignmentTargetWord[],
  startCursor: number,
  sensitivity: AlignmentSensitivity = 'balanced',
  lookahead = 4
): AlignmentStepResult {
  let cursor = Math.max(0, startCursor);
  const matchedKeys: string[] = [];
  const skippedKeys: string[] = [];
  const unmatchedTokens: string[] = [];
  const matchedIndices: number[] = [];

  for (const rawToken of tokens) {
    const cleanToken = normalizeArabicWord(rawToken);
    if (!cleanToken) continue;
    if (cursor >= targetWords.length) break;

    // 0. Allow reciting already-revealed prompt/hint words right behind the cursor
    //    (e.g. when prompt shows 2 words and the reciter naturally begins from word 0!)
    let matchedBack = false;
    const backStart = Math.max(0, cursor - 4);
    for (let bi = backStart; bi < cursor; bi++) {
      const backCheck = matchArabicWords(rawToken, targetWords[bi].raw, sensitivity);
      if (backCheck.matched) {
        matchedKeys.push(targetWords[bi].key);
        matchedIndices.push(bi);
        matchedBack = true;
        break;
      }
    }
    if (matchedBack) {
      continue;
    }

    // 1. Try current cursor word first
    const direct = matchArabicWords(rawToken, targetWords[cursor].raw, sensitivity);
    if (direct.matched) {
      matchedKeys.push(targetWords[cursor].key);
      matchedIndices.push(cursor);
      cursor += 1;
      continue;
    }

    // 2. Check fused two-word match (speech recognition sometimes merges "يا أيها" -> "ياأيها")
    if (cursor + 1 < targetWords.length) {
      const fusedTarget = targetWords[cursor].raw + targetWords[cursor + 1].raw;
      const fused = matchArabicWords(rawToken, fusedTarget, sensitivity);
      if (fused.matched) {
        matchedKeys.push(targetWords[cursor].key, targetWords[cursor + 1].key);
        matchedIndices.push(cursor, cursor + 1);
        cursor += 2;
        continue;
      }
    }

    // 3. Look ahead inside window to detect skipped words
    let foundOffset = -1;
    let bestScore = 0;
    const maxLook = Math.min(lookahead, targetWords.length - cursor - 1);
    for (let offset = 1; offset <= maxLook; offset++) {
      const candidate = matchArabicWords(
        rawToken,
        targetWords[cursor + offset].raw,
        sensitivity
      );
      if (candidate.matched && candidate.score > bestScore) {
        // Require slightly higher confidence when skipping words so noise doesn't jump ahead
        if (offset === 1 || candidate.score >= 0.72 || sensitivity === 'flexible') {
          foundOffset = offset;
          bestScore = candidate.score;
          if (candidate.score >= 0.9) break;
        }
      }
    }

    if (foundOffset > 0) {
      for (let k = 0; k < foundOffset; k++) {
        skippedKeys.push(targetWords[cursor + k].key);
      }
      matchedKeys.push(targetWords[cursor + foundOffset].key);
      matchedIndices.push(cursor + foundOffset);
      cursor += foundOffset + 1;
    } else {
      unmatchedTokens.push(rawToken);
    }
  }

  return {
    nextCursor: cursor,
    matchedKeys,
    skippedKeys,
    unmatchedTokens,
    matchedIndices,
  };
}

/**
 * Computes a refined mastery score (0-100) and Arabic grade label based on
 * correct words, mistakes, and hints.
 */
export function calculateRecitationGrade(params: {
  totalWords: number;
  correctWords: number;
  mistakes: number;
  peeks: number;
  status: 'pending' | 'pass' | 'review' | 'skipped';
}): { score: number; label: string; tone: 'emerald' | 'gold' | 'blue' | 'burgundy' } {
  const { totalWords, correctWords, mistakes, peeks, status } = params;
  if (status === 'skipped') {
    return { score: 0, label: 'متخطى', tone: 'blue' };
  }

  let score: number;
  if (totalWords > 0 && correctWords > 0) {
    const base = (correctWords / totalWords) * 100;
    const mistakePenalty = mistakes * 6;
    const peekPenalty = peeks * 1.5;
    score = Math.max(0, Math.min(100, Math.round(base - mistakePenalty - peekPenalty)));
  } else {
    // Manual grading fallback when user did not mark/align individual words
    const base = status === 'pass' ? 100 : status === 'review' ? 68 : 80;
    const penalty = mistakes * 8 + peeks * 2;
    score = Math.max(0, Math.min(100, Math.round(base - penalty)));
  }

  if (score >= 95) return { score, label: 'ممتاز متقن', tone: 'emerald' };
  if (score >= 85) return { score, label: 'جيد جداً', tone: 'emerald' };
  if (score >= 70) return { score, label: 'جيد يحتاج تثبيت', tone: 'gold' };
  return { score, label: 'يحتاج مراجعة', tone: 'burgundy' };
}
