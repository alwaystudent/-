import { ALL_SURAHS } from '../data/quranIndex';
import { fetchSurahText, PortionAyah } from './portionAyahs';

export type AudioTafsirSource = 'mukhtasar' | 'tabari';

export interface AudioTafsirTrack {
  id: string;
  source: AudioTafsirSource;
  surahNumber: number;
  surahName: string;
  label: string;
  subtitle: string;
  url: string;
  totalSurahAyahs: number;
  trackFromAyah: number;
  trackToAyah: number;
  portionFromAyah: number;
  portionToAyah: number;
  /** True when the MP3 file covers more ayahs than the session's assigned portion */
  isPartialMatch: boolean;
  /** True when the MP3 file contains the entire surah */
  isFullSurah: boolean;
  /** Character-weighted proportional start (0..1) of the session portion inside this audio file */
  estimatedStartRatio: number;
  /** Character-weighted proportional end (0..1) of the session portion inside this audio file */
  estimatedEndRatio: number;
  /** Optional character lengths indexed by ayahNumber - 1 for per-ayah jumping */
  ayahWeights?: number[];
}

interface Mp3QuranTafsirEntry {
  id: number;
  tafsir_id: number;
  name: string;
  url: string;
  sura_id: number;
}

const pad3 = (n: number) => String(n).padStart(3, '0');

let cachedTabariEntries: Mp3QuranTafsirEntry[] | null = null;
let tabariFetchPromise: Promise<Mp3QuranTafsirEntry[]> | null = null;

async function fetchTabariCatalog(): Promise<Mp3QuranTafsirEntry[]> {
  if (cachedTabariEntries) return cachedTabariEntries;
  if (tabariFetchPromise) return tabariFetchPromise;

  tabariFetchPromise = fetch('https://www.mp3quran.net/api/v3/tafsir?tafsir=1&language=ar')
    .then(async (res) => {
      if (!res.ok) throw new Error('Failed to load tafsir audio catalog');
      const data = await res.json();
      const list = (data?.tafasir?.soar ?? []) as Mp3QuranTafsirEntry[];
      cachedTabariEntries = list;
      return list;
    })
    .finally(() => {
      tabariFetchPromise = null;
    });

  return tabariFetchPromise;
}

/**
 * Parses ayah ranges from Tabari MP3Quran filenames/titles like:
 * "002-1-25.mp3" or "سورة البقرة الايات من 26 الى 43"
 */
function parseTabariRange(entry: Mp3QuranTafsirEntry): { from: number; to: number } | null {
  const urlMatch = entry.url.match(/\/(\d{3})-(\d+)-(\d+)\.mp3$/);
  if (urlMatch) {
    return { from: Number(urlMatch[2]), to: Number(urlMatch[3]) };
  }
  const titleMatch = entry.name.match(/(\d+)\s*(?:الى|إلى|-)\s*(\d+)/);
  if (titleMatch) {
    return { from: Number(titleMatch[1]), to: Number(titleMatch[2]) };
  }
  return null;
}

function getSurahTotalAyahs(surahNumber: number, fallbackMax: number): number {
  return ALL_SURAHS.find((s) => s.number === surahNumber)?.ayahs ?? fallbackMax;
}

/**
 * Computes proportional [startRatio, endRatio] for a sub-range [subFrom, subTo]
 * inside a track covering [trackFrom, trackTo], weighted by actual Quranic text length.
 */
export function computeWeightedRatio(
  trackFrom: number,
  trackTo: number,
  subFrom: number,
  subTo: number,
  ayahWeights?: number[]
): { startRatio: number; endRatio: number } {
  const lo = Math.max(trackFrom, subFrom);
  const hi = Math.min(trackTo, Math.max(lo, subTo));

  if (lo <= trackFrom && hi >= trackTo) {
    return { startRatio: 0, endRatio: 1 };
  }

  let totalWeight = 0;
  let beforeWeight = 0;
  let throughWeight = 0;

  for (let a = trackFrom; a <= trackTo; a++) {
    // Add a tiny floor so very short ayahs still receive realistic tafsir airtime
    const rawLen = ayahWeights?.[a - 1] ?? 40;
    const w = Math.max(28, rawLen);
    totalWeight += w;
    if (a < lo) beforeWeight += w;
    if (a <= hi) throughWeight += w;
  }

  if (totalWeight <= 0) {
    return { startRatio: 0, endRatio: 1 };
  }

  const startRatio = Math.max(0, Math.min(0.98, beforeWeight / totalWeight));
  const endRatio = Math.max(startRatio + 0.02, Math.min(1, throughWeight / totalWeight));
  return { startRatio, endRatio };
}

/**
 * Estimates the exact proportional position (0..1) of a single ayah inside a track.
 */
export function estimateAyahRatioInTrack(track: AudioTafsirTrack, ayahNumber: number): number {
  const { startRatio } = computeWeightedRatio(
    track.trackFromAyah,
    track.trackToAyah,
    ayahNumber,
    ayahNumber,
    track.ayahWeights
  );
  return startRatio;
}

/**
 * Builds real human-recorded Arabic audio tafsir tracks from the web (NO AI TTS)
 * matched to the exact surahs and ayah ranges of the requested session portion.
 */
