import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Hash,
  Headphones,
  Info,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useWakeLock } from '../hooks/useWakeLock';
import { refreshWakeLockNow, setMediaSessionPlaybackState } from '../utils/wakeLock';
import { ALL_JUZ, ALL_SURAHS, getSurahsOnPageRange } from '../data/quranIndex';
import {
  RIWAYAT_LIST,
  getCachedRiwayahPage,
  getRiwayahAudioUrl,
  getRiwayahDef,
  isValidRiwayahId,
  loadRiwayahPages,
  type RiwayahId,
  type RiwayahReciter,
} from '../data/riwayat';
import { RiwayahInfoModal } from './RiwayahInfoModal';
import {
  translateJuzLabel,
  translateSurahName,
  useI18n,
  type TranslationKey,
} from '../i18n';

export type MushafSource = 'kfgqpc' | 'text';
export type ReciterId = string;
export type RepeatMode = 'ayah' | 'range' | 'page' | 'cumulative';

interface PageAyahMeta {
  surahNumber: number;
  surahName: string;
  numberInSurah: number;
}

interface MushafPrefs {
  page: number;
  riwayah: RiwayahId;
  source: MushafSource;
  reciter: ReciterId;
  speed: number;
  repeatMode: RepeatMode;
  ayahRepeatCount: number; // 0 = infinite
  linkRepeatCount: number; // 0 = infinite (cumulative link block)
  blockRepeatCount: number; // 0 = infinite (range / page / final cumulative pass)
  cumulativeWindow: number; // 0 = from range start, >0 = last N ayahs including target
  repeatPauseMs: number; // silence delay between repeats for echoing aloud
  autoNextPage: boolean;
  showTafsir: boolean;
}

interface MushafViewProps {
  todayStartPage: number;
  todayDayNumber: number;
  activePlanRiwayah?: RiwayahId;
  onChangePlanRiwayah?: (riwayah: RiwayahId) => void;
  jumpRequest?: {
    page: number;
    riwayah?: RiwayahId;
    source?: MushafSource;
    showTafsir?: boolean;
    token: number;
  } | null;
}

const PREFS_KEY = 'quran_mushaf_prefs_v1';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 1.75, 2];

const AYAH_REPEAT_PRESETS = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 5, label: '5' },
  { value: 7, label: '7' },
  { value: 10, label: '10' },
  { value: 15, label: '15' },
  { value: 20, label: '20' },
  { value: 0, label: '∞' },
];

const BLOCK_REPEAT_PRESETS = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 5, label: '5' },
  { value: 7, label: '7' },
  { value: 10, label: '10' },
  { value: 0, label: '∞' },
];

const CUMULATIVE_WINDOW_OPTIONS: { value: number; labelKey: TranslationKey }[] = [
  { value: 0, labelKey: 'mushaf.winFull' },
  { value: 2, labelKey: 'mushaf.win2' },
  { value: 3, labelKey: 'mushaf.win3' },
  { value: 5, labelKey: 'mushaf.win5' },
];

const PAUSE_OPTIONS: { value: number; secLabel: string | null }[] = [
  { value: 0, secLabel: null },
  { value: 500, secLabel: '0.5' },
  { value: 1000, secLabel: '1' },
  { value: 2000, secLabel: '2' },
  { value: 3000, secLabel: '3' },
];

const REPEAT_MODES: { id: RepeatMode; labelKey: TranslationKey; hintKey: TranslationKey }[] = [
  { id: 'ayah', labelKey: 'mushaf.mode.ayah', hintKey: 'mushaf.mode.ayahHint' },
  { id: 'range', labelKey: 'mushaf.mode.range', hintKey: 'mushaf.mode.rangeHint' },
  { id: 'page', labelKey: 'mushaf.mode.page', hintKey: 'mushaf.mode.pageHint' },
  { id: 'cumulative', labelKey: 'mushaf.mode.cumulative', hintKey: 'mushaf.mode.cumulativeHint' },
];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function clampCount(val: unknown, fallback: number, allowZero = true): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  const rounded = Math.round(val);
  if (rounded === 0 && allowZero) return 0;
  return Math.max(1, Math.min(50, rounded));
}

function loadPrefs(fallbackPage: number): MushafPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<MushafPrefs> & { repeatCount?: number };
      const mode: RepeatMode =
        p.repeatMode === 'ayah' ||
        p.repeatMode === 'range' ||
        p.repeatMode === 'page' ||
        p.repeatMode === 'cumulative'
          ? p.repeatMode
          : 'ayah';
      const legacyCount = typeof p.repeatCount === 'number' ? p.repeatCount : undefined;
      const riwayah: RiwayahId = isValidRiwayahId(p.riwayah) ? p.riwayah : 'hafs';
      const rDef = getRiwayahDef(riwayah);
      const validReciter = rDef.reciters.some((r) => r.id === p.reciter)
        ? String(p.reciter)
        : rDef.reciters[0].id;
      return {
        page:
          typeof p.page === 'number' && p.page >= 1 && p.page <= 604
            ? Math.round(p.page)
            : fallbackPage,
        riwayah,
        source: 'text',
        reciter: validReciter,
        speed:
          typeof p.speed === 'number' && SPEED_OPTIONS.includes(p.speed)
            ? p.speed
            : 1,
        repeatMode: mode,
        ayahRepeatCount: clampCount(
          p.ayahRepeatCount ?? (mode === 'ayah' ? legacyCount : undefined),
          mode === 'cumulative' ? 3 : 1
        ),
        linkRepeatCount: clampCount(p.linkRepeatCount, 2),
        blockRepeatCount: clampCount(
          p.blockRepeatCount ?? (mode === 'page' ? legacyCount : undefined),
          1
        ),
        cumulativeWindow:
          typeof p.cumulativeWindow === 'number' &&
          [0, 2, 3, 5].includes(p.cumulativeWindow)
            ? p.cumulativeWindow
            : 0,
        repeatPauseMs:
          typeof p.repeatPauseMs === 'number' &&
          PAUSE_OPTIONS.some((o) => o.value === p.repeatPauseMs)
            ? p.repeatPauseMs
            : 0,
        autoNextPage: typeof p.autoNextPage === 'boolean' ? p.autoNextPage : true,
        showTafsir: false,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    page: Math.max(1, Math.min(604, fallbackPage || 1)),
    riwayah: 'hafs',
    source: 'text',
    reciter: 'husary_muallim',
    speed: 1,
    repeatMode: 'ayah',
    ayahRepeatCount: 1,
    linkRepeatCount: 2,
    blockRepeatCount: 1,
    cumulativeWindow: 0,
    repeatPauseMs: 0,
    autoNextPage: true,
    showTafsir: false,
  };
}

