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
  Volume2,
  X,
} from 'lucide-react';
import {
  AudioTafsirSource,
  AudioTafsirTrack,
  estimateAyahRatioInTrack,
  resolveAudioTafsirTracks,
} from '../utils/audioTafsir';
import { fetchPortionAyahs, PortionAyah } from '../utils/portionAyahs';
import {
  createStudioAudioSession,
  DEFAULT_STUDIO_AUDIO_SETTINGS,
  StudioAudioSession,
} from '../utils/studioAudio';
import { useWakeLock } from '../hooks/useWakeLock';
import { refreshWakeLockNow, setMediaSessionPlaybackState } from '../utils/wakeLock';
import {
  translateQuranRefText,
  translateSessionTitle,
  translateSurahName,
  useI18n,
  type LanguageCode,
  type TranslationKey,
} from '../i18n';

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
  stepCounts?: Partial<Record<PortionToolMode, number>>;
  onChangeMode?: (nextMode: PortionToolMode) => void;
  onClose: () => void;
  onCompleteStep: (mode: PortionToolMode) => void;
}

const FLOW_ORDER: PortionToolMode[] = ['listen', 'tafsir', 'record'];

const FLOW_LABELS: Record<
  LanguageCode,
  {
    listen: string;
    tafsir: string;
    record: string;
    nextToTafsir: string;
    nextToRecord: string;
    finishFlow: string;
    flowAria: string;
  }
> = {
  ar: {
    listen: '١. الاستماع',
    tafsir: '٢. التفسير',
    record: '٣. التسجيل',
    nextToTafsir: 'حفظ والانتقال للتفسير',
    nextToRecord: 'حفظ والانتقال للتسجيل',
    finishFlow: 'إنهاء والعودة',
    flowAria: 'خطوات دراسة المقطع بالترتيب',
  },
  en: {
    listen: '1. Listen',
    tafsir: '2. Tafsir',
    record: '3. Record',
    nextToTafsir: 'Done · Next: Tafsir',
    nextToRecord: 'Done · Next: Record',
    finishFlow: 'Finish & Return',
    flowAria: 'Sequential portion study flow',
  },
  fr: {
    listen: '1. Écoute',
    tafsir: '2. Tafsir',
    record: '3. Récitation',
    nextToTafsir: 'Valider · Tafsir',
    nextToRecord: 'Valider · Enregistrer',
    finishFlow: 'Terminer et revenir',
    flowAria: 'Étapes séquentielles du passage',
  },
  ur: {
    listen: '۱۔ سماعت',
    tafsir: '۲۔ تفسیر',
    record: '۳۔ ریکارڈنگ',
    nextToTafsir: 'مکمل · اگلا: تفسیر',
    nextToRecord: 'مکمل · اگلا: ریکارڈنگ',
    finishFlow: 'مکمل کر کے واپس جائیں',
    flowAria: 'حصے کے مطالعے کا ترتیب وار عمل',
  },
  ml: {
    listen: '1. കേൾക്കുക',
    tafsir: '2. തഫ്സീർ',
    record: '3. റെക്കോർഡ്',
    nextToTafsir: 'പൂർത്തി · തഫ്സീറിലേക്ക്',
    nextToRecord: 'പൂർത്തി · റെക്കോർഡിലേക്ക്',
    finishFlow: 'പൂർത്തിയാക്കി മടങ്ങുക',
    flowAria: 'ക്രമത്തിലുള്ള പഠന ഘട്ടങ്ങൾ',
  },
};

type ReciterKey = 'husary_muallim' | 'hudhaify';
type RecordStage = 'requesting' | 'recording' | 'review' | 'deleted' | 'error';

