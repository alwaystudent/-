import { PortionAyah } from './portionAyahs';

export type AudioTafsirSource = 'mukhtasar' | 'tabari';

export interface AudioTafsirTrack {
  id: string;
  source: AudioTafsirSource;
  surahNumber: number;
  label: string;
  subtitle: string;
  url: string;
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

  tabariFetchPromise = fetch('https://www.mp3quran.net/api/v3/tafsir?language=ar')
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

/**
 * Builds real human-recorded Arabic audio tafsir tracks from the web (NO AI TTS)
 * matched to the exact surahs and ayah ranges of the requested portion.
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

  if (source === 'mukhtasar') {
    return orderedGroups.map((g) => ({
      id: `mukhtasar-${g.surahNumber}`,
      source: 'mukhtasar',
      surahNumber: g.surahNumber,
      label: `${g.surahName}`,
      subtitle: 'المختصر في تفسير القرآن الكريم (السورة كاملة)',
      url: `https://archive.org/download/Al-Mkhtsr-Fy-At-Tfsyr/${pad3(g.surahNumber)}.mp3`,
    }));
  }

  // Source: الخلاصة من تفسير الطبري (mp3quran.net, segmented by ayah range)
  const catalog = await fetchTabariCatalog();
  const tracks: AudioTafsirTrack[] = [];

  for (const g of orderedGroups) {
    const surahEntries = catalog.filter((entry) => entry.sura_id === g.surahNumber);
    if (surahEntries.length === 0) continue;

    // Pick entries whose ayah range overlaps with [g.minAyah, g.maxAyah]
    const overlapping = surahEntries.filter((entry) => {
      const range = parseTabariRange(entry);
      if (!range) return true; // Full-surah track
      return range.to >= g.minAyah && range.from <= g.maxAyah;
    });

    const chosen = overlapping.length > 0 ? overlapping : [surahEntries[0]];
    for (const entry of chosen) {
      tracks.push({
        id: `tabari-${entry.id}`,
        source: 'tabari',
        surahNumber: g.surahNumber,
        label: entry.name.trim(),
        subtitle: 'الخلاصة من تفسير الطبري',
        url: entry.url,
      });
    }
  }

  return tracks;
}
