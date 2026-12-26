import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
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
  Sparkles,
  Square,
  Target,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { AppState, DayPlan } from '../types/plan';

interface PageAyah {
  surahNumber: number;
  surahName: string;
  numberInSurah: number;
  text: string;
}

type TestSource = 'plan_random' | 'weak_links' | 'today' | 'pick_day';
type PromptHintMode = 'first_two' | 'first_four' | 'surah_only';
type QuestionLength = 2 | 3 | 5 | 0; // 0 = full page
type ReciterId = 'husary_muallim' | 'hudhaify';
type Phase = 'setup' | 'countdown' | 'active' | 'results';

interface SessionQuestion {
  index: number;
  page: number;
  ayahs: PageAyah[];
  surahName: string;
  cleanSurah: string;
  ayahFrom: number;
  ayahTo: number;
  revealedKeys: Record<string, boolean>;
  peeks: number;
  mistakes: number;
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

const MAX_RECORD_SECONDS = 180; // 3 minutes max per question to keep RAM usage minimal
const QUESTION_COUNTS = [3, 5, 10] as const;

const RECITERS: Record<ReciterId, { label: string; folder: string }> = {
  husary_muallim: { label: 'الحصري المعلم', folder: 'Husary_Muallim_128kbps' },
  hudhaify: { label: 'علي الحذيفي', folder: 'Hudhaify_128kbps' },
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

function buildInitialRevealed(
  segment: PageAyah[],
  mode: PromptHintMode
): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  if (segment.length === 0 || mode === 'surah_only') return map;
  const words = splitWords(segment[0].text);
  const count = mode === 'first_two' ? Math.min(2, words.length) : Math.min(4, words.length);
  for (let w = 0; w < count; w++) {
    map[`0-${w}`] = true;
  }
  return map;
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
  // === Phase ===
  const [phase, setPhase] = useState<Phase>('setup');
  const [countdownVal, setCountdownVal] = useState<number>(3);

  // === Setup Settings (Tarteel Testing Mode) ===
  const [source, setSource] = useState<TestSource>('plan_random');
  const [pickedDay, setPickedDay] = useState<number>(currentDayPlan.day);
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [questionLen, setQuestionLen] = useState<QuestionLength>(3);
  const [hintMode, setHintMode] = useState<PromptHintMode>('first_two');
  const [extendToAyahEnd, setExtendToAyahEnd] = useState<boolean>(true);
  const [temporarySession, setTemporarySession] = useState<boolean>(false);
  const [recordingEnabled, setRecordingEnabled] = useState<boolean>(false);

  // === Active Session State ===
  const [questions, setQuestions] = useState<SessionQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [buildingSession, setBuildingSession] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedReviewIdx, setExpandedReviewIdx] = useState<number | null>(null);
  const [ayahsCache, setAyahsCache] = useState<Record<number, PageAyah[]>>({});

  // === Reference Qari Audio ===
  const [refReciter, setRefReciter] = useState<ReciterId>('husary_muallim');
  const [playingRefIdx, setPlayingRefIdx] = useState<number | null>(null);
  const refAudioRef = useRef<HTMLAudioElement | null>(null);

  // === Optional RAM-Only Voice Recording (NEVER persisted) ===
  const [isRecording, setIsRecording] = useState(false);
  const [isRequestingMic, setIsRequestingMic] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [ramAudioUrl, setRamAudioUrl] = useState<string | null>(null);
  const [ramAudioDuration, setRamAudioDuration] = useState(0);
  const [ramAudioPlaying, setRamAudioPlaying] = useState(false);
  const [ramAudioCurrent, setRamAudioCurrent] = useState(0);
  const [autoDeletedNotice, setAutoDeletedNotice] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const ramUrlRef = useRef<string | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const recordReqIdRef = useRef(0);
  const userAudioRef = useRef<HTMLAudioElement | null>(null);
  const sessionTimerRef = useRef<number | null>(null);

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

