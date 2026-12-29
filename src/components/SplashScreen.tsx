import React, { useEffect, useState } from 'react';
import { APP_INFO } from '../config/appInfo';

interface SplashScreenProps {
  onFinish?: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [fading, setFading] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, 850);

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
      onFinish?.();
    }, 1150);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [onFinish]);

  const handleSkip = () => {
    if (fading) return;
    setFading(true);
    window.setTimeout(() => {
      setVisible(false);
      onFinish?.();
    }, 220);
  };

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="جارٍ تحميل التطبيق"
      onClick={handleSkip}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 bg-gradient-to-b from-[#6e7e67] via-[#596853] to-[#434f3f] text-[#faf8f1] select-none transition-opacity duration-250 ${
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

      {/* Centered Emblem + Name + Lightweight GPU Progress Bar */}
      <div className="flex flex-col items-center text-center max-w-sm w-full space-y-5">
        <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-[1.75rem] p-1 bg-gradient-to-br from-[#e6d7b6] via-[#a88c62] to-[#625036] shadow-[0_12px_30px_rgba(0,0,0,0.38)]">
          <img
            src="/logo.png"
            alt={APP_INFO.name}
            className="w-full h-full rounded-[1.5rem] object-cover"
          />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold text-[#faf8f1] tracking-tight leading-snug">
            {APP_INFO.name}
          </h1>
          <p className="text-xs sm:text-sm text-[#d8d5c9]/85">
            رفيقك اليومي لحفظ ومراجعة وإتقان كتاب الله
          </p>
        </div>

        <div className="w-56 sm:w-64 pt-1">
          <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden border border-[#dccaa5]/25">
            <div className="h-full w-full rounded-full bg-gradient-to-l from-[#e6d7b6] via-[#dccaa5] to-[#a88c62] animate-splash-progress" />
          </div>
        </div>
      </div>
    </div>
  );
}
