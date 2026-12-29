import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Headphones,
  Hourglass,
  Loader2,
  Mic,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Square,
  Target,
  Trash2,
  Undo2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { AppState, DayPlan } from '../types/plan';
import {
  AlignmentSensitivity,
  AlignmentTargetWord,
  MISTAKE_CATEGORY_LABELS,
  MistakeCategory,
  WordMark,
  alignSpokenTokens,
  calculateRecitationGrade,
  normalizeArabicWord,
} from '../utils/quranAlign';
import {
  DEFAULT_STUDIO_AUDIO_SETTINGS,
  StudioAudioSession,
  StudioAudioSettings,
  createStudioAudioSession,
} from '../utils/studioAudio';
import { useWakeLock } from '../hooks/useWakeLock';
import { refreshWakeLockNow, setMediaSessionPlaybackState } from '../utils/wakeLock';
import {
  translatePlanOrScopeTitle,
  translateQuranRefText,
  translateSurahLabel,
  translateSurahName,
  useI18n,
  type TranslationKey,
} from '../i18n';

interface PageAyah {
  surahNumber: number;
  surahName: string;
  numberInSurah: number;
  text: string;
}

type TestSource = 'plan_random' | 'weak_links' | 'today' | 'pick_day' | 'custom_range';
type PromptHintMode = 'first_two' | 'first_four' | 'surah_only';
type QuestionLength = number; // 0 = full page, 1..15 = ayah count
type DifficultyPreset = 'easy' | 'medium' | 'hard' | 'master' | 'custom';
type QuestionOrder = 'random' | 'sequential';
type ReciterId = 'husary_muallim' | 'hudhaify';
type Phase = 'setup' | 'countdown' | 'active' | 'results';
type ResultsFilter = 'all' | 'pass' | 'review' | 'skipped';
type HistoryFilter = 'all' | 'pass' | 'review';
type WordClickTool = 'reveal' | 'correct' | 'error';

interface MistakeEntry {
  id: string;
  category: MistakeCategory;
  wordKey?: string;
  wordText?: string;
  timestamp: number;
}

interface SessionQuestion {
  index: number;
  page: number;
  ayahs: PageAyah[];
  surahName: string;
  cleanSurah: string;
  ayahFrom: number;
  ayahTo: number;
  wordMarks: Record<string, WordMark>;
  cursor: number;
  peeks: number;
  mistakes: number;
  mistakeLog: MistakeEntry[];
  note: string;
  status: 'pending' | 'pass' | 'review' | 'skipped';
}

interface RecitationTestViewProps {
  planDays: DayPlan[];
  currentDayPlan: DayPlan;
  planTitle: string;
  scopeLabel: string;
  examHistory: AppState['examHistory'];
  onAddExamRecord: (record: Omit<AppState['examHistory'][number], 'id' | 'timestamp'>) => void;
  onMarkExamResult: (id: string, passed: boolean) => void;
  onClearExamHistory: () => void;
}

// Minimal browser SpeechRecognition types (avoid dependency on non-standard dom lib)
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: { transcript: string; confidence?: number };
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const MAX_RECORD_SECONDS = 240; // 4 minutes max per question to keep RAM light
const QUESTION_COUNTS = [3, 5, 10, 15] as const;
const AYAH_COUNT_PRESETS: Array<{ id: number; label?: string; labelKey?: TranslationKey }> = [
  { id: 1, label: '1' },
  { id: 2, label: '2' },
  { id: 3, label: '3' },
  { id: 4, label: '4' },
  { id: 5, label: '5' },
  { id: 7, label: '7' },
  { id: 0, labelKey: 'test.pagePreset' },
];
const TIME_LIMIT_OPTIONS: Array<{ value: number; labelKey?: TranslationKey }> = [
  { value: 0, labelKey: 'test.timeUnlimited' },
  { value: 30 },
  { value: 60 },
  { value: 90 },
  { value: 120 },
  { value: 180 },
];

const RECITERS: Record<ReciterId, { labelKey: TranslationKey; folder: string }> = {
  husary_muallim: { labelKey: 'reciter.husary', folder: 'Husary_Muallim_128kbps' },
  hudhaify: { labelKey: 'reciter.hudhaify', folder: 'Hudhaify_128kbps' },
};

const pad3 = (n: number) => String(n).padStart(3, '0');

