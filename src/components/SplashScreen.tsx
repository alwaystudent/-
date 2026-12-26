import React, { useEffect, useState } from 'react';
import { APP_INFO } from '../config/appInfo';

interface SplashScreenProps {
  onFinish?: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const start = performance.now();
    const durationMs = 1400;
    let rafId = 0;
    let hideTimer: number | null = null;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / durationMs);
      // Smooth ease-out curve for a refined feel
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setFading(true);
        hideTimer = window.setTimeout(() => {
          setVisible(false);
          onFinish?.();
        }, 380);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
    };
  }, [onFinish]);

  const handleSkip = () => {
    if (fading) return;
    setProgress(100);
    setFading(true);
    window.setTimeout(() => {
      setVisible(false);
      onFinish?.();
    }, 260);
  };

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="جارٍ تحميل التطبيق"
      onClick={handleSkip}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 bg-gradient-to-b from-[#6e7e67] via-[#596853] to-[#434f3f] text-[#faf8f1] select-none transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle outer Islamic corner accents */}
      <div className="pointer-events-none absolute inset-4 sm:inset-7 rounded-2xl border border-[#dccaa5]/20">
        <span className="absolute -top-px -right-px w-6 h-6 border-t-2 border-r-2 border-[#dccaa5]/65 rounded-tr-xl" />
        <span className="absolute -top-px -left-px w-6 h-6 border-t-2 border-l-2 border-[#dccaa5]/65 rounded-tl-xl" />
        <span className="absolute -bottom-px -right-px w-6 h-6 border-b-2 border-r-2 border-[#dccaa5]/65 rounded-br-xl" />
        <span className="absolute -bottom-px -left-px w-6 h-6 border-b-2 border-l-2 border-[#dccaa5]/65 rounded-bl-xl" />
      </div>

      {/* Centered Emblem + Name + Progress Bar */}
      <div className="flex flex-col items-center text-center max-w-sm w-full space-y-5">
        <div className="relative">
          <div className="absolute -inset-3 rounded-[2rem] bg-[#dccaa5]/15 blur-xl" />
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-[1.75rem] p-1 bg-gradient-to-br from-[#e6d7b6] via-[#a88c62] to-[#625036] shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
            <img
              src="/logo.png"
              alt={APP_INFO.name}
              className="w-full h-full rounded-[1.5rem] object-cover"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold text-[#faf8f1] tracking-tight leading-snug">
            {APP_INFO.name}
          </h1>
          <p className="text-xs sm:text-sm text-[#d8d5c9]/85">
            رفيقك اليومي لحفظ ومراجعة وإتقان كتاب الله
          </p>
        </div>

        {/* Smooth Gold Progress Bar */}
        <div className="w-56 sm:w-64 space-y-2 pt-1">
          <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden border border-[#dccaa5]/25">
            <div
              className="h-full rounded-full bg-gradient-to-l from-[#e6d7b6] via-[#dccaa5] to-[#a88c62] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] font-semibold text-[#dccaa5] tabular-nums">
            {progress}%
          </p>
        </div>
      </div>
    </div>
  );
}
