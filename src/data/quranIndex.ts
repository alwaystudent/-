import { DayPlan } from '../types/plan';
import {
  getAyahPrefixWeights,
  getPageForGlobalAyah,
  getPageStartAyahIndices,
  getTopicRangesInSpan,
  JUZ_START_AYAH_INDEX,
  LINES_PER_MUSHAF_PAGE,
  TOTAL_QURAN_AYAHS,
} from './quranAyahMetrics';

export interface FullSurahMeta {
  number: number;
  name: string;
  ayahs: number;
  startPage: number;
}

export interface JuzMeta {
  number: number;
  name: string;
  startPage: number;
  endPage: number;
}

// Standard 604-page Madinah Mushaf (Hafs 'an 'Asim)
export const ALL_SURAHS: FullSurahMeta[] = [
  { number: 1, name: 'الفاتحة', ayahs: 7, startPage: 1 },
  { number: 2, name: 'البقرة', ayahs: 286, startPage: 2 },
  { number: 3, name: 'آل عمران', ayahs: 200, startPage: 50 },
  { number: 4, name: 'النساء', ayahs: 176, startPage: 77 },
  { number: 5, name: 'المائدة', ayahs: 120, startPage: 106 },
  { number: 6, name: 'الأنعام', ayahs: 165, startPage: 128 },
  { number: 7, name: 'الأعراف', ayahs: 206, startPage: 151 },
  { number: 8, name: 'الأنفال', ayahs: 75, startPage: 177 },
  { number: 9, name: 'التوبة', ayahs: 129, startPage: 187 },
  { number: 10, name: 'يونس', ayahs: 109, startPage: 208 },
  { number: 11, name: 'هود', ayahs: 123, startPage: 221 },
  { number: 12, name: 'يوسف', ayahs: 111, startPage: 235 },
  { number: 13, name: 'الرعد', ayahs: 43, startPage: 249 },
  { number: 14, name: 'إبراهيم', ayahs: 52, startPage: 255 },
  { number: 15, name: 'الحجر', ayahs: 99, startPage: 262 },
  { number: 16, name: 'النحل', ayahs: 128, startPage: 267 },
  { number: 17, name: 'الإسراء', ayahs: 111, startPage: 282 },
  { number: 18, name: 'الكهف', ayahs: 110, startPage: 293 },
  { number: 19, name: 'مريم', ayahs: 98, startPage: 305 },
  { number: 20, name: 'طه', ayahs: 135, startPage: 312 },
  { number: 21, name: 'الأنبياء', ayahs: 112, startPage: 322 },
  { number: 22, name: 'الحج', ayahs: 78, startPage: 332 },
  { number: 23, name: 'المؤمنون', ayahs: 118, startPage: 342 },
  { number: 24, name: 'النور', ayahs: 64, startPage: 350 },
  { number: 25, name: 'الفرقان', ayahs: 77, startPage: 359 },
  { number: 26, name: 'الشعراء', ayahs: 227, startPage: 367 },
  { number: 27, name: 'النمل', ayahs: 93, startPage: 377 },
  { number: 28, name: 'القصص', ayahs: 88, startPage: 385 },
  { number: 29, name: 'العنكبوت', ayahs: 69, startPage: 396 },
  { number: 30, name: 'الروم', ayahs: 60, startPage: 404 },
  { number: 31, name: 'لقمان', ayahs: 34, startPage: 411 },
  { number: 32, name: 'السجدة', ayahs: 30, startPage: 415 },
  { number: 33, name: 'الأحزاب', ayahs: 73, startPage: 418 },
  { number: 34, name: 'سبأ', ayahs: 54, startPage: 428 },
  { number: 35, name: 'فاطر', ayahs: 45, startPage: 434 },
  { number: 36, name: 'يس', ayahs: 83, startPage: 440 },
  { number: 37, name: 'الصافات', ayahs: 182, startPage: 446 },
  { number: 38, name: 'ص', ayahs: 88, startPage: 453 },
  { number: 39, name: 'الزمر', ayahs: 75, startPage: 458 },
  { number: 40, name: 'غافر', ayahs: 85, startPage: 467 },
  { number: 41, name: 'فصلت', ayahs: 54, startPage: 477 },
  { number: 42, name: 'الشورى', ayahs: 53, startPage: 483 },
  { number: 43, name: 'الزخرف', ayahs: 89, startPage: 489 },
  { number: 44, name: 'الدخان', ayahs: 59, startPage: 496 },
  { number: 45, name: 'الجاثية', ayahs: 37, startPage: 499 },
  { number: 46, name: 'الأحقاف', ayahs: 35, startPage: 502 },
  { number: 47, name: 'محمد', ayahs: 38, startPage: 507 },
  { number: 48, name: 'الفتح', ayahs: 29, startPage: 511 },
  { number: 49, name: 'الحجرات', ayahs: 18, startPage: 515 },
  { number: 50, name: 'ق', ayahs: 45, startPage: 518 },
  { number: 51, name: 'الذاريات', ayahs: 60, startPage: 520 },
  { number: 52, name: 'الطور', ayahs: 49, startPage: 523 },
  { number: 53, name: 'النجم', ayahs: 62, startPage: 526 },
  { number: 54, name: 'القمر', ayahs: 55, startPage: 528 },
  { number: 55, name: 'الرحمن', ayahs: 78, startPage: 531 },
  { number: 56, name: 'الواقعة', ayahs: 96, startPage: 534 },
  { number: 57, name: 'الحديد', ayahs: 29, startPage: 537 },
  { number: 58, name: 'المجادلة', ayahs: 22, startPage: 542 },
  { number: 59, name: 'الحشر', ayahs: 24, startPage: 545 },
  { number: 60, name: 'الممتحنة', ayahs: 13, startPage: 549 },
  { number: 61, name: 'الصف', ayahs: 14, startPage: 551 },
  { number: 62, name: 'الجمعة', ayahs: 11, startPage: 553 },
  { number: 63, name: 'المنافقون', ayahs: 11, startPage: 554 },
  { number: 64, name: 'التغابن', ayahs: 18, startPage: 556 },
  { number: 65, name: 'الطلاق', ayahs: 12, startPage: 558 },
  { number: 66, name: 'التحريم', ayahs: 12, startPage: 560 },
  { number: 67, name: 'الملك', ayahs: 30, startPage: 562 },
  { number: 68, name: 'القلم', ayahs: 52, startPage: 564 },
  { number: 69, name: 'الحاقة', ayahs: 52, startPage: 566 },
  { number: 70, name: 'المعارج', ayahs: 44, startPage: 568 },
  { number: 71, name: 'نوح', ayahs: 28, startPage: 570 },
  { number: 72, name: 'الجن', ayahs: 28, startPage: 572 },
  { number: 73, name: 'المزمل', ayahs: 20, startPage: 574 },
  { number: 74, name: 'المدثر', ayahs: 56, startPage: 575 },
  { number: 75, name: 'القيامة', ayahs: 40, startPage: 577 },
  { number: 76, name: 'الإنسان', ayahs: 31, startPage: 578 },
  { number: 77, name: 'المرسلات', ayahs: 50, startPage: 580 },
  { number: 78, name: 'النبأ', ayahs: 40, startPage: 582 },
  { number: 79, name: 'النازعات', ayahs: 46, startPage: 583 },
  { number: 80, name: 'عبس', ayahs: 42, startPage: 585 },
  { number: 81, name: 'التكوير', ayahs: 29, startPage: 586 },
  { number: 82, name: 'الانفطار', ayahs: 19, startPage: 587 },
  { number: 83, name: 'المطففين', ayahs: 36, startPage: 587 },
  { number: 84, name: 'الانشقاق', ayahs: 25, startPage: 589 },
  { number: 85, name: 'البروج', ayahs: 22, startPage: 590 },
  { number: 86, name: 'الطارق', ayahs: 17, startPage: 591 },
  { number: 87, name: 'الأعلى', ayahs: 19, startPage: 591 },
  { number: 88, name: 'الغاشية', ayahs: 26, startPage: 592 },
  { number: 89, name: 'الفجر', ayahs: 30, startPage: 593 },
  { number: 90, name: 'البلد', ayahs: 20, startPage: 594 },
  { number: 91, name: 'الشمس', ayahs: 15, startPage: 595 },
  { number: 92, name: 'الليل', ayahs: 21, startPage: 595 },
  { number: 93, name: 'الضحى', ayahs: 11, startPage: 596 },
  { number: 94, name: 'الشرح', ayahs: 8, startPage: 596 },
  { number: 95, name: 'التين', ayahs: 8, startPage: 597 },
  { number: 96, name: 'العلق', ayahs: 19, startPage: 597 },
  { number: 97, name: 'القدر', ayahs: 5, startPage: 598 },
  { number: 98, name: 'البينة', ayahs: 8, startPage: 598 },
  { number: 99, name: 'الزلزلة', ayahs: 8, startPage: 599 },
  { number: 100, name: 'العاديات', ayahs: 11, startPage: 599 },
  { number: 101, name: 'القارعة', ayahs: 11, startPage: 600 },
  { number: 102, name: 'التكاثر', ayahs: 8, startPage: 600 },
  { number: 103, name: 'العصر', ayahs: 3, startPage: 601 },
  { number: 104, name: 'الهمزة', ayahs: 9, startPage: 601 },
  { number: 105, name: 'الفيل', ayahs: 5, startPage: 601 },
  { number: 106, name: 'قريش', ayahs: 4, startPage: 602 },
  { number: 107, name: 'الماعون', ayahs: 7, startPage: 602 },
  { number: 108, name: 'الكوثر', ayahs: 3, startPage: 602 },
  { number: 109, name: 'الكافرون', ayahs: 6, startPage: 603 },
  { number: 110, name: 'النصر', ayahs: 3, startPage: 603 },
  { number: 111, name: 'المسد', ayahs: 5, startPage: 603 },
  { number: 112, name: 'الإخلاص', ayahs: 4, startPage: 604 },
  { number: 113, name: 'الفلق', ayahs: 5, startPage: 604 },
  { number: 114, name: 'الناس', ayahs: 6, startPage: 604 },
];