export async function resolveAudioTafsirTracks(
  ayahs: PortionAyah[],
  source: AudioTafsirSource
): Promise<AudioTafsirTrack[]> {
  if (ayahs.length === 0) return [];

  // Group portion ayahs by surah preserving order and capturing min/max ayah numbers
  const groups = new Map<
    number,
    { surahNumber: number; surahName: string; minAyah: number; maxAyah: number }
  >();

  for (const a of ayahs) {
    const existing = groups.get(a.surahNumber);
    if (!existing) {
      groups.set(a.surahNumber, {
        surahNumber: a.surahNumber,
        surahName: a.surahName,
        minAyah: a.numberInSurah,
        maxAyah: a.numberInSurah,
      });
    } else {
      existing.minAyah = Math.min(existing.minAyah, a.numberInSurah);
      existing.maxAyah = Math.max(existing.maxAyah, a.numberInSurah);
    }
  }

  const orderedGroups = Array.from(groups.values());

  // Fetch cached Quranic text lengths per surah to compute accurate proportional audio boundaries
  const weightsBySurah = new Map<number, number[]>();
  await Promise.all(
    orderedGroups.map(async (g) => {
      try {
        const fullSurah = await fetchSurahText(g.surahNumber);
        weightsBySurah.set(
          g.surahNumber,
          fullSurah.map((a) => a.text.trim().length)
        );
      } catch {
        // Fallback to uniform ayah weights if offline/cached partially
      }
    })
  );

  if (source === 'mukhtasar') {
    return orderedGroups.map((g) => {
      const weights = weightsBySurah.get(g.surahNumber);
      const totalAyahs = getSurahTotalAyahs(g.surahNumber, g.maxAyah);
      const { startRatio, endRatio } = computeWeightedRatio(
        1,
        totalAyahs,
        g.minAyah,
        g.maxAyah,
        weights
      );
      const isPartial = g.minAyah > 1 || g.maxAyah < totalAyahs;

      return {
        id: `mukhtasar-${g.surahNumber}`,
        source: 'mukhtasar',
        surahNumber: g.surahNumber,
        surahName: g.surahName,
        label: isPartial ? `${g.surahName} (${g.minAyah}–${g.maxAyah})` : g.surahName,
        subtitle: 'المختصر في تفسير القرآن الكريم',
        url: `https://archive.org/download/Al-Mkhtsr-Fy-At-Tfsyr/${pad3(g.surahNumber)}.mp3`,
        totalSurahAyahs: totalAyahs,
        trackFromAyah: 1,
        trackToAyah: totalAyahs,
        portionFromAyah: g.minAyah,
        portionToAyah: g.maxAyah,
        isPartialMatch: isPartial,
        isFullSurah: true,
        estimatedStartRatio: startRatio,
        estimatedEndRatio: endRatio,
        ayahWeights: weights,
      };
    });
  }

  // Source: الخلاصة من تفسير الطبري (mp3quran.net, segmented into short ayah ranges across all 114 surahs)
  const catalog = await fetchTabariCatalog();
  const tracks: AudioTafsirTrack[] = [];

  for (const g of orderedGroups) {
    const surahEntries = catalog.filter((entry) => entry.sura_id === g.surahNumber);
    if (surahEntries.length === 0) continue;

    const weights = weightsBySurah.get(g.surahNumber);
    const totalAyahs = getSurahTotalAyahs(g.surahNumber, g.maxAyah);

    const overlapping = surahEntries.filter((entry) => {
      const range = parseTabariRange(entry);
      if (!range) return true; // Full-surah track
      return range.to >= g.minAyah && range.from <= g.maxAyah;
    });

    const chosen = overlapping.length > 0 ? overlapping : [surahEntries[0]];
    for (const entry of chosen) {
      const range = parseTabariRange(entry);
      const trackFrom = range ? range.from : 1;
      const trackTo = range ? range.to : totalAyahs;
      const portionFrom = Math.max(trackFrom, g.minAyah);
      const portionTo = Math.min(trackTo, g.maxAyah);
      const isPartial = portionFrom > trackFrom || portionTo < trackTo;

      const { startRatio, endRatio } = computeWeightedRatio(
        trackFrom,
        trackTo,
        portionFrom,
        portionTo,
        weights
      );

      const cleanLabel = range
        ? `${g.surahName} (${trackFrom}–${trackTo})`
        : `${g.surahName} كاملة`;

      tracks.push({
        id: `tabari-${entry.id}`,
        source: 'tabari',
        surahNumber: g.surahNumber,
        surahName: g.surahName,
        label: cleanLabel,
        subtitle: 'الخلاصة من تفسير الطبري',
        url: entry.url,
        totalSurahAyahs: totalAyahs,
        trackFromAyah: trackFrom,
        trackToAyah: trackTo,
        portionFromAyah: portionFrom,
        portionToAyah: portionTo,
        isPartialMatch: isPartial,
        isFullSurah: !range,
        estimatedStartRatio: startRatio,
        estimatedEndRatio: endRatio,
        ayahWeights: weights,
      });
    }
  }

  return tracks;
}