  const stopRecordTimer = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  }, []);

  const stopMicTracks = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const stopReferenceAudio = useCallback(() => {
    if (refAudioRef.current) {
      refAudioRef.current.pause();
      refAudioRef.current.currentTime = 0;
    }
    setPlayingRefIdx(null);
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
      stopMicTracks();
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
      setRamAudioUrl(null);
      setRamAudioDuration(0);
      setRamAudioPlaying(false);
      setRamAudioCurrent(0);

      if (notice) setAutoDeletedNotice(notice);
    },
    [stopMicTracks, stopRecordTimer]
  );

  // Guaranteed RAM cleanup on unmount
  useEffect(() => {
    return () => {
      purgeRamRecording();
      if (refAudioRef.current) refAudioRef.current.pause();
      if (sessionTimerRef.current !== null) window.clearInterval(sessionTimerRef.current);
    };
  }, [purgeRamRecording]);

  // Active session elapsed timer (stops when paused or not in active phase)
  useEffect(() => {
    if (phase === 'active' && !isPaused) {
      sessionTimerRef.current = window.setInterval(() => {
        setElapsedSeconds((s) => s + 1);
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

  // 3-2-1 Countdown effect (matching Tarteel Testing Mode launch)
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (countdownVal <= 0) {
      setPhase('active');
      return;
    }
    const id = window.setTimeout(() => {
      setCountdownVal((v) => v - 1);
    }, 650);
    return () => window.clearTimeout(id);
  }, [phase, countdownVal]);

  const fetchPageAyahs = useCallback(
    async (pageNum: number): Promise<PageAyah[]> => {
      if (ayahsCache[pageNum]) return ayahsCache[pageNum];
      const res = await fetch(`https://api.alquran.cloud/v1/page/${pageNum}/quran-uthmani`);
      if (!res.ok) throw new Error('HTTP error');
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
    [ayahsCache]
  );

  // Pick candidate pages based on chosen Tarteel mode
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
      } else {
        pool = [...planPages];
      }

      if (pool.length === 0) pool = [currentDayPlan.startPage];

      // Shuffle pool and sample up to count pages (repeat if pool smaller than count)
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const selected: number[] = [];
      for (let i = 0; i < count; i++) {
        selected.push(shuffled[i % shuffled.length]);
      }
      return selected;
    },
    [weakPages, currentDayPlan, planDays, pickedDay, planPages]
  );

  const startTestSession = useCallback(
    async (overrideSource?: TestSource, customQuestions?: SessionQuestion[]) => {
      purgeRamRecording();
      stopReferenceAudio();
      setAutoDeletedNotice(null);
      setMicError(null);
      setErrorMsg(null);
      setIsPaused(false);
      setElapsedSeconds(0);
      setCurrentIdx(0);
      setExpandedReviewIdx(null);

      // Direct retry of weak questions from results screen
      if (customQuestions && customQuestions.length > 0) {
        const resetQs: SessionQuestion[] = customQuestions.map((q, idx) => ({
          ...q,
          index: idx + 1,
          revealedKeys: buildInitialRevealed(q.ayahs, hintMode),
          peeks: 0,
          mistakes: 0,
          status: 'pending',
        }));
        setQuestions(resetQs);
        setCountdownVal(3);
        setPhase('countdown');
        return;
      }

      const targetSource = overrideSource ?? source;
      if (overrideSource) setSource(overrideSource);

      setBuildingSession(true);
      try {
        const targetPages = buildCandidatePool(targetSource, questionCount);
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
            // Try avoiding duplicate exact start verse when possible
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

          // Respect Tarteel's "Extend question to ayah's end" setting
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
            revealedKeys: buildInitialRevealed(finalAyahs, hintMode),
            peeks: 0,
            mistakes: 0,
            status: 'pending',
          });
        }

        if (built.length === 0) throw new Error('No questions built');
        setQuestions(built);
        setCountdownVal(3);
        setPhase('countdown');
      } catch {
        setErrorMsg('تعذر تجهيز أسئلة الاختبار. تحقق من الاتصال بالإنترنت ثم حاول مجدداً.');
      } finally {
        setBuildingSession(false);
      }
    },
    [
      purgeRamRecording,
      stopReferenceAudio,
      source,
      questionCount,
      questionLen,
      hintMode,
      extendToAyahEnd,
      buildCandidatePool,
      fetchPageAyahs,
    ]
  );

  const currentQuestion = questions[currentIdx] ?? null;

  // Word counting for current question
  const wordStats = useMemo(() => {
    if (!currentQuestion) return { total: 0, revealed: 0, allRevealed: false };
    let total = 0;
    let revealed = 0;
    currentQuestion.ayahs.forEach((a, aIdx) => {
      const words = splitWords(a.text);
      total += words.length;
      words.forEach((_, wIdx) => {
        if (currentQuestion.revealedKeys[`${aIdx}-${wIdx}`]) revealed += 1;
      });
    });
    return { total, revealed, allRevealed: total > 0 && revealed >= total };
  }, [currentQuestion]);

  const updateCurrentQuestion = useCallback(
    (updater: (q: SessionQuestion) => SessionQuestion) => {
      setQuestions((prev) =>
        prev.map((q, idx) => (idx === currentIdx ? updater(q) : q))
      );
    },
    [currentIdx]
  );

  const toggleWord = (aIdx: number, wIdx: number) => {
    updateCurrentQuestion((q) => {
      const key = `${aIdx}-${wIdx}`;
      const wasRevealed = Boolean(q.revealedKeys[key]);
      return {
        ...q,
        revealedKeys: { ...q.revealedKeys, [key]: !wasRevealed },
        peeks: !wasRevealed ? q.peeks + 1 : q.peeks,
      };
    });
  };

  const revealNextWord = () => {
    if (!currentQuestion) return;
    for (let aIdx = 0; aIdx < currentQuestion.ayahs.length; aIdx++) {
      const words = splitWords(currentQuestion.ayahs[aIdx].text);
      for (let wIdx = 0; wIdx < words.length; wIdx++) {
        const key = `${aIdx}-${wIdx}`;
        if (!currentQuestion.revealedKeys[key]) {
          updateCurrentQuestion((q) => ({
            ...q,
            revealedKeys: { ...q.revealedKeys, [key]: true },
            peeks: q.peeks + 1,
          }));
          return;
        }
      }
    }
  };

  const revealNextAyah = () => {
    if (!currentQuestion) return;
    for (let aIdx = 0; aIdx < currentQuestion.ayahs.length; aIdx++) {
      const words = splitWords(currentQuestion.ayahs[aIdx].text);
      const hiddenCount = words.filter(
        (_, wIdx) => !currentQuestion.revealedKeys[`${aIdx}-${wIdx}`]
      ).length;
      if (hiddenCount > 0) {
        const patch: Record<string, boolean> = {};
        words.forEach((_, wIdx) => {
          patch[`${aIdx}-${wIdx}`] = true;
        });
        updateCurrentQuestion((q) => ({
          ...q,
          revealedKeys: { ...q.revealedKeys, ...patch },
          peeks: q.peeks + hiddenCount,
        }));
        return;
      }
    }
  };

  const revealAllAyahs = () => {
    if (!currentQuestion) return;
    const patch: Record<string, boolean> = {};
    currentQuestion.ayahs.forEach((a, aIdx) => {
      splitWords(a.text).forEach((_, wIdx) => {
        patch[`${aIdx}-${wIdx}`] = true;
      });
    });
    updateCurrentQuestion((q) => ({
      ...q,
      revealedKeys: patch,
    }));
  };

  const resetCurrentHiding = () => {
    if (!currentQuestion) return;
    updateCurrentQuestion((q) => ({
      ...q,
      revealedKeys: buildInitialRevealed(q.ayahs, hintMode),
    }));
  };

  const logMistake = () => {
    updateCurrentQuestion((q) => ({ ...q, mistakes: q.mistakes + 1 }));
  };

  const finishSession = useCallback(
    (finalQuestions: SessionQuestion[]) => {
      purgeRamRecording();
      stopReferenceAudio();
      if (!temporarySession) {
        // Persist graded questions to active plan examHistory (feeds "أضعف الحلقات")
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
    [purgeRamRecording, stopReferenceAudio, temporarySession, onAddExamRecord]
  );

  const gradeAndAdvance = (status: 'pass' | 'review' | 'skipped') => {
    if (!currentQuestion) return;
    purgeRamRecording();
    stopReferenceAudio();
    setAutoDeletedNotice(null);

    const updated = questions.map((q, idx) =>
      idx === currentIdx
        ? {
            ...q,
            status,
            mistakes: status === 'review' && q.mistakes === 0 ? 1 : q.mistakes,
          }
        : q
    );
    setQuestions(updated);

    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
    } else {
      finishSession(updated);
    }
  };

  // === Optional RAM-Only Voice Recording Handlers ===
  const startRecording = async () => {
    if (isRequestingMic) return;
    setRecordingEnabled(true);
    setMicError(null);
    setAutoDeletedNotice(null);
    stopReferenceAudio();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicError('متصفحك الحالي لا يدعم التسجيل الصوتي المباشر.');
      return;
    }

    purgeRamRecording();
    const reqId = recordReqIdRef.current;
    setIsRequestingMic(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Abort gracefully if the user navigated away / cancelled while permission dialog was open
      if (reqId !== recordReqIdRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      mediaStreamRef.current = stream;

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stopRecordTimer();
        stopMicTracks();
        const blobType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: blobType });
        chunksRef.current = [];

        if (blob.size > 0) {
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
      stopMicTracks();
      setIsRequestingMic(false);
      setIsRecording(false);
      const errName = err instanceof DOMException ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setMicError(
          'تم رفض إذن الميكروفون. يرجى السماح بالوصول من إعدادات المتصفح ثم الضغط على «ابدأ التسجيل» مرة أخرى.'
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setMicError('لم يتم العثور على ميكروفون متصل بهذا الجهاز.');
      } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
        setMicError('الميكروفون مستخدم حالياً من تطبيق آخر. أغلقه ثم حاول مجدداً.');
      } else {
        setMicError(
          'تعذر الوصول إلى الميكروفون. اسمح للمتصفح بالوصول أو تابع الاختبار بدون تسجيل.'
        );
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      stopRecordTimer();
      stopMicTracks();
      setIsRecording(false);
    }
  };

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
    purgeRamRecording('تم حذف التسجيل الصوتي تلقائياً من الذاكرة العشوائية فور انتهاء الاستماع.');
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

  // === Results Summary ===
  const resultsSummary = useMemo(() => {
    const passed = questions.filter((q) => q.status === 'pass').length;
    const review = questions.filter((q) => q.status === 'review').length;
    const skipped = questions.filter((q) => q.status === 'skipped').length;
    const gradedTotal = passed + review;
    const accuracy = gradedTotal > 0 ? Math.round((passed / gradedTotal) * 100) : 0;
    const totalPeeks = questions.reduce((acc, q) => acc + q.peeks, 0);
    const totalMistakes = questions.reduce((acc, q) => acc + q.mistakes, 0);
    const weakList = questions.filter((q) => q.status === 'review');
    return { passed, review, skipped, accuracy, totalPeeks, totalMistakes, weakList };
  }, [questions]);

  return (
    <div className="space-y-6">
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
      {/* PHASE 1: TARTEEL TESTING HOME & SETUP                             */}
      {/* ================================================================= */}
      {phase === 'setup' && (
        <>
          {/* Hero */}
          <section className="bg-gradient-to-l from-[#0d4234] via-[#124e3e] to-[#093026] app-frame-hero rounded-2xl p-6 sm:p-7 text-[#fcf7e8] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-xs font-semibold text-[#e3c378] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>وضع الاختبار — بأسلوب التسميع العشوائي في ترتيل</span>
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  اختبر قوة حفظك من مواضع غير متوقعة
                </h1>
                <p className="text-xs sm:text-sm text-[#dcebe2] leading-relaxed">
                  يعرض لك التطبيق بداية آية من نطاق خطتك المفعّلة ({planTitle.trim() || scopeLabel})
                  لتكمل التلاوة من ذاكرتك كما في الاختبار على الشيخ، مع عداد تنازلي للبدء وتقييم للنتائج ومواضع التردد.
                </p>
              </div>

              {/* Temporary Session Toggle (Hourglass like Tarteel) */}
              <button
                type="button"
                onClick={() => setTemporarySession((v) => !v)}
                className={`h-10 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  temporarySession
                    ? 'bg-[#c29124] border-[#e3c378] text-[#11241d]'
                    : 'bg-white/10 border-white/20 text-[#fcf7e8] hover:bg-white/15'
                }`}
                title="تفعيل جلسة مؤقتة لا تُحفظ نتائجها في سجل أخطائك"
              >
                <Hourglass className="w-4 h-4" />
                <span>{temporarySession ? 'جلسة مؤقتة: مفعّلة' : 'جلسة مؤقتة'}</span>
              </button>
            </div>

            {temporarySession && (
              <div className="rounded-xl bg-[#fbf3df]/15 px-3.5 py-2.5 text-xs text-[#f6e0a2] flex items-center gap-2">
                <Hourglass className="w-3.5 h-3.5 shrink-0" />
                <span>
                  وضع الجلسة المؤقتة مفعّل: مثالي لمشاركة الجهاز مع غيرك دون حفظ نتائجهم في سجلك الشخصي.
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={buildingSession}
                onClick={() => void startTestSession()}
                className="h-12 px-7 rounded-xl bg-[#c29124] hover:bg-[#d19e2c] text-[#11241d] text-sm font-bold inline-flex items-center justify-center gap-2.5 shadow-md transition-colors cursor-pointer disabled:opacity-60"
              >
                {buildingSession ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Play className="w-5 h-5 fill-current" />
                )}
                <span>
                  {buildingSession
                    ? 'جارٍ تحضير الأسئلة...'
                    : `ابدأ الاختبار (${questionCount} أسئلة)`}
                </span>
              </button>

              <span className="text-xs text-[#dcebe2] tabular-nums">
                النطاق: {planPages.length} صفحة من الخطة المفعّلة
              </span>
            </div>
          </section>

          {errorMsg && (
            <div className="rounded-xl bg-[#fbf1f1] text-[#8b2626] px-4 py-3 text-sm font-medium">
              {errorMsg}
            </div>
          )}

          {/* Suggested Tests Cards (Tarteel Home Cards) */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-[#1c2420]">اختر نوع الاختبار</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* 1. Active Plan Random */}
              <button
                type="button"
                onClick={() => setSource('plan_random')}
                className={`text-right rounded-xl p-4 space-y-2 transition-all cursor-pointer app-frame-interactive ${
                  source === 'plan_random'
                    ? 'bg-[#e7f0ea] app-frame'
                    : 'bg-[#fffdf8] app-frame-subtle'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-lg bg-[#0d4234] text-[#f2d488] flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  {source === 'plan_random' && (
                    <span className="text-[11px] font-bold text-[#0d4234]">مختار</span>
                  )}
                </div>
                <p className="text-sm font-bold text-[#1c2420]">كامل الخطة المفعّلة</p>
                <p className="text-xs text-[#5b665e] tabular-nums">
                  مقاطع عشوائية من {planPages.length} صفحة
                </p>
              </button>

              {/* 2. Weakest Link (أضعف الحلقات) */}
              <button
                type="button"
                disabled={weakPages.length === 0}
                onClick={() => setSource('weak_links')}
                className={`text-right rounded-xl p-4 space-y-2 transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                  source === 'weak_links'
                    ? 'bg-[#faeded] app-frame-accent-burgundy'
                    : 'bg-[#fffdf8] app-frame-subtle app-frame-interactive'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-lg bg-[#782c42] text-white flex items-center justify-center">
                    <Target className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-[#782c42] tabular-nums">
                    {weakPages.length > 0 ? `${weakPages.length} موضع` : 'فارغ'}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#1c2420]">أضعف الحلقات</p>
                <p className="text-xs text-[#5b665e]">
                  {weakPages.length > 0
                    ? 'تركيز على مواضع التردد السابقة'
                    : 'تتجمع تلقائياً بعد تسجيل تردد'}
                </p>
              </button>

              {/* 3. Today's Portion */}
              <button
                type="button"
                onClick={() => setSource('today')}
                className={`text-right rounded-xl p-4 space-y-2 transition-all cursor-pointer app-frame-interactive ${
                  source === 'today'
                    ? 'bg-[#fbf4e2] app-frame-gold'
                    : 'bg-[#fffdf8] app-frame-subtle'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-lg bg-[#c29124] text-[#11241d] flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  {source === 'today' && (
                    <span className="text-[11px] font-bold text-[#81570e]">مختار</span>
                  )}
                </div>
                <p className="text-sm font-bold text-[#1c2420]">ورد اليوم الحالي</p>
                <p className="text-xs text-[#5b665e] tabular-nums">
                  اليوم {currentDayPlan.day} · ص {currentDayPlan.pageRange}
                </p>
              </button>

              {/* 4. Pick Day */}
              <button
                type="button"
                onClick={() => setSource('pick_day')}
                className={`text-right rounded-xl p-4 space-y-2 transition-all cursor-pointer app-frame-interactive ${
                  source === 'pick_day'
                    ? 'bg-[#eef3f8] app-frame-accent-blue'
                    : 'bg-[#fffdf8] app-frame-subtle'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-lg bg-[#1d466d] text-white flex items-center justify-center">
                    <RefreshCw className="w-4 h-4" />
                  </div>
                  {source === 'pick_day' && (
                    <span className="text-[11px] font-bold text-[#1d466d]">مختار</span>
                  )}
                </div>
                <p className="text-sm font-bold text-[#1c2420]">يوم محدد من الخطة</p>
                <p className="text-xs text-[#5b665e]">اختيار يوم معين للتثبيت</p>
              </button>
            </div>

            {source === 'pick_day' && (
              <div className="bg-[#fffdf8] app-frame-subtle rounded-xl p-4 max-w-sm">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#303f37]">اختر اليوم</span>
                  <select
                    value={pickedDay}
                    onChange={(e) => setPickedDay(Number(e.target.value))}
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#0d4234] focus:outline-none"
                  >
                    {planDays.map((d) => (
                      <option key={d.day} value={d.day}>
                        اليوم {d.day} (ص {d.pageRange})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </section>

          {/* Test Settings Card */}
          <section className="bg-[#fffdf8] app-frame rounded-xl p-5 sm:p-6 space-y-5">
            <h2 className="text-sm font-bold text-[#1c2420] pb-3 border-b border-[#efe8d8]">
              إعدادات جلسة الاختبار
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Question Count (Default 10 like Tarteel) */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[#303f37] block">
                  عدد الأسئلة (الافتراضي 10)
                </span>
                <div className="grid grid-cols-3 p-1 bg-[#e9e0cc] rounded-lg gap-1">
                  {QUESTION_COUNTS.map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setQuestionCount(cnt)}
                      className={`h-9 rounded-md text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                        questionCount === cnt
                          ? 'bg-[#fffdf8] text-[#0d4234] shadow-sm'
                          : 'text-[#58635b] hover:text-[#1c2420]'
                      }`}
                    >
                      {cnt} أسئلة
                    </button>
                  ))}
                </div>
              </div>

              {/* Question Length */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[#303f37] block">طول كل سؤال</span>
                <div className="grid grid-cols-4 p-1 bg-[#e9e0cc] rounded-lg gap-1">
                  {(
                    [
                      { id: 2, label: 'آيتين' },
                      { id: 3, label: '3' },
                      { id: 5, label: '5' },
                      { id: 0, label: 'صفحة' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setQuestionLen(opt.id)}
                      className={`h-9 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        questionLen === opt.id
                          ? 'bg-[#fffdf8] text-[#0d4234] shadow-sm'
                          : 'text-[#58635b] hover:text-[#1c2420]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hint Mode */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[#303f37] block">تلميح بداية السؤال</span>
                <div className="grid grid-cols-3 p-1 bg-[#e9e0cc] rounded-lg gap-1">
                  {(
                    [
                      { id: 'first_two', label: 'كلمتان' },
                      { id: 'first_four', label: '4 كلمات' },
                      { id: 'surah_only', label: 'مخفي كلياً' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHintMode(opt.id)}
                      className={`h-9 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        hintMode === opt.id
                          ? 'bg-[#fffdf8] text-[#0d4234] shadow-sm'
                          : 'text-[#58635b] hover:text-[#1c2420]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Toggles Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#efe8d8]">
              {/* Extend to Ayah's End */}
              <button
                type="button"
                role="switch"
                aria-checked={extendToAyahEnd}
                onClick={() => setExtendToAyahEnd((v) => !v)}
                className="text-right rounded-xl bg-[#faf6ec] hover:bg-[#f2ebda] p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1c2420]">إكمال السؤال إلى نهاية الآية</p>
                  <p className="text-[11px] text-[#5b665e] mt-0.5">
                    مفعّل افتراضياً كما في ترتيل؛ عند الإيقاف قد ينتهي المقطع في موضع وقف.
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold shrink-0 ${
                    extendToAyahEnd
                      ? 'bg-[#0d4234] text-white'
                      : 'bg-[#e4dbc6] text-[#58635b]'
                  }`}
                >
                  {extendToAyahEnd ? 'مفعّل' : 'معطّل'}
                </span>
              </button>

              {/* Optional RAM Voice Recording */}
              <button
                type="button"
                role="switch"
                aria-checked={recordingEnabled}
                onClick={() => setRecordingEnabled((v) => !v)}
                className="text-right rounded-xl bg-[#faf6ec] hover:bg-[#f2ebda] p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex items-start gap-2.5">
                  <Mic
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      recordingEnabled ? 'text-[#0d4234]' : 'text-[#7d857e]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#1c2420]">
                      التسجيل الصوتي للمقارنة (اختياري)
                    </p>
                    <p className="text-[11px] text-[#5b665e] mt-0.5">
                      في الذاكرة العشوائية فقط ويُحذف تلقائياً فور انتهاء الاستماع.
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold shrink-0 ${
                    recordingEnabled
                      ? 'bg-[#0d4234] text-white'
                      : 'bg-[#e4dbc6] text-[#58635b]'
                  }`}
                >
                  {recordingEnabled ? 'مفعّل' : 'اختياري'}
                </span>
              </button>
            </div>
          </section>

          {/* Past History Summary */}
          <section className="bg-[#fffdf8] app-frame-subtle rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#efe8d8]">
              <h2 className="text-sm font-bold text-[#1c2420] tabular-nums">
                سجل الاختبارات السابقة ({examHistory.length})
              </h2>
              {examHistory.length > 0 && (
                <button
                  type="button"
                  onClick={onClearExamHistory}
                  className="text-xs text-[#69736c] hover:text-[#9c2f2f] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>مسح السجل</span>
                </button>
              )}
            </div>

            {examHistory.length === 0 ? (
              <p className="text-xs text-[#6d776f]">
                لم تُسجَّل اختبارات بعد. اضغط «ابدأ الاختبار» لبدء أول جلسة تسميع.
              </p>
            ) : (
              <ul className="divide-y divide-[#efe8d8] text-xs">
                {examHistory.slice(0, 8).map((item) => (
                  <li
                    key={item.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-[#1c2420]">سورة {item.surahName}</span>
                      <span className="text-[#5b665e] tabular-nums">
                        {' '}
                        · آية {item.ayahFrom}–{item.ayahTo} (ص {item.startPage})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMarkExamResult(item.id, true)}
                        className={`h-7 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          item.passed === true
                            ? 'bg-[#0d4234] text-white'
                            : 'bg-[#f3efe3] text-[#58635b] hover:bg-[#e7f0ea]'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        <span>متقن</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkExamResult(item.id, false)}
                        className={`h-7 px-2.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                          item.passed === false
                            ? 'bg-[#9c2f2f] text-white'
                            : 'bg-[#f3efe3] text-[#58635b] hover:bg-[#faeded]'
                        }`}
                      >
                        مراجعة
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
        <section className="bg-gradient-to-b from-[#0d4234] to-[#082c22] app-frame-hero rounded-2xl p-10 sm:p-16 text-center text-[#fcf7e8] space-y-6">
          <p className="text-xs font-semibold text-[#e3c378]">
            {questions.length} أسئلة · استعد للتسميع غيباً
          </p>
          <div className="w-28 h-28 mx-auto rounded-full border-4 border-[#d9ae4d]/75 bg-white/10 flex items-center justify-center shadow-lg">
            <span className="text-5xl font-bold tabular-nums text-[#f2d488]">
              {countdownVal > 0 ? countdownVal : 'ابدأ'}
            </span>
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setPhase('active')}
              className="h-9 px-4 rounded-lg bg-[#c29124] text-[#11241d] text-xs font-bold cursor-pointer"
            >
              ابدأ فوراً
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="h-9 px-4 rounded-lg bg-white/10 text-[#dcebe2] text-xs font-medium cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* PHASE 3: ACTIVE TEST SESSION                                      */}
      {/* ================================================================= */}
      {phase === 'active' && currentQuestion && (
        <div className="space-y-4">
          {/* Session Top Progress Strip */}
          <div className="bg-[#fffdf8] app-frame-subtle rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-[#0d4234] text-[#f2d488] text-xs font-bold tabular-nums">
                  السؤال {currentIdx + 1} من {questions.length}
                </span>
                <span className="text-xs font-semibold text-[#5b665e] inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#0d4234]" />
                  {formatDuration(elapsedSeconds)}
                </span>
                {temporarySession && (
                  <span className="px-2 py-0.5 rounded-md bg-[#fbf4e2] text-[#81570e] text-[11px] font-bold inline-flex items-center gap-1">
                    <Hourglass className="w-3 h-3" />
                    مؤقتة
                  </span>
                )}
                {currentQuestion.mistakes > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[#faeded] text-[#8b2626] text-[11px] font-bold tabular-nums inline-flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {currentQuestion.mistakes} خطأ
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="h-8 px-3 rounded-lg bg-[#f3efe3] text-[#0d4234] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#e6dec9] cursor-pointer"
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  <span>{isPaused ? 'استئناف' : 'إيقاف مؤقت'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => finishSession(questions)}
                  className="h-8 px-3 rounded-lg bg-[#faeded] text-[#8b2626] text-xs font-semibold hover:bg-[#f4dada] cursor-pointer"
                >
                  إنهاء
                </button>
              </div>
            </div>

            {/* Session Progress Bar */}
            <div className="h-1.5 w-full bg-[#e9e0cc] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-[#c29124] to-[#0d4234] rounded-full transition-all duration-300"
                style={{
                  width: `${Math.round(((currentIdx + 1) / questions.length) * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* Paused Overlay */}
          {isPaused ? (
            <section className="bg-[#fffdf8] app-frame rounded-2xl p-10 text-center space-y-4">
              <Pause className="w-10 h-10 text-[#996c14] mx-auto" />
              <h2 className="text-lg font-bold text-[#1c2420]">تم إيقاف الاختبار مؤقتاً</h2>
              <p className="text-xs text-[#5b665e]">
                الأسئلة والمؤقت متوقفة الآن. اضغط «استئناف» للمتابعة من حيث توقفت.
              </p>
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="h-10 px-6 rounded-lg bg-[#0d4234] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>استئناف الاختبار</span>
              </button>
            </section>
          ) : (
            <>
              {/* Optional RAM Recording Strip */}
              <section className="bg-[#fffdf8] app-frame-subtle rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Mic
                      className={`w-4 h-4 shrink-0 ${
                        recordingEnabled || isRecording ? 'text-[#0d4234]' : 'text-[#7d857e]'
                      }`}
                    />
                    <span className="font-bold text-[#1c2420]">
                      التسجيل الصوتي للمقارنة (اختياري)
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#5b665e]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0d4234]" />
                      ذاكرة عشوائية فقط · يُحذف بعد الاستماع
                    </span>
                  </div>

                  {!isRecording && !ramAudioUrl && (
                    <button
                      type="button"
                      disabled={isRequestingMic}
                      onClick={() => void startRecording()}
                      className="h-9 px-3.5 rounded-lg bg-[#9c2f2f] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#822626] disabled:opacity-65 cursor-pointer"
                    >
                      {isRequestingMic ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>جارٍ تفعيل الميكروفون...</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-3.5 h-3.5" />
                          <span>ابدأ التسجيل</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {micError && (
                  <p className="rounded-lg bg-[#fbf1f1] text-[#8b2626] px-3 py-2 text-xs font-medium">
                    {micError}
                  </p>
                )}

                {autoDeletedNotice && (
                  <p className="rounded-lg bg-[#e7f0ea] text-[#0d4234] px-3 py-2 text-xs font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{autoDeletedNotice}</span>
                  </p>
                )}

                {(isRecording || ramAudioUrl) && (
                  <div className="pt-2 border-t border-[#efe8d8]">
                    {isRecording && (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#fbf3f3] rounded-lg px-3.5 py-2.5">
                        <span className="text-xs font-bold text-[#8b2626] inline-flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#9c2f2f] animate-pulse" />
                          جارٍ التسجيل... <span className="tabular-nums font-mono">{formatDuration(recordSeconds)}</span>
                        </span>
                        <button
                          type="button"
                          onClick={stopRecording}
                          className="h-8 px-3.5 rounded-lg bg-[#1c2420] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Square className="w-3 h-3 fill-current" />
                          <span>إيقاف</span>
                        </button>
                      </div>
                    )}

                    {!isRecording && ramAudioUrl && (
                      <div className="bg-[#f3efe3] rounded-lg p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#0d4234] inline-flex items-center gap-1.5">
                            <Headphones className="w-4 h-4" />
                            تسجيلك جاهز ({formatDuration(ramAudioDuration)})
                          </span>
                          <span className="text-[11px] text-[#81570e] font-medium">
                            يُحذف تلقائياً بعد انتهاء الاستماع
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-[#ddd2ba] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0d4234] rounded-full transition-all duration-150"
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
                              className="h-8 px-3 rounded-lg bg-[#0d4234] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {ramAudioPlaying ? (
                                <Pause className="w-3.5 h-3.5" />
                              ) : (
                                <Play className="w-3.5 h-3.5" />
                              )}
                              <span>{ramAudioPlaying ? 'إيقاف مؤقت' : 'استماع'}</span>
                            </button>
                            {!wordStats.allRevealed && (
                              <button
                                type="button"
                                onClick={() => void handleRevealAndPlayRecording()}
                                className="h-8 px-3 rounded-lg bg-[#c29124] text-[#11241d] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>كشف الآيات وتشغيل</span>
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              purgeRamRecording('تم حذف التسجيل الصوتي من الذاكرة العشوائية.')
                            }
                            className="h-8 px-2.5 rounded-lg text-xs font-semibold text-[#8b2626] hover:bg-[#faeded] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>حذف الآن</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Question Card (Tarteel-Style Prompt & Blur) */}
              <section className="bg-[#fffdf8] app-frame rounded-2xl overflow-hidden">
                <div className="bg-gradient-to-l from-[#0d4234] via-[#124e3e] to-[#093026] text-[#fcf7e8] px-5 py-4 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#c29124]">
                  <div>
                    <h2 className="text-lg font-bold font-quran leading-tight">
                      {currentQuestion.surahName}
                    </h2>
                    <p className="text-xs text-[#dcebe2] tabular-nums">
                      صفحة {currentQuestion.page} · الآيات {currentQuestion.ayahFrom} –{' '}
                      {currentQuestion.ayahTo}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="px-2.5 py-1 rounded-md bg-white/12 text-[#f2d488] font-semibold">
                      كُشف {wordStats.revealed}/{wordStats.total}
                    </span>
                  </div>
                </div>

                {/* Quran Text Area */}
                <div
                  className="p-5 sm:p-8 bg-[#fcf8ef] min-h-[210px] flex items-center justify-center font-quran text-2xl sm:text-[28px] leading-[2.4] text-[#1c2420] text-center"
                  dir="rtl"
                >
                  <div>
                    {currentQuestion.ayahs.map((ayah, aIdx) => {
                      const words = splitWords(ayah.text);
                      const isRefPlaying = playingRefIdx === aIdx;
                      return (
                        <span
                          key={`${ayah.surahNumber}-${ayah.numberInSurah}`}
                          className={`inline rounded-lg transition-colors ${
                            isRefPlaying ? 'bg-[#e7f0ea] px-1' : ''
                          }`}
                        >
                          {words.map((word, wIdx) => {
                            const isRevealed = Boolean(
                              currentQuestion.revealedKeys[`${aIdx}-${wIdx}`]
                            );
                            return (
                              <button
                                key={`${aIdx}-${wIdx}`}
                                type="button"
                                onClick={() => toggleWord(aIdx, wIdx)}
                                aria-label={isRevealed ? word : 'كلمة مخفية اضغط لإظهارها'}
                                className={`inline-block mx-[3px] my-[2px] px-1 rounded-md transition-all duration-200 cursor-pointer select-none ${
                                  isRevealed
                                    ? 'text-[#1c2420] hover:bg-[#efe8d8]/60'
                                    : 'text-transparent bg-[#e8dfca]/75 hover:bg-[#dfd3b8]'
                                }`}
                              >
                                <span
                                  className={
                                    isRevealed
                                      ? ''
                                      : 'text-[#3c4a42] blur-[7px] opacity-65 pointer-events-none inline-block'
                                  }
                                >
                                  {word}
                                </span>
                              </button>
                            );
                          })}
                          <span className="inline-flex items-center justify-center mx-1.5 text-base font-bold text-[#996c14] tabular-nums select-none">
                            ﴿{ayah.numberInSurah}﴾
                          </span>{' '}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Controls Footer */}
                <div className="px-4 sm:px-6 py-4 bg-[#fffdf8] border-t border-[#efe8d8] space-y-4">
                  {/* Peek / Reveal + Reference Qari */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={wordStats.allRevealed}
                        onClick={revealNextWord}
                        className="h-9 px-3 rounded-lg bg-[#e7f0ea] text-[#0d4234] text-xs font-semibold hover:bg-[#d5e5da] disabled:opacity-40 cursor-pointer"
                      >
                        تلميح كلمة
                      </button>
                      <button
                        type="button"
                        disabled={wordStats.allRevealed}
                        onClick={revealNextAyah}
                        className="h-9 px-3 rounded-lg bg-[#faf2de] text-[#6a4c16] text-xs font-semibold hover:bg-[#f2e2ba] disabled:opacity-40 cursor-pointer"
                      >
                        كشف آية
                      </button>
                      <button
                        type="button"
                        onClick={wordStats.allRevealed ? resetCurrentHiding : revealAllAyahs}
                        className="h-9 px-3 rounded-lg bg-[#f3efe3] text-[#1c2420] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#e6dec9] cursor-pointer"
                      >
                        {wordStats.allRevealed ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>إخفاء</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>كشف الكل</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={logMistake}
                        className="h-9 px-3 rounded-lg bg-[#faeded] text-[#8b2626] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#f4dada] cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>تسجيل خطأ</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={refReciter}
                        onChange={(e) => {
                          stopReferenceAudio();
                          setRefReciter(e.target.value as ReciterId);
                        }}
                        aria-label="اختيار القارئ"
                        className="h-9 rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] px-2 text-xs text-[#303f37]"
                      >
                        <option value="husary_muallim">{RECITERS.husary_muallim.label}</option>
                        <option value="hudhaify">{RECITERS.hudhaify.label}</option>
                      </select>
                      <button
                        type="button"
                        onClick={handleToggleRefAudio}
                        className="h-9 px-3 rounded-lg bg-[#f3efe3] text-[#0d4234] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#e6dec9] cursor-pointer whitespace-nowrap"
                      >
                        {playingRefIdx !== null ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current" />
                            <span>إيقاف</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>القارئ</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Grade & Next Question */}
                  <div className="pt-3 border-t border-[#efe8d8] grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => gradeAndAdvance('pass')}
                      className="h-11 px-4 rounded-xl bg-[#0d4234] hover:bg-[#093026] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {currentIdx + 1 < questions.length ? 'أتقنت · التالي' : 'أتقنت · إنهاء'}
                      </span>
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => gradeAndAdvance('review')}
                      className="h-11 px-4 rounded-xl bg-[#9c2f2f] hover:bg-[#822626] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>
                        {currentIdx + 1 < questions.length ? 'تردد / خطأ · التالي' : 'تردد · إنهاء'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => gradeAndAdvance('skipped')}
                      className="h-11 px-4 rounded-xl bg-[#f3efe3] hover:bg-[#e6dec9] text-[#58635b] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <SkipForward className="w-4 h-4" />
                      <span>تخطي السؤال</span>
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* PHASE 4: RESULTS SUMMARY SCREEN (Tarteel-Style)                   */}
      {/* ================================================================= */}
      {phase === 'results' && (
        <div className="space-y-6">
          <section className="bg-gradient-to-l from-[#0d4234] via-[#124e3e] to-[#093026] app-frame-hero rounded-2xl p-6 sm:p-8 text-[#fcf7e8] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#e3c378] inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>ملخص نتيجة الاختبار</span>
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold">
                  {resultsSummary.accuracy >= 85
                    ? 'أداء ممتاز ومتقن!'
                    : resultsSummary.accuracy >= 60
                      ? 'أداء جيد مع مواضع للتثبيت'
                      : 'فرصة رائعة لتقوية مواضع التردد'}
                </h1>
                <p className="text-xs text-[#dcebe2]">
                  {temporarySession
                    ? 'جلسة مؤقتة — لم تُحفظ هذه النتائج في سجلك الشخصي.'
                    : 'تم حفظ نتائج هذا الاختبار تلقائياً لتغذية قائمة «أضعف الحلقات».'}
                </p>
              </div>

              <div className="text-center bg-white/10 rounded-2xl px-6 py-4 shrink-0">
                <p className="text-4xl font-bold tabular-nums text-[#f2d488]">
                  {resultsSummary.accuracy}%
                </p>
                <p className="text-xs text-[#dcebe2] mt-1">نسبة الإتقان</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white/10 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold tabular-nums text-[#fcf7e8]">
                  {resultsSummary.passed}
                </p>
                <p className="text-[11px] text-[#dcebe2]">إجابات متقنة</p>
              </div>
              <div className="bg-white/10 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold tabular-nums text-[#f6e0a2]">
                  {resultsSummary.review}
                </p>
                <p className="text-[11px] text-[#dcebe2]">تحتاج مراجعة</p>
              </div>
              <div className="bg-white/10 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold tabular-nums text-[#fcf7e8]">
                  {resultsSummary.totalPeeks}
                </p>
                <p className="text-[11px] text-[#dcebe2]">تلميحات كشف</p>
              </div>
              <div className="bg-white/10 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold tabular-nums text-[#fcf7e8]">
                  {formatDuration(elapsedSeconds)}
                </p>
                <p className="text-[11px] text-[#dcebe2]">مدة الاختبار</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {resultsSummary.weakList.length > 0 && (
                <button
                  type="button"
                  onClick={() => void startTestSession(undefined, resultsSummary.weakList)}
                  className="h-10 px-5 rounded-xl bg-[#c29124] text-[#11241d] text-xs font-bold inline-flex items-center gap-2 hover:bg-[#d19e2c] cursor-pointer"
                >
                  <Target className="w-4 h-4" />
                  <span>إعادة اختبار مواضع التردد ({resultsSummary.weakList.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="h-10 px-5 rounded-xl bg-[#fffdf8] text-[#0d4234] text-xs font-bold inline-flex items-center gap-2 hover:bg-[#f3efe3] cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>اختبار جديد</span>
              </button>
            </div>
          </section>

          {/* Question-by-Question Review List */}
          <section className="bg-[#fffdf8] app-frame rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#efe8d8]">
              <h2 className="text-sm font-bold text-[#1c2420]">مراجعة أسئلة الجلسة</h2>
            </div>
            <ul className="divide-y divide-[#efe8d8]">
              {questions.map((q, idx) => {
                const isExpanded = expandedReviewIdx === idx;
                const badge =
                  q.status === 'pass'
                    ? { label: 'متقن', cls: 'bg-[#e7f0ea] text-[#0d4234]' }
                    : q.status === 'review'
                      ? { label: 'مراجعة', cls: 'bg-[#faeded] text-[#8b2626]' }
                      : { label: 'متخطى', cls: 'bg-[#f3efe3] text-[#5b665e]' };

                return (
                  <li key={`${q.page}-${idx}`} className="p-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setExpandedReviewIdx(isExpanded ? null : idx)}
                      className="w-full flex flex-wrap items-center justify-between gap-2 text-right cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xs font-bold text-[#5b665e] tabular-nums">
                          #{q.index}
                        </span>
                        <span className="text-sm font-bold text-[#1c2420] truncate">
                          {q.surahName}
                        </span>
                        <span className="text-xs text-[#5b665e] tabular-nums whitespace-nowrap">
                          آية {q.ayahFrom}–{q.ayahTo} (ص {q.page})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-[11px] tabular-nums">
                        {q.mistakes > 0 && (
                          <span className="text-[#8b2626] font-semibold">
                            {q.mistakes} خطأ
                          </span>
                        )}
                        <span className={`px-2.5 py-0.5 rounded-md font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div
                        className="bg-[#fcf8ef] rounded-xl p-4 font-quran text-xl leading-[2.2] text-[#1c2420] text-center"
                        dir="rtl"
                      >
                        {q.ayahs.map((a) => (
                          <span key={`${a.surahNumber}-${a.numberInSurah}`}>
                            {a.text}{' '}
                            <span className="text-sm font-bold text-[#996c14] tabular-nums">
                              ﴿{a.numberInSurah}﴾
                            </span>{' '}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
