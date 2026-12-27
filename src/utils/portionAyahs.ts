import { ALL_SURAHS } from '../data/quranIndex';

export interface PortionAyah {
  surahNumber: number;
  surahName: string;
  numberInSurah: number;
  text: string;
  tafsir?: string;
}

export interface ParsedSegment {
  surahNumber: number;
  surahName: string;
  fromAyah: number;
  toAyah: number;
}

const surahTextCache = new Map<number, PortionAyah[]>();
const surahTafsirCache = new Map<number, string[]>();
const pageTextCache = new Map<number, PortionAyah[]>();
const pageTafsirCache = new Map<number, string[]>();

function normalizeArabicName(str: string): string {
  return str
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/^سورة\s+/u, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

const SURAH_LOOKUP = ALL_SURAHS.map((s) => ({
  ...s,
  norm: normalizeArabicName(s.name),
}));

function findSurahByName(rawName: string) {
  const norm = normalizeArabicName(rawName);
  if (!norm) return undefined;
  return (
    SURAH_LOOKUP.find((s) => s.norm === norm) ??
    SURAH_LOOKUP.find((s) => norm.endsWith(s.norm) || s.norm.endsWith(norm))
  );
}

/**
 * Parses labels such as:
 * - "غافر (1 - 16)"
 * - "غافر (78 - 85) + فصلت (1 - 10)"
 * - "البقرة (1) ← البقرة (14)"
 * - "الإخلاص (1 - 4)"
 */
export function parsePortionSegments(newText: string): ParsedSegment[] {
  if (!newText || !newText.trim()) return [];
  const clean = newText.trim();

  // Special case: "سورة (1) ← سورة (14)" same surah arrow range
  const arrowSame = clean.match(
    /([\p{Script=Arabic}\s]+?)\s*\((\d+)\)\s*[←→]\s*([\p{Script=Arabic}\s]+?)\s*\((\d+)\)/u
  );
  if (arrowSame) {
    const s1 = findSurahByName(arrowSame[1]);
    const s2 = findSurahByName(arrowSame[3]);
    const n1 = Number(arrowSame[2]);
    const n2 = Number(arrowSame[4]);
    if (s1 && s2 && s1.number === s2.number) {
      const lo = Math.max(1, Math.min(s1.ayahs, Math.min(n1, n2)));
      const hi = Math.max(lo, Math.min(s1.ayahs, Math.max(n1, n2)));
      return [{ surahNumber: s1.number, surahName: s1.name, fromAyah: lo, toAyah: hi }];
    }
    if (s1 && s2 && s1.number < s2.number) {
      const segs: ParsedSegment[] = [
        {
          surahNumber: s1.number,
          surahName: s1.name,
          fromAyah: Math.max(1, Math.min(s1.ayahs, n1)),
          toAyah: s1.ayahs,
        },
      ];
      for (let num = s1.number + 1; num < s2.number; num++) {
        const mid = ALL_SURAHS.find((x) => x.number === num);
        if (mid) {
          segs.push({
            surahNumber: mid.number,
            surahName: mid.name,
            fromAyah: 1,
            toAyah: mid.ayahs,
          });
        }
      }
      segs.push({
        surahNumber: s2.number,
        surahName: s2.name,
        fromAyah: 1,
        toAyah: Math.max(1, Math.min(s2.ayahs, n2)),
      });
      return segs;
    }
  }

  // Standard pattern: "اسم السورة (1 - 16)" or "اسم السورة (5)"
  const segments: ParsedSegment[] = [];
  const regex = /([\p{Script=Arabic}]+(?:\s+[\p{Script=Arabic}]+){0,2})\s*\((\d+)(?:\s*[-–—]\s*(\d+))?\)/gu;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(clean)) !== null) {
    const rawSurah = match[1].replace(/^(?:من|إلى|الى|و)\s+/u, '').trim();
    const surah = findSurahByName(rawSurah);
    if (!surah) continue;
    const a1 = Number(match[2]);
    const a2 = match[3] ? Number(match[3]) : a1;
    const lo = Math.max(1, Math.min(surah.ayahs, Math.min(a1, a2)));
    const hi = Math.max(lo, Math.min(surah.ayahs, Math.max(a1, a2)));
    segments.push({
      surahNumber: surah.number,
      surahName: surah.name,
      fromAyah: lo,
      toAyah: hi,
    });
  }

  return segments;
}

