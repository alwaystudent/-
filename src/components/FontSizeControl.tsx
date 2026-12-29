import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

const STORAGE_KEY = 'quran_app_font_scale_v1';

const SCALE_PRESETS = [
  { value: 100, label: 'عادي' },
  { value: 118, label: 'كبير' },
  { value: 134, label: 'أكبر' },
  { value: 150, label: 'ضخم' },
];

function readInitialScale(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 88 && n <= 160) {
        return Math.round(n);
      }
    }
  } catch {
    // ignore storage errors
  }
  return 100;
}

export function FontSizeControl() {
  const [scale, setScale] = useState<number>(readInitialScale);
  const [open, setOpen] = useState<boolean>(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.documentElement.style.fontSize = `${scale}%`;
    try {
      window.localStorage.setItem(STORAGE_KEY, String(scale));
    } catch {
      // ignore
    }
  }, [scale]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const stepDown = () => setScale((s) => Math.max(90, s - 8));
  const stepUp = () => setScale((s) => Math.min(154, s + 8));

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="التحكم في حجم الخط"
        aria-expanded={open}
        title="حجم الخط"
        className={`h-10 px-2.5 sm:px-3 rounded-lg border inline-flex items-center justify-center gap-1 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
          open || scale !== 100
            ? 'bg-[#efeade] border-[#9a7d52] text-[#2c3828]'
            : 'bg-[#edeae0] border-[#c8c2b0] text-[#2c3828] hover:bg-[#e1dcd0]'
        }`}
      >
        <span className="text-base leading-none font-bold">ع</span>
        <span className="hidden sm:inline text-xs font-bold">الخط</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="ضبط حجم الخط"
          className="absolute left-0 top-full mt-2 z-40 w-64 bg-[#fffdf8] app-frame-subtle rounded-xl p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#1f241c]">حجم الخط</span>
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={stepDown}
                aria-label="تصغير الخط"
                disabled={scale <= 90}
                className="w-9 h-9 rounded-lg bg-[#ece8de] hover:bg-[#ded7c7] text-[#1f241c] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="min-w-[44px] text-center text-sm font-bold text-[#4a3c28] tabular-nums">
                {scale}%
              </span>
              <button
                type="button"
                onClick={stepUp}
                aria-label="تكبير الخط"
                disabled={scale >= 154}
                className="w-9 h-9 rounded-lg bg-[#ece8de] hover:bg-[#ded7c7] text-[#1f241c] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {SCALE_PRESETS.map((p) => {
              const active = Math.abs(scale - p.value) <= 4;
              return (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setScale(p.value)}
                  className={`h-10 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#4f5e48] text-[#faf8f1]'
                      : 'bg-[#eeebe2] text-[#2c3328] hover:bg-[#e1dcd0]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