export const ALL_JUZ: JuzMeta[] = [
  { number: 1, name: 'الجزء الأول (آلم)', startPage: 1, endPage: 21 },
  { number: 2, name: 'الجزء الثاني (سيقول)', startPage: 22, endPage: 41 },
  { number: 3, name: 'الجزء الثالث (تلك الرسل)', startPage: 42, endPage: 61 },
  { number: 4, name: 'الجزء الرابع (لن تنالوا)', startPage: 62, endPage: 81 },
  { number: 5, name: 'الجزء الخامس (والمحصنات)', startPage: 82, endPage: 101 },
  { number: 6, name: 'الجزء السادس (لا يحب الله)', startPage: 102, endPage: 121 },
  { number: 7, name: 'الجزء السابع (وإذا سمعوا)', startPage: 122, endPage: 141 },
  { number: 8, name: 'الجزء الثامن (ولو أننا)', startPage: 142, endPage: 161 },
  { number: 9, name: 'الجزء التاسع (قال الملأ)', startPage: 162, endPage: 181 },
  { number: 10, name: 'الجزء العاشر (واعلموا)', startPage: 182, endPage: 201 },
  { number: 11, name: 'الجزء الحادي عشر (يعتذرون)', startPage: 202, endPage: 221 },
  { number: 12, name: 'الجزء الثاني عشر (وما من دابة)', startPage: 222, endPage: 241 },
  { number: 13, name: 'الجزء الثالث عشر (وما أبرئ)', startPage: 242, endPage: 261 },
  { number: 14, name: 'الجزء الرابع عشر (ربما)', startPage: 262, endPage: 281 },
  { number: 15, name: 'الجزء الخامس عشر (سبحان الذي)', startPage: 282, endPage: 301 },
  { number: 16, name: 'الجزء السادس عشر (قال ألم)', startPage: 302, endPage: 321 },
  { number: 17, name: 'الجزء السابع عشر (اقترب)', startPage: 322, endPage: 341 },
  { number: 18, name: 'الجزء الثامن عشر (قد أفلح)', startPage: 342, endPage: 361 },
  { number: 19, name: 'الجزء التاسع عشر (وقال الذين)', startPage: 362, endPage: 381 },
  { number: 20, name: 'الجزء العشرون (أمن خلق)', startPage: 382, endPage: 401 },
  { number: 21, name: 'الجزء الحادي والعشرون (اتل ما أوحي)', startPage: 402, endPage: 421 },
  { number: 22, name: 'الجزء الثاني والعشرون (ومن يقنت)', startPage: 422, endPage: 441 },
  { number: 23, name: 'الجزء الثالث والعشرون (وما لي)', startPage: 442, endPage: 461 },
  { number: 24, name: 'الجزء الرابع والعشرون (فمن أظلم)', startPage: 462, endPage: 481 },
  { number: 25, name: 'الجزء الخامس والعشرون (إليه يرد)', startPage: 482, endPage: 501 },
  { number: 26, name: 'الجزء السادس والعشرون (حم)', startPage: 502, endPage: 521 },
  { number: 27, name: 'الجزء السابع والعشرون (قال فما خطبكم)', startPage: 522, endPage: 541 },
  { number: 28, name: 'الجزء الثامن والعشرون (قد سمع الله)', startPage: 542, endPage: 561 },
  { number: 29, name: 'الجزء التاسع والعشرون (تبارك)', startPage: 562, endPage: 581 },
  { number: 30, name: 'الجزء الثلاثون (عمّ)', startPage: 582, endPage: 604 },
];