export async function fetchSurahText(surahNumber: number): Promise<PortionAyah[]> {
  const cached = surahTextCache.get(surahNumber);
  if (cached) return cached;
  const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`);
  if (!res.ok) throw new Error('SURAH_FETCH_FAILED');
  const json = await res.json();
  const sName: string = json?.data?.name ?? '';
  const list: PortionAyah[] = (json?.data?.ayahs ?? []).map(
    (a: { numberInSurah: number; text: string }) => ({
      surahNumber,
      surahName: sName,
      numberInSurah: a.numberInSurah,
      text: a.text,
    })
  );
  surahTextCache.set(surahNumber, list);
  return list;
}

async function fetchSurahTafsir(surahNumber: number): Promise<string[]> {
  const cached = surahTafsirCache.get(surahNumber);
  if (cached) return cached;
  const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/ar.muyassar`);
  if (!res.ok) throw new Error('TAFSIR_FETCH_FAILED');
  const json = await res.json();
  const list: string[] = (json?.data?.ayahs ?? []).map((a: { text: string }) => a.text ?? '');
  surahTafsirCache.set(surahNumber, list);
  return list;
}

async function fetchPageText(pageNum: number): Promise<PortionAyah[]> {
  const cached = pageTextCache.get(pageNum);
  if (cached) return cached;
  const res = await fetch(`https://api.alquran.cloud/v1/page/${pageNum}/quran-uthmani`);
  if (!res.ok) throw new Error('PAGE_FETCH_FAILED');
  const json = await res.json();
  const list: PortionAyah[] = (json?.data?.ayahs ?? []).map(
    (a: { surah: { number: number; name: string }; numberInSurah: number; text: string }) => ({
      surahNumber: a.surah.number,
      surahName: a.surah.name,
      numberInSurah: a.numberInSurah,
      text: a.text,
    })
  );
  pageTextCache.set(pageNum, list);
  return list;
}

async function fetchPageTafsir(pageNum: number): Promise<string[]> {
  const cached = pageTafsirCache.get(pageNum);
  if (cached) return cached;
  const res = await fetch(`https://api.alquran.cloud/v1/page/${pageNum}/ar.muyassar`);
  if (!res.ok) throw new Error('PAGE_TAFSIR_FETCH_FAILED');
  const json = await res.json();
  const list: string[] = (json?.data?.ayahs ?? []).map((a: { text: string }) => a.text ?? '');
  pageTafsirCache.set(pageNum, list);
  return list;
}

export async function fetchPortionAyahs(
  newText: string,
  startPage: number,
  endPage: number,
  includeTafsir = false
): Promise<PortionAyah[]> {
  const segments = parsePortionSegments(newText);

  if (segments.length > 0) {
    const result: PortionAyah[] = [];
    for (const seg of segments) {
      const [ayahs, tafsirs] = await Promise.all([
        fetchSurahText(seg.surahNumber),
        includeTafsir ? fetchSurahTafsir(seg.surahNumber).catch(() => []) : Promise.resolve([]),
      ]);
      for (let i = seg.fromAyah - 1; i < seg.toAyah && i < ayahs.length; i++) {
        result.push({
          ...ayahs[i],
          ...(includeTafsir ? { tafsir: tafsirs[i] ?? '' } : {}),
        });
      }
    }
    if (result.length > 0) return result;
  }

  // Fallback: fetch day's page range (capped to 4 pages for fast loading)
  const pFrom = Math.max(1, Math.min(604, startPage));
  const pTo = Math.max(pFrom, Math.min(604, Math.min(endPage, pFrom + 3)));
  const result: PortionAyah[] = [];
  for (let p = pFrom; p <= pTo; p++) {
    const [ayahs, tafsirs] = await Promise.all([
      fetchPageText(p),
      includeTafsir ? fetchPageTafsir(p).catch(() => []) : Promise.resolve([]),
    ]);
    ayahs.forEach((a, idx) => {
      result.push({
        ...a,
        ...(includeTafsir ? { tafsir: tafsirs[idx] ?? '' } : {}),
      });
    });
  }
  return result;
}