function getReferenceAudioUrl(reciter: ReciterId, surahNumber: number, ayahNumber: number) {
  return `https://everyayah.com/data/${RECITERS[reciter].folder}/${pad3(surahNumber)}${pad3(ayahNumber)}.mp3`;
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function splitWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

function cleanSurahTitle(name: string): string {
  return name.replace(/^سُورَةُ\s+/, '').trim();
}

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function buildInitialWordMarks(
  segment: PageAyah[],
  mode: PromptHintMode
): { marks: Record<string, WordMark>; cursor: number } {
  const marks: Record<string, WordMark> = {};
  if (segment.length === 0 || mode === 'surah_only') return { marks, cursor: 0 };
  const words = splitWords(segment[0].text);
  const count = mode === 'first_two' ? Math.min(2, words.length) : Math.min(4, words.length);
  for (let w = 0; w < count; w++) {
    marks[`0-${w}`] = 'revealed';
  }
  return { marks, cursor: count };
}

function flattenTargetWords(ayahs: PageAyah[]): AlignmentTargetWord[] {
  const out: AlignmentTargetWord[] = [];
  ayahs.forEach((a, ayahIdx) => {
    splitWords(a.text).forEach((raw, wordIdx) => {
      out.push({
        key: `${ayahIdx}-${wordIdx}`,
        ayahIdx,
        wordIdx,
        raw,
        normalized: normalizeArabicWord(raw),
      });
    });
  });
  return out;
}

function selectNumericOnFocus(e: React.FocusEvent<HTMLInputElement>) {
  const target = e.currentTarget;
  window.setTimeout(() => target.select(), 0);
}

export function RecitationTestView({
  planDays,
  currentDayPlan,
  planTitle,
  scopeLabel,
  examHistory,
  onAddExamRecord,
  onMarkExamResult,
  onClearExamHistory,
}: RecitationTestViewProps) {
  const { lang, isRTL, t } = useI18n();
  const speechSupported = useMemo(() => getSpeechRecognitionCtor() !== null, []);
  const mistakeLabel = useCallback(
    (cat: MistakeCategory) => t(`mistake.${cat}` as TranslationKey),
    [t]
  );
  const localizedGradeLabel = useCallback(
    (score: number, status: 'pending' | 'pass' | 'review' | 'skipped') => {
      if (status === 'skipped') return t('test.filterSkipped');
      if (score >= 95) return t('test.gradeExcellent');
      if (score >= 85) return t('test.gradeVeryGood');
      if (score >= 70) return t('test.gradeGood');
      return t('test.needReviewLabel');
    },
    [t]
  );
  const DirNextChevron = isRTL ? ChevronLeft : ChevronRight;

  // === Phase ===
  const [phase, setPhase] = useState<Phase>('setup');
  const [countdownVal, setCountdownVal] = useState<number>(3);

  // === Setup Settings (Tarteel Testing Mode + Live Alignment + Studio Audio) ===
  const [source, setSource] = useState<TestSource>('plan_random');
  const [pickedDay, setPickedDay] = useState<number>(currentDayPlan.day);
  const [customStartPage, setCustomStartPage] = useState<number>(currentDayPlan.startPage);
  const [customEndPage, setCustomEndPage] = useState<number>(
    Math.min(604, currentDayPlan.startPage + 4)
  );
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [questionLen, setQuestionLen] = useState<QuestionLength>(3);
  const [difficulty, setDifficulty] = useState<DifficultyPreset>('medium');
  const [questionOrder, setQuestionOrder] = useState<QuestionOrder>('random');
  const [timeLimitSec, setTimeLimitSec] = useState<number>(0); // 0 = unlimited per question
  const [hideSurahHint, setHideSurahHint] = useState<boolean>(false);
  const [surahRevealedForIdx, setSurahRevealedForIdx] = useState<number | null>(null);
  const [questionElapsed, setQuestionElapsed] = useState<number>(0);
  const [hintMode, setHintMode] = useState<PromptHintMode>('first_two');
  const [extendToAyahEnd, setExtendToAyahEnd] = useState<boolean>(true);
  const [temporarySession, setTemporarySession] = useState<boolean>(false);

  const applyDifficultyPreset = useCallback((preset: Exclude<DifficultyPreset, 'custom'>) => {
    setDifficulty(preset);
    if (preset === 'easy') {
      setQuestionLen(2);
      setHintMode('first_four');
      setSensitivity('flexible');
      setLookahead(6);
      setTimeLimitSec(0);
      setHideSurahHint(false);
    } else if (preset === 'medium') {
      setQuestionLen(3);
      setHintMode('first_two');
      setSensitivity('balanced');
      setLookahead(4);
      setTimeLimitSec(0);
      setHideSurahHint(false);
    } else if (preset === 'hard') {
      setQuestionLen(5);
      setHintMode('surah_only');
      setSensitivity('strict');
      setLookahead(2);
      setTimeLimitSec(90);
      setHideSurahHint(false);
    } else if (preset === 'master') {
      setQuestionLen(0);
      setHintMode('surah_only');
      setSensitivity('strict');
      setLookahead(2);
      setTimeLimitSec(120);
      setHideSurahHint(true);
    }
  }, []);

  // Live Alignment Settings
  const [liveAlignEnabled, setLiveAlignEnabled] = useState<boolean>(speechSupported);
  const [sensitivity, setSensitivity] = useState<AlignmentSensitivity>('balanced');
  const [lookahead, setLookahead] = useState<number>(4);
  const [autoAdvanceOnComplete, setAutoAdvanceOnComplete] = useState<boolean>(false);
  // Default FALSE to avoid dual-microphone contention breaking SpeechRecognition on mobile/desktop
  const [alsoRecordWithLive, setAlsoRecordWithLive] = useState<boolean>(false);

  // Studio Audio Settings (fixes rising/falling volume caused by browser AGC)
  const [studioSettings, setStudioSettings] = useState<StudioAudioSettings>(
    DEFAULT_STUDIO_AUDIO_SETTINGS
  );
  const [showAudioPanel, setShowAudioPanel] = useState<boolean>(false);

  // === Active Session State ===
  const [questions, setQuestions] = useState<SessionQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [buildingSession, setBuildingSession] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedReviewIdx, setExpandedReviewIdx] = useState<number | null>(null);
  const [resultsFilter, setResultsFilter] = useState<ResultsFilter>('all');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');
  const [wordTool, setWordTool] = useState<WordClickTool>('reveal');
  const [ayahsCache, setAyahsCache] = useState<Record<number, PageAyah[]>>({});

  // === Live Alignment Runtime State ===
  const [isLiveListening, setIsLiveListening] = useState<boolean>(false);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [interimText, setInterimText] = useState<string>('');
  const [liveAlignStatus, setLiveAlignStatus] = useState<string | null>(null);
  const [lastMatchedFeedback, setLastMatchedFeedback] = useState<'ok' | 'miss' | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const keepListeningRef = useRef<boolean>(false);
  const processedFinalWordCountRef = useRef<number>(0);
  const lastInterimAlignedRef = useRef<string>('');
  const recStartedAtRef = useRef<number>(0);
  const recReceivedResultRef = useRef<boolean>(false);
  const recQuickFailCountRef = useRef<number>(0);
  const currentIdxRef = useRef<number>(0);
  const questionsRef = useRef<SessionQuestion[]>([]);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  // === Reference Qari Audio ===
  const [refReciter, setRefReciter] = useState<ReciterId>('husary_muallim');
  const [playingRefIdx, setPlayingRefIdx] = useState<number | null>(null);
  const refAudioRef = useRef<HTMLAudioElement | null>(null);

  // === Studio RAM-Only Voice Recording (NEVER persisted) ===
  const [isRecording, setIsRecording] = useState(false);
  const [isRequestingMic, setIsRequestingMic] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [ramAudioUrl, setRamAudioUrl] = useState<string | null>(null);
  const [ramAudioDuration, setRamAudioDuration] = useState(0);
  const [ramAudioPlaying, setRamAudioPlaying] = useState(false);
  const [ramAudioCurrent, setRamAudioCurrent] = useState(0);
  const [autoDeletedNotice, setAutoDeletedNotice] = useState<string | null>(null);

  const isRecitationAudioActive =
    isRecording || isLiveListening || ramAudioPlaying || playingRefIdx !== null;
  useWakeLock(isRecitationAudioActive, 'recitation-test');
  useEffect(() => {
    if (playingRefIdx === null && !ramAudioPlaying) return;
    setMediaSessionPlaybackState('playing');
    return () => {
      setMediaSessionPlaybackState('paused');
    };
  }, [playingRefIdx, ramAudioPlaying]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const studioSessionRef = useRef<StudioAudioSession | null>(null);
  const rawFallbackStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const ramUrlRef = useRef<string | null>(null);
  const ramBlobRef = useRef<Blob | null>(null);
  const ramMimeRef = useRef<string>('audio/webm');
  const recordTimerRef = useRef<number | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const recordReqIdRef = useRef(0);
  const userAudioRef = useRef<HTMLAudioElement | null>(null);
  const sessionTimerRef = useRef<number | null>(null);

  // === Automatic AI Mistake Detection State ===
  const [isDetectingAi, setIsDetectingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiReport, setAiReport] = useState<{
    transcript: string;
    score: number;
    summary: string;
    mistakes: Array<{
      category: MistakeCategory;
      wordIndex: number;
      expectedWord: string;
      spokenWord: string;
      note: string;
    }>;
    correctIndices: number[];
  } | null>(null);

  useEffect(() => {
    currentIdxRef.current = currentIdx;
  }, [currentIdx]);

  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  // Unique pages inside active plan
  const planPages = useMemo(() => {
    const set = new Set<number>();
    for (const d of planDays) {
      const start = Math.max(1, Math.min(604, d.startPage));
      const end = Math.max(start, Math.min(604, d.endPage));
      for (let p = start; p <= end; p++) set.add(p);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [planDays]);

  // Weak spots from past exam history inside active plan ("أضعف الحلقات")
  const weakPages = useMemo(() => {
    const set = new Set<number>();
    for (const item of examHistory) {
      if (item.passed === false && item.startPage >= 1 && item.startPage <= 604) {
        set.add(item.startPage);
      }
    }
    return Array.from(set);
  }, [examHistory]);

  const stopMeterLoop = useCallback(() => {
    if (meterRafRef.current !== null) {
      window.cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const stopRecordTimer = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  }, []);

  const stopMicHardware = useCallback(() => {
    stopMeterLoop();
    if (studioSessionRef.current) {
      studioSessionRef.current.dispose();
      studioSessionRef.current = null;
    }
    if (rawFallbackStreamRef.current) {
      rawFallbackStreamRef.current.getTracks().forEach((t) => t.stop());
      rawFallbackStreamRef.current = null;
    }
  }, [stopMeterLoop]);

  const stopReferenceAudio = useCallback(() => {
    if (refAudioRef.current) {
      refAudioRef.current.pause();
      refAudioRef.current.currentTime = 0;
    }
    setPlayingRefIdx(null);
  }, []);

  const stopLiveAlignment = useCallback(() => {
    keepListeningRef.current = false;
    setIsLiveListening(false);
    setInterimText('');
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
  }, []);

  // Immediately revoke & purge the RAM-only recording
  const purgeRamRecording = useCallback(
    (notice?: string) => {
      recordReqIdRef.current += 1;
      stopRecordTimer();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.onstop = null;
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      mediaRecorderRef.current = null;
      stopMicHardware();
      chunksRef.current = [];
      setIsRequestingMic(false);
      setIsRecording(false);
      setRecordSeconds(0);

      if (userAudioRef.current) {
        userAudioRef.current.pause();
        userAudioRef.current.removeAttribute('src');
        userAudioRef.current.load();
      }
      if (ramUrlRef.current) {
        URL.revokeObjectURL(ramUrlRef.current);
        ramUrlRef.current = null;
      }
      ramBlobRef.current = null;
      ramMimeRef.current = 'audio/webm';
      setRamAudioUrl(null);
      setRamAudioDuration(0);
      setRamAudioPlaying(false);
      setRamAudioCurrent(0);

      if (notice) setAutoDeletedNotice(notice);
    },
    [stopMicHardware, stopRecordTimer]
  );

  // Sync live studio audio slider/toggle adjustments into active Web Audio graph
  useEffect(() => {
    if (!studioSessionRef.current) return;
    studioSessionRef.current.setGain(studioSettings.gain);
    studioSessionRef.current.setStabilizer(studioSettings.stabilizer);
    studioSessionRef.current.setHighpass(studioSettings.highpassFilter);
  }, [studioSettings.gain, studioSettings.stabilizer, studioSettings.highpassFilter]);

  // Guaranteed cleanup on unmount
  useEffect(() => {
    return () => {
      stopLiveAlignment();
      purgeRamRecording();
      if (refAudioRef.current) refAudioRef.current.pause();
      if (sessionTimerRef.current !== null) window.clearInterval(sessionTimerRef.current);
    };
  }, [purgeRamRecording, stopLiveAlignment]);

  // Active session elapsed timer (+ per-question countdown clock)
  useEffect(() => {
    if (phase === 'active' && !isPaused) {
      sessionTimerRef.current = window.setInterval(() => {
        setElapsedSeconds((s) => s + 1);
        setQuestionElapsed((q) => q + 1);
      }, 1000);
      return () => {
        if (sessionTimerRef.current !== null) {
          window.clearInterval(sessionTimerRef.current);
          sessionTimerRef.current = null;
        }
      };
    }
    if (sessionTimerRef.current !== null) {
      window.clearInterval(sessionTimerRef.current);
      sessionTimerRef.current = null;
    }
  }, [phase, isPaused]);

  // Reset per-question timer & surah reveal whenever moving to a new question
  useEffect(() => {
    setQuestionElapsed(0);
    setSurahRevealedForIdx(null);
  }, [currentIdx, phase]);

  // 3-2-1 Countdown
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (countdownVal <= 0) {
      setPhase('active');
      return;
    }
    const id = window.setTimeout(() => {
      setCountdownVal((v) => v - 1);
    }, 600);
    return () => window.clearTimeout(id);
  }, [phase, countdownVal]);

  const fetchPageAyahs = useCallback(
    async (pageNum: number): Promise<PageAyah[]> => {
      if (ayahsCache[pageNum]) return ayahsCache[pageNum];
      const res = await fetch(`https://api.alquran.cloud/v1/page/${pageNum}/quran-uthmani`);
      if (!res.ok) throw new Error(t('test.errPageLoad'));
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        throw new Error(t('test.errPageParse'));
      }
      const json = await res.json();
      const raw: Array<{
        surah: { number: number; name: string };
        numberInSurah: number;
        text: string;
      }> = json?.data?.ayahs ?? [];

      const mapped: PageAyah[] = raw.map((a) => ({
        surahNumber: a.surah.number,
        surahName: a.surah.name,
        numberInSurah: a.numberInSurah,
        text: a.text,
      }));
      setAyahsCache((prev) => ({ ...prev, [pageNum]: mapped }));
      return mapped;
    },
    [ayahsCache, t]
  );

  const buildCandidatePool = useCallback(
    (targetSource: TestSource, count: number): number[] => {
      let pool: number[] = [];
      if (targetSource === 'weak_links' && weakPages.length > 0) {
        pool = [...weakPages];
      } else if (targetSource === 'today') {
        for (let p = currentDayPlan.startPage; p <= currentDayPlan.endPage; p++) pool.push(p);
      } else if (targetSource === 'pick_day') {
        const dayObj = planDays.find((d) => d.day === pickedDay) ?? currentDayPlan;
        for (let p = dayObj.startPage; p <= dayObj.endPage; p++) pool.push(p);
      } else if (targetSource === 'custom_range') {
        const s = Math.max(1, Math.min(604, Math.min(customStartPage, customEndPage)));
        const e = Math.max(s, Math.min(604, Math.max(customStartPage, customEndPage)));
        for (let p = s; p <= e; p++) pool.push(p);
      } else {
        pool = [...planPages];
      }

      if (pool.length === 0) pool = [currentDayPlan.startPage];

      const orderedPool =
        questionOrder === 'sequential'
          ? [...pool].sort((a, b) => a - b)
          : [...pool].sort(() => Math.random() - 0.5);
      const selected: number[] = [];
      for (let i = 0; i < count; i++) {
        selected.push(orderedPool[i % orderedPool.length]);
      }
      return selected;
    },
    [
      weakPages,
      currentDayPlan,
      planDays,
      pickedDay,
      customStartPage,
      customEndPage,
      planPages,
      questionOrder,
    ]
  );

  const startTestSession = useCallback(
    async (overrideSource?: TestSource, customQuestions?: SessionQuestion[]) => {
      stopLiveAlignment();
      purgeRamRecording();
      stopReferenceAudio();
      setAutoDeletedNotice(null);
      setMicError(null);
      setLiveAlignStatus(null);
      setLiveTranscript('');
      setErrorMsg(null);
      setIsPaused(false);
      setElapsedSeconds(0);
      setCurrentIdx(0);
      setExpandedReviewIdx(null);
      setResultsFilter('all');
      setWordTool('reveal');

      if (customQuestions && customQuestions.length > 0) {
        const resetQs: SessionQuestion[] = customQuestions.map((q, idx) => {
          const { marks, cursor } = buildInitialWordMarks(q.ayahs, hintMode);
          return {
            ...q,
            index: idx + 1,
            wordMarks: marks,
            cursor,
            peeks: 0,
            mistakes: 0,
            mistakeLog: [],
            note: '',
            status: 'pending',
          };
        });
        setQuestions(resetQs);
        setCountdownVal(3);
        setPhase('countdown');
        return;
      }

      const targetSource = overrideSource ?? source;
      if (overrideSource) setSource(overrideSource);

      setBuildingSession(true);
      try {
        const safeCount = Math.max(1, Math.min(30, Math.round(questionCount) || 10));
        const targetPages = buildCandidatePool(targetSource, safeCount);
        const uniqueToFetch = Array.from(new Set(targetPages));
        const fetchedEntries = await Promise.all(
          uniqueToFetch.map(async (p) => [p, await fetchPageAyahs(p)] as const)
        );
        const pageMap: Record<number, PageAyah[]> = {};
        for (const [p, ayahs] of fetchedEntries) {
          pageMap[p] = ayahs;
        }

        const usedStarts = new Set<string>();
        const built: SessionQuestion[] = [];

        for (let i = 0; i < targetPages.length; i++) {
          const p = targetPages[i];
          const allAyahs = pageMap[p] ?? [];
          if (allAyahs.length === 0) continue;

          let slice: PageAyah[];
          if (questionLen === 0 || allAyahs.length <= questionLen) {
            slice = allAyahs;
          } else {
            const maxStart = Math.max(0, allAyahs.length - questionLen);
            let startIdx = Math.floor(Math.random() * (maxStart + 1));
            for (let attempt = 0; attempt < 6; attempt++) {
              const candidateKey = `${p}-${startIdx}`;
              if (!usedStarts.has(candidateKey)) {
                usedStarts.add(candidateKey);
                break;
              }
              startIdx = Math.floor(Math.random() * (maxStart + 1));
            }
            slice = allAyahs.slice(startIdx, startIdx + questionLen);
          }

          const finalAyahs = slice.map((a, idx) => {
            if (
              !extendToAyahEnd &&
              idx === slice.length - 1 &&
              splitWords(a.text).length > 10
            ) {
              const trimmed = splitWords(a.text).slice(0, 8).join(' ');
              return { ...a, text: trimmed };
            }
            return a;
          });

          const { marks, cursor } = buildInitialWordMarks(finalAyahs, hintMode);
          const first = finalAyahs[0];
          const last = finalAyahs[finalAyahs.length - 1];
          built.push({
            index: built.length + 1,
            page: p,
            ayahs: finalAyahs,
            surahName: first.surahName,
            cleanSurah: cleanSurahTitle(first.surahName),
            ayahFrom: first.numberInSurah,
            ayahTo: last.numberInSurah,
            wordMarks: marks,
            cursor,
            peeks: 0,
            mistakes: 0,
            mistakeLog: [],
            note: '',
            status: 'pending',
          });
        }

        if (built.length === 0) throw new Error('No questions built');
        setQuestions(built);
        setCountdownVal(3);
        setPhase('countdown');
      } catch {
        setErrorMsg(t('test.errPrepare'));
      } finally {
        setBuildingSession(false);
      }
    },
    [
      stopLiveAlignment,
      purgeRamRecording,
      stopReferenceAudio,
      source,
      questionCount,
      questionLen,
      hintMode,
      extendToAyahEnd,
      buildCandidatePool,
      fetchPageAyahs,
      t,
    ]
  );

  const currentQuestion = questions[currentIdx] ?? null;

  const currentTargetWords = useMemo(
    () => (currentQuestion ? flattenTargetWords(currentQuestion.ayahs) : []),
    [currentQuestion]
  );

  const wordStats = useMemo(() => {
    if (!currentQuestion) {
      return { total: 0, revealed: 0, correct: 0, errors: 0, hinted: 0, allRevealed: false };
    }
    const targetList = currentTargetWords;
    let revealed = 0;
    let correct = 0;
    let errors = 0;
    let hinted = 0;
    for (const w of targetList) {
      const m = currentQuestion.wordMarks[w.key] ?? 'hidden';
      if (m !== 'hidden') revealed += 1;
      if (m === 'correct') correct += 1;
      if (m === 'error') errors += 1;
      if (m === 'hinted') hinted += 1;
    }
    return {
      total: targetList.length,
      revealed,
      correct,
      errors,
      hinted,
      allRevealed: targetList.length > 0 && revealed >= targetList.length,
    };
  }, [currentQuestion, currentTargetWords]);

  const currentLiveGrade = useMemo(() => {
    if (!currentQuestion) return null;
    return calculateRecitationGrade({
      totalWords: wordStats.total,
      correctWords: Math.max(0, wordStats.revealed - wordStats.errors - wordStats.hinted),
      mistakes: currentQuestion.mistakes,
      peeks: currentQuestion.peeks,
      status: currentQuestion.status === 'pending' ? 'pass' : currentQuestion.status,
    });
  }, [currentQuestion, wordStats]);

  const updateCurrentQuestion = useCallback(
    (updater: (q: SessionQuestion) => SessionQuestion) => {
      const targetIdx = currentIdxRef.current;
      setQuestions((prev) => prev.map((q, idx) => (idx === targetIdx ? updater(q) : q)));
    },
    []
  );

  const finishSession = useCallback(
    (finalQuestions: SessionQuestion[]) => {
      stopLiveAlignment();
      purgeRamRecording();
      stopReferenceAudio();
      if (!temporarySession) {
        finalQuestions.forEach((q) => {
          if (q.status === 'pass' || q.status === 'review') {
            onAddExamRecord({
              surahName: q.cleanSurah,
              ayahFrom: q.ayahFrom,
              ayahTo: q.ayahTo,
              startPage: q.page,
              passed: q.status === 'pass',
            });
          }
        });
      }
      setPhase('results');
    },
    [stopLiveAlignment, purgeRamRecording, stopReferenceAudio, temporarySession, onAddExamRecord]
  );

  const gradeAndAdvance = useCallback(
    (status: 'pass' | 'review' | 'skipped') => {
      const idxNow = currentIdxRef.current;
      const list = questionsRef.current;
      if (!list[idxNow]) return;

      stopLiveAlignment();
      purgeRamRecording();
      stopReferenceAudio();
      setAutoDeletedNotice(null);
      setLiveTranscript('');
      setLiveAlignStatus(null);
      setLastMatchedFeedback(null);
      setAiReport(null);
      setAiError(null);

      const updated = list.map((q, idx) => {
        if (idx !== idxNow) return q;
        const nextMistakes = status === 'review' && q.mistakes === 0 ? 1 : q.mistakes;
        const nextLog =
          status === 'review' && q.mistakeLog.length === 0
            ? [
                {
                  id: `m-${Date.now()}-${idx}`,
                  category: 'hesitation' as MistakeCategory,
                  timestamp: Date.now(),
                },
              ]
            : q.mistakeLog;
        return { ...q, status, mistakes: nextMistakes, mistakeLog: nextLog };
      });
      setQuestions(updated);

      if (idxNow + 1 < list.length) {
        setCurrentIdx(idxNow + 1);
      } else {
        finishSession(updated);
      }
    },
    [stopLiveAlignment, purgeRamRecording, stopReferenceAudio, finishSession]
  );

  // Word tap behavior governed by selected word click tool
  const handleWordClick = (aIdx: number, wIdx: number, wordText: string) => {
    const key = `${aIdx}-${wIdx}`;
    const flatIdx = currentTargetWords.findIndex((w) => w.key === key);
    updateCurrentQuestion((q) => {
      const prevMark: WordMark = q.wordMarks[key] ?? 'hidden';
      const nextMarks = { ...q.wordMarks };
      let nextPeeks = q.peeks;
      let nextMistakes = q.mistakes;
      let nextLog = q.mistakeLog;
      let nextCursor = q.cursor;

      if (wordTool === 'correct') {
        nextMarks[key] = prevMark === 'correct' ? 'revealed' : 'correct';
        if (flatIdx >= 0 && flatIdx >= nextCursor) nextCursor = flatIdx + 1;
      } else if (wordTool === 'error') {
        if (prevMark === 'error') {
          nextMarks[key] = 'revealed';
          nextMistakes = Math.max(0, nextMistakes - 1);
          nextLog = nextLog.filter((entry) => entry.wordKey !== key);
        } else {
          nextMarks[key] = 'error';
          nextMistakes += 1;
          nextLog = [
            ...nextLog,
            {
              id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              category: 'word',
              wordKey: key,
              wordText,
              timestamp: Date.now(),
            },
          ];
          if (flatIdx >= 0 && flatIdx >= nextCursor) nextCursor = flatIdx + 1;
        }
      } else {
        // Reveal / toggle peek tool
        if (prevMark === 'hidden') {
          nextMarks[key] = 'hinted';
          nextPeeks += 1;
        } else {
          nextMarks[key] = 'hidden';
        }
      }

      return {
        ...q,
        wordMarks: nextMarks,
        cursor: nextCursor,
        peeks: nextPeeks,
        mistakes: nextMistakes,
        mistakeLog: nextLog,
      };
    });
  };

  const revealNextWord = () => {
    if (!currentQuestion) return;
    for (const w of currentTargetWords) {
      if ((currentQuestion.wordMarks[w.key] ?? 'hidden') === 'hidden') {
        updateCurrentQuestion((q) => ({
          ...q,
          wordMarks: { ...q.wordMarks, [w.key]: 'hinted' },
          peeks: q.peeks + 1,
        }));
        return;
      }
    }
  };

  const revealNextAyah = () => {
    if (!currentQuestion) return;
    for (let aIdx = 0; aIdx < currentQuestion.ayahs.length; aIdx++) {
      const words = splitWords(currentQuestion.ayahs[aIdx].text);
      const hiddenCount = words.filter(
        (_, wIdx) => (currentQuestion.wordMarks[`${aIdx}-${wIdx}`] ?? 'hidden') === 'hidden'
      ).length;
      if (hiddenCount > 0) {
        const patch: Record<string, WordMark> = {};
        words.forEach((_, wIdx) => {
          const k = `${aIdx}-${wIdx}`;
          if ((currentQuestion.wordMarks[k] ?? 'hidden') === 'hidden') {
            patch[k] = 'hinted';
          }
        });
        updateCurrentQuestion((q) => ({
          ...q,
          wordMarks: { ...q.wordMarks, ...patch },
          peeks: q.peeks + hiddenCount,
        }));
        return;
      }
    }
  };

  const revealAllAyahs = () => {
    if (!currentQuestion) return;
    updateCurrentQuestion((q) => {
      const nextMarks = { ...q.wordMarks };
      currentTargetWords.forEach((w) => {
        if ((nextMarks[w.key] ?? 'hidden') === 'hidden') {
          nextMarks[w.key] = 'revealed';
        }
      });
      return { ...q, wordMarks: nextMarks };
    });
  };

  const resetCurrentHiding = () => {
    if (!currentQuestion) return;
    const { marks, cursor } = buildInitialWordMarks(currentQuestion.ayahs, hintMode);
    updateCurrentQuestion((q) => ({
      ...q,
      wordMarks: marks,
      cursor,
    }));
  };

  const logCategorizedMistake = (category: MistakeCategory) => {
    updateCurrentQuestion((q) => {
      const nextEntry: MistakeEntry = {
        id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category,
        timestamp: Date.now(),
      };
      return {
        ...q,
        mistakes: q.mistakes + 1,
        mistakeLog: [...q.mistakeLog, nextEntry],
      };
    });
  };

  const undoLastMistake = () => {
    updateCurrentQuestion((q) => {
      if (q.mistakeLog.length === 0) {
        return { ...q, mistakes: Math.max(0, q.mistakes - 1) };
      }
      const last = q.mistakeLog[q.mistakeLog.length - 1];
      const nextMarks = { ...q.wordMarks };
      if (last.wordKey && nextMarks[last.wordKey] === 'error') {
        nextMarks[last.wordKey] = 'revealed';
      }
      return {
        ...q,
        wordMarks: nextMarks,
        mistakes: Math.max(0, q.mistakes - 1),
        mistakeLog: q.mistakeLog.slice(0, -1),
      };
    });
  };

  // === Real-Time Studio Audio Recording (No AGC pumping!) ===
  const startMeterLoop = useCallback((session: StudioAudioSession) => {
    const tick = () => {
      if (studioSessionRef.current !== session) return;
      setMicLevel(session.readLevel());
      meterRafRef.current = window.requestAnimationFrame(tick);
    };
    meterRafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const startRecording = useCallback(async () => {
    if (isRequestingMic) return;
    refreshWakeLockNow();
    setMicError(null);
    setAutoDeletedNotice(null);
    stopReferenceAudio();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicError(t('test.errRecUnsupported'));
      return;
    }

    purgeRamRecording();
    const reqId = recordReqIdRef.current;
    setIsRequestingMic(true);

    try {
      let targetStream: MediaStream;
      try {
        const session = await createStudioAudioSession(studioSettings);
        if (reqId !== recordReqIdRef.current) {
          session.dispose();
          return;
        }
        studioSessionRef.current = session;
        targetStream = session.processedStream;
        startMeterLoop(session);
      } catch (audioErr) {
        if (audioErr instanceof Error && audioErr.message === 'AUDIO_CTX_UNAVAILABLE') {
          const fallbackStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (reqId !== recordReqIdRef.current) {
            fallbackStream.getTracks().forEach((t) => t.stop());
            return;
          }
          rawFallbackStreamRef.current = fallbackStream;
          targetStream = fallbackStream;
        } else {
          throw audioErr;
        }
      }

      const mimeType = pickSupportedMimeType();
      const recorderOptions: MediaRecorderOptions = mimeType
        ? { mimeType, audioBitsPerSecond: 128000 }
        : { audioBitsPerSecond: 128000 };
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(targetStream, recorderOptions);
      } catch {
        recorder = mimeType
          ? new MediaRecorder(targetStream, { mimeType })
          : new MediaRecorder(targetStream);
      }

      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stopRecordTimer();
        stopMicHardware();
        const blobType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: blobType });
        chunksRef.current = [];

        if (blob.size > 0) {
          ramBlobRef.current = blob;
          ramMimeRef.current = blobType;
          const url = URL.createObjectURL(blob);
          ramUrlRef.current = url;
          setRamAudioUrl(url);
        }
        setIsRecording(false);
      };

      recorder.start(250);
      setIsRequestingMic(false);
      setIsRecording(true);
      setRecordSeconds(0);

      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORD_SECONDS) {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
          }
          return next;
        });
      }, 1000);
    } catch (err) {
      if (reqId !== recordReqIdRef.current) return;
      stopMicHardware();
      setIsRequestingMic(false);
      setIsRecording(false);
      const errName = err instanceof DOMException ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setMicError(t('test.errMicDenied'));
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setMicError(t('test.errMicNotFound'));
      } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
        setMicError(t('test.errMicBusy'));
      } else {
        setMicError(t('test.errMicGeneric'));
      }
    }
  }, [
    isRequestingMic,
    purgeRamRecording,
    startMeterLoop,
    stopMicHardware,
    stopRecordTimer,
    stopReferenceAudio,
    studioSettings,
    t,
  ]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      stopRecordTimer();
      stopMicHardware();
      setIsRecording(false);
    }
  }, [stopMicHardware, stopRecordTimer]);

  // === Real-Time Arabic Recitation Alignment ("السرد بالمحاذاة اللحظية") ===
  const applyAlignmentTokens = useCallback(
    (tokens: string[], markSkippedAsError = true): boolean => {
      if (tokens.length === 0) return false;
      const idxNow = currentIdxRef.current;
      const q = questionsRef.current[idxNow];
      if (!q) return false;

      const targetWords = flattenTargetWords(q.ayahs);
      const result = alignSpokenTokens(tokens, targetWords, q.cursor, sensitivity, lookahead);

      const hasMatch = result.matchedKeys.length > 0;
      const hasSkip = markSkippedAsError && result.skippedKeys.length > 0;

      if (hasMatch || hasSkip) {
        setLastMatchedFeedback(hasSkip ? 'miss' : 'ok');

        // Build updated question synchronously so rapid back-to-back speech events never read stale cursor
        const nextList = questionsRef.current.map((item, idx) => {
          if (idx !== idxNow) return item;
          const nextMarks = { ...item.wordMarks };
          const nextLog = [...item.mistakeLog];
          let nextMistakes = item.mistakes;

          if (markSkippedAsError) {
            result.skippedKeys.forEach((k) => {
              if ((nextMarks[k] ?? 'hidden') !== 'correct') {
                const tw = targetWords.find((w) => w.key === k);
                nextMarks[k] = 'error';
                nextMistakes += 1;
                nextLog.push({
                  id: `skip-${Date.now()}-${k}`,
                  category: 'skip',
                  wordKey: k,
                  wordText: tw?.raw,
                  timestamp: Date.now(),
                });
              }
            });
          } else {
            // For interim (non-final) peeks, softly reveal skipped words only once matched later
            result.skippedKeys.forEach((k) => {
              if ((nextMarks[k] ?? 'hidden') === 'hidden') {
                nextMarks[k] = 'revealed';
              }
            });
          }

          result.matchedKeys.forEach((k) => {
            nextMarks[k] = 'correct';
          });

          return {
            ...item,
            wordMarks: nextMarks,
            cursor: Math.max(item.cursor, result.nextCursor),
            mistakes: nextMistakes,
            mistakeLog: nextLog,
          };
        });

        questionsRef.current = nextList;
        setQuestions(nextList);

        // Auto-advance when reaching the last word of the question if enabled
        if (result.nextCursor >= targetWords.length) {
          setLiveAlignStatus(t('test.liveDone'));
          if (autoAdvanceOnComplete) {
            if (autoAdvanceTimerRef.current !== null) {
              window.clearTimeout(autoAdvanceTimerRef.current);
            }
            autoAdvanceTimerRef.current = window.setTimeout(() => {
              const latestQ = questionsRef.current[currentIdxRef.current];
              const autoStatus = latestQ && latestQ.mistakes <= 1 ? 'pass' : 'review';
              gradeAndAdvance(autoStatus);
            }, 900);
          }
        }
        return true;
      }

      if (result.unmatchedTokens.length > 0 && markSkippedAsError) {
        setLastMatchedFeedback('miss');
      }
      return false;
    },
    [sensitivity, lookahead, autoAdvanceOnComplete, gradeAndAdvance, t]
  );

  const startLiveAlignment = useCallback(async () => {
    refreshWakeLockNow();
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setLiveAlignStatus(t('test.errLiveUnsupported'));
      return;
    }

    // Stop any conflicting audio/recording streams before starting SpeechRecognition
    stopReferenceAudio();
    if (isRecording && !alsoRecordWithLive) {
      stopRecording();
    }

    setMicError(null);
    setLiveAlignStatus(t('test.liveOpening'));
    setLiveTranscript('');
    setInterimText('');
    setLastMatchedFeedback(null);
    processedFinalWordCountRef.current = 0;
    lastInterimAlignedRef.current = '';
    recQuickFailCountRef.current = 0;
    keepListeningRef.current = true;

    const launchRecognizer = () => {
      if (!keepListeningRef.current) return;
      try {
        const rec = new Ctor();
        rec.lang = 'ar-SA';
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 3;

        rec.onstart = () => {
          recStartedAtRef.current = Date.now();
          recReceivedResultRef.current = false;
          setIsLiveListening(true);
          setLiveAlignStatus(t('test.liveActive'));

          // Only launch simultaneous RAM recording AFTER SpeechRecognition secures the mic
          if (alsoRecordWithLive && !isRecording && !ramAudioUrl && recQuickFailCountRef.current === 0) {
            window.setTimeout(() => {
              if (keepListeningRef.current) void startRecording();
            }, 300);
          }
        };

        rec.onresult = (ev) => {
          recReceivedResultRef.current = true;
          recQuickFailCountRef.current = 0;

          let fullFinal = '';
          let currentInterim = '';
          const altInterims: string[] = [];

          for (let i = 0; i < ev.results.length; i++) {
            const res = ev.results[i];
            const piece = res[0]?.transcript ?? '';
            if (res.isFinal) {
              fullFinal += ' ' + piece;
            } else {
              currentInterim += ' ' + piece;
              for (let a = 1; a < Math.min(res.length, 3); a++) {
                const alt = res[a]?.transcript;
                if (alt) altInterims.push(alt);
              }
            }
          }

          const finalTokens = fullFinal.trim().split(/\s+/).filter(Boolean);
          const interimTokens = currentInterim.trim().split(/\s+/).filter(Boolean);

          setLiveTranscript([...finalTokens, ...interimTokens].slice(-14).join(' '));
          setInterimText(currentInterim.trim());

          // 1. Align ALL newly finalized words sequentially (authoritative error checking)
          if (finalTokens.length > processedFinalWordCountRef.current) {
            const fresh = finalTokens.slice(processedFinalWordCountRef.current);
            processedFinalWordCountRef.current = finalTokens.length;
            lastInterimAlignedRef.current = '';
            applyAlignmentTokens(fresh, true);
          } else if (interimTokens.length > 0) {
            // 2. Align ALL new interim words so matching feels truly instantaneous like Tarteel
            //    without skipping early words when SpeechRecognition emits multiple words at once!
            const joinedInterim = interimTokens.join(' ');
            if (joinedInterim !== lastInterimAlignedRef.current) {
              const prevWords = lastInterimAlignedRef.current
                ? lastInterimAlignedRef.current.split(/\s+/)
                : [];
              // Determine newly added suffix of interim words
              let common = 0;
              while (
                common < prevWords.length &&
                common < interimTokens.length &&
                prevWords[common] === interimTokens[common]
              ) {
                common += 1;
              }
              const freshInterim = interimTokens.slice(common);
              const aligned = applyAlignmentTokens(
                freshInterim.length > 0 ? freshInterim : interimTokens,
                false
              );
              // Try alternative hypotheses from SpeechRecognition if primary didn't match
              if (!aligned && altInterims.length > 0) {
                for (const altStr of altInterims) {
                  const altTokens = altStr.trim().split(/\s+/).filter(Boolean);
                  if (applyAlignmentTokens(altTokens, false)) break;
                }
              }
              lastInterimAlignedRef.current = joinedInterim;
            }
          }
        };

        rec.onerror = (ev) => {
          const code = ev.error ?? '';
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            keepListeningRef.current = false;
            setIsLiveListening(false);
            setLiveAlignStatus(t('test.liveMicErr'));
          } else if (code === 'audio-capture') {
            keepListeningRef.current = false;
            setIsLiveListening(false);
            setLiveAlignStatus(t('test.liveMicBusy'));
          } else if (code === 'network') {
            setLiveAlignStatus(t('test.liveNetErr'));
          } else if (code === 'no-speech') {
            setLiveAlignStatus(t('test.liveNoSpeech'));
          }
        };

        rec.onend = () => {
          const livedMs = Date.now() - recStartedAtRef.current;
          if (!recReceivedResultRef.current && livedMs < 900) {
            recQuickFailCountRef.current += 1;
          }
          if (recQuickFailCountRef.current >= 3) {
            keepListeningRef.current = false;
            setIsLiveListening(false);
            setLiveAlignStatus(t('test.liveFailFallback'));
            return;
          }
          // Auto-restart while active if the browser ended continuous listening silently
          if (keepListeningRef.current) {
            processedFinalWordCountRef.current = 0;
            lastInterimAlignedRef.current = '';
            window.setTimeout(() => {
              if (keepListeningRef.current) launchRecognizer();
            }, 220);
          } else {
            setIsLiveListening(false);
          }
        };

        recognitionRef.current = rec;
        rec.start();
      } catch {
        keepListeningRef.current = false;
        setIsLiveListening(false);
        setLiveAlignStatus(t('test.liveStartErr'));
      }
    };

    launchRecognizer();
  }, [
    alsoRecordWithLive,
    applyAlignmentTokens,
    isRecording,
    ramAudioUrl,
    startRecording,
    stopRecording,
    stopReferenceAudio,
    t,
  ]);

  const stopLiveAndRecording = () => {
    stopLiveAlignment();
    if (isRecording) stopRecording();
  };

  // === RAM-Only User Recording Playback ===
  const toggleUserAudioPlayback = async () => {
    const audio = userAudioRef.current;
    if (!audio || !ramAudioUrl) return;
    stopReferenceAudio();
    if (ramAudioPlaying) {
      audio.pause();
      setRamAudioPlaying(false);
    } else {
      try {
        await audio.play();
        setRamAudioPlaying(true);
      } catch {
        setRamAudioPlaying(false);
      }
    }
  };

  const handleRevealAndPlayRecording = async () => {
    revealAllAyahs();
    const audio = userAudioRef.current;
    if (!audio || !ramAudioUrl) return;
    stopReferenceAudio();
    try {
      await audio.play();
      setRamAudioPlaying(true);
    } catch {
      setRamAudioPlaying(false);
    }
  };

  const handleUserAudioEnded = () => {
    purgeRamRecording(t('test.autoPurgedNotice'));
  };

  // === Automatic AI Mistake Detection Handler (via server /api/recitation/detect-mistakes) ===
  const handleDetectMistakesWithAi = async () => {
    if (!currentQuestion || isDetectingAi) return;
    setAiError(null);

    const hasAudio = Boolean(ramBlobRef.current && ramBlobRef.current.size > 0);
    const hasTranscript = liveTranscript.trim().length > 0;

    if (!hasAudio && !hasTranscript) {
      setAiError(t('test.aiNeedRec'));
      return;
    }

    setIsDetectingAi(true);
    try {
      let audioBase64: string | undefined;
      let mimeType: string | undefined;

      if (hasAudio && ramBlobRef.current) {
        const blob = ramBlobRef.current;
        mimeType = ramMimeRef.current || blob.type || 'audio/webm';
        audioBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const res = typeof reader.result === 'string' ? reader.result : '';
            const commaIdx = res.indexOf(',');
            resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
          };
          reader.onerror = () => reject(new Error('READ_FAILED'));
          reader.readAsDataURL(blob);
        });
      }

      const response = await fetch('/api/recitation/detect-mistakes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType,
          transcript: hasTranscript ? liveTranscript.trim() : undefined,
          ayahs: currentQuestion.ayahs.map((a) => ({
            surahName: a.surahName,
            numberInSurah: a.numberInSurah,
            text: a.text,
          })),
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      const rawText = await response.text();
      let data: {
        error?: string;
        transcript?: string;
        score?: number;
        summary?: string;
        mistakes?: Array<{
          category: MistakeCategory;
          wordIndex: number;
          expectedWord: string;
          spokenWord: string;
          note: string;
        }>;
        correctIndices?: number[];
      } | null = null;

      if (contentType.includes('application/json') && rawText.trim()) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = null;
        }
      }

      if (!data) {
        if (response.status === 413) {
          throw new Error(t('test.aiTooLarge'));
        }
        if (response.status === 404 || /page could not be found|not found/i.test(rawText)) {
          throw new Error(t('test.aiUnavailable'));
        }
        throw new Error(t('test.aiBadResp'));
      }

      if (!response.ok) {
        throw new Error(data.error || t('test.aiErr'));
      }

      const detectedMistakes = Array.isArray(data.mistakes) ? data.mistakes : [];
      const correctIndices = Array.isArray(data.correctIndices) ? data.correctIndices : [];
      const flat = flattenTargetWords(currentQuestion.ayahs);

      // Apply AI-detected word highlights & categorized mistakes directly to the active question
      updateCurrentQuestion((q) => {
        const nextMarks: Record<string, WordMark> = { ...q.wordMarks };
        const nextLog: MistakeEntry[] = [];

        flat.forEach((w) => {
          if ((nextMarks[w.key] ?? 'hidden') === 'hidden') {
            nextMarks[w.key] = 'revealed';
          }
        });

        correctIndices.forEach((i) => {
          const w = flat[i];
          if (w) nextMarks[w.key] = 'correct';
        });

        detectedMistakes.forEach((m, idx) => {
          const w = flat[m.wordIndex];
          if (w) nextMarks[w.key] = 'error';
          nextLog.push({
            id: `ai-${Date.now()}-${idx}`,
            category: m.category,
            wordKey: w?.key,
            wordText: m.expectedWord || w?.raw,
            timestamp: Date.now(),
          });
        });

        return {
          ...q,
          wordMarks: nextMarks,
          cursor: flat.length,
          mistakes: detectedMistakes.length,
          mistakeLog: nextLog,
        };
      });

      setAiReport({
        transcript: data.transcript ?? '',
        score: typeof data.score === 'number' ? data.score : 0,
        summary: data.summary ?? '',
        mistakes: detectedMistakes,
        correctIndices,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : t('test.aiConnErr'));
    } finally {
      setIsDetectingAi(false);
    }
  };

  // === Reference Qari Playback ===
  const playReferenceFromIndex = async (idx: number) => {
    if (!currentQuestion || idx >= currentQuestion.ayahs.length) {
      setPlayingRefIdx(null);
      return;
    }
    if (userAudioRef.current && ramAudioPlaying) {
      userAudioRef.current.pause();
      setRamAudioPlaying(false);
    }
    const ayah = currentQuestion.ayahs[idx];
    const url = getReferenceAudioUrl(refReciter, ayah.surahNumber, ayah.numberInSurah);
    if (!refAudioRef.current) refAudioRef.current = new Audio();
    const audio = refAudioRef.current;
    audio.src = url;
    audio.onended = () => {
      void playReferenceFromIndex(idx + 1);
    };
    audio.onerror = () => setPlayingRefIdx(null);
    try {
      setPlayingRefIdx(idx);
      await audio.play();
    } catch {
      setPlayingRefIdx(null);
    }
  };

  const handleToggleRefAudio = () => {
    if (playingRefIdx !== null) {
      stopReferenceAudio();
    } else if (currentQuestion) {
      void playReferenceFromIndex(0);
    }
  };

  // === Results Editing & Summary ===
  const updateResultQuestion = (
    qIdx: number,
    updater: (q: SessionQuestion) => SessionQuestion
  ) => {
    setQuestions((prev) => prev.map((q, idx) => (idx === qIdx ? updater(q) : q)));
  };

  const resultsSummary = useMemo(() => {
    const passed = questions.filter((q) => q.status === 'pass').length;
    const review = questions.filter((q) => q.status === 'review').length;
    const skipped = questions.filter((q) => q.status === 'skipped').length;
    const totalPeeks = questions.reduce((acc, q) => acc + q.peeks, 0);
    const totalMistakes = questions.reduce((acc, q) => acc + q.mistakes, 0);
    const weakList = questions.filter((q) => q.status === 'review');

    const categoryCounts: Record<MistakeCategory, number> = {
      word: 0,
      hesitation: 0,
      swap: 0,
      skip: 0,
    };

    const gradedScores: number[] = [];
    questions.forEach((q) => {
      q.mistakeLog.forEach((entry) => {
        categoryCounts[entry.category] += 1;
      });
      if (q.status === 'pass' || q.status === 'review') {
        const flat = flattenTargetWords(q.ayahs);
        const correctCnt = flat.filter(
          (w) => q.wordMarks[w.key] === 'correct' || q.wordMarks[w.key] === 'revealed'
        ).length;
        const g = calculateRecitationGrade({
          totalWords: flat.length,
          correctWords: correctCnt,
          mistakes: q.mistakes,
          peeks: q.peeks,
          status: q.status,
        });
        gradedScores.push(g.score);
      }
    });

    const avgScore =
      gradedScores.length > 0
        ? Math.round(gradedScores.reduce((a, b) => a + b, 0) / gradedScores.length)
        : 0;
    const overallGrade = calculateRecitationGrade({
      totalWords: 0,
      correctWords: 0,
      mistakes: 0,
      peeks: 0,
      status: avgScore >= 85 ? 'pass' : 'review',
    });

    return {
      passed,
      review,
      skipped,
      accuracy: avgScore,
      overallLabel: localizedGradeLabel(avgScore, overallGrade.score >= 85 ? 'pass' : 'review'),
      totalPeeks,
      totalMistakes,
      weakList,
      categoryCounts,
    };
  }, [questions, localizedGradeLabel]);

  const filteredResults = useMemo(() => {
    if (resultsFilter === 'all') return questions;
    return questions.filter((q) => q.status === resultsFilter);
  }, [questions, resultsFilter]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return examHistory;
    if (historyFilter === 'pass') return examHistory.filter((h) => h.passed === true);
    return examHistory.filter((h) => h.passed === false);
  }, [examHistory, historyFilter]);

  return (
    <div className="space-y-6 w-full max-w-full overflow-x-clip">
      {/* Hidden audio element strictly for RAM-only playback */}
      <audio
        ref={userAudioRef}
        src={ramAudioUrl ?? undefined}
        onLoadedMetadata={(e) => {
          const dur = e.currentTarget.duration;
          setRamAudioDuration(Number.isFinite(dur) ? dur : recordSeconds);
        }}
        onTimeUpdate={(e) => setRamAudioCurrent(e.currentTarget.currentTime)}
        onPause={() => setRamAudioPlaying(false)}
        onEnded={handleUserAudioEnded}
        className="hidden"
      />

      {/* ================================================================= */}
      {/* PHASE 1: TESTING HOME, LIVE ALIGNMENT & STUDIO AUDIO SETUP        */}
      {/* ================================================================= */}
      {phase === 'setup' && (
        <>
          <section
            className={`${
              isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
            } from-[#5b6b54] via-[#66765e] to-[#4a5844] app-frame-hero rounded-2xl p-6 sm:p-7 text-[#faf8f1] space-y-5`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-xs font-semibold text-[#dccaa5] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('test.eyebrow')}</span>
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  {t('test.heroTitle')}
                </h1>
                <p className="text-xs sm:text-sm text-[#e0ddd1] leading-relaxed">
                  {t('test.heroDesc', {
                    scope: translateQuranRefText(
                      lang,
                      translatePlanOrScopeTitle(lang, planTitle.trim() || scopeLabel)
                    ),
                  })}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setTemporarySession((v) => !v)}
                className={`h-10 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  temporarySession
                    ? 'bg-[#a88c62] border-[#dccaa5] text-[#2b2e26]'
                    : 'bg-white/10 border-white/20 text-[#faf8f1] hover:bg-white/15'
                }`}
              >
                <Hourglass className="w-4 h-4" />
                <span>{temporarySession ? t('test.tempOn') : t('test.tempOff')}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={buildingSession}
                onClick={() => void startTestSession()}
                className="h-12 px-7 rounded-xl bg-[#a88c62] hover:bg-[#b5996e] text-[#2b2e26] text-sm font-bold inline-flex items-center justify-center gap-2.5 shadow-md transition-colors cursor-pointer disabled:opacity-60"
              >
                {buildingSession ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Play className="w-5 h-5 fill-current" />
                )}
                <span>
                  {buildingSession
                    ? t('test.preparing')
                    : t('test.startBtn', { n: questionCount })}
                </span>
              </button>

              <span className="text-xs text-[#e0ddd1] tabular-nums">
                {t('test.scopeReady', {
                  pages: planPages.length,
                  align: speechSupported && liveAlignEnabled ? t('test.alignReady') : t('test.alignManual'),
                })}
              </span>
            </div>
          </section>

          {errorMsg && (
            <div className="rounded-xl bg-[#fbf1f1] text-[#8b2626] px-4 py-3 text-sm font-medium">
              {errorMsg}
            </div>
          )}

          {/* Source Selection Cards */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-[#30332b]">{t('test.sourceTitle')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <button
                type="button"
                onClick={() => setSource('plan_random')}
                className={`text-start rounded-xl p-4 space-y-1.5 transition-all cursor-pointer app-frame-interactive ${
                  source === 'plan_random' ? 'bg-[#e7e6dc] app-frame' : 'bg-[#fffdf8] app-frame-subtle'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-[#5b6b54] text-[#e7d9ba] flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  {source === 'plan_random' && (
                    <span className="text-[11px] font-bold text-[#5b6b54]">{t('test.selected')}</span>
                  )}
                </div>
                <p className="text-sm font-bold text-[#30332b]">{t('test.srcPlan')}</p>
                <p className="text-[11px] text-[#5c5b4f] tabular-nums">
                  {t('common.pagesCount', { n: planPages.length })}
                </p>
              </button>

              <button
                type="button"
                disabled={weakPages.length === 0}
                onClick={() => setSource('weak_links')}
                className={`text-start rounded-xl p-4 space-y-1.5 transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                  source === 'weak_links'
                    ? 'bg-[#faeded] app-frame-accent-burgundy'
                    : 'bg-[#fffdf8] app-frame-subtle app-frame-interactive'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-[#803f34] text-white flex items-center justify-center">
                    <Target className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-[#803f34] tabular-nums">
                    {weakPages.length > 0 ? `${weakPages.length}` : '0'}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#30332b]">{t('test.srcWeak')}</p>
                <p className="text-[11px] text-[#5c5b4f]">{t('test.srcWeakSub')}</p>
              </button>

              <button
                type="button"
                onClick={() => setSource('today')}
                className={`text-start rounded-xl p-4 space-y-1.5 transition-all cursor-pointer app-frame-interactive ${
                  source === 'today' ? 'bg-[#f4f1e9] app-frame-gold' : 'bg-[#fffdf8] app-frame-subtle'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-[#a88c62] text-[#2b2e26] flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  {source === 'today' && (
                    <span className="text-[11px] font-bold text-[#69563a]">{t('test.selected')}</span>
                  )}
                </div>
                <p className="text-sm font-bold text-[#30332b]">{t('test.srcToday')}</p>
                <p className="text-[11px] text-[#5c5b4f] tabular-nums">
                  {t('common.pageShort', { range: currentDayPlan.pageRange })}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSource('pick_day')}
                className={`text-start rounded-xl p-4 space-y-1.5 transition-all cursor-pointer app-frame-interactive ${
                  source === 'pick_day'
                    ? 'bg-[#eef2f3] app-frame-accent-blue'
                    : 'bg-[#fffdf8] app-frame-subtle'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-[#3f5d6b] text-white flex items-center justify-center">
                    <RefreshCw className="w-4 h-4" />
                  </div>
                  {source === 'pick_day' && (
                    <span className="text-[11px] font-bold text-[#3f5d6b]">{t('test.selected')}</span>
                  )}
                </div>
                <p className="text-sm font-bold text-[#30332b]">{t('test.srcPickDay')}</p>
                <p className="text-[11px] text-[#5c5b4f]">{t('test.srcPickDaySub')}</p>
              </button>

              <button
                type="button"
                onClick={() => setSource('custom_range')}
                className={`text-start rounded-xl p-4 space-y-1.5 transition-all cursor-pointer app-frame-interactive ${
                  source === 'custom_range' ? 'bg-[#e7e6dc] app-frame' : 'bg-[#fffdf8] app-frame-subtle'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-[#4c3b2d] text-[#e7d9ba] flex items-center justify-center">
                    <SlidersHorizontal className="w-4 h-4" />
                  </div>
                  {source === 'custom_range' && (
                    <span className="text-[11px] font-bold text-[#5b6b54]">{t('test.selected')}</span>
                  )}
                </div>
                <p className="text-sm font-bold text-[#30332b]">{t('test.srcCustom')}</p>
                <p className="text-[11px] text-[#5c5b4f] tabular-nums">
                  {t('common.pageShort', { range: `${customStartPage}–${customEndPage}` })}
                </p>
              </button>
            </div>

            {source === 'pick_day' && (
              <div className="bg-[#fffdf8] app-frame-subtle rounded-xl p-4 max-w-sm">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#3f4238]">{t('test.pickDayLabel')}</span>
                  <select
                    value={pickedDay}
                    onChange={(e) => setPickedDay(Number(e.target.value))}
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                  >
                    {planDays.map((d) => (
                      <option key={d.day} value={d.day}>
                        {t('common.dayNum', { n: d.day })} ({t('common.pageShort', { range: d.pageRange })})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {source === 'custom_range' && (
              <div className="bg-[#fffdf8] app-frame-subtle rounded-xl p-4 grid grid-cols-2 sm:max-w-sm gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-[#3f4238]">{t('test.fromPage')}</span>
                  <input
                    type="number"
                    min={1}
                    max={604}
                    inputMode="numeric"
                    value={customStartPage}
                    onFocus={selectNumericOnFocus}
                    onChange={(e) =>
                      setCustomStartPage(Math.max(1, Math.min(604, Number(e.target.value) || 1)))
                    }
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-[#3f4238]">{t('test.toPage')}</span>
                  <input
                    type="number"
                    min={1}
                    max={604}
                    inputMode="numeric"
                    value={customEndPage}
                    onFocus={selectNumericOnFocus}
                    onChange={(e) =>
                      setCustomEndPage(Math.max(1, Math.min(604, Number(e.target.value) || 1)))
                    }
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                  />
                </label>
              </div>
            )}
          </section>

          {/* Interactive Settings Grid (Session + Live Alignment + Studio Audio) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Session & Live Alignment Controls */}
            <section className="bg-[#fffdf8] app-frame rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#e5e2d6]">
                <h2 className="text-sm font-bold text-[#30332b]">
                  {t('test.settingsTitle')}
                </h2>
                <span className="text-[11px] font-semibold text-[#5b6b54] bg-[#e8eee3] px-2 py-0.5 rounded-md">
                  {difficulty === 'easy'
                    ? t('test.lvlEasy')
                    : difficulty === 'medium'
                      ? t('test.lvlMedium')
                      : difficulty === 'hard'
                        ? t('test.lvlHard')
                        : difficulty === 'master'
                          ? t('test.lvlMaster')
                          : t('test.lvlCustom')}
                </span>
              </div>

              {/* Difficulty Preset Selector */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[#3f4238] block">
                  {t('test.diffHeading')}
                </span>
                <div className="grid grid-cols-4 p-1 bg-[#e5e2d6] rounded-lg gap-1">
                  {(
                    [
                      { id: 'easy', label: t('test.diffEasy') },
                      { id: 'medium', label: t('test.diffMedium') },
                      { id: 'hard', label: t('test.diffHard') },
                      { id: 'master', label: t('test.diffMaster') },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => applyDifficultyPreset(opt.id)}
                      className={`h-8 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                        difficulty === opt.id
                          ? 'bg-[#5b6b54] text-white shadow-xs'
                          : 'text-[#505246] hover:bg-[#f0ede2]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Question Count (up to 30) */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#3f4238] block">
                    {t('test.qCountLabel')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <div className="grid grid-cols-4 flex-1 p-1 bg-[#e5e2d6] rounded-lg gap-1">
                      {QUESTION_COUNTS.map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setQuestionCount(cnt)}
                          className={`h-7 rounded-md text-xs font-bold tabular-nums cursor-pointer ${
                            questionCount === cnt
                              ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs'
                              : 'text-[#5a5a4e]'
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      inputMode="numeric"
                      aria-label={t('test.qCountLabel')}
                      value={questionCount}
                      onFocus={selectNumericOnFocus}
                      onChange={(e) =>
                        setQuestionCount(Math.max(1, Math.min(30, Number(e.target.value) || 1)))
                      }
                      className="w-12 h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] text-center text-xs font-bold tabular-nums focus:border-[#5b6b54] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Question Order */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#3f4238] block">{t('test.qOrderLabel')}</span>
                  <div className="grid grid-cols-2 p-1 bg-[#e5e2d6] rounded-lg gap-1">
                    {(
                      [
                        { id: 'random', label: t('test.orderRandom') },
                        { id: 'sequential', label: t('test.orderSeq') },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setQuestionOrder(opt.id)}
                        className={`h-7 rounded-md text-[11px] font-semibold cursor-pointer ${
                          questionOrder === opt.id
                            ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs'
                            : 'text-[#5a5a4e]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Number of Ayahs per Question (Granular presets + custom numeric 1..15) */}
                <div className="space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-semibold text-[#3f4238] block">
                    {t('test.ayahLenLabel')}
                  </span>
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                    <div className="grid grid-cols-4 sm:grid-cols-7 flex-1 min-w-0 w-full p-1 bg-[#e5e2d6] rounded-lg gap-1">
                      {AYAH_COUNT_PRESETS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setDifficulty('custom');
                            setQuestionLen(opt.id);
                          }}
                          className={`h-7 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                            questionLen === opt.id
                              ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs font-bold'
                              : 'text-[#5a5a4e]'
                          }`}
                        >
                          {opt.labelKey ? t(opt.labelKey) : opt.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      inputMode="numeric"
                      aria-label={t('test.ayahLenLabel')}
                      title={t('test.ayahLenLabel')}
                      value={questionLen === 0 ? '' : questionLen}
                      placeholder="1–15"
                      onFocus={selectNumericOnFocus}
                      onChange={(e) => {
                        setDifficulty('custom');
                        const v = Number(e.target.value);
                        if (!e.target.value) setQuestionLen(0);
                        else setQuestionLen(Math.max(1, Math.min(15, v)));
                      }}
                      className="w-14 h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] text-center text-xs font-bold tabular-nums focus:border-[#5b6b54] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#3f4238] block">{t('test.hintLabel')}</span>
                  <div className="grid grid-cols-3 p-1 bg-[#e5e2d6] rounded-lg gap-1">
                    {(
                      [
                        { id: 'first_four', label: t('test.hint4') },
                        { id: 'first_two', label: t('test.hint2') },
                        { id: 'surah_only', label: t('test.hintNone') },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setDifficulty('custom');
                          setHintMode(opt.id);
                        }}
                        className={`h-7 rounded-md text-[11px] font-semibold cursor-pointer ${
                          hintMode === opt.id
                            ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs'
                            : 'text-[#5a5a4e]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#3f4238] block">{t('test.sensLabel')}</span>
                  <div className="grid grid-cols-3 p-1 bg-[#e5e2d6] rounded-lg gap-1">
                    {(
                      [
                        { id: 'strict', label: t('test.sensStrict') },
                        { id: 'balanced', label: t('test.sensBalanced') },
                        { id: 'flexible', label: t('test.sensFlexible') },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setDifficulty('custom');
                          setSensitivity(opt.id);
                        }}
                        className={`h-7 rounded-md text-[11px] font-semibold cursor-pointer ${
                          sensitivity === opt.id
                            ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs'
                            : 'text-[#5a5a4e]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#e5e2d6]">
                <label className="rounded-lg bg-[#f5f2eb] px-3 py-2 flex items-center justify-between gap-2 text-xs font-semibold text-[#30332b]">
                  <span>{t('test.timeLimitLabel')}</span>
                  <select
                    aria-label={t('test.timeLimitLabel')}
                    value={timeLimitSec}
                    onChange={(e) => {
                      setDifficulty('custom');
                      setTimeLimitSec(Number(e.target.value));
                    }}
                    className="h-7 rounded border border-[#c5c0ae] bg-[#fffdf8] px-2 text-xs tabular-nums"
                  >
                    {TIME_LIMIT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.labelKey ? t(opt.labelKey) : t('mushaf.secShort', { n: String(opt.value) })}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  role="switch"
                  aria-checked={hideSurahHint}
                  onClick={() => {
                    setDifficulty('custom');
                    setHideSurahHint((v) => !v);
                  }}
                  className="text-start rounded-lg bg-[#f5f2eb] hover:bg-[#e8e4d8] px-3 py-2 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#30332b]">{t('test.hideSurah')}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      hideSurahHint ? 'bg-[#5b6b54] text-white' : 'bg-[#d4cfbf] text-[#5a5a4e]'
                    }`}
                  >
                    {hideSurahHint ? t('test.hidden') : t('test.visible')}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={extendToAyahEnd}
                  onClick={() => setExtendToAyahEnd((v) => !v)}
                  className="text-start rounded-lg bg-[#f5f2eb] hover:bg-[#e8e4d8] px-3 py-2 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#30332b]">{t('test.extendAyah')}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      extendToAyahEnd ? 'bg-[#5b6b54] text-white' : 'bg-[#d4cfbf] text-[#5a5a4e]'
                    }`}
                  >
                    {extendToAyahEnd ? t('common.enabled') : t('common.disabled')}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={autoAdvanceOnComplete}
                  onClick={() => setAutoAdvanceOnComplete((v) => !v)}
                  className="text-start rounded-lg bg-[#f5f2eb] hover:bg-[#e8e4d8] px-3 py-2 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#30332b]">{t('test.autoAdvance')}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      autoAdvanceOnComplete ? 'bg-[#5b6b54] text-white' : 'bg-[#d4cfbf] text-[#5a5a4e]'
                    }`}
                  >
                    {autoAdvanceOnComplete ? t('common.enabled') : t('common.disabled')}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={liveAlignEnabled}
                  disabled={!speechSupported}
                  onClick={() => setLiveAlignEnabled((v) => !v)}
                  className="text-start rounded-lg bg-[#f5f2eb] hover:bg-[#e8e4d8] px-3 py-2 flex items-center justify-between gap-2 cursor-pointer disabled:opacity-55"
                >
                  <span className="text-xs font-semibold text-[#30332b]">{t('test.liveAlignLabel')}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      speechSupported && liveAlignEnabled
                        ? 'bg-[#5b6b54] text-white'
                        : 'bg-[#d4cfbf] text-[#5a5a4e]'
                    }`}
                  >
                    {speechSupported ? (liveAlignEnabled ? t('common.enabled') : t('common.disabled')) : t('test.unsupported')}
                  </span>
                </button>

                <label className="rounded-lg bg-[#f5f2eb] px-3 py-2 flex items-center justify-between gap-2 text-xs font-semibold text-[#30332b]">
                  <span>{t('test.lookaheadLabel')}</span>
                  <select
                    value={lookahead}
                    onChange={(e) => {
                      setDifficulty('custom');
                      setLookahead(Number(e.target.value));
                    }}
                    className="h-7 rounded border border-[#c5c0ae] bg-[#fffdf8] px-2 text-xs tabular-nums"
                  >
                    <option value={2}>{t('test.hint2')}</option>
                    <option value={4}>{t('test.hint4')}</option>
                    <option value={6}>{t('test.words6')}</option>
                  </select>
                </label>
              </div>
            </section>

            {/* Studio Audio Stabilization Panel */}
            <section className="bg-[#fffdf8] app-frame rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#e5e2d6]">
                <h2 className="text-sm font-bold text-[#30332b] inline-flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#5b6b54]" />
                  <span>{t('test.audioEngTitle')}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setStudioSettings(DEFAULT_STUDIO_AUDIO_SETTINGS)}
                  className="text-[11px] font-semibold text-[#5b6b54] hover:underline cursor-pointer"
                >
                  {t('test.idealPreset')}
                </button>
              </div>

              <p className="text-xs text-[#5c5b4f] leading-relaxed">
                {t('test.audioEngDesc')}
              </p>

              {/* Gain Slider */}
              <div className="space-y-1.5 bg-[#f5f2eb] rounded-xl p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#30332b]">{t('test.micGain')}</span>
                  <span className="font-mono font-bold text-[#5b6b54] tabular-nums">
                    {studioSettings.gain.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.05}
                  value={studioSettings.gain}
                  onChange={(e) =>
                    setStudioSettings((prev) => ({ ...prev, gain: Number(e.target.value) }))
                  }
                  className="w-full accent-[#5b6b54] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[#69665a]">
                  <span>{t('test.gainLow')}</span>
                  <span>{t('test.gainMed')}</span>
                  <span>{t('test.gainHigh')}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={studioSettings.stabilizer}
                  onClick={() =>
                    setStudioSettings((prev) => ({ ...prev, stabilizer: !prev.stabilizer }))
                  }
                  className="text-start rounded-lg bg-[#f5f2eb] hover:bg-[#e8e4d8] px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#30332b]">{t('test.stabilizer')}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      studioSettings.stabilizer
                        ? 'bg-[#5b6b54] text-white'
                        : 'bg-[#d4cfbf] text-[#5a5a4e]'
                    }`}
                  >
                    {studioSettings.stabilizer ? t('common.enabled') : t('common.disabled')}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={studioSettings.highpassFilter}
                  onClick={() =>
                    setStudioSettings((prev) => ({
                      ...prev,
                      highpassFilter: !prev.highpassFilter,
                    }))
                  }
                  className="text-start rounded-lg bg-[#f5f2eb] hover:bg-[#e8e4d8] px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#30332b]">{t('test.highpass')}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      studioSettings.highpassFilter
                        ? 'bg-[#5b6b54] text-white'
                        : 'bg-[#d4cfbf] text-[#5a5a4e]'
                    }`}
                  >
                    {studioSettings.highpassFilter ? t('common.enabled') : t('common.disabled')}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={studioSettings.echoCancellation}
                  onClick={() =>
                    setStudioSettings((prev) => ({
                      ...prev,
                      echoCancellation: !prev.echoCancellation,
                    }))
                  }
                  className="text-start rounded-lg bg-[#f5f2eb] hover:bg-[#e8e4d8] px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#30332b]">{t('test.echoCancel')}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      studioSettings.echoCancellation
                        ? 'bg-[#5b6b54] text-white'
                        : 'bg-[#d4cfbf] text-[#5a5a4e]'
                    }`}
                  >
                    {studioSettings.echoCancellation ? t('common.enabled') : t('common.disabled')}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={alsoRecordWithLive}
                  onClick={() => setAlsoRecordWithLive((v) => !v)}
                  className="text-start rounded-lg bg-[#f5f2eb] hover:bg-[#e8e4d8] px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#30332b]">{t('test.recWithLive')}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      alsoRecordWithLive ? 'bg-[#5b6b54] text-white' : 'bg-[#d4cfbf] text-[#5a5a4e]'
                    }`}
                  >
                    {alsoRecordWithLive ? t('common.enabled') : t('common.disabled')}
                  </span>
                </button>
              </div>
            </section>
          </div>

          {/* Past History Summary with Flexible Filters */}
          <section className="bg-[#fffdf8] app-frame-subtle rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#e5e2d6]">
              <h2 className="text-sm font-bold text-[#30332b] tabular-nums">
                {t('test.historyTitle', { n: examHistory.length })}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {examHistory.length > 0 && (
                  <div className="flex items-center gap-1 p-0.5 bg-[#e5e2d6] rounded-lg text-[11px] font-semibold">
                    {(
                      [
                        { id: 'all', label: t('common.all') },
                        { id: 'pass', label: t('test.filterPass') },
                        { id: 'review', label: t('test.filterReview') },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setHistoryFilter(tab.id)}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          historyFilter === tab.id ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs' : 'text-[#5c5b4f]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}
                {examHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearExamHistory}
                    className="text-xs text-[#6e5b4c] hover:text-[#9c2f2f] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('test.clearBtn')}</span>
                  </button>
                )}
              </div>
            </div>

            {filteredHistory.length === 0 ? (
              <p className="text-xs text-[#69665a]">
                {examHistory.length === 0 ? t('test.historyEmpty') : t('test.historyNoMatch')}
              </p>
            ) : (
              <ul className="divide-y divide-[#e5e2d6] text-xs">
                {filteredHistory.slice(0, 10).map((item) => (
                  <li
                    key={item.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-[#30332b]">
                        {translateSurahLabel(lang, item.surahName)}
                      </span>
                      <span className="text-[#5c5b4f] tabular-nums">
                        {' '}
                        {t('test.itemAyahsRange', {
                          a: item.ayahFrom,
                          b: item.ayahTo,
                          p: item.startPage,
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMarkExamResult(item.id, true)}
                        className={`h-7 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          item.passed === true
                            ? 'bg-[#5b6b54] text-white'
                            : 'bg-[#ebe7dd] text-[#5a5a4e] hover:bg-[#e7e6dc]'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        <span>{t('test.filterPass')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkExamResult(item.id, false)}
                        className={`h-7 px-2.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                          item.passed === false
                            ? 'bg-[#9c2f2f] text-white'
                            : 'bg-[#ebe7dd] text-[#5a5a4e] hover:bg-[#faeded]'
                        }`}
                      >
                        {t('test.filterReview')}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {/* ================================================================= */}
      {/* PHASE 2: 3-2-1 COUNTDOWN                                          */}
      {/* ================================================================= */}
      {phase === 'countdown' && (
        <section className="bg-gradient-to-b from-[#5b6b54] to-[#424e3d] app-frame-hero rounded-2xl p-10 sm:p-16 text-center text-[#faf8f1] space-y-6">
          <p className="text-xs font-semibold text-[#dccaa5]">
            {t('test.countdownSub', { n: questions.length })}
          </p>
          <div className="w-28 h-28 mx-auto rounded-full border-4 border-[#cbb589]/75 bg-white/10 flex items-center justify-center shadow-lg">
            <span className="text-5xl font-bold tabular-nums text-[#e7d9ba]">
              {countdownVal > 0 ? countdownVal : t('test.goWord')}
            </span>
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setPhase('active')}
              className="h-9 px-4 rounded-lg bg-[#a88c62] text-[#2b2e26] text-xs font-bold cursor-pointer"
            >
              {t('test.startNow')}
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="h-9 px-4 rounded-lg bg-white/10 text-[#e0ddd1] text-xs font-medium cursor-pointer"
            >
              {t('common.cancel')}
            </button>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* PHASE 3: ACTIVE SESSION (LIVE ALIGNMENT + STUDIO AUDIO + EDITING) */}
      {/* ================================================================= */}
      {phase === 'active' && currentQuestion && (
        <div className="space-y-4">
          {/* Top Progress Strip */}
          <div className="bg-[#fffdf8] app-frame-subtle rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-[#5b6b54] text-[#e7d9ba] text-xs font-bold tabular-nums">
                  {t('test.qProgress', { curr: currentIdx + 1, total: questions.length })}
                </span>
                <span className="text-xs font-semibold text-[#5c5b4f] inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#5b6b54]" />
                  {formatDuration(elapsedSeconds)}
                </span>
                {timeLimitSec > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums inline-flex items-center gap-1 ${
                      timeLimitSec - questionElapsed <= 10
                        ? 'bg-[#faeded] text-[#8b2626]'
                        : 'bg-[#e8eee3] text-[#4a5844]'
                    }`}
                  >
                    <Hourglass className="w-3 h-3" />
                    {timeLimitSec - questionElapsed > 0
                      ? t('test.timeLeft', { t: formatDuration(timeLimitSec - questionElapsed) })
                      : t('test.timeUp')}
                  </span>
                )}
                {isLiveListening && (
                  <span className="px-2 py-0.5 rounded-md bg-[#e7e6dc] text-[#5b6b54] text-[11px] font-bold inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#4f6e48] animate-pulse" />
                    {t('test.liveBadge')}
                  </span>
                )}
                {temporarySession && (
                  <span className="px-2 py-0.5 rounded-md bg-[#f4f1e9] text-[#69563a] text-[11px] font-bold inline-flex items-center gap-1">
                    <Hourglass className="w-3 h-3" />
                    {t('test.tempBadge')}
                  </span>
                )}
                {currentQuestion.mistakes > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[#faeded] text-[#8b2626] text-[11px] font-bold tabular-nums inline-flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {t('test.mistakesCount', { n: currentQuestion.mistakes })}
                  </span>
                )}
                {currentLiveGrade && (
                  <span className="px-2 py-0.5 rounded-md bg-[#ebe7dd] text-[#30332b] text-[11px] font-bold tabular-nums">
                    {t('test.gradeLabel', { score: currentLiveGrade.score })}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = !isPaused;
                    if (next) stopLiveAndRecording();
                    setIsPaused(next);
                  }}
                  className="h-8 px-3 rounded-lg bg-[#ebe7dd] text-[#5b6b54] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#d7d3c5] cursor-pointer"
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  <span>{isPaused ? t('test.resume') : t('mushaf.pause')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => finishSession(questions)}
                  className="h-8 px-3 rounded-lg bg-[#faeded] text-[#8b2626] text-xs font-semibold hover:bg-[#f4dada] cursor-pointer"
                >
                  {t('test.endBtn')}
                </button>
              </div>
            </div>

            <div className="h-1.5 w-full bg-[#dcd9cc] rounded-full overflow-hidden">
              <div
                className={`h-full ${
                  isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                } from-[#a88c62] to-[#5b6b54] rounded-full transition-all duration-300`}
                style={{
                  width: `${Math.round(((currentIdx + 1) / questions.length) * 100)}%`,
                }}
              />
            </div>
          </div>

          {isPaused ? (
            <section className="bg-[#fffdf8] app-frame rounded-2xl p-10 text-center space-y-4">
              <Pause className="w-10 h-10 text-[#7a6544] mx-auto" />
              <h2 className="text-lg font-bold text-[#30332b]">{t('test.pausedTitle')}</h2>
              <p className="text-xs text-[#5c5b4f]">
                {t('test.pausedDesc')}
              </p>
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="h-10 px-6 rounded-lg bg-[#5b6b54] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{t('test.resumeTest')}</span>
              </button>
            </section>
          ) : (
            <>
              {/* Unified Live Alignment & Studio Recording Bar */}
              <section className="bg-[#fffdf8] app-frame-subtle rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <ShieldCheck className="w-4 h-4 text-[#5b6b54] shrink-0" />
                    <span className="font-bold text-[#30332b]">
                      {t('test.liveRecTitle')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAudioPanel((v) => !v)}
                      className="h-7 px-2.5 rounded-md bg-[#ebe7dd] text-[#3f4238] text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#d7d3c5] cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>{t('test.audioTune')}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!isLiveListening && !isRecording && !ramAudioUrl && (
                      <>
                        {speechSupported && (
                          <button
                            type="button"
                            onClick={() => void startLiveAlignment()}
                            className="h-9 px-3.5 rounded-lg bg-[#5b6b54] hover:bg-[#4a5844] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[#e7d9ba]" />
                            <span>{t('test.startLiveBtn')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isRequestingMic}
                          onClick={() => void startRecording()}
                          className="h-9 px-3.5 rounded-lg bg-[#9c2f2f] hover:bg-[#822626] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-65 cursor-pointer"
                        >
                          {isRequestingMic ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>{t('test.activatingMic')}</span>
                            </>
                          ) : (
                            <>
                              <Mic className="w-3.5 h-3.5" />
                              <span>{t('test.audioOnlyBtn')}</span>
                            </>
                          )}
                        </button>
                      </>
                    )}

                    {(isLiveListening || isRecording) && (
                      <button
                        type="button"
                        onClick={stopLiveAndRecording}
                        className="h-9 px-4 rounded-lg bg-[#30332b] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>
                          {t('mushaf.stop')} {isRecording ? `(${formatDuration(recordSeconds)})` : ''}
                        </span>
                      </button>
                    )}

                    {/* Dedicated AI Automatic Mistake Detection Button */}
                    {!isRecording && (
                      <button
                        type="button"
                        disabled={isDetectingAi}
                        onClick={() => void handleDetectMistakesWithAi()}
                        className="h-9 px-3.5 rounded-lg bg-[#a88c62] hover:bg-[#b5996e] text-[#2b2e26] text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-65 cursor-pointer whitespace-nowrap"
                        title={t('test.aiDetectBtn')}
                      >
                        {isDetectingAi ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{t('test.aiDetecting')}</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{t('test.aiDetectBtn')}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Studio Gain / Stabilizer Drawer */}
                {showAudioPanel && (
                  <div className="pt-2.5 border-t border-[#e5e2d6] grid grid-cols-1 sm:grid-cols-3 gap-3 items-center text-xs">
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span className="font-semibold text-[#3f4238]">{t('test.gainShort')}</span>
                        <span className="font-mono font-bold text-[#5b6b54]">
                          {studioSettings.gain.toFixed(2)}×
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={2.5}
                        step={0.05}
                        value={studioSettings.gain}
                        onChange={(e) =>
                          setStudioSettings((prev) => ({
                            ...prev,
                            gain: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#5b6b54] cursor-pointer"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setStudioSettings((prev) => ({ ...prev, stabilizer: !prev.stabilizer }))
                      }
                      className={`h-9 px-3 rounded-lg font-semibold flex items-center justify-between cursor-pointer ${
                        studioSettings.stabilizer
                          ? 'bg-[#e7e6dc] text-[#5b6b54]'
                          : 'bg-[#ebe7dd] text-[#5a5a4e]'
                      }`}
                    >
                      <span>{t('test.stabShort')}</span>
                      <span>{studioSettings.stabilizer ? t('common.enabled') : t('common.disabled')}</span>
                    </button>

                    <label className="flex items-center justify-between gap-2 bg-[#f5f2eb] h-9 px-3 rounded-lg font-semibold text-[#3f4238]">
                      <span>{t('test.sensShort')}</span>
                      <select
                        value={sensitivity}
                        onChange={(e) => setSensitivity(e.target.value as AlignmentSensitivity)}
                        className="bg-transparent text-xs font-bold text-[#5b6b54] focus:outline-none"
                      >
                        <option value="strict">{t('test.sensStrict')}</option>
                        <option value="balanced">{t('test.sensBalanced')}</option>
                        <option value="flexible">{t('test.sensFlexible')}</option>
                      </select>
                    </label>
                  </div>
                )}

                {/* Smooth Live Volume Meter */}
                {isRecording && (
                  <div className="bg-[#fbf3f3] rounded-lg px-3.5 py-2.5 flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#9c2f2f] animate-pulse shrink-0" />
                    <span className="text-xs font-bold text-[#8b2626] whitespace-nowrap">
                      {t('test.stableRec')}
                    </span>
                    <div className="flex-1 h-2 bg-[#e8d2d2] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-75 ${
                          micLevel > 85
                            ? 'bg-[#9c2f2f]'
                            : micLevel > 50
                              ? 'bg-[#a88c62]'
                              : 'bg-[#5b6b54]'
                        }`}
                        style={{ width: `${Math.max(4, micLevel)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-[#5c5b4f] tabular-nums w-9 text-end">
                      {micLevel}%
                    </span>
                  </div>
                )}

                {/* Live Arabic Speech Alignment Transcript */}
                {(isLiveListening || liveTranscript) && (
                  <div
                    className={`rounded-lg px-3.5 py-2.5 text-xs flex flex-wrap items-center gap-2 ${
                      lastMatchedFeedback === 'ok'
                        ? 'bg-[#e7e6dc] text-[#5b6b54]'
                        : lastMatchedFeedback === 'miss'
                          ? 'bg-[#f4f1e9] text-[#69563a]'
                          : 'bg-[#ebe7dd] text-[#3f4238]'
                    }`}
                  >
                    <span className="font-bold shrink-0">{t('test.heardNow')}</span>
                    <span className="font-quran text-base leading-relaxed min-w-0 truncate" dir="rtl">
                      {liveTranscript || t('test.heardPh')}
                    </span>
                    {interimText && isLiveListening && (
                      <span className="text-[11px] opacity-70" dir="rtl">({interimText})</span>
                    )}
                  </div>
                )}

                {liveAlignStatus && (
                  <p className="rounded-lg bg-[#f4f1e9] text-[#69563a] px-3 py-2 text-xs font-medium">
                    {liveAlignStatus}
                  </p>
                )}

                {micError && (
                  <p className="rounded-lg bg-[#fbf1f1] text-[#8b2626] px-3 py-2 text-xs font-medium">
                    {micError}
                  </p>
                )}

                {autoDeletedNotice && (
                  <p className="rounded-lg bg-[#e7e6dc] text-[#5b6b54] px-3 py-2 text-xs font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{autoDeletedNotice}</span>
                  </p>
                )}

                {/* AI Error Notice */}
                {aiError && (
                  <p className="rounded-lg bg-[#fbf1f1] text-[#8b2626] px-3 py-2 text-xs font-medium">
                    {aiError}
                  </p>
                )}

                {/* AI Mistake Detection Report Card */}
                {aiReport && (
                  <div className="rounded-xl bg-[#f5f2eb] border-t-2 border-t-[#a88c62] p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#7a6544] shrink-0" />
                        <span className="font-bold text-[#30332b]">
                          {t('test.aiReportTitle')}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#5b6b54] text-[#e7d9ba] font-bold tabular-nums">
                          {aiReport.score}%
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAiReport(null)}
                        className="text-[11px] font-semibold text-[#5c5b4f] hover:text-[#30332b] cursor-pointer"
                      >
                        {t('test.hideReport')}
                      </button>
                    </div>

                    {aiReport.summary && (
                      <p className="text-[#32352c] leading-relaxed font-medium">
                        {aiReport.summary}
                      </p>
                    )}

                    {aiReport.transcript && (
                      <div className="bg-[#fffdf8] rounded-lg px-3 py-2">
                        <span className="font-bold text-[#5c5b4f] block mb-1">
                          {t('test.aiHeard')}
                        </span>
                        <p className="font-quran text-base text-[#30332b] leading-relaxed text-right" dir="rtl">
                          {aiReport.transcript}
                        </p>
                      </div>
                    )}

                    {aiReport.mistakes.length === 0 ? (
                      <p className="text-[#5b6b54] font-bold inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t('test.aiClean')}</span>
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#e3d3bb] bg-[#fffdf8] rounded-lg overflow-hidden">
                        {aiReport.mistakes.map((m, idx) => (
                          <li
                            key={`${m.wordIndex}-${idx}`}
                            className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-quran text-base font-bold text-[#5b6b54]" dir="rtl">
                                  {m.expectedWord}
                                </span>
                                <span className="text-[#8b2626]">{isRTL ? '←' : '→'}</span>
                                <span className="font-quran text-base text-[#8b2626]" dir="rtl">
                                  {m.spokenWord}
                                </span>
                              </div>
                              {m.note && (
                                <p className="text-[11px] text-[#5c5b4f]">{m.note}</p>
                              )}
                            </div>
                            <span className="px-2 py-0.5 rounded bg-[#faeded] text-[#8b2626] text-[10px] font-bold shrink-0">
                              {mistakeLabel(m.category)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {/* RAM-Only Recorded Playback Bar */}
                {!isRecording && ramAudioUrl && (
                  <div className="bg-[#ebe7dd] rounded-lg p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#5b6b54] inline-flex items-center gap-1.5">
                        <Headphones className="w-4 h-4" />
                        {t('test.recReady', { t: formatDuration(ramAudioDuration) })}
                      </span>
                      <span className="text-[11px] text-[#69563a] font-medium">
                        {t('test.autoDelNote')}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#cbc6b4] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#5b6b54] rounded-full transition-all duration-150"
                        style={{
                          width: `${
                            ramAudioDuration > 0
                              ? Math.min(100, (ramAudioCurrent / ramAudioDuration) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void toggleUserAudioPlayback()}
                          className="h-8 px-3 rounded-lg bg-[#5b6b54] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {ramAudioPlaying ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                          <span>{ramAudioPlaying ? t('mushaf.pause') : t('test.listenBtn')}</span>
                        </button>
                        {!wordStats.allRevealed && (
                          <button
                            type="button"
                            onClick={() => void handleRevealAndPlayRecording()}
                            className="h-8 px-3 rounded-lg bg-[#e7e6dc] text-[#5b6b54] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t('test.revealAndPlay')}</span>
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => purgeRamRecording(t('test.purgedNotice'))}
                        className="h-8 px-2.5 rounded-lg text-xs font-semibold text-[#8b2626] hover:bg-[#faeded] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t('common.delete')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Main Quran Prompt Card with Live Word Alignment */}
              <section className="bg-[#fffdf8] app-frame rounded-2xl overflow-hidden">
                <div
                  className={`${
                    isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                  } from-[#5b6b54] via-[#66765e] to-[#4a5844] text-[#faf8f1] px-5 py-4 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#a88c62]`}
                >
                  <div>
                    {hideSurahHint && surahRevealedForIdx !== currentIdx ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold leading-tight text-[#e7d9ba]">
                          {t('test.surahHidden')}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setSurahRevealedForIdx(currentIdx)}
                          className="h-6 px-2 rounded bg-white/15 hover:bg-white/25 text-[11px] font-semibold text-[#faf8f1] cursor-pointer"
                        >
                          {t('test.revealSurah')}
                        </button>
                      </div>
                    ) : (
                      <>
                        <h2 className={`text-lg font-bold leading-tight ${lang === 'ar' ? 'font-quran' : ''}`}>
                          {lang === 'ar'
                            ? currentQuestion.surahName
                            : translateSurahLabel(lang, currentQuestion.cleanSurah)}
                        </h2>
                        <p className="text-xs text-[#e0ddd1] tabular-nums">
                          {t('test.pageAyahsRange', {
                            p: currentQuestion.page,
                            a: currentQuestion.ayahFrom,
                            b: currentQuestion.ayahTo,
                          })}
                        </p>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
                    <span className="px-2 py-1 rounded bg-white/15 text-[#d1dfc5]">
                      ✓ {wordStats.correct}
                    </span>
                    <span className="px-2 py-1 rounded bg-white/15 text-[#ffd1d1]">
                      ! {wordStats.errors}
                    </span>
                    <span className="px-2 py-1 rounded bg-white/12 text-[#e7d9ba]">
                      {wordStats.revealed}/{wordStats.total}
                    </span>
                  </div>
                </div>

                {/* Click Tool Switcher */}
                <div className="px-4 py-2.5 bg-[#f5ebdc] border-b border-[#e5e2d6] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#5c5b4f] font-medium">{t('test.wordToolLabel')}</span>
                  <div className="flex items-center gap-1 p-0.5 bg-[#dcd9cc] rounded-lg">
                    {(
                      [
                        { id: 'reveal', label: t('test.toolReveal') },
                        { id: 'correct', label: t('test.toolCorrect') },
                        { id: 'error', label: t('test.toolError') },
                      ] as const
                    ).map((tool) => (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => setWordTool(tool.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                          wordTool === tool.id
                            ? tool.id === 'error'
                              ? 'bg-[#9c2f2f] text-white'
                              : tool.id === 'correct'
                                ? 'bg-[#5b6b54] text-white'
                                : 'bg-[#fffdf8] text-[#30332b] shadow-xs'
                            : 'text-[#5a5a4e]'
                        }`}
                      >
                        {tool.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quran Text with Word-by-Word Alignment Highlights */}
                <div
                  className="p-5 sm:p-8 bg-[#fdf8ef] min-h-[210px] flex items-center justify-center font-quran text-2xl sm:text-[28px] leading-[2.45] text-[#30332b] text-center"
                  dir="rtl"
                >
                  <div>
                    {(() => {
                      let globalWordCounter = -1;
                      return currentQuestion.ayahs.map((ayah, aIdx) => {
                        const words = splitWords(ayah.text);
                        const isRefPlaying = playingRefIdx === aIdx;
                        return (
                          <span
                            key={`${ayah.surahNumber}-${ayah.numberInSurah}`}
                            className={`inline rounded-lg transition-colors ${
                              isRefPlaying ? 'bg-[#e7e6dc] px-1' : ''
                            }`}
                          >
                            {words.map((word, wIdx) => {
                              globalWordCounter += 1;
                              const key = `${aIdx}-${wIdx}`;
                              const mark: WordMark = currentQuestion.wordMarks[key] ?? 'hidden';
                              const isCursor =
                                isLiveListening && globalWordCounter === currentQuestion.cursor;

                              const chipCls =
                                mark === 'correct'
                                  ? 'text-[#485b42] bg-[#e1e9d8] ring-1 ring-[#5b6b54]/20'
                                  : mark === 'error'
                                    ? 'text-[#8b2626] bg-[#fce3e3] underline decoration-wavy decoration-[#b91c1c] decoration-2'
                                    : mark === 'hinted'
                                      ? 'text-[#5a4a33] bg-[#ede5d2]'
                                      : mark === 'revealed'
                                        ? 'text-[#30332b] hover:bg-[#e5e2d6]/70'
                                        : 'text-transparent bg-[#e3d3bb]/75 hover:bg-[#d8c3a6]';

                              return (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => handleWordClick(aIdx, wIdx, word)}
                                  aria-label={mark === 'hidden' ? t('test.hiddenWordAria') : word}
                                  className={`inline-block mx-[3px] my-[2px] px-1.5 rounded-md transition-all duration-150 cursor-pointer select-none ${chipCls} ${
                                    isCursor ? 'border-b-[3px] border-[#a88c62] scale-[1.03]' : ''
                                  }`}
                                >
                                  <span
                                    className={
                                      mark === 'hidden'
                                        ? 'text-[#4d3a2d] blur-[7px] opacity-65 pointer-events-none inline-block'
                                        : ''
                                    }
                                  >
                                    {word}
                                  </span>
                                </button>
                              );
                            })}
                            <span className="inline-flex items-center justify-center mx-1.5 text-base font-bold text-[#7a6544] tabular-nums select-none">
                              ﴿{ayah.numberInSurah}﴾
                            </span>{' '}
                          </span>
                        );
                      });
                    })()}
                  </div>
                </div>

                {/* Controls Footer: Hints, Categorized Mistakes, Notes, Qari, Grading */}
                <div className="px-4 sm:px-6 py-4 bg-[#fffdf8] border-t border-[#e5e2d6] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={wordStats.allRevealed}
                        onClick={revealNextWord}
                        className="h-9 px-3 rounded-lg bg-[#e7e6dc] text-[#5b6b54] text-xs font-semibold hover:bg-[#e4dacf] disabled:opacity-40 cursor-pointer"
                      >
                        {t('test.hintWordBtn')}
                      </button>
                      <button
                        type="button"
                        disabled={wordStats.allRevealed}
                        onClick={revealNextAyah}
                        className="h-9 px-3 rounded-lg bg-[#f0ede2] text-[#634121] text-xs font-semibold hover:bg-[#ecd7b3] disabled:opacity-40 cursor-pointer"
                      >
                        {t('test.revealAyahBtn')}
                      </button>
                      <button
                        type="button"
                        onClick={wordStats.allRevealed ? resetCurrentHiding : revealAllAyahs}
                        className="h-9 px-3 rounded-lg bg-[#ebe7dd] text-[#30332b] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#d7d3c5] cursor-pointer"
                      >
                        {wordStats.allRevealed ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>{t('muta.hideBtn')}</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t('test.revealAllBtn')}</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={refReciter}
                        onChange={(e) => {
                          stopReferenceAudio();
                          setRefReciter(e.target.value as ReciterId);
                        }}
                        aria-label={t('test.pickQariAria')}
                        className="h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2 text-xs text-[#3f4238]"
                      >
                        <option value="husary_muallim">{t(RECITERS.husary_muallim.labelKey)}</option>
                        <option value="hudhaify">{t(RECITERS.hudhaify.labelKey)}</option>
                      </select>
                      <button
                        type="button"
                        onClick={handleToggleRefAudio}
                        className="h-9 px-3 rounded-lg bg-[#ebe7dd] text-[#5b6b54] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#d7d3c5] cursor-pointer whitespace-nowrap"
                      >
                        {playingRefIdx !== null ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current" />
                            <span>{t('mushaf.stop')}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>{t('test.qariBtn')}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Categorized Mistake Correction Strip */}
                  <div className="bg-[#f5f2eb] rounded-xl p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#3f4238]">
                        {t('test.quickMistakes')}
                      </span>
                      {currentQuestion.mistakes > 0 && (
                        <button
                          type="button"
                          onClick={undoLastMistake}
                          className="text-[11px] font-semibold text-[#8b2626] inline-flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Undo2 className="w-3 h-3" />
                          <span>{t('test.undoMistake')}</span>
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(Object.keys(MISTAKE_CATEGORY_LABELS) as MistakeCategory[]).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => logCategorizedMistake(cat)}
                          className="h-8 px-2.5 rounded-lg bg-[#fffdf8] border border-[#deccaf] text-[#8b2626] text-[11px] font-semibold hover:bg-[#faeded] cursor-pointer"
                        >
                          + {mistakeLabel(cat)}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={currentQuestion.note}
                      onChange={(e) =>
                        updateCurrentQuestion((q) => ({ ...q, note: e.target.value }))
                      }
                      placeholder={t('test.notePh')}
                      className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-xs text-[#30332b] focus:border-[#5b6b54] focus:outline-none"
                    />
                  </div>

                  {/* Grade & Next */}
                  <div className="pt-2 border-t border-[#e5e2d6] grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => gradeAndAdvance('pass')}
                      className="h-11 px-4 rounded-xl bg-[#5b6b54] hover:bg-[#4a5844] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {currentIdx + 1 < questions.length
                          ? t('test.passNext')
                          : t('test.passFinish')}
                      </span>
                      <DirNextChevron className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => gradeAndAdvance('review')}
                      className="h-11 px-4 rounded-xl bg-[#9c2f2f] hover:bg-[#822626] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>
                        {currentIdx + 1 < questions.length
                          ? t('test.reviewNext')
                          : t('test.reviewFinish')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => gradeAndAdvance('skipped')}
                      className="h-11 px-4 rounded-xl bg-[#ebe7dd] hover:bg-[#d7d3c5] text-[#5a5a4e] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <SkipForward className="w-4 h-4" />
                      <span>{t('test.skipQ')}</span>
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* PHASE 4: RESULTS SUMMARY WITH EDITABLE EVALUATION & FILTERS       */}
      {/* ================================================================= */}
      {phase === 'results' && (
        <div className="space-y-6">
          <section
            className={`${
              isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
            } from-[#5b6b54] via-[#66765e] to-[#4a5844] app-frame-hero rounded-2xl p-6 sm:p-8 text-[#faf8f1] space-y-5`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#dccaa5] inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>{t('test.resultsTitle')}</span>
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold">{resultsSummary.overallLabel}</h1>
                <p className="text-xs text-[#e0ddd1]">
                  {temporarySession
                    ? t('test.resultsTempNote')
                    : t('test.resultsEditNote')}
                </p>
              </div>

              <div className="text-center bg-white/10 rounded-2xl px-6 py-4 shrink-0">
                <p className="text-4xl font-bold tabular-nums text-[#e7d9ba]">
                  {resultsSummary.accuracy}%
                </p>
                <p className="text-xs text-[#e0ddd1] mt-1">{t('test.weightedScore')}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white/10 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold tabular-nums">{resultsSummary.passed}</p>
                <p className="text-[11px] text-[#e0ddd1]">{t('test.passedLabel')}</p>
              </div>
              <div className="bg-white/10 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold tabular-nums text-[#f4dfba]">
                  {resultsSummary.review}
                </p>
                <p className="text-[11px] text-[#e0ddd1]">{t('test.needReviewLabel')}</p>
              </div>
              <div className="bg-white/10 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold tabular-nums text-[#ffd1d1]">
                  {resultsSummary.totalMistakes}
                </p>
                <p className="text-[11px] text-[#e0ddd1]">{t('test.totalMistakes')}</p>
              </div>
              <div className="bg-white/10 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold tabular-nums">{formatDuration(elapsedSeconds)}</p>
                <p className="text-[11px] text-[#e0ddd1]">{t('test.totalTime')}</p>
              </div>
            </div>

            {/* Mistake Category Breakdown */}
            {resultsSummary.totalMistakes > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold">
                {(Object.keys(MISTAKE_CATEGORY_LABELS) as MistakeCategory[]).map((cat) => (
                  <span
                    key={cat}
                    className="px-2.5 py-1 rounded-lg bg-white/10 text-[#faf8f1] tabular-nums"
                  >
                    {mistakeLabel(cat)}: {resultsSummary.categoryCounts[cat]}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {resultsSummary.weakList.length > 0 && (
                <button
                  type="button"
                  onClick={() => void startTestSession(undefined, resultsSummary.weakList)}
                  className="h-10 px-5 rounded-xl bg-[#a88c62] text-[#2b2e26] text-xs font-bold inline-flex items-center gap-2 hover:bg-[#b5996e] cursor-pointer"
                >
                  <Target className="w-4 h-4" />
                  <span>{t('test.retryWeak', { n: resultsSummary.weakList.length })}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="h-10 px-5 rounded-xl bg-[#fffdf8] text-[#5b6b54] text-xs font-bold inline-flex items-center gap-2 hover:bg-[#ebe7dd] cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t('test.newTest')}</span>
              </button>
            </div>
          </section>

          {/* Filterable & Editable Review List */}
          <section className="bg-[#fffdf8] app-frame rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e5e2d6] flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#30332b]">{t('test.reviewQuestions')}</h2>
              <div className="flex items-center gap-1 p-0.5 bg-[#e5e2d6] rounded-lg text-[11px] font-semibold">
                {(
                  [
                    { id: 'all', label: `${t('common.all')} (${questions.length})` },
                    { id: 'pass', label: `${t('test.filterPass')} (${resultsSummary.passed})` },
                    { id: 'review', label: `${t('test.filterReview')} (${resultsSummary.review})` },
                    { id: 'skipped', label: `${t('test.filterSkipped')} (${resultsSummary.skipped})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setResultsFilter(f.id)}
                    className={`px-2.5 py-1 rounded-md cursor-pointer tabular-nums ${
                      resultsFilter === f.id ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs' : 'text-[#5c5b4f]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredResults.length === 0 ? (
              <p className="p-6 text-xs text-[#69665a] text-center">
                {t('test.noQsInFilter')}
              </p>
            ) : (
              <ul className="divide-y divide-[#e5e2d6]">
                {filteredResults.map((q) => {
                  const qIdx = questions.findIndex((item) => item.index === q.index);
                  const isExpanded = expandedReviewIdx === qIdx;
                  const flatWords = flattenTargetWords(q.ayahs);
                  const correctCount = flatWords.filter(
                    (w) => q.wordMarks[w.key] === 'correct' || q.wordMarks[w.key] === 'revealed'
                  ).length;
                  const grade = calculateRecitationGrade({
                    totalWords: flatWords.length,
                    correctWords: correctCount,
                    mistakes: q.mistakes,
                    peeks: q.peeks,
                    status: q.status,
                  });

                  const badgeCls =
                    q.status === 'pass'
                      ? 'bg-[#e7e6dc] text-[#5b6b54]'
                      : q.status === 'review'
                        ? 'bg-[#faeded] text-[#8b2626]'
                        : 'bg-[#ebe7dd] text-[#5c5b4f]';

                  return (
                    <li key={`${q.page}-${q.index}`} className="p-4 space-y-3">
                      <button
                        type="button"
                        onClick={() => setExpandedReviewIdx(isExpanded ? null : qIdx)}
                        className="w-full flex flex-wrap items-center justify-between gap-2 text-start cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xs font-bold text-[#5c5b4f] tabular-nums">
                            #{q.index}
                          </span>
                          <span className="text-sm font-bold text-[#30332b] truncate">
                            {lang === 'ar' ? q.surahName : translateSurahName(lang, q.cleanSurah)}
                          </span>
                          <span className="text-xs text-[#5c5b4f] tabular-nums whitespace-nowrap">
                            {t('test.itemAyahsShort', {
                              a: q.ayahFrom,
                              b: q.ayahTo,
                              p: q.page,
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 text-[11px] tabular-nums">
                          {q.status !== 'skipped' && (
                            <span className="font-bold text-[#3f4238]">{grade.score}%</span>
                          )}
                          {q.mistakes > 0 && (
                            <span className="text-[#8b2626] font-semibold">
                              {t('test.mistakesCount', { n: q.mistakes })}
                            </span>
                          )}
                          <span className={`px-2.5 py-0.5 rounded-md font-bold ${badgeCls}`}>
                            {localizedGradeLabel(grade.score, q.status)}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="space-y-3 pt-1">
                          {/* Color-coded Quran review text */}
                          <div
                            className="bg-[#fdf8ef] rounded-xl p-4 font-quran text-xl leading-[2.3] text-[#30332b] text-center"
                            dir="rtl"
                          >
                            {q.ayahs.map((a, aIdx) => (
                              <span key={`${a.surahNumber}-${a.numberInSurah}`}>
                                {splitWords(a.text).map((word, wIdx) => {
                                  const m = q.wordMarks[`${aIdx}-${wIdx}`] ?? 'hidden';
                                  const cls =
                                    m === 'correct'
                                      ? 'text-[#485b42] bg-[#e1e9d8] rounded px-1'
                                      : m === 'error'
                                        ? 'text-[#8b2626] bg-[#fce3e3] rounded px-1 underline decoration-wavy'
                                        : m === 'hinted'
                                          ? 'text-[#5a4a33] bg-[#ede5d2] rounded px-1'
                                          : '';
                                  return (
                                    <span key={`${aIdx}-${wIdx}`} className={`mx-0.5 ${cls}`}>
                                      {word}
                                    </span>
                                  );
                                })}{' '}
                                <span className="text-sm font-bold text-[#7a6544] tabular-nums">
                                  ﴿{a.numberInSurah}﴾
                                </span>{' '}
                              </span>
                            ))}
                          </div>

                          {/* Flexible inline editor */}
                          <div className="bg-[#f5f2eb] rounded-xl p-3 space-y-2.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-[#3f4238]">{t('test.editStatus')}</span>
                                {(['pass', 'review', 'skipped'] as const).map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() =>
                                      updateResultQuestion(qIdx, (item) => ({
                                        ...item,
                                        status: st,
                                      }))
                                    }
                                    className={`h-7 px-2.5 rounded-md font-bold cursor-pointer ${
                                      q.status === st
                                        ? st === 'pass'
                                          ? 'bg-[#5b6b54] text-white'
                                          : st === 'review'
                                            ? 'bg-[#9c2f2f] text-white'
                                            : 'bg-[#5a5a4e] text-white'
                                        : 'bg-[#fffdf8] text-[#5a5a4e]'
                                    }`}
                                  >
                                    {st === 'pass'
                                      ? t('test.filterPass')
                                      : st === 'review'
                                        ? t('test.filterReview')
                                        : t('test.filterSkipped')}
                                  </button>
                                ))}
                              </div>

                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-[#3f4238]">{t('test.errorsLabel')}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateResultQuestion(qIdx, (item) => ({
                                      ...item,
                                      mistakes: Math.max(0, item.mistakes - 1),
                                    }))
                                  }
                                  className="w-7 h-7 rounded-md bg-[#fffdf8] border border-[#c5c0ae] font-bold cursor-pointer"
                                >
                                  −
                                </button>
                                <span className="w-6 text-center font-bold tabular-nums">
                                  {q.mistakes}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateResultQuestion(qIdx, (item) => ({
                                      ...item,
                                      mistakes: item.mistakes + 1,
                                    }))
                                  }
                                  className="w-7 h-7 rounded-md bg-[#fffdf8] border border-[#c5c0ae] font-bold cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            <input
                              type="text"
                              value={q.note}
                              onChange={(e) =>
                                updateResultQuestion(qIdx, (item) => ({
                                  ...item,
                                  note: e.target.value,
                                }))
                              }
                              placeholder={t('test.reviewNotePh')}
                              className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-xs focus:border-[#5b6b54] focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