export type ScopeMode = 'default' | 'surahs' | 'juz' | 'pages' | 'ayahs';
export type DistributionMode =
  | 'pagesPerDay'
  | 'linesPerDay'
  | 'ayahsPerDay'
  | 'topics'
  | 'totalDays';

export interface PlanScopeConfig {
  mode: ScopeMode;
  fromSurah: number; // 1..114
  toSurah: number; // 1..114
  fromAyah: number; // 1..ayahs
  toAyah: number; // 1..ayahs
  fromJuz: number; // 1..30
  toJuz: number; // 1..30
  fromPage: number; // 1..604
  toPage: number; // 1..604
  pagesPerDay: number; // 1..30
  linesPerDay?: number; // 1..225 (default 15 = 1 page)
  ayahsPerDay?: number; // 1..100 (default 10)
  topicsPerDay?: number; // 1..10 (default 1 thematic passage / ruku)
  distributionMode: DistributionMode;
  targetDays: number; // 1..365
}

export function getSurahEndPage(surahNumber: number): number {
  const idx = ALL_SURAHS.findIndex((s) => s.number === surahNumber);
  if (idx === -1) return 604;
  if (idx === ALL_SURAHS.length - 1) return 604;
  const next = ALL_SURAHS[idx + 1];
  return Math.max(ALL_SURAHS[idx].startPage, next.startPage - 1);
}

export function getSurahByNumber(num: number): FullSurahMeta {
  return ALL_SURAHS.find((s) => s.number === num) ?? ALL_SURAHS[0];
}

export function getJuzByNumber(num: number): JuzMeta {
  return ALL_JUZ.find((j) => j.number === num) ?? ALL_JUZ[0];
}

