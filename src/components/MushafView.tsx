import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Columns2,
  ExternalLink,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ALL_JUZ, ALL_SURAHS, getSurahsOnPageRange } from '../data/quranIndex';

export type MushafSource = 'kfgqpc' | 'ayah' | 'text';
export type ReciterId = 'husary_muallim' | 'hudhaify';
export type RepeatMode = 'ayah' | 'page';

interface PageAyah {
  surahNumber: number;
  surahName: string;
  numberInSurah: number;
  text: string;
  tafsir?: string;
}

interface MushafPrefs {
  page: number;
  source: MushafSource;
  reciter: ReciterId;
  speed: number;
  repeatMode: RepeatMode;
  repeatCount: number; // 0 = infinite
  autoNextPage: boolean;
  showTafsir: boolean;
}

interface MushafViewProps {
  todayStartPage: number;
  todayDayNumber: number;
}

const PREFS_KEY = 'quran_mushaf_prefs_v1';

const RECITERS: Record<
  ReciterId,
  { name: string; short: string; folder: string }
> = {
  husary_muallim: {
    name: 'محمود خليل الحصري (المعلم)',
    short: 'الحصري المعلم',
    folder: 'Husary_Muallim_128kbps',
  },
  hudhaify: {
    name: 'علي عبد الرحمن الحذيفي',
    short: 'علي الحذيفي',
    folder: 'Hudhaify_128kbps',
  },
};

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 1.75, 2];
const REPEAT_OPTIONS = [
  { value: 1, label: '×1' },
  { value: 2, label: '×2' },
  { value: 3, label: '×3' },
  { value: 5, label: '×5' },
  { value: 10, label: '×10' },
  { value: 20, label: '×20' },
  { value: 0, label: '∞' },
];

const pad3 = (n: number) => String(n).padStart(3, '0');

function getPrimaryImageUrl(source: Exclude<MushafSource, 'text'>, page: number): string {
  if (source === 'ayah') {
    return `https://quran.ksu.edu.sa/png_big/${page}.png`;
  }
  return `https://files.quran.app/hafs/madani/width_1024/page${pad3(page)}.png`;
}

function getFallbackImageUrl(source: Exclude<MushafSource, 'text'>, page: number): string {
  if (source === 'ayah') {
    return `https://files.quran.app/hafs/madani/width_1024/page${pad3(page)}.png`;
  }
  return `https://quran.ksu.edu.sa/png_big/${page}.png`;
}

function getAudioUrl(reciter: ReciterId, surahNumber: number, ayahNumber: number): string {
  return `https://everyayah.com/data/${RECITERS[reciter].folder}/${pad3(surahNumber)}${pad3(ayahNumber)}.mp3`;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function loadPrefs(fallbackPage: number): MushafPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<MushafPrefs>;
      return {
        page:
          typeof p.page === 'number' && p.page >= 1 && p.page <= 604
            ? Math.round(p.page)
            : fallbackPage,
        source:
          p.source === 'kfgqpc' || p.source === 'ayah' || p.source === 'text'
            ? p.source
            : 'kfgqpc',
        reciter:
          p.reciter === 'husary_muallim' || p.reciter === 'hudhaify'
            ? p.reciter
            : 'husary_muallim',
        speed:
          typeof p.speed === 'number' && SPEED_OPTIONS.includes(p.speed)
            ? p.speed
            : 1,
        repeatMode: p.repeatMode === 'page' ? 'page' : 'ayah',
        repeatCount:
          typeof p.repeatCount === 'number' && p.repeatCount >= 0 && p.repeatCount <= 100
            ? p.repeatCount
            : 1,
        autoNextPage: typeof p.autoNextPage === 'boolean' ? p.autoNextPage : true,
        showTafsir: Boolean(p.showTafsir),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    page: Math.max(1, Math.min(604, fallbackPage || 1)),
    source: 'kfgqpc',
    reciter: 'husary_muallim',
    speed: 1,
    repeatMode: 'ayah',
    repeatCount: 1,
    autoNextPage: true,
    showTafsir: false,
  };
}

