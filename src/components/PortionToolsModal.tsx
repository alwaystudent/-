import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  Mic,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { fetchPortionAyahs, PortionAyah } from '../utils/portionAyahs';
import {
  createStudioAudioSession,
  DEFAULT_STUDIO_AUDIO_SETTINGS,
  StudioAudioSession,
} from '../utils/studioAudio';

export type PortionToolMode = 'listen' | 'tafsir' | 'record';

interface PortionToolsModalProps {
  isOpen: boolean;
  mode: PortionToolMode;
  sessionTitle: string;
  portionLabel: string;
  startPage: number;
  endPage: number;
  currentCount: number;
  targetCount: number;
  onClose: () => void;
  onCompleteStep: (mode: PortionToolMode) => void;
}

type ReciterKey = 'husary_muallim' | 'hudhaify';
type RecordStage = 'requesting' | 'recording' | 'review' | 'deleted' | 'error';

const RECITERS: Record<ReciterKey, { short: string; folder: string }> = {
  husary_muallim: {
    short: 'الحصري المعلم',
    folder: 'Husary_Muallim_128kbps',
  },
  hudhaify: {
    short: 'علي الحذيفي',
    folder: 'Hudhaify_128kbps',
  },
};

const pad3 = (n: number) => String(n).padStart(3, '0');