export function getSurahsOnPageRange(startPage: number, endPage: number): FullSurahMeta[] {
  const lo = Math.max(1, Math.min(startPage, endPage));
  const hi = Math.min(604, Math.max(startPage, endPage));
  return ALL_SURAHS.filter((s) => {
    const sEnd = getSurahEndPage(s.number);
    return s.startPage <= hi && sEnd >= lo;
  });
}

export interface GlobalAyahRef {
  globalIdx: number;
  surahNumber: number;
  surahName: string;
  ayah: number;
  totalSurahAyahs: number;
  page: number;
}

const SURAH_START_GLOBAL: number[] = (() => {
  const starts: number[] = [];
  let acc = 0;
  for (const s of ALL_SURAHS) {
    starts.push(acc);
    acc += s.ayahs;
  }
  return starts;
})();

export function toGlobalAyahIndex(surahNumber: number, ayahNumber: number): number {
  const idx = Math.max(0, Math.min(ALL_SURAHS.length - 1, surahNumber - 1));
  const surah = ALL_SURAHS[idx];
  const safeAyah = Math.max(1, Math.min(surah.ayahs, Math.round(ayahNumber) || 1));
  return SURAH_START_GLOBAL[idx] + safeAyah - 1;
}

export function fromGlobalAyahIndex(globalIdx: number): GlobalAyahRef {
  const clamped = Math.max(0, Math.min(TOTAL_QURAN_AYAHS - 1, Math.round(globalIdx)));
  let lo = 0;
  let hi = ALL_SURAHS.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const start = SURAH_START_GLOBAL[mid];
    const end = start + ALL_SURAHS[mid].ayahs;
    if (clamped >= start && clamped < end) {
      const s = ALL_SURAHS[mid];
      return {
        globalIdx: clamped,
        surahNumber: s.number,
        surahName: s.name,
        ayah: clamped - start + 1,
        totalSurahAyahs: s.ayahs,
        page: getPageForGlobalAyah(clamped),
      };
    }
    if (clamped < start) hi = mid - 1;
    else lo = mid + 1;
  }
  const last = ALL_SURAHS[ALL_SURAHS.length - 1];
  return {
    globalIdx: TOTAL_QURAN_AYAHS - 1,
    surahNumber: last.number,
    surahName: last.name,
    ayah: last.ayahs,
    totalSurahAyahs: last.ayahs,
    page: 604,
  };
}

function formatAyahSpan(fromAyah: number, toAyah: number): string {
  return fromAyah === toAyah ? `${fromAyah}` : `${fromAyah} - ${toAyah}`;
}

/**
 * Formats an exact contiguous ayah range [startIdx..endIdx] (inclusive) strictly on
 * complete ayah boundaries. Output is 100% compatible with parsePortionSegments()
 * and translateQuranRefText().
 */
export function formatGlobalAyahRange(startIdx: number, endIdx: number): string {
  const lo = Math.max(0, Math.min(TOTAL_QURAN_AYAHS - 1, startIdx));
  const hi = Math.max(lo, Math.min(TOTAL_QURAN_AYAHS - 1, endIdx));
  const first = fromGlobalAyahIndex(lo);
  const last = fromGlobalAyahIndex(hi);

  if (first.surahNumber === last.surahNumber) {
    return `${first.surahName} (${formatAyahSpan(first.ayah, last.ayah)})`;
  }

  const surahCount = last.surahNumber - first.surahNumber + 1;
  if (surahCount <= 4) {
    const parts: string[] = [];
    for (let sNum = first.surahNumber; sNum <= last.surahNumber; sNum++) {
      const s = ALL_SURAHS[sNum - 1];
      const aFrom = sNum === first.surahNumber ? first.ayah : 1;
      const aTo = sNum === last.surahNumber ? last.ayah : s.ayahs;
      parts.push(`${s.name} (${formatAyahSpan(aFrom, aTo)})`);
    }
    return parts.join(' + ');
  }

  return `${first.surahName} (${first.ayah}) ← ${last.surahName} (${last.ayah})`;
}

export function getSurahNamesInGlobalRange(startIdx: number, endIdx: number): string[] {
  const lo = Math.max(0, Math.min(TOTAL_QURAN_AYAHS - 1, startIdx));
  const hi = Math.max(lo, Math.min(TOTAL_QURAN_AYAHS - 1, endIdx));
  const first = fromGlobalAyahIndex(lo);
  const last = fromGlobalAyahIndex(hi);
  const names: string[] = [];
  for (let sNum = first.surahNumber; sNum <= last.surahNumber; sNum++) {
    names.push(ALL_SURAHS[sNum - 1].name);
  }
  return names;
}

/**
 * Splits a contiguous global ayah index sequence (may wrap/concatenate ranges) into
 * `bucketCount` balanced contiguous slices strictly on complete ayah boundaries,
 * minimizing weight deviation by exact Quranic letter count.
 */