function RepeatCountRow({
  label,
  value,
  presets,
  onChange,
  decAria,
  incAria,
}: {
  label: string;
  value: number;
  presets: { value: number; label: string }[];
  onChange: (next: number) => void;
  decAria: string;
  incAria: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#e0ddd1]">{label}</span>
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            aria-label={decAria}
            onClick={() => onChange(value === 0 ? 10 : Math.max(1, value - 1))}
            className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/20 inline-flex items-center justify-center text-[#faf8f1] cursor-pointer"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="min-w-[34px] text-center text-xs font-bold text-[#e7d9ba] tabular-nums">
            {value === 0 ? '∞' : `×${value}`}
          </span>
          <button
            type="button"
            aria-label={incAria}
            onClick={() => onChange(value === 0 ? 1 : Math.min(50, value + 1))}
            className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/20 inline-flex items-center justify-center text-[#faf8f1] cursor-pointer"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        {presets.map((p) => {
          const active = value === p.value;
          return (
            <button
              key={p.value}
              type="button"
              onClick={() => onChange(p.value)}
              className={`h-7 min-w-[30px] px-2 rounded-md text-[11px] font-bold tabular-nums cursor-pointer transition-colors ${
                active
                  ? 'bg-[#dccaa5] text-[#2b2e26]'
                  : 'bg-black/25 text-[#e0ddd1] hover:bg-white/15 border border-white/10'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MushafView({
  todayStartPage,
  todayDayNumber,
  activePlanRiwayah,
  onChangePlanRiwayah,
  jumpRequest,
}: MushafViewProps) {
  const { t, lang, isRTL } = useI18n();
  const [prefs, setPrefs] = useState<MushafPrefs>(() => {
    const base = loadPrefs(todayStartPage);
    const targetRiwayah: RiwayahId =
      jumpRequest?.riwayah && isValidRiwayahId(jumpRequest.riwayah)
        ? jumpRequest.riwayah
        : activePlanRiwayah && isValidRiwayahId(activePlanRiwayah)
          ? activePlanRiwayah
          : base.riwayah;
    const rDef = getRiwayahDef(targetRiwayah);
    const validReciter = rDef.reciters.some((r) => r.id === base.reciter)
      ? base.reciter
      : rDef.reciters[0].id;
    return {
      ...base,
      page: jumpRequest ? Math.max(1, Math.min(604, jumpRequest.page)) : base.page,
      riwayah: targetRiwayah,
      reciter: validReciter,
    };
  });
  const lastSyncedPlanRiwayahRef = useRef<RiwayahId | undefined>(activePlanRiwayah);
  const [pageInput, setPageInput] = useState<string>(() =>
    String(jumpRequest ? Math.max(1, Math.min(604, jumpRequest.page)) : loadPrefs(todayStartPage).page)
  );
  const [repeatPanelOpen, setRepeatPanelOpen] = useState<boolean>(false);
  const [optionsPanelOpen, setOptionsPanelOpen] = useState<boolean>(false);
  const [ayahsPanelOpen, setAyahsPanelOpen] = useState<boolean>(false);
  const [riwayahInfoOpen, setRiwayahInfoOpen] = useState<boolean>(false);

  // Background ayah index metadata (surahNumber + numberInSurah per page) for accurate audio playback & range picking
  const [ayahsCache, setAyahsCache] = useState<Record<string, PageAyahMeta[]>>({});
  const [loadingPageData, setLoadingPageData] = useState<boolean>(false);
  const [pageDataError, setPageDataError] = useState<string | null>(null);

  // Audio playback & repetition state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pauseTimerRef = useRef<number | null>(null);
  const shouldAutoPlayOnLoadRef = useRef<boolean>(false);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [waitingPause, setWaitingPause] = useState<boolean>(false);
  const [audioLoading, setAudioLoading] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  useWakeLock(isPlaying, 'mushaf-audio');
  useEffect(() => {
    setMediaSessionPlaybackState(isPlaying ? 'playing' : 'paused');
    return () => {
      if (isPlaying) setMediaSessionPlaybackState('none');
    };
  }, [isPlaying]);

  // Active ayah and range bounds (0-indexed within current pageAyahs)
  const [activeAyahIdx, setActiveAyahIdx] = useState<number>(0);
  const [rangeStartIdx, setRangeStartIdx] = useState<number>(0);
  const [rangeEndIdx, setRangeEndIdx] = useState<number>(0);

  // Counters
  const [ayahRepeatDone, setAyahRepeatDone] = useState<number>(1);
  const [linkRepeatDone, setLinkRepeatDone] = useState<number>(1);
  const [blockRepeatDone, setBlockRepeatDone] = useState<number>(1);

  // Cumulative progression state
  const [cumTargetIdx, setCumTargetIdx] = useState<number>(0);
  const [cumPhase, setCumPhase] = useState<'single' | 'link'>('single');

  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  const isArabicUI = lang === 'ar' || lang === 'ur';
  const activeRiwayahDef = useMemo(() => getRiwayahDef(prefs.riwayah), [prefs.riwayah]);
  const activeReciter: RiwayahReciter = useMemo(() => {
    return (
      activeRiwayahDef.reciters.find((r) => r.id === prefs.reciter) ??
      activeRiwayahDef.reciters[0]
    );
  }, [activeRiwayahDef, prefs.reciter]);
  const isSurahAudioMode = activeReciter.mode === 'surah';

  const currentPage = prefs.page;
  const currentCacheKey = `${prefs.riwayah}:${currentPage}`;
  const pageAyahs = ayahsCache[currentCacheKey] ?? [];

  const clearPauseTimer = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    setWaitingPause(false);
  }, []);

  useEffect(() => {
    return () => {
      clearPauseTimer();
    };
  }, [clearPauseTimer]);

  // Save prefs
  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  // Apply explicit guided jump requests (e.g. listen to today's portion from Home)
  useEffect(() => {
    if (!jumpRequest) return;
    const targetPage = Math.max(1, Math.min(604, jumpRequest.page));
    const targetRiwayah =
      jumpRequest.riwayah && isValidRiwayahId(jumpRequest.riwayah)
        ? jumpRequest.riwayah
        : undefined;
    if (targetRiwayah) {
      lastSyncedPlanRiwayahRef.current = targetRiwayah;
    }
    setPrefs((prev) => {
      const nextRiwayah = targetRiwayah ?? prev.riwayah;
      const rDef = getRiwayahDef(nextRiwayah);
      const validReciter = rDef.reciters.some((r) => r.id === prev.reciter)
        ? prev.reciter
        : rDef.reciters[0].id;
      return {
        ...prev,
        page: targetPage,
        riwayah: nextRiwayah,
        reciter: validReciter,
      };
    });
    setPageInput(String(targetPage));
  }, [jumpRequest?.token]);

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  // Sync range bounds to newly loaded page ayahs
  useEffect(() => {
    if (pageAyahs.length === 0) return;
    const lastIdx = pageAyahs.length - 1;
    setRangeStartIdx(0);
    setRangeEndIdx(lastIdx);
    setCumTargetIdx(0);
    setCumPhase('single');
    setAyahRepeatDone(1);
    setLinkRepeatDone(1);
    setBlockRepeatDone(1);
  }, [currentPage, pageAyahs.length]);

  const effectiveRange = useMemo(() => {
    const lastIdx = Math.max(0, pageAyahs.length - 1);
    if (prefs.repeatMode === 'range' || prefs.repeatMode === 'cumulative') {
      const start = Math.max(0, Math.min(lastIdx, rangeStartIdx));
      const end = Math.max(start, Math.min(lastIdx, rangeEndIdx));
      return { start, end };
    }
    return { start: 0, end: lastIdx };
  }, [prefs.repeatMode, pageAyahs.length, rangeStartIdx, rangeEndIdx]);

  const currentLinkStartIdx = useMemo(() => {
    if (prefs.repeatMode !== 'cumulative') return effectiveRange.start;
    if (prefs.cumulativeWindow > 0) {
      return Math.max(effectiveRange.start, cumTargetIdx - prefs.cumulativeWindow + 1);
    }
    return effectiveRange.start;
  }, [prefs.repeatMode, prefs.cumulativeWindow, effectiveRange.start, cumTargetIdx]);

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

  // Fetch ayah indices only (no page text or images displayed)
  const fetchPageAyahs = useCallback(
    async (pageNum: number, riwayahOverride?: RiwayahId): Promise<PageAyahMeta[]> => {
      const targetRiwayah = riwayahOverride ?? prefs.riwayah;
      const cacheKey = `${targetRiwayah}:${pageNum}`;
      const existing = ayahsCache[cacheKey];
      if (existing) return existing;

      setLoadingPageData(true);
      setPageDataError(null);
      try {
        const cachedPage = getCachedRiwayahPage(targetRiwayah, pageNum);
        const rawList =
          cachedPage !== null
            ? cachedPage
            : (await loadRiwayahPages(targetRiwayah))[pageNum] ?? [];

        const mapped: PageAyahMeta[] = rawList.map((a) => ({
          surahNumber: a.surahNumber,
          surahName: a.surahName,
          numberInSurah: a.numberInSurah,
        }));

        setAyahsCache((prev) => ({ ...prev, [cacheKey]: mapped }));
        return mapped;
      } catch {
        setPageDataError(t('mushaf.pageDataErr'));
        return [];
      } finally {
        setLoadingPageData(false);
      }
    },
    [ayahsCache, prefs.riwayah, t]
  );

  // Preload current page ayah indices for quick ayah-by-ayah playback & range selection
  useEffect(() => {
    if (!isSurahAudioMode) {
      void fetchPageAyahs(currentPage, prefs.riwayah);
    }
  }, [currentPage, prefs.riwayah, isSurahAudioMode, fetchPageAyahs]);

  // Apply playbackRate immediately whenever speed changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = prefs.speed;
    }
  }, [prefs.speed]);

  const resetCounters = useCallback((startIdx = 0) => {
    setAyahRepeatDone(1);
    setLinkRepeatDone(1);
    setBlockRepeatDone(1);
    setCumTargetIdx(startIdx);
    setCumPhase('single');
  }, []);

  const stopAudio = useCallback(() => {
    clearPauseTimer();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setAudioLoading(false);
    setCurrentTime(0);
    shouldAutoPlayOnLoadRef.current = false;
  }, [clearPauseTimer]);

  const playAyahAtIndex = useCallback(
    (list: PageAyahMeta[], idx: number, reciterOverride?: RiwayahReciter) => {
      clearPauseTimer();
      const ayah = list[idx];
      const audio = audioRef.current;
      if (!audio) return;

      const targetReciter = reciterOverride ?? activeReciter;
      const targetSurah = ayah?.surahNumber ?? currentSurah.number;
      const targetAyahNum = ayah?.numberInSurah ?? 1;
      const url = getRiwayahAudioUrl(targetReciter, targetSurah, targetAyahNum);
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
            setAudioError(t('mushaf.pressPlayErr'));
          });
      }
    },
    [activeReciter, currentSurah.number, prefs.speed, clearPauseTimer, t]
  );

  const schedulePlay = useCallback(
    (list: PageAyahMeta[], idx: number, delayMs: number) => {
      clearPauseTimer();
      if (delayMs <= 0) {
        playAyahAtIndex(list, idx);
        return;
      }
      setWaitingPause(true);
      setIsPlaying(true);
      pauseTimerRef.current = window.setTimeout(() => {
        pauseTimerRef.current = null;
        setWaitingPause(false);
        playAyahAtIndex(list, idx);
      }, delayMs);
    },
    [clearPauseTimer, playAyahAtIndex]
  );

  // Continue autoplay cleanly when page advances via autoNextPage
  useEffect(() => {
    if (shouldAutoPlayOnLoadRef.current && (isSurahAudioMode || pageAyahs.length > 0)) {
      shouldAutoPlayOnLoadRef.current = false;
      resetCounters(0);
      playAyahAtIndex(pageAyahs, 0);
    }
  }, [isSurahAudioMode, pageAyahs, playAyahAtIndex, resetCounters]);

  const handleTogglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (waitingPause) {
      clearPauseTimer();
      setIsPlaying(false);
      return;
    }

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    refreshWakeLockNow();

    let list = ayahsCache[currentCacheKey];
    if (!isSurahAudioMode && (!list || list.length === 0)) {
      list = await fetchPageAyahs(currentPage, prefs.riwayah);
      if (list.length === 0) return;
    }
    const safeList = list ?? [];

    if (isSurahAudioMode) {
      if (audio.src && audio.currentTime > 0 && !audio.ended) {
        audio.playbackRate = prefs.speed;
        try {
          await audio.play();
          setIsPlaying(true);
        } catch {
          playAyahAtIndex(safeList, 0);
        }
      } else {
        playAyahAtIndex(safeList, 0);
      }
      return;
    }

    const useBounds =
      prefs.repeatMode === 'range' || prefs.repeatMode === 'cumulative';
    const maxIdx = Math.max(0, safeList.length - 1);
    const minBound = useBounds ? Math.max(0, Math.min(maxIdx, rangeStartIdx)) : 0;
    const maxBound = useBounds
      ? Math.max(minBound, Math.min(maxIdx, rangeEndIdx))
      : maxIdx;
    const safeIdx =
      activeAyahIdx >= minBound && activeAyahIdx <= maxBound
        ? activeAyahIdx
        : minBound;

    if (audio.src && audio.currentTime > 0 && !audio.ended && safeIdx === activeAyahIdx) {
      audio.playbackRate = prefs.speed;
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        playAyahAtIndex(safeList, safeIdx);
      }
    } else {
      if (safeIdx !== activeAyahIdx) {
        resetCounters(safeIdx);
      }
      playAyahAtIndex(safeList, safeIdx);
    }
  }, [
    waitingPause,
    clearPauseTimer,
    isPlaying,
    ayahsCache,
    currentCacheKey,
    isSurahAudioMode,
    currentPage,
    fetchPageAyahs,
    prefs.riwayah,
    prefs.repeatMode,
    prefs.speed,
    rangeStartIdx,
    rangeEndIdx,
    activeAyahIdx,
    playAyahAtIndex,
    resetCounters,
  ]);

  const handleChangeReciter = (nextReciterId: ReciterId) => {
    const nextDef =
      activeRiwayahDef.reciters.find((r) => r.id === nextReciterId) ??
      activeRiwayahDef.reciters[0];
    setPrefs((p) => ({ ...p, reciter: nextDef.id }));
    if (isPlaying && (pageAyahs.length > 0 || nextDef.mode === 'surah')) {
      playAyahAtIndex(pageAyahs, activeAyahIdx, nextDef);
    } else if (audioRef.current) {
      audioRef.current.src = '';
    }
  };

  const handleChangeRiwayah = (nextRiwayah: RiwayahId) => {
    if (nextRiwayah === prefs.riwayah) return;
    stopAudio();
    if (audioRef.current) {
      audioRef.current.src = '';
    }
    const nextDef = getRiwayahDef(nextRiwayah);
    setActiveAyahIdx(0);
    resetCounters(0);
    setAudioError(null);
    setPageDataError(null);
    lastSyncedPlanRiwayahRef.current = nextRiwayah;
    setPrefs((p) => ({
      ...p,
      riwayah: nextRiwayah,
      reciter: nextDef.reciters[0].id,
    }));
    onChangePlanRiwayah?.(nextRiwayah);
  };

  // Keep player synced when the active plan's linked Riwayah changes externally
  useEffect(() => {
    if (!activePlanRiwayah || !isValidRiwayahId(activePlanRiwayah)) return;
    if (lastSyncedPlanRiwayahRef.current === activePlanRiwayah) return;
    lastSyncedPlanRiwayahRef.current = activePlanRiwayah;
    if (activePlanRiwayah === prefs.riwayah) return;
    stopAudio();
    if (audioRef.current) {
      audioRef.current.src = '';
    }
    const nextDef = getRiwayahDef(activePlanRiwayah);
    setActiveAyahIdx(0);
    resetCounters(0);
    setAudioError(null);
    setPageDataError(null);
    setPrefs((p) => ({
      ...p,
      riwayah: activePlanRiwayah,
      reciter: nextDef.reciters.some((r) => r.id === p.reciter)
        ? p.reciter
        : nextDef.reciters[0].id,
    }));
  }, [activePlanRiwayah, prefs.riwayah, stopAudio, resetCounters]);

  const handleJumpPage = useCallback(
    (next: number, keepPlaying = false) => {
      const clamped = Math.max(1, Math.min(604, Math.round(next)));
      if (clamped === currentPage && !keepPlaying) return;
      if (keepPlaying) {
        clearPauseTimer();
        shouldAutoPlayOnLoadRef.current = true;
      } else {
        stopAudio();
      }
      setActiveAyahIdx(0);
      resetCounters(0);
      setAudioError(null);
      setPrefs((p) => ({ ...p, page: clamped }));
    },
    [currentPage, clearPauseTimer, stopAudio, resetCounters]
  );

  const handleAudioEnded = useCallback(() => {
    if (isSurahAudioMode) {
      if (prefs.autoNextPage && currentSurah.number < 114) {
        const nextSurah = ALL_SURAHS.find((s) => s.number === currentSurah.number + 1);
        if (nextSurah) {
          handleJumpPage(nextSurah.startPage, true);
          return;
        }
      }
      setIsPlaying(false);
      setCurrentTime(0);
      return;
    }

    if (pageAyahs.length === 0) {
      setIsPlaying(false);
      return;
    }

    const { start, end } = effectiveRange;
    const pauseMs = prefs.repeatPauseMs;

    // --- CUMULATIVE REPETITION ENGINE ---
    if (prefs.repeatMode === 'cumulative') {
      const target = Math.max(start, Math.min(end, cumTargetIdx));
      const linkStart =
        prefs.cumulativeWindow > 0
          ? Math.max(start, target - prefs.cumulativeWindow + 1)
          : start;

      if (cumPhase === 'single') {
        const canRepeatSingle =
          prefs.ayahRepeatCount === 0 || ayahRepeatDone < prefs.ayahRepeatCount;
        if (canRepeatSingle) {
          setAyahRepeatDone((c) => c + 1);
          schedulePlay(pageAyahs, target, pauseMs);
          return;
        }

        if (target > linkStart) {
          setCumPhase('link');
          setLinkRepeatDone(1);
          setAyahRepeatDone(1);
          schedulePlay(pageAyahs, linkStart, pauseMs);
          return;
        }

        if (target + 1 <= end) {
          setCumTargetIdx(target + 1);
          setCumPhase('single');
          setAyahRepeatDone(1);
          setLinkRepeatDone(1);
          schedulePlay(pageAyahs, target + 1, pauseMs);
          return;
        }
      } else {
        if (activeAyahIdx < target) {
          playAyahAtIndex(pageAyahs, activeAyahIdx + 1);
          return;
        }

        const canRepeatLink =
          prefs.linkRepeatCount === 0 || linkRepeatDone < prefs.linkRepeatCount;
        if (canRepeatLink) {
          setLinkRepeatDone((c) => c + 1);
          schedulePlay(pageAyahs, linkStart, pauseMs);
          return;
        }

        if (target + 1 <= end) {
          setCumTargetIdx(target + 1);
          setCumPhase('single');
          setAyahRepeatDone(1);
          setLinkRepeatDone(1);
          schedulePlay(pageAyahs, target + 1, pauseMs);
          return;
        }
      }

      const canRepeatBlock =
        prefs.blockRepeatCount === 0 || blockRepeatDone < prefs.blockRepeatCount;
      if (canRepeatBlock) {
        setBlockRepeatDone((c) => c + 1);
        setCumTargetIdx(start);
        setCumPhase('single');
        setAyahRepeatDone(1);
        setLinkRepeatDone(1);
        schedulePlay(pageAyahs, start, pauseMs);
        return;
      }

      if (prefs.autoNextPage && currentPage < 604) {
        handleJumpPage(currentPage + 1, true);
        return;
      }

      setIsPlaying(false);
      resetCounters(start);
      setActiveAyahIdx(start);
      return;
    }

    // --- STANDARD MODES: ayah / range / page ---
    const canRepeatAyah =
      prefs.ayahRepeatCount === 0 || ayahRepeatDone < prefs.ayahRepeatCount;
    if (canRepeatAyah) {
      setAyahRepeatDone((c) => c + 1);
      schedulePlay(pageAyahs, activeAyahIdx, pauseMs);
      return;
    }

    const nextIdx = activeAyahIdx + 1;
    if (nextIdx <= end) {
      setAyahRepeatDone(1);
      schedulePlay(pageAyahs, nextIdx, pauseMs);
      return;
    }

    if (prefs.repeatMode === 'range' || prefs.repeatMode === 'page') {
      const canRepeatBlock =
        prefs.blockRepeatCount === 0 || blockRepeatDone < prefs.blockRepeatCount;
      if (canRepeatBlock) {
        setBlockRepeatDone((c) => c + 1);
        setAyahRepeatDone(1);
        schedulePlay(pageAyahs, start, pauseMs);
        return;
      }
    }

    if (prefs.autoNextPage && currentPage < 604) {
      handleJumpPage(currentPage + 1, true);
      return;
    }

    setIsPlaying(false);
    resetCounters(start);
    setActiveAyahIdx(start);
  }, [
    isSurahAudioMode,
    currentSurah.number,
    pageAyahs,
    effectiveRange,
    prefs.repeatMode,
    prefs.ayahRepeatCount,
    prefs.linkRepeatCount,
    prefs.blockRepeatCount,
    prefs.cumulativeWindow,
    prefs.repeatPauseMs,
    prefs.autoNextPage,
    cumTargetIdx,
    cumPhase,
    ayahRepeatDone,
    linkRepeatDone,
    blockRepeatDone,
    activeAyahIdx,
    currentPage,
    playAyahAtIndex,
    schedulePlay,
    handleJumpPage,
    resetCounters,
  ]);

  const handleSelectAyahAndPlay = (idx: number) => {
    if (isSurahAudioMode) {
      playAyahAtIndex(pageAyahs, idx);
      return;
    }
    setAyahRepeatDone(1);
    setLinkRepeatDone(1);
    if (prefs.repeatMode === 'cumulative') {
      setCumTargetIdx(idx);
      setCumPhase('single');
      if (idx < rangeStartIdx) setRangeStartIdx(idx);
      if (idx > rangeEndIdx) setRangeEndIdx(idx);
    }
    playAyahAtIndex(pageAyahs, idx);
  };

  const handlePrevAyah = () => {
    if (isSurahAudioMode) {
      const prevSurah = ALL_SURAHS.find((s) => s.number === currentSurah.number - 1);
      if (prevSurah) handleJumpPage(prevSurah.startPage, isPlaying);
      return;
    }
    if (pageAyahs.length === 0) return;
    if (activeAyahIdx > 0) {
      handleSelectAyahAndPlay(activeAyahIdx - 1);
    } else if (currentPage > 1) {
      handleJumpPage(currentPage - 1, isPlaying);
    }
  };

  const handleNextAyah = () => {
    if (isSurahAudioMode) {
      const nextSurah = ALL_SURAHS.find((s) => s.number === currentSurah.number + 1);
      if (nextSurah) handleJumpPage(nextSurah.startPage, isPlaying);
      return;
    }
    if (pageAyahs.length === 0) return;
    if (activeAyahIdx + 1 < pageAyahs.length) {
      handleSelectAyahAndPlay(activeAyahIdx + 1);
    } else if (currentPage < 604) {
      handleJumpPage(currentPage + 1, isPlaying);
    }
  };

  const applyRepeatPreset = (preset: 'light' | 'deep' | 'range' | 'continuous') => {
    clearPauseTimer();
    resetCounters(effectiveRange.start);
    if (preset === 'light') {
      setPrefs((p) => ({
        ...p,
        repeatMode: 'cumulative',
        ayahRepeatCount: 3,
        linkRepeatCount: 2,
        blockRepeatCount: 1,
        cumulativeWindow: 0,
        repeatPauseMs: 500,
      }));
    } else if (preset === 'deep') {
      setPrefs((p) => ({
        ...p,
        repeatMode: 'cumulative',
        ayahRepeatCount: 5,
        linkRepeatCount: 3,
        blockRepeatCount: 2,
        cumulativeWindow: 0,
        repeatPauseMs: 1000,
      }));
    } else if (preset === 'range') {
      setPrefs((p) => ({
        ...p,
        repeatMode: 'range',
        ayahRepeatCount: 1,
        blockRepeatCount: 3,
        repeatPauseMs: 0,
      }));
    } else {
      setPrefs((p) => ({
        ...p,
        repeatMode: 'ayah',
        ayahRepeatCount: 1,
        blockRepeatCount: 1,
        repeatPauseMs: 0,
      }));
    }
  };

  // Keyboard shortcuts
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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, handleJumpPage, handleTogglePlay]);

  const activeAyah = pageAyahs[activeAyahIdx];

  const repeatButtonLabel = useMemo(() => {
    const fmt = (n: number) => (n === 0 ? '∞' : String(n));
    if (prefs.repeatMode === 'cumulative') {
      return t('mushaf.repBtnCum', { a: fmt(prefs.ayahRepeatCount), b: fmt(prefs.linkRepeatCount) });
    }
    if (prefs.repeatMode === 'range') {
      return t('mushaf.repBtnRange', { n: fmt(prefs.blockRepeatCount) });
    }
    if (prefs.repeatMode === 'page') {
      return t('mushaf.repBtnPage', { n: fmt(prefs.blockRepeatCount) });
    }
    return prefs.ayahRepeatCount === 1
      ? t('mushaf.repeatBtn')
      : t('mushaf.repBtnAyah', { n: fmt(prefs.ayahRepeatCount) });
  }, [
    prefs.repeatMode,
    prefs.ayahRepeatCount,
    prefs.linkRepeatCount,
    prefs.blockRepeatCount,
    t,
  ]);

  const isRepeatActive =
    prefs.repeatMode === 'cumulative' ||
    prefs.repeatMode === 'range' ||
    prefs.ayahRepeatCount !== 1 ||
    (prefs.repeatMode === 'page' && prefs.blockRepeatCount !== 1);

  const liveRepeatBadge = useMemo(() => {
    if (waitingPause) return t('mushaf.silenceWait');
    if (prefs.repeatMode === 'cumulative' && pageAyahs.length > 0) {
      const targetNum = pageAyahs[cumTargetIdx]?.numberInSurah ?? cumTargetIdx + 1;
      if (cumPhase === 'link') {
        const startNum = pageAyahs[currentLinkStartIdx]?.numberInSurah ?? currentLinkStartIdx + 1;
        const tot = prefs.linkRepeatCount === 0 ? '∞' : prefs.linkRepeatCount;
        return t('mushaf.badgeLink', { a: startNum, b: targetNum, done: linkRepeatDone, tot });
      }
      const tot = prefs.ayahRepeatCount === 0 ? '∞' : prefs.ayahRepeatCount;
      return t('mushaf.badgeAyah', { n: targetNum, done: ayahRepeatDone, tot });
    }
    if (prefs.repeatMode === 'range' && (prefs.blockRepeatCount !== 1 || prefs.ayahRepeatCount !== 1)) {
      const tot = prefs.blockRepeatCount === 0 ? '∞' : prefs.blockRepeatCount;
      return t('mushaf.badgeRange', { done: blockRepeatDone, tot });
    }
    if (prefs.repeatMode === 'page' && prefs.blockRepeatCount !== 1) {
      const tot = prefs.blockRepeatCount === 0 ? '∞' : prefs.blockRepeatCount;
      return t('mushaf.badgePage', { done: blockRepeatDone, tot });
    }
    if (prefs.ayahRepeatCount !== 1) {
      const tot = prefs.ayahRepeatCount === 0 ? '∞' : prefs.ayahRepeatCount;
      return `${ayahRepeatDone}/${tot}`;
    }
    return null;
  }, [
    waitingPause,
    prefs.repeatMode,
    prefs.ayahRepeatCount,
    prefs.linkRepeatCount,
    prefs.blockRepeatCount,
    pageAyahs,
    cumTargetIdx,
    cumPhase,
    currentLinkStartIdx,
    linkRepeatDone,
    ayahRepeatDone,
    blockRepeatDone,
    t,
  ]);

  const sequenceSummaryText = useMemo(() => {
    const startAyah = pageAyahs[effectiveRange.start];
    const endAyah = pageAyahs[effectiveRange.end];
    const rangeLabel =
      startAyah && endAyah
        ? t('mushaf.sumAyahsRange', { a: startAyah.numberInSurah, b: endAyah.numberInSurah })
        : t('mushaf.sumPageAyahs');
    const fmt = (n: number) => (n === 0 ? t('mushaf.sumUnlimited') : t('mushaf.sumTimes', { n }));
    if (prefs.repeatMode === 'cumulative') {
      const scope =
        prefs.cumulativeWindow === 0
          ? t('mushaf.sumScopeStart')
          : t('mushaf.sumScopeLast', { n: prefs.cumulativeWindow });
      return t('mushaf.sumCum', {
        a: fmt(prefs.ayahRepeatCount),
        scope,
        b: fmt(prefs.linkRepeatCount),
        range: rangeLabel,
      });
    }
    if (prefs.repeatMode === 'range') {
      return t('mushaf.sumRange', {
        range: rangeLabel,
        a: fmt(prefs.ayahRepeatCount),
        b: fmt(prefs.blockRepeatCount),
      });
    }
    if (prefs.repeatMode === 'page') {
      return t('mushaf.sumPage', {
        a: fmt(prefs.ayahRepeatCount),
        b: fmt(prefs.blockRepeatCount),
      });
    }
    return t('mushaf.sumAyah', { a: fmt(prefs.ayahRepeatCount) });
  }, [
    pageAyahs,
    effectiveRange,
    prefs.repeatMode,
    prefs.ayahRepeatCount,
    prefs.linkRepeatCount,
    prefs.blockRepeatCount,
    prefs.cumulativeWindow,
    t,
  ]);

  return (
    <div className="flex flex-col gap-3 w-full max-w-4xl mx-auto min-w-0 pb-20 lg:pb-6">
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
          setAudioError(t('mushaf.audioErr'));
        }}
      />

      {/* Minimal Top Bar: Surah + Page + Today's Wird */}
      <div className="bg-[#fffdf8] rounded-xl app-frame-subtle px-3 py-2 flex items-center justify-between gap-2">
        <select
          aria-label={t('mushaf.selectSurah')}
          value={currentSurah.number}
          onChange={(e) => {
            const s = ALL_SURAHS.find((x) => x.number === Number(e.target.value));
            if (s) handleJumpPage(s.startPage);
          }}
          className="h-9 px-2.5 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] text-xs sm:text-sm font-bold text-[#2c3828] focus:border-[#5b6b54] focus:outline-none min-w-0 flex-1 max-w-[170px] cursor-pointer"
        >
          {ALL_SURAHS.map((s) => (
            <option key={s.number} value={s.number}>
              {translateSurahName(lang, s.number, s.name)}
            </option>
          ))}
        </select>

        <form
          className="flex items-center gap-1 shrink-0"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = Number(pageInput);
            if (Number.isFinite(parsed)) handleJumpPage(parsed);
          }}
        >
          <button
            type="button"
            onClick={() => handleJumpPage(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label={t('mushaf.prevPage')}
            className="w-8 h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] hover:bg-[#ebe4d4] text-[#5b6b54] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
          >
            {isRTL ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <input
            type="number"
            min={1}
            max={604}
            aria-label={t('mushaf.pageNum')}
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
            className="w-12 h-9 px-1 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] text-xs font-bold text-center tabular-nums text-[#5b6b54] focus:border-[#5b6b54] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => handleJumpPage(currentPage + 1)}
            disabled={currentPage >= 604}
            aria-label={t('mushaf.nextPage')}
            className="w-8 h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] hover:bg-[#ebe4d4] text-[#5b6b54] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
          >
            {isRTL ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </form>

        <button
          type="button"
          onClick={() => handleJumpPage(todayStartPage)}
          className="h-9 px-2.5 sm:px-3 rounded-lg bg-[#f1ede1] border border-[#dec194] text-[#5f4e35] text-xs font-bold hover:bg-[#ecd7b3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t('mushaf.todayWird', { n: todayDayNumber })}
        </button>
      </div>

      {/* Serene Minimal Recitation Stage */}
      <div className="bg-gradient-to-l from-[#5b6b54] via-[#51604a] to-[#3f4b39] text-[#faf8f1] rounded-2xl app-frame-hero overflow-hidden flex flex-col">
        {/* Clean Centered Header */}
        <div className="px-5 sm:px-8 pt-7 sm:pt-10 pb-6 flex flex-col items-center text-center gap-4">
          <div
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 flex items-center justify-center transition-colors ${
              isPlaying
                ? 'bg-[#dccaa5]/25 border-[#e7d9ba] text-[#f5e7c4]'
                : 'bg-white/10 border-[#dccaa5]/40 text-[#dccaa5]'
            }`}
          >
            <Headphones className={`w-8 h-8 sm:w-9 sm:h-9 ${isPlaying ? 'animate-pulse' : ''}`} />
          </div>

          <div className="space-y-1.5 max-w-md">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#faf8f1] tracking-tight">
              {translateSurahName(
                lang,
                activeAyah && !isSurahAudioMode ? activeAyah.surahNumber : currentSurah.number
              )}
            </h2>
            <p className="text-xs sm:text-sm text-[#e0ddd1] tabular-nums">
              {isArabicUI ? activeReciter.shortAr : activeReciter.shortEn}
              {' · '}
              {t('common.pageAbbr')} {currentPage}
              {!isSurahAudioMode && activeAyah
                ? ` · ${t('scope.ayahNum', { n: activeAyah.numberInSurah })}`
                : ''}
            </p>
            {(audioError || pageDataError || liveRepeatBadge) && (
              <p
                className={`text-xs font-semibold pt-0.5 ${
                  audioError || pageDataError ? 'text-[#ffd2cc]' : 'text-[#f0dfbd]'
                }`}
              >
                {audioError || pageDataError || liveRepeatBadge}
              </p>
            )}
          </div>
        </div>

        {/* Scrubber & Primary Playback Controls */}
        <div className="px-5 sm:px-8 pb-5 space-y-5">
          <div className="max-w-md mx-auto space-y-1">
            <input
              type="range"
              aria-label={t('mushaf.progressAria')}
              min={0}
              max={duration || 1}
              step={0.1}
              value={Math.min(currentTime, duration || 1)}
              onChange={(e) => {
                const v = Number(e.target.value);
                setCurrentTime(v);
                if (audioRef.current) audioRef.current.currentTime = v;
              }}
              className="w-full h-2 accent-[#dccaa5] cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] tabular-nums text-[#e0ddd1]/85">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handlePrevAyah}
              aria-label={t('mushaf.prevAyah')}
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              {isRTL ? <SkipForward className="w-5 h-5" /> : <SkipBack className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => void handleTogglePlay()}
              aria-label={isPlaying ? t('mushaf.pauseFull') : t('mushaf.startPlay')}
              className="h-14 px-7 rounded-full bg-[#dccaa5] text-[#2b2e26] hover:bg-[#ebd0a3] inline-flex items-center justify-center gap-2 text-base font-bold shadow-md cursor-pointer whitespace-nowrap transition-colors"
            >
              {audioLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5" />
              )}
              <span>{isPlaying ? t('mushaf.pause') : t('mushaf.play')}</span>
            </button>
            <button
              type="button"
              onClick={handleNextAyah}
              aria-label={t('mushaf.nextAyah')}
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              {isRTL ? <SkipBack className="w-5 h-5" /> : <SkipForward className="w-5 h-5" />}
            </button>
            {isPlaying && (
              <button
                type="button"
                onClick={stopAudio}
                aria-label={t('mushaf.stopAll')}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <Square className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Quiet Collapsible Utility Toggles */}
        <div className="border-t border-white/15 bg-black/15 px-3 sm:px-6 py-2.5 flex items-center justify-center gap-2">
          {!isSurahAudioMode && (
            <button
              type="button"
              onClick={() => {
                setAyahsPanelOpen((v) => !v);
                setRepeatPanelOpen(false);
                setOptionsPanelOpen(false);
              }}
              aria-expanded={ayahsPanelOpen}
              className={`h-9 px-3.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold border whitespace-nowrap cursor-pointer transition-colors ${
                ayahsPanelOpen
                  ? 'bg-[#dccaa5] text-[#2b2e26] border-[#e7d9ba]'
                  : 'bg-black/20 border-white/15 text-[#e8e5d8] hover:bg-white/10'
              }`}
            >
              <Hash className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'الآيات'
                  : lang === 'ur'
                    ? 'آیات'
                    : lang === 'fr'
                      ? 'Versets'
                      : lang === 'ml'
                        ? 'ആയത്തുകൾ'
                        : 'Ayahs'}
              </span>
            </button>
          )}

          {!isSurahAudioMode && (
            <button
              type="button"
              onClick={() => {
                setRepeatPanelOpen((v) => !v);
                setAyahsPanelOpen(false);
                setOptionsPanelOpen(false);
              }}
              aria-expanded={repeatPanelOpen}
              className={`h-9 px-3.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold border whitespace-nowrap cursor-pointer transition-colors ${
                repeatPanelOpen || isRepeatActive
                  ? 'bg-[#dccaa5]/25 border-[#dccaa5]/70 text-[#f3e6c8]'
                  : 'bg-black/20 border-white/15 text-[#e8e5d8] hover:bg-white/10'
              }`}
            >
              <Repeat className="w-3.5 h-3.5 shrink-0 text-[#dccaa5]" />
              <span>{repeatButtonLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setOptionsPanelOpen((v) => !v);
              setRepeatPanelOpen(false);
              setAyahsPanelOpen(false);
            }}
            aria-expanded={optionsPanelOpen}
            className={`h-9 px-3.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold border whitespace-nowrap cursor-pointer transition-colors ${
              optionsPanelOpen
                ? 'bg-[#dccaa5] text-[#2b2e26] border-[#e7d9ba]'
                : 'bg-black/20 border-white/15 text-[#e8e5d8] hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'خيارات'
                : lang === 'ur'
                  ? 'اختیارات'
                  : lang === 'fr'
                    ? 'Options'
                    : lang === 'ml'
                      ? 'ക്രമീകരണം'
                      : 'Options'}
            </span>
          </button>
        </div>

        {/* Collapsible Ayah Jump Strip (hidden by default) */}
        {ayahsPanelOpen && !isSurahAudioMode && (
          <div className="border-t border-white/15 bg-black/25 px-4 sm:px-6 py-4 space-y-2.5">
            {loadingPageData && pageAyahs.length === 0 ? (
              <div className="flex items-center justify-center gap-2 text-xs text-[#e0ddd1] py-1">
                <Loader2 className="w-4 h-4 animate-spin text-[#dccaa5]" />
                <span>{t('mushaf.loadingPage', { page: currentPage })}</span>
              </div>
            ) : pageDataError ? (
              <div className="flex items-center justify-center gap-2 text-xs text-[#ffd2cc]">
                <span>{pageDataError}</span>
                <button
                  type="button"
                  onClick={() => void fetchPageAyahs(currentPage, prefs.riwayah)}
                  className="underline font-bold cursor-pointer"
                >
                  {t('mushaf.retry')}
                </button>
              </div>
            ) : pageAyahs.length > 0 ? (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {pageAyahs.map((ayah, idx) => {
                  const isActive = idx === activeAyahIdx;
                  const inBlock =
                    (prefs.repeatMode === 'cumulative' &&
                      idx >= currentLinkStartIdx &&
                      idx <= cumTargetIdx) ||
                    (prefs.repeatMode === 'range' &&
                      idx >= effectiveRange.start &&
                      idx <= effectiveRange.end);
                  return (
                    <button
                      key={`${ayah.surahNumber}-${ayah.numberInSurah}`}
                      type="button"
                      onClick={() => handleSelectAyahAndPlay(idx)}
                      title={`${translateSurahName(lang, ayah.surahNumber)} ${ayah.numberInSurah}`}
                      className={`h-8 min-w-[34px] px-2 rounded-lg text-xs font-bold tabular-nums cursor-pointer transition-colors border ${
                        isActive
                          ? 'bg-[#dccaa5] text-[#262b21] border-[#f2e4c2]'
                          : inBlock
                            ? 'bg-white/20 text-[#faf8f1] border-[#dccaa5]/40'
                            : 'bg-black/20 text-[#d8d4c6] border-white/10 hover:bg-white/15'
                      }`}
                    >
                      {ayah.numberInSurah}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        )}

        {/* Collapsible Audio Options Panel (Riwayah, Reciter, Speed, Auto-Next — hidden by default) */}
        {optionsPanelOpen && (
          <div className="border-t border-white/15 bg-black/25 px-4 sm:px-6 py-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <select
                  aria-label={t('riwayah.selectAria')}
                  value={prefs.riwayah}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (isValidRiwayahId(val)) handleChangeRiwayah(val);
                  }}
                  className="h-9 px-2.5 rounded-lg bg-black/30 border border-white/20 text-xs font-bold text-[#faf8f1] focus:outline-none max-w-[210px] cursor-pointer"
                >
                  {RIWAYAT_LIST.map((r) => (
                    <option key={r.id} value={r.id} className="bg-[#44503e] text-white">
                      {isArabicUI ? r.nameAr : r.nameEn}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setRiwayahInfoOpen(true)}
                  aria-label={t('riwayah.infoAria')}
                  title={t('riwayah.infoAria')}
                  className="h-9 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[#ece1c8] inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('riwayah.infoBtn')}</span>
                </button>
              </div>
              <button
                type="button"
                aria-label={t('mushaf.closeRepeatAria')}
                onClick={() => setOptionsPanelOpen(false)}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {activeRiwayahDef.reciters.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleChangeReciter(r.id)}
                  title={isArabicUI ? r.nameAr : r.nameEn}
                  className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    activeReciter.id === r.id
                      ? 'bg-[#dccaa5] text-[#2b2e26]'
                      : 'bg-black/25 text-[#e0ddd1] hover:bg-white/15 border border-white/10'
                  }`}
                >
                  {isArabicUI ? r.shortAr : r.shortEn}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-white/10">
              <div className="inline-flex items-center gap-2 text-xs text-[#e0ddd1]">
                <Volume2 className="w-3.5 h-3.5 text-[#dccaa5] shrink-0" />
                <select
                  aria-label={t('mushaf.speedAria')}
                  value={prefs.speed}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, speed: Number(e.target.value) }))
                  }
                  className="h-8 px-2.5 rounded-lg bg-black/30 border border-white/20 text-[#e7d9ba] text-xs font-bold tabular-nums focus:outline-none cursor-pointer"
                >
                  {SPEED_OPTIONS.map((s) => (
                    <option key={s} value={s} className="bg-[#5b6b54] text-white">
                      {s}×
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-[#e0ddd1]/85">
                  {translateJuzLabel(lang, currentJuz.number)}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  setPrefs((p) => ({ ...p, autoNextPage: !p.autoNextPage }))
                }
                className={`h-8 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                  prefs.autoNextPage
                    ? 'bg-[#dccaa5]/20 border-[#dccaa5]/50 text-[#ece1c8]'
                    : 'bg-black/20 border-white/15 text-[#c9c5b6]'
                }`}
              >
                {t('mushaf.autoNext', { state: prefs.autoNextPage ? t('mushaf.on') : t('mushaf.off') })}
              </button>
            </div>

            {isSurahAudioMode && (
              <p className="text-xs text-[#e7d9ba]/90 leading-relaxed">
                {t('riwayah.surahModeHint')}
              </p>
            )}
          </div>
        )}

        {/* Detailed Repetition & Cumulative Repetition Panel (hidden by default) */}
        {repeatPanelOpen && !isSurahAudioMode && (
          <div className="border-t border-white/15 bg-black/25 px-4 sm:px-6 py-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4 text-[#dccaa5]" />
                <span className="text-xs sm:text-sm font-bold text-[#faf8f1]">
                  {t('mushaf.repeatPanelTitle')}
                </span>
              </div>
              <button
                type="button"
                aria-label={t('mushaf.closeRepeatAria')}
                onClick={() => setRepeatPanelOpen(false)}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Repeat Mode Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {REPEAT_MODES.map((m) => {
                const active = prefs.repeatMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      clearPauseTimer();
                      resetCounters(effectiveRange.start);
                      setPrefs((p) => ({
                        ...p,
                        repeatMode: m.id,
                        ayahRepeatCount:
                          m.id === 'cumulative' && p.ayahRepeatCount === 1
                            ? 3
                            : p.ayahRepeatCount,
                      }));
                    }}
                    className={`rounded-lg px-2.5 py-2 text-start transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#dccaa5] text-[#2b2e26] border-[#e7d9ba]'
                        : 'bg-black/20 text-[#e0ddd1] border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-xs font-bold">{t(m.labelKey)}</div>
                    <div
                      className={`text-[10px] leading-snug ${
                        active ? 'text-[#3b281c]' : 'text-[#c9c5b6]'
                      }`}
                    >
                      {t(m.hintKey)}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#c9c5b6] font-medium">{t('mushaf.presetsLabel')}</span>
              <button
                type="button"
                onClick={() => applyRepeatPreset('light')}
                className="h-7 px-2.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-[#ece1c8] cursor-pointer"
              >
                {t('mushaf.presetLight')}
              </button>
              <button
                type="button"
                onClick={() => applyRepeatPreset('deep')}
                className="h-7 px-2.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-[#ece1c8] cursor-pointer"
              >
                {t('mushaf.presetDeep')}
              </button>
              <button
                type="button"
                onClick={() => applyRepeatPreset('range')}
                className="h-7 px-2.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-[#e0ddd1] cursor-pointer"
              >
                {t('mushaf.presetRange')}
              </button>
              <button
                type="button"
                onClick={() => applyRepeatPreset('continuous')}
                className="h-7 px-2.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-[#e0ddd1] cursor-pointer"
              >
                {t('mushaf.presetContinuous')}
              </button>
            </div>

            {/* Range Picker (for range & cumulative) */}
            {(prefs.repeatMode === 'range' || prefs.repeatMode === 'cumulative') &&
              pageAyahs.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 bg-black/20 rounded-lg px-3 py-2 border border-white/10">
                  <span className="text-[11px] font-semibold text-[#e0ddd1]">
                    {t('mushaf.ayahRangeLabel')}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[#c9c5b6]">
                    <span>{t('mushaf.from')}</span>
                    <select
                      aria-label={t('mushaf.from')}
                      value={effectiveRange.start}
                      onChange={(e) => {
                        const nextStart = Number(e.target.value);
                        setRangeStartIdx(nextStart);
                        if (nextStart > rangeEndIdx) setRangeEndIdx(nextStart);
                        resetCounters(nextStart);
                      }}
                      className="h-7 px-1.5 rounded-md bg-[#44503e] border border-white/20 text-[#e7d9ba] text-[11px] font-bold"
                    >
                      {pageAyahs.map((a, idx) => (
                        <option key={`${a.surahNumber}-${a.numberInSurah}-s`} value={idx}>
                          {translateSurahName(lang, a.surahNumber)} {a.numberInSurah}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[#c9c5b6]">
                    <span>{t('mushaf.to')}</span>
                    <select
                      aria-label={t('mushaf.to')}
                      value={effectiveRange.end}
                      onChange={(e) => {
                        const nextEnd = Number(e.target.value);
                        setRangeEndIdx(nextEnd);
                        if (nextEnd < rangeStartIdx) setRangeStartIdx(nextEnd);
                        resetCounters(Math.min(rangeStartIdx, nextEnd));
                      }}
                      className="h-7 px-1.5 rounded-md bg-[#44503e] border border-white/20 text-[#e7d9ba] text-[11px] font-bold"
                    >
                      {pageAyahs.map((a, idx) => (
                        <option
                          key={`${a.surahNumber}-${a.numberInSurah}-e`}
                          value={idx}
                          disabled={idx < effectiveRange.start}
                        >
                          {translateSurahName(lang, a.surahNumber)} {a.numberInSurah}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setRangeStartIdx(0);
                      setRangeEndIdx(pageAyahs.length - 1);
                      resetCounters(0);
                    }}
                    className="h-7 px-2 rounded-md bg-white/10 hover:bg-white/20 text-[11px] text-[#e0ddd1] cursor-pointer"
                  >
                    {t('mushaf.fullPageBtn')}
                  </button>
                </div>
              )}

            {/* Detailed Repetition Controls Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(() => {
                const label =
                  prefs.repeatMode === 'cumulative'
                    ? t('mushaf.repNewAyah')
                    : t('mushaf.repEachAyah');
                return (
                  <RepeatCountRow
                    label={label}
                    decAria={t('mushaf.decAria', { label })}
                    incAria={t('mushaf.incAria', { label })}
                    value={prefs.ayahRepeatCount}
                    presets={AYAH_REPEAT_PRESETS}
                    onChange={(val) => {
                      setAyahRepeatDone(1);
                      setPrefs((p) => ({ ...p, ayahRepeatCount: val }));
                    }}
                  />
                );
              })()}

              {prefs.repeatMode === 'cumulative' && (
                <RepeatCountRow
                  label={t('mushaf.repLink')}
                  decAria={t('mushaf.decAria', { label: t('mushaf.repLink') })}
                  incAria={t('mushaf.incAria', { label: t('mushaf.repLink') })}
                  value={prefs.linkRepeatCount}
                  presets={BLOCK_REPEAT_PRESETS}
                  onChange={(val) => {
                    setLinkRepeatDone(1);
                    setPrefs((p) => ({ ...p, linkRepeatCount: val }));
                  }}
                />
              )}

              {(prefs.repeatMode === 'range' ||
                prefs.repeatMode === 'page' ||
                prefs.repeatMode === 'cumulative') &&
                (() => {
                  const label =
                    prefs.repeatMode === 'page'
                      ? t('mushaf.repPage')
                      : prefs.repeatMode === 'cumulative'
                        ? t('mushaf.repFinal')
                        : t('mushaf.repBlock');
                  return (
                    <RepeatCountRow
                      label={label}
                      decAria={t('mushaf.decAria', { label })}
                      incAria={t('mushaf.incAria', { label })}
                      value={prefs.blockRepeatCount}
                      presets={BLOCK_REPEAT_PRESETS}
                      onChange={(val) => {
                        setBlockRepeatDone(1);
                        setPrefs((p) => ({ ...p, blockRepeatCount: val }));
                      }}
                    />
                  );
                })()}
            </div>

            {/* Cumulative Window & Silence Pause */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {prefs.repeatMode === 'cumulative' && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-[#e0ddd1]">
                    {t('mushaf.linkScope')}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {CUMULATIVE_WINDOW_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setPrefs((p) => ({ ...p, cumulativeWindow: opt.value }))
                        }
                        className={`h-7 px-2.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                          prefs.cumulativeWindow === opt.value
                            ? 'bg-[#dccaa5] text-[#2b2e26]'
                            : 'bg-black/25 text-[#e0ddd1] hover:bg-white/15 border border-white/10'
                        }`}
                      >
                        {t(opt.labelKey)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#e0ddd1]">
                  {t('mushaf.pauseLabel')}
                </span>
                <div className="flex flex-wrap gap-1">
                  {PAUSE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setPrefs((p) => ({ ...p, repeatPauseMs: opt.value }))
                      }
                      className={`h-7 px-2.5 rounded-md text-[11px] font-semibold tabular-nums cursor-pointer ${
                        prefs.repeatPauseMs === opt.value
                          ? 'bg-[#dccaa5] text-[#2b2e26]'
                          : 'bg-black/25 text-[#e0ddd1] hover:bg-white/15 border border-white/10'
                      }`}
                    >
                      {opt.secLabel ? t('mushaf.secShort', { n: opt.secLabel }) : t('mushaf.pauseNone')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Summary & Utility Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px]">
              <p className="text-[#e0ddd1] leading-relaxed">{sequenceSummaryText}</p>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setPrefs((p) => ({ ...p, autoNextPage: !p.autoNextPage }))
                  }
                  className={`h-7 px-2.5 rounded-md font-semibold border cursor-pointer ${
                    prefs.autoNextPage
                      ? 'bg-[#dccaa5]/20 border-[#dccaa5]/50 text-[#ece1c8]'
                      : 'bg-black/20 border-white/15 text-[#c9c5b6]'
                  }`}
                >
                  {t('mushaf.autoNext', { state: prefs.autoNextPage ? t('mushaf.on') : t('mushaf.off') })}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearPauseTimer();
                    resetCounters(effectiveRange.start);
                    setActiveAyahIdx(effectiveRange.start);
                  }}
                  className="h-7 px-2.5 rounded-md bg-white/10 hover:bg-white/20 text-[#faf8f1] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t('mushaf.resetCounter')}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <RiwayahInfoModal
        open={riwayahInfoOpen}
        activeRiwayah={prefs.riwayah}
        onSelectRiwayah={handleChangeRiwayah}
        onClose={() => setRiwayahInfoOpen(false)}
      />
    </div>
  );
}