export function MushafView({ todayStartPage, todayDayNumber }: MushafViewProps) {
  const [prefs, setPrefs] = useState<MushafPrefs>(() => loadPrefs(todayStartPage));
  const [pageInput, setPageInput] = useState<string>(() => String(loadPrefs(todayStartPage).page));
  const [zoom, setZoom] = useState<number>(1);
  const [dualPage, setDualPage] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Image loading state
  const [imgSrcMap, setImgSrcMap] = useState<Record<number, string>>({});
  const [imgFailed, setImgFailed] = useState<Record<number, boolean>>({});

  // Page ayahs (used for both audio player and interactive text mode)
  const [ayahsCache, setAyahsCache] = useState<Record<number, PageAyah[]>>({});
  const [loadingPageData, setLoadingPageData] = useState<boolean>(false);
  const [pageDataError, setPageDataError] = useState<string | null>(null);

  // Audio playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [audioLoading, setAudioLoading] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [activeAyahIdx, setActiveAyahIdx] = useState<number>(0);
  const [ayahRepeatDone, setAyahRepeatDone] = useState<number>(1);
  const [pageRepeatDone, setPageRepeatDone] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const shouldAutoPlayOnLoadRef = useRef<boolean>(false);

  const currentPage = prefs.page;
  const pageAyahs = ayahsCache[currentPage] ?? [];

  // Save prefs
  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  useEffect(() => {
    setPageInput(String(currentPage));
    setImgFailed({});
    setImgSrcMap({});
  }, [currentPage, prefs.source]);

  // Derived metadata for current page
  const pageSurahs = useMemo(
    () => getSurahsOnPageRange(currentPage, currentPage),
    [currentPage]
  );
  const currentSurah = pageSurahs[0] ?? ALL_SURAHS[0];
  const currentJuz = useMemo(() => {
    return (
      ALL_JUZ.find((j) => currentPage >= j.startPage && currentPage <= j.endPage) ??
      ALL_JUZ[0]
    );
  }, [currentPage]);

  // Fetch exact ayah list (+ optional tafsir) for the active page
  const fetchPageAyahs = useCallback(
    async (pageNum: number, includeTafsir = false): Promise<PageAyah[]> => {
      const existing = ayahsCache[pageNum];
      if (existing && (!includeTafsir || existing.every((a) => a.tafsir !== undefined))) {
        return existing;
      }

      setLoadingPageData(true);
      setPageDataError(null);
      try {
        const res = await fetch(`https://api.alquran.cloud/v1/page/${pageNum}/quran-uthmani`);
        if (!res.ok) throw new Error('HTTP error');
        const json = await res.json();
        const rawAyahs: Array<{
          surah: { number: number; name: string };
          numberInSurah: number;
          text: string;
        }> = json?.data?.ayahs ?? [];

        let tafsirMap: string[] = [];
        if (includeTafsir) {
          try {
            const tRes = await fetch(
              `https://api.alquran.cloud/v1/page/${pageNum}/ar.muyassar`
            );
            if (tRes.ok) {
              const tJson = await tRes.json();
              tafsirMap = (tJson?.data?.ayahs ?? []).map(
                (t: { text: string }) => t.text
              );
            }
          } catch {
            // optional tafsir failure shouldn't block page text/audio
          }
        }

        const mapped: PageAyah[] = rawAyahs.map((a, idx) => ({
          surahNumber: a.surah.number,
          surahName: a.surah.name,
          numberInSurah: a.numberInSurah,
          text: a.text,
          ...(includeTafsir ? { tafsir: tafsirMap[idx] ?? '' } : {}),
        }));

        setAyahsCache((prev) => ({ ...prev, [pageNum]: mapped }));
        return mapped;
      } catch {
        setPageDataError('تعذر جلب بيانات آيات الصفحة. تأكد من الاتصال بالإنترنت.');
        return [];
      } finally {
        setLoadingPageData(false);
      }
    },
    [ayahsCache]
  );

  // Preload current page ayahs so audio starts quickly & text view is instant
  useEffect(() => {
    void fetchPageAyahs(currentPage, prefs.source === 'text' && prefs.showTafsir);
  }, [currentPage, prefs.source, prefs.showTafsir, fetchPageAyahs]);

  // Apply playbackRate immediately whenever speed changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = prefs.speed;
    }
  }, [prefs.speed]);

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setAudioLoading(false);
    setCurrentTime(0);
    shouldAutoPlayOnLoadRef.current = false;
  }, []);

  const playAyahAtIndex = useCallback(
    (list: PageAyah[], idx: number, reciterOverride?: ReciterId) => {
      const ayah = list[idx];
      const audio = audioRef.current;
      if (!ayah || !audio) return;

      const targetReciter = reciterOverride ?? prefs.reciter;
      const url = getAudioUrl(targetReciter, ayah.surahNumber, ayah.numberInSurah);
      setAudioError(null);
      setAudioLoading(true);
      setActiveAyahIdx(idx);

      if (audio.src !== url) {
        audio.src = url;
      } else {
        audio.currentTime = 0;
      }
      audio.playbackRate = prefs.speed;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsPlaying(true);
            setAudioLoading(false);
          })
          .catch(() => {
            setIsPlaying(false);
            setAudioLoading(false);
            setAudioError('اضغط زر التشغيل لبدء التلاوة.');
          });
      }
    },
    [prefs.reciter, prefs.speed]
  );

  // Continue autoplay cleanly when page advances via autoNextPage
  useEffect(() => {
    if (shouldAutoPlayOnLoadRef.current && pageAyahs.length > 0) {
      shouldAutoPlayOnLoadRef.current = false;
      setAyahRepeatDone(1);
      setPageRepeatDone(1);
      playAyahAtIndex(pageAyahs, 0);
    }
  }, [pageAyahs, playAyahAtIndex]);

  const handleTogglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    let list = ayahsCache[currentPage];
    if (!list || list.length === 0) {
      list = await fetchPageAyahs(currentPage, prefs.source === 'text' && prefs.showTafsir);
      if (list.length === 0) return;
    }

    const safeIdx = activeAyahIdx < list.length ? activeAyahIdx : 0;
    if (audio.src && audio.currentTime > 0 && !audio.ended) {
      audio.playbackRate = prefs.speed;
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        playAyahAtIndex(list, safeIdx);
      }
    } else {
      playAyahAtIndex(list, safeIdx);
    }
  }, [
    isPlaying,
    ayahsCache,
    currentPage,
    fetchPageAyahs,
    prefs.source,
    prefs.showTafsir,
    prefs.speed,
    activeAyahIdx,
    playAyahAtIndex,
  ]);

  const handleChangeReciter = (nextReciter: ReciterId) => {
    setPrefs((p) => ({ ...p, reciter: nextReciter }));
    if (isPlaying && pageAyahs.length > 0) {
      playAyahAtIndex(pageAyahs, activeAyahIdx, nextReciter);
    } else if (audioRef.current) {
      audioRef.current.src = '';
    }
  };

  const handleJumpPage = useCallback(
    (next: number, keepPlaying = false) => {
      const clamped = Math.max(1, Math.min(604, Math.round(next)));
      if (clamped === currentPage && !keepPlaying) return;
      if (keepPlaying) {
        shouldAutoPlayOnLoadRef.current = true;
      } else {
        stopAudio();
      }
      setActiveAyahIdx(0);
      setAyahRepeatDone(1);
      setPageRepeatDone(1);
      setAudioError(null);
      setPrefs((p) => ({ ...p, page: clamped }));
    },
    [currentPage, stopAudio]
  );

  const handleAudioEnded = useCallback(() => {
    if (pageAyahs.length === 0) {
      setIsPlaying(false);
      return;
    }

    // 1. Repeat current ayah?
    if (prefs.repeatMode === 'ayah') {
      const canRepeatAyah =
        prefs.repeatCount === 0 || ayahRepeatDone < prefs.repeatCount;
      if (canRepeatAyah) {
        setAyahRepeatDone((c) => c + 1);
        const audio = audioRef.current;
        if (audio) {
          audio.currentTime = 0;
          audio.playbackRate = prefs.speed;
          void audio.play();
        }
        return;
      }
    }

    // 2. Move to next ayah on current page
    const nextIdx = activeAyahIdx + 1;
    if (nextIdx < pageAyahs.length) {
      setAyahRepeatDone(1);
      playAyahAtIndex(pageAyahs, nextIdx);
      return;
    }

    // 3. End of page — repeat page?
    if (prefs.repeatMode === 'page') {
      const canRepeatPage =
        prefs.repeatCount === 0 || pageRepeatDone < prefs.repeatCount;
      if (canRepeatPage) {
        setPageRepeatDone((c) => c + 1);
        setAyahRepeatDone(1);
        playAyahAtIndex(pageAyahs, 0);
        return;
      }
    }

    // 4. Auto advance to next page?
    if (prefs.autoNextPage && currentPage < 604) {
      handleJumpPage(currentPage + 1, true);
      return;
    }

    // Done
    setIsPlaying(false);
    setAyahRepeatDone(1);
    setPageRepeatDone(1);
    setActiveAyahIdx(0);
  }, [
    pageAyahs,
    prefs.repeatMode,
    prefs.repeatCount,
    prefs.speed,
    prefs.autoNextPage,
    ayahRepeatDone,
    pageRepeatDone,
    activeAyahIdx,
    currentPage,
    playAyahAtIndex,
    handleJumpPage,
  ]);

  const handlePrevAyah = () => {
    if (pageAyahs.length === 0) return;
    if (activeAyahIdx > 0) {
      setAyahRepeatDone(1);
      playAyahAtIndex(pageAyahs, activeAyahIdx - 1);
    } else if (currentPage > 1) {
      handleJumpPage(currentPage - 1, isPlaying);
    }
  };

  const handleNextAyah = () => {
    if (pageAyahs.length === 0) return;
    if (activeAyahIdx + 1 < pageAyahs.length) {
      setAyahRepeatDone(1);
      playAyahAtIndex(pageAyahs, activeAyahIdx + 1);
    } else if (currentPage < 604) {
      handleJumpPage(currentPage + 1, isPlaying);
    }
  };

  // Toggle immersive fullscreen (works reliably even inside iframes / iOS)
  const toggleFullscreen = useCallback(async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (containerRef.current?.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        }
      } catch {
        // Fallback CSS fullscreen overlay stays active
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // ignore
      }
    }
  }, [isFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        // keep user intent synced if they hit ESC to leave native fullscreen
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [isFullscreen]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleJumpPage(currentPage + 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleJumpPage(currentPage - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, handleJumpPage, handleTogglePlay, isFullscreen]);

  const handleImageError = (pageNum: number) => {
    if (prefs.source === 'text') return;
    const fallback = getFallbackImageUrl(prefs.source, pageNum);
    if (imgSrcMap[pageNum] !== fallback) {
      setImgSrcMap((prev) => ({ ...prev, [pageNum]: fallback }));
    } else {
      setImgFailed((prev) => ({ ...prev, [pageNum]: true }));
    }
  };

  const activeAyah = pageAyahs[activeAyahIdx];
  const pagesToDisplay =
    dualPage && currentPage < 604 && prefs.source !== 'text'
      ? [currentPage, currentPage + 1]
      : [currentPage];

  const externalKfgqpcUrl = 'https://qurancomplex.gov.sa/';
  const externalAyahUrl = `https://ayah.app/`;

  const repeatBadgeText =
    prefs.repeatCount > 1 || prefs.repeatCount === 0
      ? prefs.repeatMode === 'ayah'
        ? prefs.repeatCount === 0
          ? `آية #${ayahRepeatDone}`
          : `${ayahRepeatDone}/${prefs.repeatCount}`
        : prefs.repeatCount === 0
          ? `صفحة #${pageRepeatDone}`
          : `${pageRepeatDone}/${prefs.repeatCount}`
      : null;

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-[#f4efe2] w-full max-w-full overflow-hidden'
          : 'flex flex-col gap-2 w-full max-w-full min-w-0'
      }
    >
      {/* Hidden HTML5 Audio element */}
      <audio
        ref={audioRef}
        preload="metadata"
        onEnded={handleAudioEnded}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          e.currentTarget.playbackRate = prefs.speed;
        }}
        onWaiting={() => setAudioLoading(true)}
        onCanPlay={() => setAudioLoading(false)}
        onError={() => {
          setAudioLoading(false);
          setIsPlaying(false);
          setAudioError('تعذر تشغيل هذا المقطع الصوتي. تحقق من الاتصال.');
        }}
      />

      {/* Slim Top Mushaf Control Strip */}
      <div
        className={`bg-[#fffdf8] px-2.5 sm:px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 w-full max-w-full ${
          isFullscreen
            ? 'rounded-none border-b-[3px] border-b-[#0d4234]'
            : 'rounded-xl app-frame-subtle'
        }`}
      >
        {/* Source Switcher */}
        <div className="flex items-center gap-1 p-0.5 bg-[#efe8d8] rounded-lg overflow-x-auto max-w-full">
          {(
            [
              { id: 'kfgqpc', label: 'مجمع الملك فهد' },
              { id: 'ayah', label: 'موقع آية' },
              { id: 'text', label: 'نص تفاعلي' },
            ] as const
          ).map((src) => (
            <button
              key={src.id}
              type="button"
              onClick={() => setPrefs((p) => ({ ...p, source: src.id }))}
              className={`h-8 px-2.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                prefs.source === src.id
                  ? 'bg-[#0d4234] text-white shadow-xs'
                  : 'text-[#34423a] hover:bg-[#e5dcc8]'
              }`}
            >
              {src.label}
            </button>
          ))}
        </div>

        {/* Navigation: Surah / Juz / Page / Today's Portion */}
        <div className="flex items-center gap-1.5 flex-wrap min-w-0 max-w-full">
          <select
            aria-label="اختيار السورة"
            value={currentSurah.number}
            onChange={(e) => {
              const s = ALL_SURAHS.find((x) => x.number === Number(e.target.value));
              if (s) handleJumpPage(s.startPage);
            }}
            className="h-8 px-2 rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] text-xs font-semibold text-[#1c2420] focus:border-[#0d4234] focus:outline-none max-w-[130px]"
          >
            {ALL_SURAHS.map((s) => (
              <option key={s.number} value={s.number}>
                {s.number}. {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="اختيار الجزء"
            value={currentJuz.number}
            onChange={(e) => {
              const j = ALL_JUZ.find((x) => x.number === Number(e.target.value));
              if (j) handleJumpPage(j.startPage);
            }}
            className="h-8 px-2 rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] text-xs font-medium text-[#1c2420] focus:border-[#0d4234] focus:outline-none max-w-[115px] hidden sm:block"
          >
            {ALL_JUZ.map((j) => (
              <option key={j.number} value={j.number}>
                الجزء {j.number}
              </option>
            ))}
          </select>

          {/* Page jump input */}
          <form
            className="flex items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number(pageInput);
              if (Number.isFinite(parsed)) handleJumpPage(parsed);
            }}
          >
            <span className="text-[11px] text-[#5b665e] hidden md:inline">ص</span>
            <input
              type="number"
              min={1}
              max={604}
              aria-label="رقم الصفحة"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={() => {
                const parsed = Number(pageInput);
                if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 604) {
                  handleJumpPage(parsed);
                } else {
                  setPageInput(String(currentPage));
                }
              }}
              className="w-14 h-8 px-1.5 rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] text-xs font-bold text-center tabular-nums text-[#0d4234] focus:border-[#0d4234] focus:outline-none"
            />
            <span className="text-[11px] text-[#67716a] tabular-nums">/604</span>
          </form>

          {/* Jump to active plan day */}
          <button
            type="button"
            onClick={() => handleJumpPage(todayStartPage)}
            className="h-8 px-2.5 rounded-lg bg-[#fbf3df] border border-[#e1c78e] text-[#78500c] text-[11px] font-bold hover:bg-[#f2e2ba] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            ورد اليوم {todayDayNumber}
          </button>
        </div>

        {/* Zoom / Dual / Fullscreen / External links */}
        <div className="flex items-center gap-1 shrink-0">
          {prefs.source !== 'text' && (
            <>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
                aria-label="تصغير"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center bg-[#f4eee2] text-[#24302a] hover:bg-[#e5dcc8] cursor-pointer hidden sm:inline-flex"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))}
                aria-label="تكبير"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center bg-[#f4eee2] text-[#24302a] hover:bg-[#e5dcc8] cursor-pointer hidden sm:inline-flex"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDualPage((v) => !v)}
                aria-label="عرض صفحتين"
                title={dualPage ? 'صفحة واحدة' : 'صفحتان'}
                className={`w-8 h-8 rounded-lg items-center justify-center cursor-pointer hidden xl:inline-flex ${
                  dualPage
                    ? 'bg-[#0d4234] text-white'
                    : 'bg-[#f4eee2] text-[#24302a] hover:bg-[#e5dcc8]'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {prefs.source === 'text' && (
            <button
              type="button"
              onClick={() =>
                setPrefs((p) => ({ ...p, showTafsir: !p.showTafsir }))
              }
              className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                prefs.showTafsir
                  ? 'bg-[#0d4234] text-white'
                  : 'bg-[#f4eee2] text-[#24302a] hover:bg-[#e5dcc8]'
              }`}
            >
              التفسير
            </button>
          )}

          <a
            href={prefs.source === 'ayah' ? externalAyahUrl : externalKfgqpcUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={
              prefs.source === 'ayah'
                ? 'فتح موقع آية'
                : 'فتح موقع مجمع الملك فهد'
            }
            className="h-8 px-2 rounded-lg bg-[#f4eee2] text-[#0d4234] hover:bg-[#e5dcc8] inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden md:inline">
              {prefs.source === 'ayah' ? 'موقع آية' : 'المجمع'}
            </span>
          </a>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
            title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
            className="h-8 px-2.5 rounded-lg bg-[#c29124] text-[#11241d] hover:bg-[#d6a536] inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {isFullscreen ? 'تصغير' : 'ملء الشاشة'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Nearly Full-Screen Mushaf Reading Canvas */}
      <div
        className={`relative flex items-center justify-center overflow-auto w-full max-w-full ${
          isFullscreen
            ? 'flex-1 min-h-0'
            : 'h-[calc(100dvh-230px)] min-h-[440px] sm:h-[calc(100dvh-206px)]'
        }`}
      >
        {/* Previous Page Button (Right side in RTL) */}
        <button
          type="button"
          onClick={() => handleJumpPage(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="الصفحة السابقة"
          className="hidden sm:inline-flex sticky right-2 z-10 w-10 h-16 rounded-xl bg-[#fffdf8]/90 hover:bg-[#fffdf8] border border-[#d8ccb0] text-[#0d4234] shadow-sm items-center justify-center disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer shrink-0 transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Center Page Frame */}
        <div className="flex-1 min-w-0 h-full flex items-center justify-center p-1.5 sm:p-2.5 overflow-auto">
          {prefs.source !== 'text' ? (
            <div
              className={`h-full flex items-center justify-center gap-3 ${
                dualPage && currentPage < 604 ? 'flex-row-reverse' : ''
              }`}
              style={
                zoom !== 1
                  ? { transform: `scale(${zoom})`, transformOrigin: 'center center' }
                  : undefined
              }
            >
              {pagesToDisplay.map((pageNum) => {
                const src =
                  imgSrcMap[pageNum] ?? getPrimaryImageUrl(prefs.source as Exclude<MushafSource, 'text'>, pageNum);
                const failed = imgFailed[pageNum];

                if (failed) {
                  return (
                    <div
                      key={pageNum}
                      className="max-w-sm bg-[#fffdf8] border border-[#e3dac4] rounded-xl p-6 text-center space-y-3"
                    >
                      <BookOpen className="w-8 h-8 text-[#996c14] mx-auto" />
                      <p className="text-sm font-bold text-[#1c2420]">
                        تعذر تحميل صورة الصفحة {pageNum}
                      </p>
                      <p className="text-xs text-[#5b665e]">
                        يمكنك التحويل إلى «نص تفاعلي» لقراءة الصفحة وتلاوتها مباشرة، أو فتح المصدر الخارجي.
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPrefs((p) => ({ ...p, source: 'text' }))}
                          className="h-9 px-3.5 rounded-lg bg-[#0d4234] text-white text-xs font-semibold cursor-pointer"
                        >
                          عرض النص التفاعلي
                        </button>
                        <a
                          href={externalKfgqpcUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-9 px-3.5 rounded-lg bg-[#fbf3df] border border-[#e1c78e] text-[#78500c] text-xs font-semibold inline-flex items-center gap-1"
                        >
                          مجمع الملك فهد
                        </a>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={`${prefs.source}-${pageNum}`}
                    className="h-full max-h-full bg-[#fffdf8] app-frame rounded-lg overflow-hidden flex items-center justify-center p-0.5 sm:p-1"
                  >
                    <img
                      src={src}
                      alt={`المصحف الشريف - صفحة ${pageNum}`}
                      onError={() => handleImageError(pageNum)}
                      loading="eager"
                      className="h-full w-auto max-w-full max-h-full object-contain select-none"
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            /* Interactive Ayah-by-Ayah Quranic Text View */
            <div className="w-full max-w-3xl h-full overflow-y-auto bg-[#fffdf8] border border-[#d9c79b] rounded-xl shadow-xs p-5 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#e9dfc7] text-xs text-[#78500c]">
                <span className="font-bold">
                  {pageSurahs.map((s) => `سورة ${s.name}`).join(' · ')}
                </span>
                <span className="tabular-nums font-semibold">
                  الجزء {currentJuz.number} · صفحة {currentPage}
                </span>
              </div>

              {loadingPageData && pageAyahs.length === 0 && (
                <div className="py-16 flex flex-col items-center gap-2 text-[#5b665e]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#0d4234]" />
                  <p className="text-sm">جاري تحميل آيات الصفحة {currentPage}...</p>
                </div>
              )}

              {pageDataError && (
                <div className="py-12 text-center space-y-2 text-sm text-[#8b2626]">
                  <p>{pageDataError}</p>
                  <button
                    type="button"
                    onClick={() => void fetchPageAyahs(currentPage, prefs.showTafsir)}
                    className="h-9 px-4 rounded-lg bg-[#0d4234] text-white text-xs font-semibold cursor-pointer"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              )}

              {pageAyahs.length > 0 && !prefs.showTafsir && (
                <div className="font-quran text-2xl sm:text-[28px] leading-[2.3] text-[#1c2420] text-justify">
                  {pageAyahs.map((ayah, idx) => {
                    const isActive = idx === activeAyahIdx && isPlaying;
                    const showSurahBanner = ayah.numberInSurah === 1;
                    return (
                      <React.Fragment key={`${ayah.surahNumber}-${ayah.numberInSurah}`}>
                        {showSurahBanner && (
                          <div className="my-4 py-2 px-4 rounded-xl bg-[#fbf3df] border border-[#e1c78e] text-center font-sans text-sm font-bold text-[#0d4234]">
                            {ayah.surahName}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setAyahRepeatDone(1);
                            playAyahAtIndex(pageAyahs, idx);
                          }}
                          className={`inline text-right rounded-lg px-1 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#e3ede6] text-[#0d4234]'
                              : 'hover:bg-[#f5ebd3]/60'
                          }`}
                        >
                          {ayah.text}{' '}
                          <span className="inline-block text-sm text-[#996c14] font-sans font-bold tabular-nums px-1">
                            ﴿{ayah.numberInSurah}﴾
                          </span>{' '}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              {pageAyahs.length > 0 && prefs.showTafsir && (
                <div className="divide-y divide-[#efe8d8]">
                  {pageAyahs.map((ayah, idx) => {
                    const isActive = idx === activeAyahIdx && isPlaying;
                    return (
                      <div
                        key={`${ayah.surahNumber}-${ayah.numberInSurah}`}
                        onClick={() => {
                          setAyahRepeatDone(1);
                          playAyahAtIndex(pageAyahs, idx);
                        }}
                        className={`py-4 space-y-2 cursor-pointer rounded-lg px-2 transition-colors ${
                          isActive ? 'bg-[#e3ede6]/70' : 'hover:bg-[#faf6ec]'
                        }`}
                      >
                        <p className="font-quran text-xl sm:text-2xl leading-[2.1] text-[#1c2420]">
                          {ayah.text}{' '}
                          <span className="text-sm text-[#996c14] font-sans font-bold tabular-nums">
                            ﴿{ayah.numberInSurah}﴾
                          </span>
                        </p>
                        {ayah.tafsir && (
                          <p className="text-xs text-[#546058] leading-relaxed bg-[#faf6ec] border border-[#ebe3d0] rounded-lg px-3 py-2">
                            {ayah.tafsir}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Next Page Button (Left side in RTL) */}
        <button
          type="button"
          onClick={() => handleJumpPage(currentPage + 1)}
          disabled={currentPage >= 604}
          aria-label="الصفحة التالية"
          className="hidden sm:inline-flex sticky left-2 z-10 w-10 h-16 rounded-xl bg-[#fffdf8]/90 hover:bg-[#fffdf8] border border-[#d8ccb0] text-[#0d4234] shadow-sm items-center justify-center disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer shrink-0 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      {/* Compact Mobile Page Prev/Next Row */}
      <div className="flex sm:hidden items-center justify-between gap-2 px-1">
        <button
          type="button"
          onClick={() => handleJumpPage(currentPage - 1)}
          disabled={currentPage <= 1}
          className="h-9 px-3 rounded-lg bg-[#fffdf8] border border-[#d8ccb0] text-xs font-semibold text-[#0d4234] inline-flex items-center gap-1 disabled:opacity-35"
        >
          <ChevronRight className="w-4 h-4" />
          <span>السابقة</span>
        </button>
        <span className="text-xs font-bold text-[#1c2420] tabular-nums">
          {currentSurah.name} · ص {currentPage}
        </span>
        <button
          type="button"
          onClick={() => handleJumpPage(currentPage + 1)}
          disabled={currentPage >= 604}
          className="h-9 px-3 rounded-lg bg-[#fffdf8] border border-[#d8ccb0] text-xs font-semibold text-[#0d4234] inline-flex items-center gap-1 disabled:opacity-35"
        >
          <span>التالية</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Compact Recitation Audio Bar (Al-Husary Mu'allim & Ali Al-Hudhaify + Speed + Repeat) */}
      <div
        className={`bg-gradient-to-l from-[#0d4234] via-[#10493a] to-[#0a3328] text-[#fcf7e8] px-3 sm:px-4 py-2.5 flex flex-col lg:flex-row lg:items-center gap-2.5 w-full max-w-full ${
          isFullscreen
            ? 'rounded-none border-t-[3px] border-t-[#d9ae4d]'
            : 'rounded-xl app-frame-hero'
        }`}
      >
        {/* Row 1 / Left: Reciter + Transport */}
        <div className="flex items-center gap-2 min-w-0 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-1 bg-black/20 p-0.5 rounded-lg shrink-0">
            {(Object.keys(RECITERS) as ReciterId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => handleChangeReciter(id)}
                className={`h-8 px-2.5 rounded-md text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  prefs.reciter === id
                    ? 'bg-[#c29124] text-[#11241d]'
                    : 'text-[#dcebe2] hover:bg-white/10'
                }`}
              >
                {RECITERS[id].short}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handlePrevAyah}
              aria-label="الآية السابقة"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleTogglePlay()}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
              className="h-9 px-3.5 rounded-lg bg-[#e3c378] text-[#11241d] hover:bg-[#ecd089] inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {audioLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{isPlaying ? 'إيقاف' : 'تلاوة'}</span>
            </button>
            <button
              type="button"
              onClick={handleNextAyah}
              aria-label="الآية التالية"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            {isPlaying && (
              <button
                type="button"
                onClick={stopAudio}
                aria-label="إيقاف كامل"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
              >
                <Square className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Center: Progress bar & current ayah */}
        <div className="flex-1 min-w-0 flex items-center gap-2">
          <Volume2 className="w-3.5 h-3.5 text-[#e3c378] shrink-0 hidden sm:block" />
          <div className="flex-1 min-w-0 space-y-0.5">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#dcebe2]">
              <span className="truncate font-medium">
                {audioError
                  ? audioError
                  : activeAyah
                    ? `${activeAyah.surahName} · آية ${activeAyah.numberInSurah}`
                    : `صفحة ${currentPage} · ${currentSurah.name}`}
              </span>
              <span className="tabular-nums text-[#f2d488] shrink-0">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>
            <input
              type="range"
              aria-label="تقدم التلاوة"
              min={0}
              max={duration || 1}
              step={0.1}
              value={Math.min(currentTime, duration || 1)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (audioRef.current) {
                  audioRef.current.currentTime = v;
                  setCurrentTime(v);
                }
              }}
              className="w-full h-1.5 accent-[#e3c378] cursor-pointer"
            />
          </div>
        </div>

        {/* Right: Speed & Repeat Controls */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
          {/* Speed */}
          <label className="inline-flex items-center gap-1 text-[11px] text-[#dcebe2]">
            <span>السرعة</span>
            <select
              aria-label="سرعة التلاوة"
              value={prefs.speed}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, speed: Number(e.target.value) }))
              }
              className="h-8 px-1.5 rounded-md bg-black/25 border border-white/20 text-[#f2d488] text-xs font-bold tabular-nums focus:outline-none cursor-pointer"
            >
              {SPEED_OPTIONS.map((s) => (
                <option key={s} value={s} className="bg-[#0d4234] text-white">
                  {s}×
                </option>
              ))}
            </select>
          </label>

          {/* Repeat mode + count */}
          <div className="inline-flex items-center gap-1">
            <Repeat className="w-3.5 h-3.5 text-[#e3c378] shrink-0" />
            <select
              aria-label="نطاق التكرار"
              value={prefs.repeatMode}
              onChange={(e) => {
                setAyahRepeatDone(1);
                setPageRepeatDone(1);
                setPrefs((p) => ({
                  ...p,
                  repeatMode: e.target.value as RepeatMode,
                }));
              }}
              className="h-8 px-1.5 rounded-md bg-black/25 border border-white/20 text-[#fcf7e8] text-[11px] font-semibold focus:outline-none cursor-pointer"
            >
              <option value="ayah" className="bg-[#0d4234] text-white">
                الآية
              </option>
              <option value="page" className="bg-[#0d4234] text-white">
                الصفحة
              </option>
            </select>
            <select
              aria-label="عدد مرات التكرار"
              value={prefs.repeatCount}
              onChange={(e) => {
                setAyahRepeatDone(1);
                setPageRepeatDone(1);
                setPrefs((p) => ({
                  ...p,
                  repeatCount: Number(e.target.value),
                }));
              }}
              className="h-8 px-1.5 rounded-md bg-black/25 border border-white/20 text-[#f2d488] text-xs font-bold tabular-nums focus:outline-none cursor-pointer"
            >
              {REPEAT_OPTIONS.map((o) => (
                <option
                  key={o.value}
                  value={o.value}
                  className="bg-[#0d4234] text-white"
                >
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {repeatBadgeText && (
            <span className="px-2 py-0.5 rounded-md bg-[#c29124]/25 border border-[#e3c378]/40 text-[11px] font-bold text-[#f7e1a5] tabular-nums whitespace-nowrap">
              {repeatBadgeText}
            </span>
          )}

          {/* Auto next page toggle */}
          <button
            type="button"
            onClick={() =>
              setPrefs((p) => ({ ...p, autoNextPage: !p.autoNextPage }))
            }
            title="الانتقال التلقائي للصفحة التالية"
            className={`h-8 px-2 rounded-md text-[11px] font-semibold border whitespace-nowrap cursor-pointer ${
              prefs.autoNextPage
                ? 'bg-[#e3c378]/20 border-[#e3c378]/50 text-[#f7e1a5]'
                : 'bg-black/20 border-white/15 text-[#b7cec1]'
            }`}
          >
            تلقائي
          </button>
        </div>
      </div>
    </div>
  );
}