function splitBalancedIndices(indices: number[], bucketCount: number): Array<[number, number]> {
  const n = indices.length;
  if (n === 0 || bucketCount <= 0) return [];
  const k = Math.min(bucketCount, n);
  if (k === 1) return [[0, n - 1]];

  const ayahPref = getAyahPrefixWeights();
  const pref = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const g = indices[i];
    pref[i + 1] = pref[i] + (ayahPref[g + 1] - ayahPref[g]);
  }
  const total = pref[n];

  // Initial proportional cut selection
  const cuts = new Int32Array(k + 1);
  cuts[0] = 0;
  cuts[k] = n;
  for (let b = 1; b < k; b++) {
    const target = (total * b) / k;
    const minCut = cuts[b - 1] + 1;
    const maxCut = n - (k - b);
    let bestCut = minCut;
    let bestDiff = Math.abs(pref[minCut] - target);
    for (let i = minCut + 1; i <= maxCut; i++) {
      const diff = Math.abs(pref[i] - target);
      if (diff < bestDiff) {
        bestCut = i;
        bestDiff = diff;
      } else if (pref[i] > target && diff > bestDiff) {
        break;
      }
    }
    cuts[b] = bestCut;
  }

  // Local refinement pass to smooth adjacent bucket weight differences
  const ideal = total / k;
  for (let iter = 0; iter < 5; iter++) {
    let changed = false;
    for (let b = 1; b < k; b++) {
      const leftStart = cuts[b - 1];
      const rightEnd = cuts[b + 1];
      const cur = cuts[b];
      const curCost =
        Math.abs(pref[cur] - pref[leftStart] - ideal) +
        Math.abs(pref[rightEnd] - pref[cur] - ideal);

      let best = cur;
      let bestCost = curCost;

      if (cur - 1 > leftStart) {
        const c = cur - 1;
        const cost =
          Math.abs(pref[c] - pref[leftStart] - ideal) +
          Math.abs(pref[rightEnd] - pref[c] - ideal);
        if (cost < bestCost - 1e-6) {
          best = c;
          bestCost = cost;
        }
      }
      if (cur + 1 < rightEnd) {
        const c = cur + 1;
        const cost =
          Math.abs(pref[c] - pref[leftStart] - ideal) +
          Math.abs(pref[rightEnd] - pref[c] - ideal);
        if (cost < bestCost - 1e-6) {
          best = c;
          bestCost = cost;
        }
      }
      if (best !== cur) {
        cuts[b] = best;
        changed = true;
      }
    }
    if (!changed) break;
  }

  const slices: Array<[number, number]> = [];
  for (let b = 0; b < k; b++) {
    slices.push([cuts[b], cuts[b + 1] - 1]);
  }
  return slices;
}

function buildContiguousRange(lo: number, hi: number): number[] {
  const safeLo = Math.max(0, Math.min(TOTAL_QURAN_AYAHS - 1, lo));
  const safeHi = Math.max(safeLo, Math.min(TOTAL_QURAN_AYAHS - 1, hi));
  const out = new Array<number>(safeHi - safeLo + 1);
  for (let i = safeLo; i <= safeHi; i++) out[i - safeLo] = i;
  return out;
}

function formatSliceIndices(indices: number[], sliceStart: number, sliceEnd: number): {
  text: string;
  surahNames: string[];
  startPage: number;
  endPage: number;
} {
  // Group contiguous runs (handles wrapped far-review sequences cleanly too)
  const runs: Array<[number, number]> = [];
  let rStart = indices[sliceStart];
  let rPrev = rStart;
  for (let i = sliceStart + 1; i <= sliceEnd; i++) {
    const val = indices[i];
    if (val === rPrev + 1) {
      rPrev = val;
    } else {
      runs.push([rStart, rPrev]);
      rStart = val;
      rPrev = val;
    }
  }
  runs.push([rStart, rPrev]);

  const text = runs.map(([a, b]) => formatGlobalAyahRange(a, b)).join(' + ');
  const nameSet = new Set<string>();
  let minPage = 604;
  let maxPage = 1;
  for (const [a, b] of runs) {
    for (const name of getSurahNamesInGlobalRange(a, b)) nameSet.add(name);
    const pA = getPageForGlobalAyah(a);
    const pB = getPageForGlobalAyah(b);
    if (pA < minPage) minPage = pA;
    if (pB > maxPage) maxPage = pB;
  }
  return {
    text,
    surahNames: Array.from(nameSet),
    startPage: minPage,
    endPage: maxPage,
  };
}