function getAyahAudioUrl(reciter: ReciterKey, surahNumber: number, numberInSurah: number): string {
  return `https://everyayah.com/data/${RECITERS[reciter].folder}/${pad3(surahNumber)}${pad3(numberInSurah)}.mp3`;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PortionToolsModal({
  isOpen,
  mode,
  sessionTitle,
  portionLabel,
  startPage,
  endPage,
  currentCount,
  targetCount,
  onClose,
  onCompleteStep,
}: PortionToolsModalProps) {
  // Shared ayah loading state
  const [ayahs, setAyahs] = useState<PortionAyah[]>([]);
  const [loadingAyahs, setLoadingAyahs] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // --- Listen state ---
  const listenAudioRef = useRef<HTMLAudioElement | null>(null);
  const [reciter, setReciter] = useState<ReciterKey>('husary_muallim');
  const [speed, setSpeed] = useState<number>(1);
  const [repeatPortion, setRepeatPortion] = useState<number>(1); // 0 = infinite
  const [repeatDone, setRepeatDone] = useState<number>(1);
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [isPlayingListen, setIsPlayingListen] = useState(false);
  const [listenTime, setListenTime] = useState(0);
  const [listenDuration, setListenDuration] = useState(0);
  const [listenError, setListenError] = useState<string | null>(null);
  const [listenCompletedOnce, setListenCompletedOnce] = useState(false);
  const autoPlayedListenRef = useRef(false);

  // --- Tafsir state ---
  const [tafsirFontScale, setTafsirFontScale] = useState<'normal' | 'large'>('normal');

  // --- Record (RAM-only) state ---
  const studioSessionRef = useRef<StudioAudioSession | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const ramChunksRef = useRef<Blob[]>([]);
  const ramBlobUrlRef = useRef<string | null>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const levelRafRef = useRef<number | null>(null);
  const reviewAudioRef = useRef<HTMLAudioElement | null>(null);
  const discardOnStopRef = useRef(false);

  const [recordStage, setRecordStage] = useState<RecordStage>('requesting');
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [ramAudioUrl, setRamAudioUrl] = useState<string | null>(null);
  const [isPlayingReview, setIsPlayingReview] = useState(false);
  const [reviewTime, setReviewTime] = useState(0);
  const [reviewDuration, setReviewDuration] = useState(0);
  const [showTextInRecord, setShowTextInRecord] = useState(false);
  const [recordStepCredited, setRecordStepCredited] = useState(false);

  // --- RAM cleanup helpers ---
  const stopMicHardware = useCallback(() => {
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (levelRafRef.current !== null) {
      cancelAnimationFrame(levelRafRef.current);
      levelRafRef.current = null;
    }
    if (studioSessionRef.current) {
      studioSessionRef.current.dispose();
      studioSessionRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const purgeRamRecording = useCallback((markDeleted = false) => {
    if (reviewAudioRef.current) {
      reviewAudioRef.current.pause();
      reviewAudioRef.current.currentTime = 0;
      reviewAudioRef.current.src = '';
    }
    if (ramBlobUrlRef.current) {
      URL.revokeObjectURL(ramBlobUrlRef.current);
      ramBlobUrlRef.current = null;
    }
    ramChunksRef.current = [];
    setRamAudioUrl(null);
    setIsPlayingReview(false);
    setReviewTime(0);
    setReviewDuration(0);
    if (markDeleted) {
      setRecordStage('deleted');
    }
  }, []);

  const stopRecordingImmediately = useCallback(
    (discard = false) => {
      discardOnStopRef.current = discard;
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          stopMicHardware();
        }
      } else {
        stopMicHardware();
      }
    },
    [stopMicHardware]
  );

  // --- Listen playback helpers ---
  const playListenIdx = useCallback(
    (list: PortionAyah[], idx: number, reciterOverride?: ReciterKey) => {
      const target = list[idx];
      const audio = listenAudioRef.current;
      if (!target || !audio) return;
      const url = getAyahAudioUrl(
        reciterOverride ?? reciter,
        target.surahNumber,
        target.numberInSurah
      );
      setListenError(null);
      setActiveIdx(idx);
      if (audio.src !== url) {
        audio.src = url;
      } else {
        audio.currentTime = 0;
      }
      audio.playbackRate = speed;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => setIsPlayingListen(true)).catch(() => {
          setIsPlayingListen(false);
          setListenError('اضغط زر التشغيل لبدء الاستماع.');
        });
      }
    },
    [reciter, speed]
  );

  const stopListenAudio = useCallback(() => {
    const audio = listenAudioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlayingListen(false);
  }, []);

  // --- Start RAM recording automatically ---
  const startRamRecording = useCallback(async () => {
    purgeRamRecording(false);
    stopRecordingImmediately(true);
    setRecordError(null);
    setRecordSeconds(0);
    setRecordStage('requesting');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setRecordError('المتصفح الحالي لا يدعم الوصول إلى الميكروفون للتسجيل.');
      setRecordStage('error');
      return;
    }

    try {
      const session = await createStudioAudioSession(DEFAULT_STUDIO_AUDIO_SETTINGS);
      studioSessionRef.current = session;

      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const supportedMime =
        typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
          ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m))
          : undefined;

      const recorder = new MediaRecorder(
        session.processedStream,
        supportedMime
          ? { mimeType: supportedMime, audioBitsPerSecond: 128000 }
          : { audioBitsPerSecond: 128000 }
      );
      mediaRecorderRef.current = recorder;
      ramChunksRef.current = [];
      discardOnStopRef.current = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          ramChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        stopMicHardware();
        if (discardOnStopRef.current || ramChunksRef.current.length === 0) {
          ramChunksRef.current = [];
          return;
        }
        const blob = new Blob(ramChunksRef.current, {
          type: recorder.mimeType || supportedMime || 'audio/webm',
        });
        ramChunksRef.current = [];
        const url = URL.createObjectURL(blob);
        ramBlobUrlRef.current = url;
        setRamAudioUrl(url);
        setRecordStage('review');
      };

      recorder.start(250);
      setRecordStage('recording');

      // Live duration clock
      const startedAt = Date.now();
      timerIntervalRef.current = window.setInterval(() => {
        setRecordSeconds(Math.floor((Date.now() - startedAt) / 1000));
      }, 250);

      // Live audio level meter
      const tickLevel = () => {
        if (!studioSessionRef.current) return;
        setMicLevel(studioSessionRef.current.readLevel());
        levelRafRef.current = requestAnimationFrame(tickLevel);
      };
      levelRafRef.current = requestAnimationFrame(tickLevel);
    } catch (err) {
      stopMicHardware();
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setRecordError('لم يُسمح بالوصول إلى الميكروفون. فعّل الإذن من إعدادات المتصفح ثم أعد المحاولة.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setRecordError('لم يُعثر على ميكروفون متصل بهذا الجهاز.');
      } else if (name === 'NotReadableError') {
        setRecordError('الميكروفون مستخدم حالياً من تطبيق آخر. أغلقه ثم أعد المحاولة.');
      } else {
        setRecordError('تعذر تشغيل التسجيل الصوتي الآن. حاول مرة أخرى.');
      }
      setRecordStage('error');
    }
  }, [purgeRamRecording, stopRecordingImmediately, stopMicHardware]);

  // --- Lifecycle on modal open/close ---
  useEffect(() => {
    if (!isOpen) {
      stopListenAudio();
      stopRecordingImmediately(true);
      purgeRamRecording(false);
      autoPlayedListenRef.current = false;
      return;
    }

    let cancelled = false;
    setLoadingAyahs(true);
    setLoadError(null);
    setAyahs([]);
    setActiveIdx(0);
    setRepeatDone(1);
    setListenCompletedOnce(false);
    setShowTextInRecord(false);
    setRecordStepCredited(false);
    autoPlayedListenRef.current = false;

    const load = async () => {
      try {
        const list = await fetchPortionAyahs(
          portionLabel,
          startPage,
          endPage,
          mode === 'tafsir'
        );
        if (cancelled) return;
        setAyahs(list);
      } catch {
        if (cancelled) return;
        setLoadError('تعذر تحميل آيات هذا المقدار. تحقق من الاتصال بالإنترنت.');
      } finally {
        if (!cancelled) setLoadingAyahs(false);
      }
    };

    void load();

    if (mode === 'record') {
      void startRamRecording();
    }

    return () => {
      cancelled = true;
      stopListenAudio();
      stopRecordingImmediately(true);
      purgeRamRecording(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode, portionLabel, startPage, endPage]);

  // Auto-start recitation playback in Listen mode as soon as ayahs arrive
  useEffect(() => {
    if (isOpen && mode === 'listen' && ayahs.length > 0 && !autoPlayedListenRef.current) {
      autoPlayedListenRef.current = true;
      playListenIdx(ayahs, 0);
    }
  }, [isOpen, mode, ayahs, playListenIdx]);

  // Apply speed changes live
  useEffect(() => {
    if (listenAudioRef.current) {
      listenAudioRef.current.playbackRate = speed;
    }
  }, [speed]);

  // Handle Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleListenEnded = () => {
    if (ayahs.length === 0) {
      setIsPlayingListen(false);
      return;
    }
    if (activeIdx + 1 < ayahs.length) {
      playListenIdx(ayahs, activeIdx + 1);
      return;
    }
    // Reached end of portion
    if (!listenCompletedOnce) {
      setListenCompletedOnce(true);
      onCompleteStep('listen');
    }
    const canRepeat = repeatPortion === 0 || repeatDone < repeatPortion;
    if (canRepeat) {
      setRepeatDone((c) => c + 1);
      playListenIdx(ayahs, 0);
      return;
    }
    setIsPlayingListen(false);
    setActiveIdx(0);
    setRepeatDone(1);
  };

  const handleToggleListenPlay = () => {
    const audio = listenAudioRef.current;
    if (!audio || ayahs.length === 0) return;
    if (isPlayingListen) {
      audio.pause();
      setIsPlayingListen(false);
      return;
    }
    if (audio.src && audio.currentTime > 0 && !audio.ended) {
      audio.playbackRate = speed;
      void audio.play().then(() => setIsPlayingListen(true));
    } else {
      playListenIdx(ayahs, activeIdx);
    }
  };

  const handleToggleReviewPlay = () => {
    const audio = reviewAudioRef.current;
    if (!audio || !ramAudioUrl) return;
    if (isPlayingReview) {
      audio.pause();
      setIsPlayingReview(false);
      return;
    }
    void audio
      .play()
      .then(() => setIsPlayingReview(true))
      .catch(() => setRecordError('تعذر تشغيل التسجيل المؤقت.'));
  };

  const handleReviewEnded = () => {
    // Delete RAM recording immediately after listening finishes; wait for explicit user confirmation
    purgeRamRecording(true);
  };

  const handleConfirmRecordDone = () => {
    stopRecordingImmediately(true);
    purgeRamRecording(false);
    if (!recordStepCredited) {
      setRecordStepCredited(true);
      onCompleteStep('record');
    }
    onClose();
  };

  if (!isOpen) return null;

  const headerMeta =
    mode === 'listen'
      ? { title: 'الاستماع للمقدار المطلوب', icon: Headphones }
      : mode === 'tafsir'
        ? { title: 'التفسير الميسر', icon: BookOpen }
        : { title: 'التسجيل المؤقت للمراجعة', icon: Mic };
  const HeaderIcon = headerMeta.icon;
  const activeAyah = ayahs[activeIdx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={headerMeta.title}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#071f18]/65 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90dvh] bg-[#fffdf8] rounded-2xl app-frame overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="bg-gradient-to-l from-[#0d4234] via-[#10493a] to-[#0a3328] text-[#fcf7e8] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 border-b-2 border-b-[#d9ae4d]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#e3c378]/20 border border-[#e3c378]/40 inline-flex items-center justify-center shrink-0">
              <HeaderIcon className="w-4 h-4 text-[#f2d488]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold truncate">{headerMeta.title}</h3>
              <p className="text-[11px] text-[#dcebe2] truncate">
                {sessionTitle} · {portionLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hidden Audio Elements */}
        <audio
          ref={listenAudioRef}
          preload="auto"
          onEnded={handleListenEnded}
          onTimeUpdate={(e) => setListenTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            setListenDuration(e.currentTarget.duration || 0);
            e.currentTarget.playbackRate = speed;
          }}
          onError={() => {
            setIsPlayingListen(false);
            setListenError('تعذر تشغيل هذا المقطع الصوتي الآن.');
          }}
        />
        <audio
          ref={reviewAudioRef}
          src={ramAudioUrl ?? undefined}
          onEnded={handleReviewEnded}
          onTimeUpdate={(e) => setReviewTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setReviewDuration(e.currentTarget.duration || 0)}
        />

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* --- MODE: LISTEN --- */}
          {mode === 'listen' && (
            <>
              {/* Audio Transport Card */}
              <div className="rounded-xl bg-[#f4efe2] border border-[#dfd3b6] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-[#e7dec9] p-0.5 rounded-lg">
                    {(Object.keys(RECITERS) as ReciterKey[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setReciter(key);
                          if (ayahs.length > 0 && isPlayingListen) {
                            playListenIdx(ayahs, activeIdx, key);
                          }
                        }}
                        className={`h-7 px-2.5 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                          reciter === key
                            ? 'bg-[#0d4234] text-white'
                            : 'text-[#34423a] hover:bg-black/5'
                        }`}
                      >
                        {RECITERS[key].short}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label="السرعة"
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      className="h-7 px-2 rounded-md bg-[#fffdf8] border border-[#d4c7a7] text-[11px] font-bold text-[#0d4234] tabular-nums"
                    >
                      {[0.75, 1, 1.25, 1.5, 1.75, 2].map((s) => (
                        <option key={s} value={s}>
                          {s}×
                        </option>
                      ))}
                    </select>
                    <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#34423a]">
                      <Repeat className="w-3.5 h-3.5 text-[#996c14]" />
                      <select
                        aria-label="تكرار المقدار"
                        value={repeatPortion}
                        onChange={(e) => {
                          setRepeatDone(1);
                          setRepeatPortion(Number(e.target.value));
                        }}
                        className="h-7 px-1.5 rounded-md bg-[#fffdf8] border border-[#d4c7a7] text-[11px] font-bold text-[#0d4234] tabular-nums"
                      >
                        <option value={1}>×1</option>
                        <option value={2}>×2</option>
                        <option value={3}>×3</option>
                        <option value={5}>×5</option>
                        <option value={0}>∞</option>
                      </select>
                    </label>
                  </div>
                </div>

                {/* Progress + Transport */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#4c5851]">
                    <span className="font-semibold">
                      {listenError
                        ? listenError
                        : activeAyah
                          ? `${activeAyah.surahName} · آية ${activeAyah.numberInSurah}`
                          : portionLabel}
                    </span>
                    <span className="tabular-nums font-bold text-[#0d4234]">
                      {repeatPortion !== 1
                        ? `الدورة ${repeatDone}/${repeatPortion === 0 ? '∞' : repeatPortion} · `
                        : ''}
                      {formatClock(listenTime)} / {formatClock(listenDuration)}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="تقدم التلاوة"
                    min={0}
                    max={listenDuration || 1}
                    step={0.1}
                    value={Math.min(listenTime, listenDuration || 1)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (listenAudioRef.current) {
                        listenAudioRef.current.currentTime = v;
                        setListenTime(v);
                      }
                    }}
                    className="w-full h-1.5 accent-[#0d4234] cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    aria-label="الآية السابقة"
                    disabled={activeIdx <= 0}
                    onClick={() => playListenIdx(ayahs, Math.max(0, activeIdx - 1))}
                    className="w-9 h-9 rounded-lg bg-[#fffdf8] border border-[#d8ccb0] text-[#0d4234] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleListenPlay}
                    disabled={ayahs.length === 0}
                    className="h-10 px-5 rounded-xl bg-[#0d4234] text-white hover:bg-[#093026] inline-flex items-center gap-1.5 text-xs font-bold disabled:opacity-45 cursor-pointer"
                  >
                    {isPlayingListen ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    <span>{isPlayingListen ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="الآية التالية"
                    disabled={activeIdx + 1 >= ayahs.length}
                    onClick={() =>
                      playListenIdx(ayahs, Math.min(ayahs.length - 1, activeIdx + 1))
                    }
                    className="w-9 h-9 rounded-lg bg-[#fffdf8] border border-[#d8ccb0] text-[#0d4234] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Ayahs List (clickable to jump) */}
              {loadingAyahs && (
                <div className="py-12 flex flex-col items-center gap-2 text-[#5b665e]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#0d4234]" />
                  <p className="text-xs">جاري تحميل آيات المقدار...</p>
                </div>
              )}

              {loadError && (
                <div className="py-8 text-center text-xs text-[#8b2626]">{loadError}</div>
              )}

              {!loadingAyahs && ayahs.length > 0 && (
                <div className="font-quran text-xl sm:text-2xl leading-[2.2] text-[#1c2420] text-justify bg-[#fdfaf2] border border-[#e9dfc7] rounded-xl p-4 sm:p-5">
                  {ayahs.map((ayah, idx) => {
                    const active = idx === activeIdx;
                    return (
                      <button
                        key={`${ayah.surahNumber}-${ayah.numberInSurah}`}
                        type="button"
                        onClick={() => playListenIdx(ayahs, idx)}
                        className={`inline text-right rounded-lg px-1 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#d8e9df] text-[#0d4234]'
                            : 'hover:bg-[#f4ebd4]'
                        }`}
                      >
                        {ayah.text}{' '}
                        <span className="inline-block text-sm text-[#996c14] font-sans font-bold tabular-nums px-0.5">
                          ﴿{ayah.numberInSurah}﴾
                        </span>{' '}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* --- MODE: TAFSIR --- */}
          {mode === 'tafsir' && (
            <>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#efe8d8]">
                <span className="text-xs font-bold text-[#78500c]">
                  التفسير الميسر ({ayahs.length || '...'} آية)
                </span>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTafsirFontScale('normal')}
                    className={`h-7 px-2 rounded-md text-[11px] font-bold cursor-pointer ${
                      tafsirFontScale === 'normal'
                        ? 'bg-[#0d4234] text-white'
                        : 'bg-[#f1ead9] text-[#34423a]'
                    }`}
                  >
                    عادي
                  </button>
                  <button
                    type="button"
                    onClick={() => setTafsirFontScale('large')}
                    className={`h-7 px-2 rounded-md text-[11px] font-bold cursor-pointer ${
                      tafsirFontScale === 'large'
                        ? 'bg-[#0d4234] text-white'
                        : 'bg-[#f1ead9] text-[#34423a]'
                    }`}
                  >
                    كبير
                  </button>
                </div>
              </div>

              {loadingAyahs && (
                <div className="py-12 flex flex-col items-center gap-2 text-[#5b665e]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#0d4234]" />
                  <p className="text-xs">جاري تحميل التفسير الميسر للمقدار...</p>
                </div>
              )}

              {loadError && (
                <div className="py-8 text-center text-xs text-[#8b2626]">{loadError}</div>
              )}

              {!loadingAyahs && ayahs.length > 0 && (
                <div className="divide-y divide-[#efe8d8]">
                  {ayahs.map((ayah) => (
                    <div
                      key={`${ayah.surahNumber}-${ayah.numberInSurah}`}
                      className="py-3.5 space-y-2"
                    >
                      <p
                        className={`font-quran leading-[2.1] text-[#1c2420] ${
                          tafsirFontScale === 'large' ? 'text-2xl sm:text-[26px]' : 'text-xl sm:text-2xl'
                        }`}
                      >
                        {ayah.text}{' '}
                        <span className="text-sm text-[#996c14] font-sans font-bold tabular-nums">
                          ﴿{ayah.numberInSurah}﴾
                        </span>
                      </p>
                      <div
                        className={`bg-[#f8f3e6] border border-[#e5d9bc] rounded-lg px-3.5 py-2.5 text-[#34423a] leading-relaxed ${
                          tafsirFontScale === 'large' ? 'text-sm' : 'text-xs sm:text-[13px]'
                        }`}
                      >
                        {ayah.tafsir && ayah.tafsir.trim().length > 0
                          ? ayah.tafsir
                          : 'لم يتوفر نص التفسير لهذه الآية حالياً.'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* --- MODE: RECORD (RAM-ONLY) --- */}
          {mode === 'record' && (
            <div className="space-y-4">
              {/* Privacy note */}
              <div className="flex items-start gap-2 rounded-xl bg-[#eef4f0] border border-[#cfe0d5] px-3.5 py-2.5 text-xs text-[#1f4738]">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#0d4234]" />
                <span>
                  يُحفظ التسجيل في الذاكرة العشوائية فقط للتحقق من صحة التلاوة، ويُحذف تلقائياً فور انتهاء الاستماع إليه أو عند إغلاق النافذة.
                </span>
              </div>

              {/* Requesting mic */}
              {recordStage === 'requesting' && (
                <div className="py-10 flex flex-col items-center gap-3 text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-[#0d4234]" />
                  <p className="text-sm font-bold text-[#1c2420]">
                    جاري تشغيل الميكروفون وبدء التسجيل...
                  </p>
                </div>
              )}

              {/* Active recording */}
              {recordStage === 'recording' && (
                <div className="rounded-xl bg-[#fdf6ec] border border-[#e8cfa1] p-5 text-center space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#b42318]/10 text-[#b42318] text-xs font-bold">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#b42318] animate-pulse" />
                    <span>جارٍ تسجيل تلاوتك الآن</span>
                  </div>

                  <div className="text-3xl font-bold text-[#0d4234] tabular-nums">
                    {formatClock(recordSeconds)}
                  </div>

                  {/* Live mic level meter */}
                  <div className="max-w-xs mx-auto space-y-1">
                    <div className="h-2.5 w-full rounded-full bg-[#e6dcc4] overflow-hidden">
                      <div
                        className="h-full bg-[#0d4234] rounded-full transition-all duration-75"
                        style={{ width: `${Math.max(4, micLevel)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#6a5b40]">مستوى الصوت المباشر</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => stopRecordingImmediately(false)}
                    className="h-11 px-6 rounded-xl bg-[#b42318] hover:bg-[#912018] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    <span>إيقاف التسجيل والمراجعة</span>
                  </button>
                </div>
              )}

              {/* Review playback before auto-deletion */}
              {recordStage === 'review' && (
                <div className="rounded-xl bg-[#f4efe2] border border-[#dfd3b6] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0d4234]">
                      استمع للتسجيل للتأكد من خلوه من الأخطاء
                    </span>
                    <span className="text-xs font-semibold text-[#78500c] tabular-nums">
                      {formatClock(reviewTime)} / {formatClock(reviewDuration || recordSeconds)}
                    </span>
                  </div>

                  <input
                    type="range"
                    aria-label="تقدم التسجيل"
                    min={0}
                    max={reviewDuration || recordSeconds || 1}
                    step={0.1}
                    value={Math.min(reviewTime, reviewDuration || recordSeconds || 1)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (reviewAudioRef.current) {
                        reviewAudioRef.current.currentTime = v;
                        setReviewTime(v);
                      }
                    }}
                    className="w-full h-1.5 accent-[#0d4234] cursor-pointer"
                  />

                  <p className="text-[11px] text-[#6b5a3b] text-center">
                    سيُحذف هذا التسجيل نهائياً من الذاكرة العشوائية بمجرد انتهاء الاستماع إليه.
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleReviewPlay}
                      className="h-10 px-5 rounded-xl bg-[#0d4234] hover:bg-[#093026] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isPlayingReview ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      <span>{isPlayingReview ? 'إيقاف مؤقت' : 'استماع للتسجيل'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => purgeRamRecording(true)}
                      className="h-10 px-3.5 rounded-xl bg-[#fffdf8] border border-[#d8ccb0] text-[#8b2626] hover:bg-[#fdf0ee] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف الآن</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void startRamRecording()}
                      className="h-10 px-3.5 rounded-xl bg-[#fffdf8] border border-[#d8ccb0] text-[#0d4234] hover:bg-[#ebe4d4] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>إعادة التسجيل</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Automatically deleted state */}
              {recordStage === 'deleted' && (
                <div className="rounded-xl bg-[#eef5f0] border border-[#c9ddcf] p-5 text-center space-y-3">
                  <div className="w-11 h-11 rounded-full bg-[#0d4234] text-[#f2d488] inline-flex items-center justify-center mx-auto">
                    <Check className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-bold text-[#0d4234]">
                    انتهى الاستماع وحُذف التسجيل من الذاكرة العشوائية تلقائياً
                  </p>
                  <p className="text-xs text-[#4d6155]">
                    إذا كانت تلاوتك خالية من الأخطاء اضغط «تم التسجيل» لاحتساب المهمة، أو أعد التسجيل للتصحيح.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleConfirmRecordDone}
                      className="h-9 px-4 rounded-lg bg-[#0d4234] hover:bg-[#093026] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>تم التسجيل (+1)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecordStepCredited(false);
                        void startRamRecording();
                      }}
                      className="h-9 px-4 rounded-lg bg-[#fffdf8] border border-[#d0c4a8] text-[#0d4234] hover:bg-[#ebe4d4] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>تسجيل مرة أخرى</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Error state */}
              {recordStage === 'error' && (
                <div className="rounded-xl bg-[#fdf2f0] border border-[#ecc8c3] p-5 text-center space-y-3">
                  <p className="text-xs sm:text-sm font-semibold text-[#8b2626]">
                    {recordError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void startRamRecording()}
                    className="h-9 px-4 rounded-lg bg-[#0d4234] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>إعادة المحاولة</span>
                  </button>
                </div>
              )}

              {/* Optional toggle to compare with the exact ayahs */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowTextInRecord((v) => !v)}
                  className="h-8 px-3 rounded-lg bg-[#f4eee2] hover:bg-[#e8dec9] text-[#34423a] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {showTextInRecord ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {showTextInRecord
                      ? 'إخفاء الآيات'
                      : 'إظهار الآيات للمقارنة والتحقق'}
                  </span>
                </button>

                {showTextInRecord && (
                  <div className="bg-[#fdfaf2] border border-[#e9dfc7] rounded-xl p-4">
                    {loadingAyahs ? (
                      <p className="text-xs text-[#5b665e] text-center py-4">
                        جاري تحميل الآيات...
                      </p>
                    ) : loadError ? (
                      <p className="text-xs text-[#8b2626] text-center py-4">{loadError}</p>
                    ) : (
                      <div className="font-quran text-xl leading-[2.2] text-[#1c2420] text-justify">
                        {ayahs.map((ayah) => (
                          <React.Fragment key={`${ayah.surahNumber}-${ayah.numberInSurah}`}>
                            {ayah.text}{' '}
                            <span className="inline-block text-xs text-[#996c14] font-sans font-bold tabular-nums px-0.5">
                              ﴿{ayah.numberInSurah}﴾
                            </span>{' '}
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-5 py-3 bg-[#f8f3e6] border-t border-[#e5d9bc] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#5b665e] tabular-nums">
            التقدم: {currentCount} / {targetCount}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (mode === 'record') {
                  handleConfirmRecordDone();
                } else {
                  onCompleteStep(mode);
                  onClose();
                }
              }}
              className="h-9 px-4 rounded-lg bg-[#0d4234] hover:bg-[#093026] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {mode === 'listen'
                  ? 'تم الاستماع (+1)'
                  : mode === 'tafsir'
                    ? 'تم قراءة التفسير (+1)'
                    : 'تم التسجيل (+1)'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg bg-[#fffdf8] border border-[#d4c7a7] text-[#34423a] hover:bg-[#efe8d8] text-xs font-semibold cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
