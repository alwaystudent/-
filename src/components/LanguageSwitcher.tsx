import React, { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES, useI18n, type LanguageCode } from '../i18n';

interface LanguageSwitcherProps {
  variant?: 'header' | 'inline';
}

export function LanguageSwitcher({ variant = 'header' }: LanguageSwitcherProps) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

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

  const handleSelect = (code: LanguageCode) => {
    setLang(code);
    setOpen(false);
  };

  if (variant === 'inline') {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {SUPPORTED_LANGUAGES.map((item) => {
          const active = item.code === lang;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => handleSelect(item.code)}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4f5e48] border-[#3f4d39] text-[#faf8f1]'
                  : 'bg-[#fffdf8] border-[#c8c2b0] text-[#1f241c] hover:bg-[#edeae0]'
              }`}
            >
              <span>{item.nativeName}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t('lang.switchAria')}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={t('lang.choose')}
        className={`w-10 h-10 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
          open || lang !== 'ar'
            ? 'bg-[#efeade] border-[#9a7d52] text-[#2c3828]'
            : 'bg-[#edeae0] border-[#c8c2b0] text-[#2c3828] hover:bg-[#e1dcd0]'
        }`}
      >
        <Globe className="w-[18px] h-[18px] shrink-0 text-[#4f5e48]" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('lang.choose')}
          className="absolute end-0 top-full mt-2 z-50 w-60 max-w-[calc(100vw-24px)] bg-[#fffdf8] app-frame-subtle rounded-xl p-2 space-y-1 shadow-xl"
        >
          <div className="px-2.5 py-1.5 border-b border-[#e5e2d6] mb-1 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[#7a6544] shrink-0" />
            <span className="text-xs font-bold text-[#30332b]">{t('lang.choose')}</span>
          </div>

          {SUPPORTED_LANGUAGES.map((item) => {
            const active = item.code === lang;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => handleSelect(item.code)}
                className={`w-full min-h-[42px] px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-start transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e8eee3] text-[#283324] font-bold border border-[#b9cbb1]'
                    : 'text-[#1f241c] hover:bg-[#f2efe5] font-semibold border border-transparent'
                }`}
              >
                <div className="min-w-0 flex flex-col">
                  <span className="text-sm leading-tight truncate">{item.nativeName}</span>
                  <span className="text-[11px] text-[#5c5b4f] font-medium truncate">
                    {lang === 'ar' ? item.arabicName : item.englishName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#ebe7dc] text-[#555a4e]">
                    {item.shortCode}
                  </span>
                  {active && <Check className="w-4 h-4 text-[#4f5e48]" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