export function resolveScopeGlobalRange(scope: PlanScopeConfig): {
  startIdx: number;
  endIdx: number;
} {
  if (scope.mode === 'surahs') {
    const lo = Math.max(1, Math.min(114, Math.min(scope.fromSurah, scope.toSurah)));
    const hi = Math.max(lo, Math.min(114, Math.max(scope.fromSurah, scope.toSurah)));
    const sTo = getSurahByNumber(hi);
    return {
      startIdx: toGlobalAyahIndex(lo, 1),
      endIdx: toGlobalAyahIndex(hi, sTo.ayahs),
    };
  }

  if (scope.mode === 'juz') {
    const lo = Math.max(1, Math.min(30, Math.min(scope.fromJuz, scope.toJuz)));
    const hi = Math.max(lo, Math.min(30, Math.max(scope.fromJuz, scope.toJuz)));
    const startIdx = JUZ_START_AYAH_INDEX[lo - 1];
    const endIdx = hi === 30 ? TOTAL_QURAN_AYAHS - 1 : JUZ_START_AYAH_INDEX[hi] - 1;
    return { startIdx, endIdx };
  }

  if (scope.mode === 'pages') {
    const pageStarts = getPageStartAyahIndices();
    const lo = Math.max(1, Math.min(604, Math.min(scope.fromPage, scope.toPage)));
    const hi = Math.max(lo, Math.min(604, Math.max(scope.fromPage, scope.toPage)));
    return {
      startIdx: pageStarts[lo - 1],
      endIdx: Math.max(pageStarts[lo - 1], pageStarts[hi] - 1),
    };
  }

  if (scope.mode === 'ayahs') {
    const sFrom = getSurahByNumber(scope.fromSurah);
    const sTo = getSurahByNumber(scope.toSurah);
    const forward = sFrom.number <= sTo.number;
    const startS = forward ? sFrom : sTo;
    const endS = forward ? sTo : sFrom;
    const aFrom = Math.max(
      1,
      Math.min(startS.ayahs, forward ? scope.fromAyah : scope.toAyah)
    );
    const aTo = Math.max(
      startS.number === endS.number ? aFrom : 1,
      Math.min(endS.ayahs, forward ? scope.toAyah : scope.fromAyah)
    );
    return {
      startIdx: toGlobalAyahIndex(startS.number, aFrom),
      endIdx: toGlobalAyahIndex(endS.number, aTo),
    };
  }

  // Default: Ghafir (40:1) -> An-Nas (114:6)
  return {
    startIdx: toGlobalAyahIndex(40, 1),
    endIdx: toGlobalAyahIndex(114, 6),
  };
}

export function describePageRange(startPage: number, endPage: number): string {
  const pageStarts = getPageStartAyahIndices();
  const lo = Math.max(1, Math.min(604, Math.min(startPage, endPage)));
  const hi = Math.min(604, Math.max(lo, Math.max(startPage, endPage)));
  const gStart = pageStarts[lo - 1];
  const gEnd = Math.max(gStart, pageStarts[hi] - 1);
  return formatGlobalAyahRange(gStart, gEnd);
}

function computeEstimatedDays(
  scope: PlanScopeConfig,
  totalPages: number,
  totalAyahs: number,
  totalTopics: number
): number {
  const safeAyahs = Math.max(1, totalAyahs);
  const clampDays = (d: number) => Math.max(1, Math.min(safeAyahs, Math.min(365, Math.round(d))));

  switch (scope.distributionMode) {
    case 'totalDays':
      return clampDays(scope.targetDays || 1);
    case 'linesPerDay': {
      const perDay = Math.max(1, Math.min(225, Math.round(scope.linesPerDay ?? 15)));
      const totalLines = Math.max(1, Math.round(totalPages * LINES_PER_MUSHAF_PAGE));
      return clampDays(Math.ceil(totalLines / perDay));
    }
    case 'ayahsPerDay': {
      const perDay = Math.max(1, Math.min(100, Math.round(scope.ayahsPerDay ?? 10)));
      return clampDays(Math.ceil(safeAyahs / perDay));
    }
    case 'topics': {
      const perDay = Math.max(1, Math.min(10, Math.round(scope.topicsPerDay ?? 1)));
      return Math.max(1, Math.min(safeAyahs, Math.ceil(Math.max(1, totalTopics) / perDay)));
    }
    case 'pagesPerDay':
    default: {
      const perDay = Math.max(1, Math.min(30, Math.round(scope.pagesPerDay || 1)));
      return clampDays(Math.ceil(totalPages / perDay));
    }
  }
}