const RECITERS: Record<ReciterKey, { shortKey: TranslationKey; folder: string }> = {
  husary_muallim: {
    shortKey: 'reciter.husary',
    folder: 'Husary_Muallim_128kbps',
  },
  hudhaify: {
    shortKey: 'reciter.hudhaify',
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
  stepCounts,
  onChangeMode,
  onClose,
  onCompleteStep,
}: PortionToolsModalProps) {
  const { t, lang, isRTL } = useI18n();
  const flowCopy = FLOW_LABELS[lang];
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

  // --- Tafsir state (written + real online audio tafsir matched to session portion) ---
  const [tafsirFontScale, setTafsirFontScale] = useState<'normal' | 'large'>('normal');
  const tafsirAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingSeekSecRef = useRef<number | null>(null);
  const autoAdvancedBoundRef = useRef(false);
  const autoPlayedTafsirRef = useRef(false);
  const tafsirCompletedOnceRef = useRef(false);
  const [tafsirAudioSource, setTafsirAudioSource] = useState<AudioTafsirSource>('tabari');
  const [tafsirPortionOnly, setTafsirPortionOnly] = useState<boolean>(true);
  const [tafsirTracks, setTafsirTracks] = useState<AudioTafsirTrack[]>([]);
  const [tafsirTrackIdx, setTafsirTrackIdx] = useState<number>(0);
  const [loadingTafsirAudio, setLoadingTafsirAudio] = useState(false);
  const [tafsirAudioPlaying, setTafsirAudioPlaying] = useState(false);
  const [tafsirAudioTime, setTafsirAudioTime] = useState(0);
  const [tafsirAudioDuration, setTafsirAudioDuration] = useState(0);
  const [tafsirAudioSpeed, setTafsirAudioSpeed] = useState<number>(1);
  const [tafsirAudioError, setTafsirAudioError] = useState<string | null>(null);
  const [tafsirBoundsNotice, setTafsirBoundsNotice] = useState<string | null>(null);

  // --- Record (RAM-only) state ---
  const studioSessionRef = useRef<StudioAudioSession | null>(null);
  const rawFallbackStreamRef = useRef<MediaStream | null>(null);
  const recordRequestIdRef = useRef(0);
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

  const isAnyAudioPlaying = isOpen && (isPlayingListen || tafsirAudioPlaying || isPlayingReview);
  useWakeLock(isOpen && isPlayingListen, 'portion-listen');
  useWakeLock(isOpen && (tafsirAudioPlaying || mode === 'tafsir'), 'portion-tafsir');
  useWakeLock(
    isOpen && (recordStage === 'recording' || isPlayingReview),
    'portion-recording'
  );

  useEffect(() => {
    if (!isAnyAudioPlaying) return;
    setMediaSessionPlaybackState('playing');
    return () => {
      setMediaSessionPlaybackState('paused');
    };
  }, [isAnyAudioPlaying]);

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
    if (rawFallbackStreamRef.current) {
      rawFallbackStreamRef.current.getTracks().forEach((track) => track.stop());
      rawFallbackStreamRef.current = null;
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
          setListenError(t('mushaf.pressPlayErr'));
        });
      }
    },
    [reciter, speed, t]
  );

  const stopListenAudio = useCallback(() => {
    const audio = listenAudioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlayingListen(false);
  }, []);

  const getTrackBounds = useCallback(
    (track: AudioTafsirTrack | undefined, duration: number) => {
      if (!track || !Number.isFinite(duration) || duration <= 0) {
        return { startSec: 0, endSec: Math.max(0, duration || 0), bounded: false };
      }
      if (!tafsirPortionOnly || !track.isPartialMatch) {
        return { startSec: 0, endSec: duration, bounded: false };
      }
      // Small cushion so spoken intro/outro of the assigned ayahs are not clipped
      const startSec =
        track.estimatedStartRatio <= 0.01
          ? 0
          : Math.max(0, duration * track.estimatedStartRatio - 4);
      const endSec =
        track.estimatedEndRatio >= 0.99
          ? duration
          : Math.min(duration, duration * track.estimatedEndRatio + 5);
      return {
        startSec,
        endSec: Math.max(startSec + 6, endSec),
        bounded: true,
      };
    },
    [tafsirPortionOnly]
  );

  const stopTafsirAudio = useCallback(() => {
    const audio = tafsirAudioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    pendingSeekSecRef.current = null;
    autoAdvancedBoundRef.current = false;
    setTafsirAudioPlaying(false);
    setTafsirAudioTime(0);
    setTafsirBoundsNotice(null);
  }, []);

  // --- Start RAM recording automatically ---
  const startRamRecording = useCallback(async () => {
    const reqId = ++recordRequestIdRef.current;
    refreshWakeLockNow();
    purgeRamRecording(false);
    stopRecordingImmediately(true);
    setRecordError(null);
    setRecordSeconds(0);
    setRecordStage('requesting');

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setRecordError(t('tools.micUnsupported'));
      setRecordStage('error');
      return;
    }

    try {
      let targetStream: MediaStream;
      try {
        const session = await createStudioAudioSession(DEFAULT_STUDIO_AUDIO_SETTINGS);
        if (reqId !== recordRequestIdRef.current) {
          session.dispose();
          return;
        }
        studioSessionRef.current = session;
        targetStream = session.processedStream;
      } catch (audioErr) {
        if (reqId !== recordRequestIdRef.current) return;
        if (audioErr instanceof Error && audioErr.message === 'AUDIO_CTX_UNAVAILABLE') {
          const fallbackStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (reqId !== recordRequestIdRef.current) {
            fallbackStream.getTracks().forEach((track) => track.stop());
            return;
          }
          rawFallbackStreamRef.current = fallbackStream;
          targetStream = fallbackStream;
        } else {
          throw audioErr;
        }
      }

      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const supportedMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m))
          : undefined;

      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(
          targetStream,
          supportedMime
            ? { mimeType: supportedMime, audioBitsPerSecond: 128000 }
            : { audioBitsPerSecond: 128000 }
        );
      } catch {
        recorder = supportedMime
          ? new MediaRecorder(targetStream, { mimeType: supportedMime })
          : new MediaRecorder(targetStream);
      }

      mediaRecorderRef.current = recorder;
      ramChunksRef.current = [];
      discardOnStopRef.current = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          ramChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (mediaRecorderRef.current !== recorder) return;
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

      // Live audio level meter (when Web Audio pipeline is active)
      if (studioSessionRef.current) {
        const tickLevel = () => {
          if (!studioSessionRef.current) return;
          setMicLevel(studioSessionRef.current.readLevel());
          levelRafRef.current = requestAnimationFrame(tickLevel);
        };
        levelRafRef.current = requestAnimationFrame(tickLevel);
      }
    } catch (err) {
      if (reqId !== recordRequestIdRef.current) return;
      stopMicHardware();
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setRecordError(t('tools.micDenied'));
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setRecordError(t('tools.micNotFound'));
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setRecordError(t('tools.micBusy'));
      } else {
        setRecordError(t('tools.micErr'));
      }
      setRecordStage('error');
    }
  }, [purgeRamRecording, stopRecordingImmediately, stopMicHardware, t]);

  // --- Lifecycle on modal open/close ---
  useEffect(() => {
    if (!isOpen) {
      recordRequestIdRef.current += 1;
      stopListenAudio();
      stopTafsirAudio();
      stopRecordingImmediately(true);
      purgeRamRecording(false);
      autoPlayedListenRef.current = false;
      autoPlayedTafsirRef.current = false;
      tafsirCompletedOnceRef.current = false;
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
    autoPlayedTafsirRef.current = false;
    tafsirCompletedOnceRef.current = false;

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
        setLoadError(t('tools.loadError'));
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
      recordRequestIdRef.current += 1;
      stopListenAudio();
      stopTafsirAudio();
      stopRecordingImmediately(true);
      purgeRamRecording(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode, portionLabel, startPage, endPage]);

  // Resolve real human-recorded audio tafsir tracks whenever in tafsir mode
  useEffect(() => {
    if (!isOpen || mode !== 'tafsir' || ayahs.length === 0) {
      setTafsirTracks([]);
      setTafsirTrackIdx(0);
      setTafsirAudioError(null);
      return;
    }

    let cancelled = false;
    autoPlayedTafsirRef.current = false;
    stopTafsirAudio();
    setLoadingTafsirAudio(true);
    setTafsirAudioError(null);
    setTafsirPortionOnly(true);
    setTafsirTrackIdx(0);
    setTafsirAudioDuration(0);

    resolveAudioTafsirTracks(ayahs, tafsirAudioSource)
      .then((list) => {
        if (cancelled) return;
        setTafsirTracks(list);
        if (list.length === 0) {
          setTafsirAudioError(t('tools.tafsirNotFound'));
        }
      })
      .catch(() => {
        if (cancelled) return;
        setTafsirTracks([]);
        setTafsirAudioError(t('tools.tafsirLoadErr'));
      })
      .finally(() => {
        if (!cancelled) setLoadingTafsirAudio(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, mode, ayahs, tafsirAudioSource, stopTafsirAudio, t]);

  // Auto-start recitation playback in Listen mode as soon as ayahs arrive
  useEffect(() => {
    if (isOpen && mode === 'listen' && ayahs.length > 0 && !autoPlayedListenRef.current) {
      autoPlayedListenRef.current = true;
      playListenIdx(ayahs, 0);
    }
  }, [isOpen, mode, ayahs, playListenIdx]);

  // Auto-start real audio tafsir playback as soon as matching tracks are resolved
  useEffect(() => {
    if (
      !isOpen ||
      mode !== 'tafsir' ||
      loadingTafsirAudio ||
      tafsirTracks.length === 0 ||
      autoPlayedTafsirRef.current
    ) {
      return;
    }
    const audio = tafsirAudioRef.current;
    const firstTrack = tafsirTracks[0];
    if (!audio || !firstTrack) return;
    autoPlayedTafsirRef.current = true;
    setTafsirAudioError(null);
    setTafsirBoundsNotice(null);
    pendingSeekSecRef.current = null;
    autoAdvancedBoundRef.current = false;
    if (audio.src !== firstTrack.url) {
      audio.src = firstTrack.url;
    } else {
      audio.currentTime = 0;
    }
    audio.playbackRate = tafsirAudioSpeed;
    refreshWakeLockNow();
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => setTafsirAudioPlaying(true)).catch(() => {
        setTafsirAudioPlaying(false);
        setTafsirAudioError(t('tools.tafsirPressPlay'));
      });
    }
  }, [isOpen, mode, loadingTafsirAudio, tafsirTracks, tafsirAudioSpeed, t]);

  // Apply speed changes live
  useEffect(() => {
    if (listenAudioRef.current) {
      listenAudioRef.current.playbackRate = speed;
    }
  }, [speed]);

  useEffect(() => {
    if (tafsirAudioRef.current) {
      tafsirAudioRef.current.playbackRate = tafsirAudioSpeed;
    }
  }, [tafsirAudioSpeed]);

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
    refreshWakeLockNow();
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
    refreshWakeLockNow();
    void audio
      .play()
      .then(() => setIsPlayingReview(true))
      .catch(() => setRecordError(t('tools.reviewErr')));
  };

  const handleReviewEnded = () => {
    // Delete RAM recording immediately after listening finishes; wait for explicit user confirmation
    purgeRamRecording(true);
  };

  const handleToggleTafsirAudioPlay = () => {
    const audio = tafsirAudioRef.current;
    const track = tafsirTracks[tafsirTrackIdx];
    if (!audio || !track) return;
    setTafsirAudioError(null);
    setTafsirBoundsNotice(null);
    autoAdvancedBoundRef.current = false;
    if (tafsirAudioPlaying) {
      audio.pause();
      setTafsirAudioPlaying(false);
      return;
    }
    refreshWakeLockNow();
    const isNewSrc = audio.src !== track.url;
    if (isNewSrc) {
      audio.src = track.url;
      pendingSeekSecRef.current = null;
    }
    const dur = audio.duration || tafsirAudioDuration;
    if (Number.isFinite(dur) && dur > 0) {
      const bounds = getTrackBounds(track, dur);
      if (
        bounds.bounded &&
        (audio.currentTime < bounds.startSec - 1 || audio.currentTime >= bounds.endSec - 0.5)
      ) {
        audio.currentTime = bounds.startSec;
        setTafsirAudioTime(bounds.startSec);
      }
    }
    audio.playbackRate = tafsirAudioSpeed;
    void audio
      .play()
      .then(() => setTafsirAudioPlaying(true))
      .catch(() => {
        setTafsirAudioPlaying(false);
        setTafsirAudioError(t('tools.tafsirNetErr'));
      });
  };

  const handleSelectTafsirTrack = (idx: number, autoPlay = true) => {
    const audio = tafsirAudioRef.current;
    const track = tafsirTracks[idx];
    if (!track) return;
    setTafsirTrackIdx(idx);
    setTafsirAudioError(null);
    setTafsirBoundsNotice(null);
    setTafsirAudioTime(0);
    setTafsirAudioDuration(0);
    pendingSeekSecRef.current = null;
    autoAdvancedBoundRef.current = false;
    if (audio) {
      audio.src = track.url;
      audio.playbackRate = tafsirAudioSpeed;
      if (autoPlay) {
        void audio
          .play()
          .then(() => setTafsirAudioPlaying(true))
          .catch(() => {
            setTafsirAudioPlaying(false);
            setTafsirAudioError(t('tools.tafsirPressPlay'));
          });
      }
    }
  };

  const handleJumpTafsirToAyah = (ayah: PortionAyah) => {
    const audio = tafsirAudioRef.current;
    const targetIdx = tafsirTracks.findIndex(
      (t) =>
        t.surahNumber === ayah.surahNumber &&
        ayah.numberInSurah >= t.trackFromAyah &&
        ayah.numberInSurah <= t.trackToAyah
    );
    if (targetIdx < 0 || !audio) return;
    const track = tafsirTracks[targetIdx];
    const ratio = estimateAyahRatioInTrack(track, ayah.numberInSurah);
    setTafsirAudioError(null);
    setTafsirBoundsNotice(null);
    autoAdvancedBoundRef.current = false;

    const applyAndPlay = (dur: number) => {
      const targetSec = Math.max(0, dur * ratio - 2);
      audio.currentTime = targetSec;
      setTafsirAudioTime(targetSec);
      audio.playbackRate = tafsirAudioSpeed;
      void audio
        .play()
        .then(() => setTafsirAudioPlaying(true))
        .catch(() => {
          setTafsirAudioPlaying(false);
          setTafsirAudioError(t('tools.tafsirPressPlay'));
        });
    };

    if (targetIdx !== tafsirTrackIdx || audio.src !== track.url) {
      setTafsirTrackIdx(targetIdx);
      setTafsirAudioTime(0);
      setTafsirAudioDuration(0);
      pendingSeekSecRef.current = ratio;
      audio.src = track.url;
      audio.playbackRate = tafsirAudioSpeed;
      void audio
        .play()
        .then(() => setTafsirAudioPlaying(true))
        .catch(() => {
          setTafsirAudioPlaying(false);
        });
      return;
    }

    const dur = audio.duration || tafsirAudioDuration;
    if (Number.isFinite(dur) && dur > 0) {
      applyAndPlay(dur);
    } else {
      pendingSeekSecRef.current = ratio;
      void audio.play().then(() => setTafsirAudioPlaying(true)).catch(() => {});
    }
  };

  const handleNudgeTafsir = (deltaSec: number) => {
    const audio = tafsirAudioRef.current;
    if (!audio) return;
    const dur = audio.duration || tafsirAudioDuration || 0;
    const next = Math.max(0, Math.min(dur || audio.currentTime + deltaSec, audio.currentTime + deltaSec));
    audio.currentTime = next;
    setTafsirAudioTime(next);
    setTafsirBoundsNotice(null);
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
      ? { title: t('tools.listenTitle'), icon: Headphones }
      : mode === 'tafsir'
        ? { title: t('tools.tafsirTitle'), icon: BookOpen }
        : { title: t('tools.recordTitle'), icon: Mic };
  const HeaderIcon = headerMeta.icon;
  const activeAyah = ayahs[activeIdx];
  const dispSessionTitle = translateSessionTitle(lang, '', sessionTitle);
  const dispPortionLabel = translateQuranRefText(lang, portionLabel);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={headerMeta.title}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#313a2d]/70"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90dvh] bg-[#fffdf8] rounded-2xl app-frame overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="bg-gradient-to-l from-[#5b6b54] via-[#53624d] to-[#44503e] text-[#faf8f1] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 border-b-2 border-b-[#cbb589]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#dccaa5]/20 border border-[#dccaa5]/40 inline-flex items-center justify-center shrink-0">
              <HeaderIcon className="w-4 h-4 text-[#e7d9ba]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold truncate">{headerMeta.title}</h3>
              <p className="text-[11px] text-[#e0ddd1] truncate">
                {dispSessionTitle} · {dispPortionLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('tools.closeAria')}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Seamless 3-Step Sequential Flow Bar */}
        {onChangeMode && (
          <nav
            aria-label={flowCopy.flowAria}
            className="grid grid-cols-3 gap-1 px-3 py-2 bg-[#f3ede0] border-b border-[#dfd0b6]"
          >
            {FLOW_ORDER.map((stepMode) => {
              const isActive = mode === stepMode;
              const stepDone = (stepCounts?.[stepMode] ?? 0) > 0;
              const StepIcon =
                stepMode === 'listen' ? Headphones : stepMode === 'tafsir' ? BookOpen : Mic;
              return (
                <button
                  key={stepMode}
                  type="button"
                  onClick={() => {
                    if (stepMode === mode) return;
                    stopListenAudio();
                    stopTafsirAudio();
                    stopRecordingImmediately(true);
                    purgeRamRecording(false);
                    onChangeMode(stepMode);
                  }}
                  aria-current={isActive ? 'step' : undefined}
                  className={`h-8 px-2 rounded-lg text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#5b6b54] text-[#faf8f1] shadow-xs'
                      : stepDone
                        ? 'bg-[#e3ece0] text-[#3a5233] hover:bg-[#d6e4d2]'
                        : 'bg-[#ebe4d5] text-[#5c594e] hover:bg-[#e1d7c4]'
                  }`}
                >
                  {stepDone && !isActive ? (
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <StepIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{flowCopy[stepMode]}</span>
                </button>
              );
            })}
          </nav>
        )}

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
            setListenError(t('tools.clipErr'));
          }}
        />
        <audio
          ref={reviewAudioRef}
          src={ramAudioUrl ?? undefined}
          onEnded={handleReviewEnded}
          onTimeUpdate={(e) => setReviewTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setReviewDuration(e.currentTarget.duration || 0)}
        />
        <audio
          ref={tafsirAudioRef}
          preload="metadata"
          onEnded={() => {
            if (tafsirTrackIdx + 1 < tafsirTracks.length) {
              handleSelectTafsirTrack(tafsirTrackIdx + 1, true);
            } else {
              setTafsirAudioPlaying(false);
              setTafsirBoundsNotice(t('tools.tafsirEnded'));
              if (!tafsirCompletedOnceRef.current) {
                tafsirCompletedOnceRef.current = true;
                onCompleteStep('tafsir');
              }
            }
          }}
          onTimeUpdate={(e) => {
            const ct = e.currentTarget.currentTime;
            setTafsirAudioTime(ct);
            const track = tafsirTracks[tafsirTrackIdx];
            const dur = e.currentTarget.duration;
            if (!track || !Number.isFinite(dur) || dur <= 0) return;
            const bounds = getTrackBounds(track, dur);
            if (
              bounds.bounded &&
              !autoAdvancedBoundRef.current &&
              ct >= bounds.endSec &&
              tafsirAudioPlaying
            ) {
              autoAdvancedBoundRef.current = true;
              if (tafsirTrackIdx + 1 < tafsirTracks.length) {
                handleSelectTafsirTrack(tafsirTrackIdx + 1, true);
              } else {
                e.currentTarget.pause();
                setTafsirAudioPlaying(false);
                setTafsirBoundsNotice(t('tools.tafsirBoundsEnded'));
                if (!tafsirCompletedOnceRef.current) {
                  tafsirCompletedOnceRef.current = true;
                  onCompleteStep('tafsir');
                }
              }
            }
          }}
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration || 0;
            setTafsirAudioDuration(dur);
            e.currentTarget.playbackRate = tafsirAudioSpeed;
            const track = tafsirTracks[tafsirTrackIdx];
            if (pendingSeekSecRef.current !== null && dur > 0) {
              const targetSec = Math.max(0, dur * pendingSeekSecRef.current - 2);
              pendingSeekSecRef.current = null;
              e.currentTarget.currentTime = targetSec;
              setTafsirAudioTime(targetSec);
              return;
            }
            const bounds = getTrackBounds(track, dur);
            if (bounds.bounded && e.currentTarget.currentTime < 1) {
              e.currentTarget.currentTime = bounds.startSec;
              setTafsirAudioTime(bounds.startSec);
            }
          }}
          onError={() => {
            setTafsirAudioPlaying(false);
            setTafsirAudioError(t('tools.tafsirNetErr'));
          }}
        />

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* --- MODE: LISTEN --- */}
          {mode === 'listen' && (
            <>
              {/* Audio Transport Card */}
              <div className="rounded-xl bg-[#f2e7d7] border border-[#d8c2a5] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-[#e2d1b8] p-0.5 rounded-lg">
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
                            ? 'bg-[#5b6b54] text-white'
                            : 'text-[#43453b] hover:bg-black/5'
                        }`}
                      >
                        {t(RECITERS[key].shortKey)}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={t('tools.speedAria')}
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      className="h-7 px-2 rounded-md bg-[#fffdf8] border border-[#cbb291] text-[11px] font-bold text-[#5b6b54] tabular-nums"
                    >
                      {[0.75, 1, 1.25, 1.5, 1.75, 2].map((s) => (
                        <option key={s} value={s}>
                          {s}×
                        </option>
                      ))}
                    </select>
                    <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#43453b]">
                      <Repeat className="w-3.5 h-3.5 text-[#7a6544]" />
                      <select
                        aria-label={t('tools.repeatPortionAria')}
                        value={repeatPortion}
                        onChange={(e) => {
                          setRepeatDone(1);
                          setRepeatPortion(Number(e.target.value));
                        }}
                        className="h-7 px-1.5 rounded-md bg-[#fffdf8] border border-[#cbb291] text-[11px] font-bold text-[#5b6b54] tabular-nums"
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
                  <div className="flex items-center justify-between text-[11px] text-[#5a4638]">
                    <span className="font-semibold">
                      {listenError
                        ? listenError
                        : activeAyah
                          ? `${translateSurahName(lang, activeAyah.surahNumber)} · ${t('scope.ayahNum', { n: activeAyah.numberInSurah })}`
                          : dispPortionLabel}
                    </span>
                    <span className="tabular-nums font-bold text-[#5b6b54]">
                      {repeatPortion !== 1
                        ? t('tools.roundLabel', {
                            curr: repeatDone,
                            tot: repeatPortion === 0 ? '∞' : repeatPortion,
                          })
                        : ''}
                      {formatClock(listenTime)} / {formatClock(listenDuration)}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={t('mushaf.progressAria')}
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
                    className="w-full h-1.5 accent-[#5b6b54] cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    aria-label={t('mushaf.prevAyah')}
                    disabled={activeIdx <= 0}
                    onClick={() => playListenIdx(ayahs, Math.max(0, activeIdx - 1))}
                    className="w-9 h-9 rounded-lg bg-[#fffdf8] border border-[#c5c0ae] text-[#5b6b54] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    {isRTL ? <SkipForward className="w-4 h-4" /> : <SkipBack className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleListenPlay}
                    disabled={ayahs.length === 0}
                    className="h-10 px-5 rounded-xl bg-[#5b6b54] text-white hover:bg-[#4a5844] inline-flex items-center gap-1.5 text-xs font-bold disabled:opacity-45 cursor-pointer"
                  >
                    {isPlayingListen ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    <span>{isPlayingListen ? t('mushaf.pause') : t('tools.listenBtn')}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={t('mushaf.nextAyah')}
                    disabled={activeIdx + 1 >= ayahs.length}
                    onClick={() =>
                      playListenIdx(ayahs, Math.min(ayahs.length - 1, activeIdx + 1))
                    }
                    className="w-9 h-9 rounded-lg bg-[#fffdf8] border border-[#c5c0ae] text-[#5b6b54] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    {isRTL ? <SkipBack className="w-4 h-4" /> : <SkipForward className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Ayahs List (clickable to jump) */}
              {loadingAyahs && (
                <div className="py-12 flex flex-col items-center gap-2 text-[#5c5b4f]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#5b6b54]" />
                  <p className="text-xs">{t('tools.loadingAyahs')}</p>
                </div>
              )}

              {loadError && (
                <div className="py-8 text-center text-xs text-[#8b2626]">{loadError}</div>
              )}

              {!loadingAyahs && ayahs.length > 0 && (
                <div dir="rtl" className="font-quran text-xl sm:text-2xl leading-[2.2] text-[#30332b] text-justify bg-[#f8f6f0] border border-[#e4d4bc] rounded-xl p-4 sm:p-5">
                  {ayahs.map((ayah, idx) => {
                    const active = idx === activeIdx;
                    return (
                      <button
                        key={`${ayah.surahNumber}-${ayah.numberInSurah}`}
                        type="button"
                        onClick={() => playListenIdx(ayahs, idx)}
                        className={`inline text-right rounded-lg px-1 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#e3e7db] text-[#5b6b54]'
                            : 'hover:bg-[#efe2cb]'
                        }`}
                      >
                        {ayah.text}{' '}
                        <span className="inline-block text-sm text-[#7a6544] font-sans font-bold tabular-nums px-0.5">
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
          {mode === 'tafsir' && (() => {
            const activeTrack = tafsirTracks[tafsirTrackIdx];
            const activeBounds = getTrackBounds(activeTrack, tafsirAudioDuration);
            const startPct =
              tafsirAudioDuration > 0 && activeBounds.bounded
                ? (activeBounds.startSec / tafsirAudioDuration) * 100
                : 0;
            const endPct =
              tafsirAudioDuration > 0 && activeBounds.bounded
                ? (activeBounds.endSec / tafsirAudioDuration) * 100
                : 100;

            return (
            <>
              {/* Real Human-Recorded Audio Tafsir Player (matched to session portion, NOT AI) */}
              <div className="rounded-xl bg-[#f1efe8] border border-[#d2cdbd] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4a5844]">
                    <Volume2 className="w-3.5 h-3.5 text-[#5b6b54]" />
                    <span>{t('tools.audioTafsirTitle')}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex items-center bg-[#e3e0d4] p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setTafsirAudioSource('tabari')}
                        className={`h-6 px-2 rounded-md text-[10px] font-bold cursor-pointer transition-colors ${
                          tafsirAudioSource === 'tabari'
                            ? 'bg-[#5b6b54] text-white'
                            : 'text-[#43453b] hover:bg-black/5'
                        }`}
                      >
                        {t('tools.srcTabari')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTafsirAudioSource('mukhtasar')}
                        className={`h-6 px-2 rounded-md text-[10px] font-bold cursor-pointer transition-colors ${
                          tafsirAudioSource === 'mukhtasar'
                            ? 'bg-[#5b6b54] text-white'
                            : 'text-[#43453b] hover:bg-black/5'
                        }`}
                      >
                        {t('tools.srcMukhtasar')}
                      </button>
                    </div>
                    <select
                      aria-label={t('tools.speedAria')}
                      value={tafsirAudioSpeed}
                      onChange={(e) => setTafsirAudioSpeed(Number(e.target.value))}
                      className="h-6 px-1.5 rounded-md bg-[#fffdf8] border border-[#c5c0ae] text-[10px] font-bold text-[#5b6b54] tabular-nums"
                    >
                      {[0.75, 1, 1.25, 1.5, 1.75, 2].map((s) => (
                        <option key={s} value={s}>
                          {s}×
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {loadingTafsirAudio || loadingAyahs ? (
                  <div className="flex items-center gap-2 text-[11px] text-[#5c5b4f] py-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5b6b54]" />
                    <span>{t('tools.matchingTafsir')}</span>
                  </div>
                ) : activeTrack ? (
                  <div className="space-y-2">
                    {/* Portion match scope bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] bg-[#e9e6dc] rounded-lg px-2.5 py-1.5">
                      <span className="text-[#45473c] font-semibold tabular-nums">
                        {activeTrack.isPartialMatch
                          ? t('tools.portionRange', {
                              surah: translateSurahName(lang, activeTrack.surahNumber),
                              pFrom: activeTrack.portionFromAyah,
                              pTo: activeTrack.portionToAyah,
                              tFrom: activeTrack.trackFromAyah,
                              tTo: activeTrack.trackToAyah,
                            })
                          : t('tools.portionExact', {
                              surah: translateSurahName(lang, activeTrack.surahNumber),
                              pFrom: activeTrack.portionFromAyah,
                              pTo: activeTrack.portionToAyah,
                            })}
                      </span>
                      {activeTrack.isPartialMatch && (
                        <div className="inline-flex items-center bg-[#dad6c8] p-0.5 rounded-md shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setTafsirPortionOnly(true);
                              setTafsirBoundsNotice(null);
                              autoAdvancedBoundRef.current = false;
                              const audio = tafsirAudioRef.current;
                              if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
                                const start =
                                  activeTrack.estimatedStartRatio <= 0.01
                                    ? 0
                                    : Math.max(0, audio.duration * activeTrack.estimatedStartRatio - 4);
                                audio.currentTime = start;
                                setTafsirAudioTime(start);
                              }
                            }}
                            className={`h-5 px-2 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                              tafsirPortionOnly
                                ? 'bg-[#5b6b54] text-white'
                                : 'text-[#43453b] hover:bg-black/5'
                            }`}
                          >
                            {t('tools.portionOnly')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTafsirPortionOnly(false);
                              setTafsirBoundsNotice(null);
                              autoAdvancedBoundRef.current = false;
                            }}
                            className={`h-5 px-2 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                              !tafsirPortionOnly
                                ? 'bg-[#5b6b54] text-white'
                                : 'text-[#43453b] hover:bg-black/5'
                            }`}
                          >
                            {t('tools.fullClip')}
                          </button>
                        </div>
                      )}
                    </div>

                    {tafsirTracks.length > 1 && (
                      <div className="flex flex-wrap gap-1">
                        {tafsirTracks.map((tr, i) => (
                          <button
                            key={tr.id}
                            type="button"
                            onClick={() => handleSelectTafsirTrack(i, true)}
                            className={`h-6 px-2 rounded-md text-[10px] font-semibold cursor-pointer border transition-colors ${
                              i === tafsirTrackIdx
                                ? 'bg-[#e8eee3] border-[#b4c1ad] text-[#3d4c37]'
                                : 'bg-[#fffdf8] border-[#d2cdbd] text-[#505246] hover:bg-[#eae6da]'
                            }`}
                          >
                            {translateQuranRefText(lang, tr.label)}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleTafsirAudioPlay}
                        className="h-8 px-3 rounded-lg bg-[#5b6b54] hover:bg-[#4a5844] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {tafsirAudioPlaying ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        <span>{tafsirAudioPlaying ? t('mushaf.pause') : t('mushaf.play')}</span>
                      </button>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[10px] text-[#5c5b4f]">
                          <span className="truncate font-semibold text-[#43453b]">
                            {activeBounds.bounded && tafsirAudioDuration > 0
                              ? t('tools.tafsirBoundsLabel', {
                                  start: formatClock(activeBounds.startSec),
                                  end: formatClock(activeBounds.endSec),
                                })
                              : translateQuranRefText(lang, activeTrack.label)}
                          </span>
                          <span className="tabular-nums font-bold text-[#5b6b54] shrink-0">
                            {formatClock(tafsirAudioTime)} / {formatClock(tafsirAudioDuration)}
                          </span>
                        </div>
                        <div dir="rtl" className="relative h-3 flex items-center">
                          {activeBounds.bounded && tafsirAudioDuration > 0 && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute top-1/2 -translate-y-1/2 h-2 rounded-full bg-[#a88c62]/30"
                              style={{
                                right: `${Math.max(0, startPct)}%`,
                                width: `${Math.max(3, endPct - startPct)}%`,
                              }}
                            />
                          )}
                          <input
                            type="range"
                            aria-label={t('tools.audioTafsirTitle')}
                            min={0}
                            max={tafsirAudioDuration || 1}
                            step={0.5}
                            value={Math.min(tafsirAudioTime, tafsirAudioDuration || 1)}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (tafsirAudioRef.current) {
                                tafsirAudioRef.current.currentTime = v;
                                setTafsirAudioTime(v);
                                autoAdvancedBoundRef.current = false;
                                setTafsirBoundsNotice(null);
                              }
                            }}
                            className="relative z-10 w-full h-1.5 accent-[#5b6b54] cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] text-[#69665a]">
                        {translateQuranRefText(lang, activeTrack.subtitle)}
                        {activeBounds.bounded ? t('tools.autoEstimate') : t('tools.liveRecording')}
                      </p>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleNudgeTafsir(-10)}
                          title={t('tools.back10')}
                          className="h-5 px-1.5 rounded bg-[#fffdf8] border border-[#d2cdbd] text-[10px] font-semibold text-[#505246] hover:bg-[#eae6da] cursor-pointer tabular-nums"
                        >
                          -{t('mushaf.secShort', { n: 10 })}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNudgeTafsir(10)}
                          title={t('tools.fwd10')}
                          className="h-5 px-1.5 rounded bg-[#fffdf8] border border-[#d2cdbd] text-[10px] font-semibold text-[#505246] hover:bg-[#eae6da] cursor-pointer tabular-nums"
                        >
                          +{t('mushaf.secShort', { n: 10 })}
                        </button>
                        {activeBounds.bounded && tafsirAudioDuration > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const audio = tafsirAudioRef.current;
                              if (audio) {
                                audio.currentTime = activeBounds.startSec;
                                setTafsirAudioTime(activeBounds.startSec);
                                autoAdvancedBoundRef.current = false;
                                setTafsirBoundsNotice(null);
                              }
                            }}
                            className="h-5 px-2 rounded bg-[#fffdf8] border border-[#d2cdbd] text-[10px] font-semibold text-[#5b6b54] hover:bg-[#e8eee3] cursor-pointer"
                          >
                            {t('tools.jumpStart')}
                          </button>
                        )}
                      </div>
                    </div>

                    {tafsirBoundsNotice && (
                      <p className="text-[11px] font-semibold text-[#4a5844] bg-[#e8eee3] rounded-lg px-2.5 py-1.5">
                        {tafsirBoundsNotice}
                      </p>
                    )}
                  </div>
                ) : null}

                {tafsirAudioError && (
                  <p className="text-[11px] text-[#8b2626]">{tafsirAudioError}</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#e5e2d6]">
                <span className="text-xs font-bold text-[#5f4e35]">
                  {t('tools.tafsirHeading', { n: ayahs.length || '...' })}
                </span>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTafsirFontScale('normal')}
                    className={`h-7 px-2 rounded-md text-[11px] font-bold cursor-pointer ${
                      tafsirFontScale === 'normal'
                        ? 'bg-[#5b6b54] text-white'
                        : 'bg-[#ebe7dd] text-[#43453b]'
                    }`}
                  >
                    A
                  </button>
                  <button
                    type="button"
                    onClick={() => setTafsirFontScale('large')}
                    className={`h-7 px-2 rounded-md text-xs font-bold cursor-pointer ${
                      tafsirFontScale === 'large'
                        ? 'bg-[#5b6b54] text-white'
                        : 'bg-[#ebe7dd] text-[#43453b]'
                    }`}
                  >
                    A+
                  </button>
                </div>
              </div>

              {loadingAyahs && (
                <div className="py-12 flex flex-col items-center gap-2 text-[#5c5b4f]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#5b6b54]" />
                  <p className="text-xs">{t('tools.loadingTafsir')}</p>
                </div>
              )}

              {loadError && (
                <div className="py-8 text-center text-xs text-[#8b2626]">{loadError}</div>
              )}

              {!loadingAyahs && ayahs.length > 0 && (
                <div className="divide-y divide-[#e5e2d6]">
                  {ayahs.map((ayah) => (
                    <div
                      key={`${ayah.surahNumber}-${ayah.numberInSurah}`}
                      className="py-3.5 space-y-2"
                    >
                      <p
                        dir="rtl"
                        className={`font-quran leading-[2.1] text-[#30332b] text-right ${
                          tafsirFontScale === 'large' ? 'text-2xl sm:text-[26px]' : 'text-xl sm:text-2xl'
                        }`}
                      >
                        {ayah.text}{' '}
                        <span className="text-sm text-[#7a6544] font-sans font-bold tabular-nums">
                          ﴿{ayah.numberInSurah}﴾
                        </span>{' '}
                        {tafsirTracks.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleJumpTafsirToAyah(ayah)}
                            title={t('tools.jumpAyahAria', { n: ayah.numberInSurah })}
                            aria-label={t('tools.jumpAyahAria', { n: ayah.numberInSurah })}
                            className="inline-flex align-middle items-center justify-center w-6 h-6 rounded-md bg-[#edeae0] hover:bg-[#dfe6d9] text-[#5b6b54] border border-[#d2cdbd] cursor-pointer transition-colors"
                          >
                            <Play className="w-2.5 h-2.5 fill-current" />
                          </button>
                        )}
                      </p>
                      <div
                        dir="rtl"
                        className={`bg-[#f6ede0] border border-[#ddcbae] rounded-lg px-3.5 py-2.5 text-[#43453b] leading-relaxed text-right ${
                          tafsirFontScale === 'large' ? 'text-sm' : 'text-xs sm:text-[13px]'
                        }`}
                      >
                        {ayah.tafsir && ayah.tafsir.trim().length > 0
                          ? ayah.tafsir
                          : t('tools.tafsirUnavailable')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
            );
          })()}

          {/* --- MODE: RECORD (RAM-ONLY) --- */}
          {mode === 'record' && (
            <div className="space-y-4">
              {/* Privacy note */}
              <div className="flex items-start gap-2 rounded-xl bg-[#eef1e8] border border-[#d8d5c9] px-3.5 py-2.5 text-xs text-[#44543e]">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#5b6b54]" />
                <span>{t('tools.privacyNote')}</span>
              </div>

              {/* Requesting mic */}
              {recordStage === 'requesting' && (
                <div className="py-10 flex flex-col items-center gap-3 text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-[#5b6b54]" />
                  <p className="text-sm font-bold text-[#30332b]">
                    {t('tools.micStarting')}
                  </p>
                </div>
              )}

              {/* Active recording */}
              {recordStage === 'recording' && (
                <div className="rounded-xl bg-[#faf1e4] border border-[#e5caa2] p-5 text-center space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#b42318]/10 text-[#b42318] text-xs font-bold">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#b42318] animate-pulse" />
                    <span>{t('tools.recordingNow')}</span>
                  </div>

                  <div className="text-3xl font-bold text-[#5b6b54] tabular-nums">
                    {formatClock(recordSeconds)}
                  </div>

                  {/* Live mic level meter */}
                  <div className="max-w-xs mx-auto space-y-1">
                    <div className="h-2.5 w-full rounded-full bg-[#e0ceb3] overflow-hidden">
                      <div
                        className="h-full bg-[#5b6b54] rounded-full transition-all duration-75"
                        style={{ width: `${Math.max(4, micLevel)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#624f39]">{t('tools.liveLevel')}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => stopRecordingImmediately(false)}
                    className="h-11 px-6 rounded-xl bg-[#b42318] hover:bg-[#912018] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    <span>{t('tools.stopAndReview')}</span>
                  </button>
                </div>
              )}

              {/* Review playback before auto-deletion */}
              {recordStage === 'review' && (
                <div className="rounded-xl bg-[#f2e7d7] border border-[#d8c2a5] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#5b6b54]">
                      {t('tools.listenReviewHint')}
                    </span>
                    <span className="text-xs font-semibold text-[#5f4e35] tabular-nums">
                      {formatClock(reviewTime)} / {formatClock(reviewDuration || recordSeconds)}
                    </span>
                  </div>

                  <input
                    type="range"
                    aria-label={t('tools.playRecording')}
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
                    className="w-full h-1.5 accent-[#5b6b54] cursor-pointer"
                  />

                  <p className="text-[11px] text-[#634e37] text-center">
                    {t('tools.autoDeleteHint')}
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleReviewPlay}
                      className="h-10 px-5 rounded-xl bg-[#5b6b54] hover:bg-[#4a5844] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isPlayingReview ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      <span>{isPlayingReview ? t('mushaf.pause') : t('tools.playRecording')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => purgeRamRecording(true)}
                      className="h-10 px-3.5 rounded-xl bg-[#fffdf8] border border-[#c5c0ae] text-[#8b2626] hover:bg-[#fdf0ee] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('tools.deleteNow')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void startRamRecording()}
                      className="h-10 px-3.5 rounded-xl bg-[#fffdf8] border border-[#c5c0ae] text-[#5b6b54] hover:bg-[#ebe4d4] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('tools.reRecord')}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Automatically deleted state */}
              {recordStage === 'deleted' && (
                <div className="rounded-xl bg-[#eef1e8] border border-[#d8dfd0] p-5 text-center space-y-3">
                  <div className="w-11 h-11 rounded-full bg-[#5b6b54] text-[#e7d9ba] inline-flex items-center justify-center mx-auto">
                    <Check className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-bold text-[#5b6b54]">
                    {t('tools.deletedTitle')}
                  </p>
                  <p className="text-xs text-[#544c3d]">
                    {t('tools.deletedHint')}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleConfirmRecordDone}
                      className="h-9 px-4 rounded-lg bg-[#5b6b54] hover:bg-[#4a5844] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{t('tools.markRecorded')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecordStepCredited(false);
                        void startRamRecording();
                      }}
                      className="h-9 px-4 rounded-lg bg-[#fffdf8] border border-[#c8b08f] text-[#5b6b54] hover:bg-[#ebe4d4] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>{t('tools.recordAgain')}</span>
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
                    className="h-9 px-4 rounded-lg bg-[#5b6b54] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{t('mushaf.retry')}</span>
                  </button>
                </div>
              )}

              {/* Optional toggle to compare with the exact ayahs */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowTextInRecord((v) => !v)}
                  className="h-8 px-3 rounded-lg bg-[#ece8de] hover:bg-[#e3d2b9] text-[#43453b] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {showTextInRecord ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {showTextInRecord
                      ? t('tools.hideAyahs')
                      : t('tools.showAyahsCompare')}
                  </span>
                </button>

                {showTextInRecord && (
                  <div className="bg-[#f8f6f0] border border-[#e4d4bc] rounded-xl p-4">
                    {loadingAyahs ? (
                      <p className="text-xs text-[#5c5b4f] text-center py-4">
                        {t('tools.loadingAyahs')}
                      </p>
                    ) : loadError ? (
                      <p className="text-xs text-[#8b2626] text-center py-4">{loadError}</p>
                    ) : (
                      <div dir="rtl" className="font-quran text-xl leading-[2.2] text-[#30332b] text-justify">
                        {ayahs.map((ayah) => (
                          <React.Fragment key={`${ayah.surahNumber}-${ayah.numberInSurah}`}>
                            {ayah.text}{' '}
                            <span className="inline-block text-xs text-[#7a6544] font-sans font-bold tabular-nums px-0.5">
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
        <div className="px-4 sm:px-5 py-3 bg-[#f6ede0] border-t border-[#ddcbae] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#5c5b4f] tabular-nums">
            {t('tools.progressLabel', { curr: currentCount, max: targetCount })}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (mode === 'record') {
                  handleConfirmRecordDone();
                } else {
                  onCompleteStep(mode);
                  if (onChangeMode) {
                    const nextMode: PortionToolMode =
                      mode === 'listen' ? 'tafsir' : 'record';
                    stopListenAudio();
                    stopTafsirAudio();
                    onChangeMode(nextMode);
                  } else {
                    onClose();
                  }
                }
              }}
              className="h-9 px-4 rounded-lg bg-[#5b6b54] hover:bg-[#4a5844] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>
                {onChangeMode
                  ? mode === 'listen'
                    ? flowCopy.nextToTafsir
                    : mode === 'tafsir'
                      ? flowCopy.nextToRecord
                      : flowCopy.finishFlow
                  : mode === 'listen'
                    ? t('tools.markListened')
                    : mode === 'tafsir'
                      ? t('tools.markTafsir')
                      : t('tools.markRecorded')}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg bg-[#fffdf8] border border-[#cbb291] text-[#43453b] hover:bg-[#e5e2d6] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
