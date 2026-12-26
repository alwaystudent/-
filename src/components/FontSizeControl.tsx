import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

const STORAGE_KEY = 'quran_app_font_scale_v1';

const SCALE_PRESETS = [
  { value: 88, label: 'صغير' },
  { value: 100, label: 'عادي' },
  { value: 112, label: 'كبير' },
  { value: 124, label: 'أكبر' },
];

function readInitialScale(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 80 && n <= 135) {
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

  const stepDown = () => setScale((s) => Math.max(84, s - 6));
  const stepUp = () => setScale((s) => Math.min(130, s + 6));

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="التحكم في حجم الخط"
        aria-expanded={open}
        title="حجم الخط"
        className={`h-8 px-2 rounded-lg border inline-flex items-center justify-center gap-0.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
          open || scale !== 100
            ? 'bg-[#f0ede2] border-[#a88c62] text-[#5b6b54]'
            : 'bg-[#ece8de] border-[#d2cdbd] text-[#5b6b54] hover:bg-[#dcd9cc]'
        }`}
      >
        <span className="text-[12px] leading-none font-bold">ع</span>
        <span className="text-[9px] leading-none opacity-80">±</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="ضبط حجم الخط"
          className="absolute left-0 top-full mt-2 z-40 w-52 bg-[#fffdf8] app-frame-subtle rounded-xl p-2.5 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#5b6b54]">حجم الخط</span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={stepDown}
                aria-label="تصغير الخط"
                disabled={scale <= 84}
                className="w-6 h-6 rounded-md bg-[#ece8de] hover:bg-[#e2d1b8] text-[#5b6b54] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="min-w-[34px] text-center text-[11px] font-bold text-[#5f4e35] tabular-nums">
                {scale}%
              </span>
              <button
                type="button"
                onClick={stepUp}
                aria-label="تكبير الخط"
                disabled={scale >= 130}
                className="w-6 h-6 rounded-md bg-[#ece8de] hover:bg-[#e2d1b8] text-[#5b6b54] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {SCALE_PRESETS.map((p) => {
              const active = Math.abs(scale - p.value) <= 3;
              return (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setScale(p.value)}
                  className={`h-7 rounded-md text-[10px] font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#5b6b54] text-[#ece1c8]'
                      : 'bg-[#eeebe2] text-[#4a372a] hover:bg-[#dcd9cc]'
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