export function resolveScopeSummary(scope: PlanScopeConfig): {
  label: string;
  startPage: number;
  endPage: number;
  totalPages: number;
  totalAyahs: number;
  totalLines: number;
  totalTopics: number;
  estimatedDays: number;
} {
  const { startIdx, endIdx } = resolveScopeGlobalRange(scope);
  const totalAyahs = Math.max(1, endIdx - startIdx + 1);
  const totalTopics = Math.max(1, getTopicRangesInSpan(startIdx, endIdx).length);

  if (scope.mode === 'surahs') {
    const lo = Math.min(scope.fromSurah, scope.toSurah);
    const hi = Math.max(scope.fromSurah, scope.toSurah);
    const sFrom = getSurahByNumber(lo);
    const sTo = getSurahByNumber(hi);
    const startPage = sFrom.startPage;
    const endPage = getSurahEndPage(hi);
    const totalPages = Math.max(1, endPage - startPage + 1);
    const totalLines = totalPages * LINES_PER_MUSHAF_PAGE;
    const estimatedDays = computeEstimatedDays(scope, totalPages, totalAyahs, totalTopics);
    return {
      label:
        lo === 1 && hi === 114
          ? 'المصحف كاملاً (الفاتحة ← الناس)'
          : lo === hi
            ? `سورة ${sFrom.name}`
            : `من سورة ${sFrom.name} إلى سورة ${sTo.name}`,
      startPage,
      endPage,
      totalPages,
      totalAyahs,
      totalLines,
      totalTopics,
      estimatedDays,
    };
  }

  if (scope.mode === 'juz') {
    const lo = Math.min(scope.fromJuz, scope.toJuz);
    const hi = Math.max(scope.fromJuz, scope.toJuz);
    const jFrom = getJuzByNumber(lo);
    const jTo = getJuzByNumber(hi);
    const startPage = jFrom.startPage;
    const endPage = jTo.endPage;
    const totalPages = Math.max(1, endPage - startPage + 1);
    const totalLines = totalPages * LINES_PER_MUSHAF_PAGE;
    const estimatedDays = computeEstimatedDays(scope, totalPages, totalAyahs, totalTopics);
    return {
      label:
        lo === 1 && hi === 30
          ? 'المصحف كاملاً (30 جزءاً)'
          : lo === hi
            ? `الجزء ${lo}`
            : `من الجزء ${lo} إلى الجزء ${hi}`,
      startPage,
      endPage,
      totalPages,
      totalAyahs,
      totalLines,
      totalTopics,
      estimatedDays,
    };
  }

  if (scope.mode === 'pages') {
    const startPage = Math.max(1, Math.min(scope.fromPage, scope.toPage));
    const endPage = Math.min(604, Math.max(scope.fromPage, scope.toPage));
    const totalPages = Math.max(1, endPage - startPage + 1);
    const totalLines = totalPages * LINES_PER_MUSHAF_PAGE;
    const estimatedDays = computeEstimatedDays(scope, totalPages, totalAyahs, totalTopics);
    return {
      label:
        startPage === 1 && endPage === 604
          ? 'المصحف كاملاً (604 صفحة)'
          : `من ص ${startPage} إلى ص ${endPage}`,
      startPage,
      endPage,
      totalPages,
      totalAyahs,
      totalLines,
      totalTopics,
      estimatedDays,
    };
  }

  if (scope.mode === 'ayahs') {
    const sFrom = getSurahByNumber(scope.fromSurah);
    const sTo = getSurahByNumber(scope.toSurah);
    const orderedSameOrForward = sFrom.number <= sTo.number;
    const startS = orderedSameOrForward ? sFrom : sTo;
    const endS = orderedSameOrForward ? sTo : sFrom;
    const aFrom = Math.max(1, Math.min(startS.ayahs, orderedSameOrForward ? scope.fromAyah : scope.toAyah));
    const aTo = Math.max(
      startS.number === endS.number ? aFrom : 1,
      Math.min(endS.ayahs, orderedSameOrForward ? scope.toAyah : scope.fromAyah)
    );

    const startPage = getPageForGlobalAyah(startIdx);
    const endPage = Math.max(startPage, getPageForGlobalAyah(endIdx));
    const totalPages = Math.max(1, endPage - startPage + 1);
    const totalLines = totalPages * LINES_PER_MUSHAF_PAGE;
    const estimatedDays = computeEstimatedDays(scope, totalPages, totalAyahs, totalTopics);

    return {
      label:
        startS.number === endS.number
          ? `${startS.name} (${aFrom} - ${aTo})`
          : `${startS.name} (${aFrom}) ← ${endS.name} (${aTo})`,
      startPage,
      endPage,
      totalPages,
      totalAyahs,
      totalLines,
      totalTopics,
      estimatedDays,
    };
  }

  return {
    label: 'من سورة غافر إلى سورة الناس',
    startPage: 467,
    endPage: 604,
    totalPages: 138,
    totalAyahs,
    totalLines: 138 * LINES_PER_MUSHAF_PAGE,
    totalTopics,
    estimatedDays: 23,
  };
}

function buildBalancedDaysFromIndices(
  newIndices: number[],
  farIndices: number[],
  daysCount: number,
  explicitDaySlices?: Array<[number, number]>
): DayPlan[] {
  const daySlices =
    explicitDaySlices && explicitDaySlices.length > 0
      ? explicitDaySlices
      : splitBalancedIndices(newIndices, Math.max(1, Math.min(newIndices.length, daysCount)));
  const safeDays = daySlices.length;
  const farSlices = splitBalancedIndices(farIndices, safeDays);
  const scopeStartRef = fromGlobalAyahIndex(newIndices[0]);
  const startPointLabel = `${scopeStartRef.surahName} (${scopeStartRef.ayah})`;

  const result: DayPlan[] = [];
  let prevDayLabel = 'لا يوجد';

  for (let d = 0; d < daySlices.length; d++) {
    const [dStartIdx, dEndIdx] = daySlices[d];
    const dayGlobalStart = newIndices[dStartIdx];
    const dayGlobalEnd = newIndices[dEndIdx];
    const pStart = getPageForGlobalAyah(dayGlobalStart);
    const pEnd = getPageForGlobalAyah(dayGlobalEnd);
    const dayCountAyahs = dEndIdx - dStartIdx + 1;

    // Split each day's exact ayahs into 3 balanced sessions strictly on complete ayahs
    const dayIndices = newIndices.slice(dStartIdx, dEndIdx + 1);
    let fajrText: string;
    let dhuhrText: string;
    let ishaText: string;

    if (dayCountAyahs >= 3) {
      const sSlices = splitBalancedIndices(dayIndices, 3);
      fajrText = formatSliceIndices(dayIndices, sSlices[0][0], sSlices[0][1]).text;
      dhuhrText = formatSliceIndices(dayIndices, sSlices[1][0], sSlices[1][1]).text;
      ishaText = formatSliceIndices(dayIndices, sSlices[2][0], sSlices[2][1]).text;
    } else if (dayCountAyahs === 2) {
      fajrText = formatGlobalAyahRange(dayIndices[0], dayIndices[0]);
      dhuhrText = formatGlobalAyahRange(dayIndices[1], dayIndices[1]);
      ishaText = formatGlobalAyahRange(dayIndices[0], dayIndices[1]);
    } else {
      const single = formatGlobalAyahRange(dayIndices[0], dayIndices[0]);
      fajrText = single;
      dhuhrText = single;
      ishaText = single;
    }

    const farSlice = farSlices[d];
    const farInfo = farSlice
      ? formatSliceIndices(farIndices, farSlice[0], farSlice[1])
      : {
          text: formatGlobalAyahRange(dayGlobalStart, dayGlobalEnd),
          surahNames: [],
          startPage: pStart,
          endPage: pEnd,
        };

    const endRef = fromGlobalAyahIndex(dayGlobalEnd);
    const endPointLabel = `${endRef.surahName} (${endRef.ayah})`;
    const todayInfo = formatSliceIndices(newIndices, dStartIdx, dEndIdx);
    const tagSet = new Set<string>([...todayInfo.surahNames, ...farInfo.surahNames]);

    result.push({
      day: d + 1,
      pageRange: pStart === pEnd ? `${pStart}` : `${pStart} - ${pEnd}`,
      startPage: pStart,
      endPage: pEnd,
      surahTags: Array.from(tagSet),
      sessions: {
        fajr: {
          yesterdayText: prevDayLabel,
          newText: fajrText,
        },
        dhuhr: {
          newText: dhuhrText,
          farText: farInfo.text,
          farPages:
            farInfo.startPage === farInfo.endPage
              ? `${farInfo.startPage}`
              : `${farInfo.startPage} - ${farInfo.endPage}`,
        },
        isha: {
          newText: ishaText,
          nearLinkText: `${startPointLabel} ← ${endPointLabel}`,
          isFinalPlan: d === daySlices.length - 1,
        },
      },
    });

    prevDayLabel = todayInfo.text;
  }

  return result;
}

/**
 * Builds the balanced default 23-day plan (Ghafir 40:1 -> An-Nas 114:6).
 * Every day and every session starts and ends on a complete ayah with near-equal
 * Quranic letter volume. Far review starts from Al-Hujurat -> An-Nas then Ghafir -> Al-Fath.
 */
export function buildDefaultBalancedPlanDays(): DayPlan[] {
  const newIndices = buildContiguousRange(toGlobalAyahIndex(40, 1), toGlobalAyahIndex(114, 6));
  const farIndices = [
    ...buildContiguousRange(toGlobalAyahIndex(49, 1), toGlobalAyahIndex(114, 6)),
    ...buildContiguousRange(toGlobalAyahIndex(40, 1), toGlobalAyahIndex(48, 29)),
  ];
  return buildBalancedDaysFromIndices(newIndices, farIndices, 23);
}

/**
 * Builds any custom plan with balanced complete-ayah daily & session portions.
 * Works uniformly across surahs, juz, pages, and single/multi-surah ayah scopes.
 */
export function buildCustomPlanDays(scope: PlanScopeConfig): DayPlan[] {
  if (scope.mode === 'default') {
    return buildDefaultBalancedPlanDays();
  }
  const { startIdx, endIdx } = resolveScopeGlobalRange(scope);
  const summary = resolveScopeSummary(scope);
  const newIndices = buildContiguousRange(startIdx, endIdx);
  const daysCount = Math.max(1, Math.min(newIndices.length, summary.estimatedDays));

  // Rotate far review by ~half the scope so far review never clashes with new memorization
  const rotateOffset =
    newIndices.length > 1 ? Math.floor(newIndices.length / 2) : 0;
  const farIndices =
    rotateOffset > 0
      ? [...newIndices.slice(rotateOffset), ...newIndices.slice(0, rotateOffset)]
      : newIndices;

  // For thematic division ('topics'), group exact Quranic ruku passages strictly on complete boundaries
  let explicitTopicSlices: Array<[number, number]> | undefined;
  if (scope.distributionMode === 'topics') {
    const topicRanges = getTopicRangesInSpan(startIdx, endIdx);
    const perDay = Math.max(1, Math.min(10, Math.round(scope.topicsPerDay ?? 1)));
    if (topicRanges.length > 0) {
      const grouped: Array<[number, number]> = [];
      for (let i = 0; i < topicRanges.length; i += perDay) {
        const endTopicIdx = Math.min(topicRanges.length - 1, i + perDay - 1);
        const gLo = topicRanges[i][0];
        const gHi = topicRanges[endTopicIdx][1];
        grouped.push([gLo - startIdx, gHi - startIdx]);
      }
      explicitTopicSlices = grouped;
    }
  }

  return buildBalancedDaysFromIndices(newIndices, farIndices, daysCount, explicitTopicSlices);
}
