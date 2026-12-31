import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Check, ExternalLink, Headphones, X } from 'lucide-react';
import {
  RIWAYAT_LIST,
  getRiwayahDef,
  type RiwayahId,
} from '../data/riwayat';
import { useI18n } from '../i18n';

interface RiwayahInfoModalProps {
  open: boolean;
  activeRiwayah: RiwayahId;
  onSelectRiwayah: (id: RiwayahId) => void;
  onClose: () => void;
}

export function RiwayahInfoModal({
  open,
  activeRiwayah,
  onSelectRiwayah,
  onClose,
}: RiwayahInfoModalProps) {
  const { t, lang, dir } = useI18n();
  const isArabicUI = lang === 'ar' || lang === 'ur';
  const def = getRiwayahDef(activeRiwayah);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const hasAyahAudio = def.reciters.some((r) => r.mode === 'ayah');

  return createPortal(
    <div
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={t('riwayah.modalTitle')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#1f241c]/65 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#fffdf8] app-frame-gold shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 px-4 sm:px-5 py-4 bg-gradient-to-l from-[#f3efe3] to-[#faf7ee] border-b border-[#dfd9c8] flex items-start justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 text-[#2c3828]">
              <BookOpen className="w-5 h-5 text-[#5b6b54] shrink-0" />
              <h2 className="text-base sm:text-lg font-bold">{t('riwayah.modalTitle')}</h2>
            </div>
            <p className="text-xs text-[#55574a] leading-relaxed">
              {t('riwayah.modalSub')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center bg-[#edeae0] border border-[#c8c2b0] text-[#2c3828] hover:bg-[#e1dcd0] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {/* Active Riwayah Details Card */}
          <div className="rounded-xl bg-[#faf7ee] border border-[#dfd7c1] p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className="text-base font-bold text-[#2c3828]">
                  {isArabicUI ? def.nameAr : def.nameEn}
                </h3>
                <p className="text-xs font-semibold text-[#6b5d44]">
                  {isArabicUI ? def.imamAr : def.imamEn} · {isArabicUI ? def.tareeqAr : def.tareeqEn}
                </p>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#e6efe2] text-[#2c4a26] border border-[#bed2b6]">
                {def.kfgqpcEdition}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-[#fffdf8] border border-[#e3dcc8] px-2.5 py-2">
                <p className="text-[11px] text-[#6d6f62]">{t('riwayah.ayahsLabel')}</p>
                <p className="text-sm font-bold text-[#2c3828] tabular-nums">{def.ayahCount}</p>
              </div>
              <div className="rounded-lg bg-[#fffdf8] border border-[#e3dcc8] px-2.5 py-2">
                <p className="text-[11px] text-[#6d6f62]">{t('riwayah.pagesLabel')}</p>
                <p className="text-sm font-bold text-[#2c3828] tabular-nums">{def.pageCount}</p>
              </div>
              <div className="rounded-lg bg-[#fffdf8] border border-[#e3dcc8] px-2.5 py-2">
                <p className="text-[11px] text-[#6d6f62]">{t('riwayah.audioTypeLabel')}</p>
                <p className="text-xs font-bold text-[#2c3828]">
                  {hasAyahAudio ? t('riwayah.audioAyahMode') : t('riwayah.audioSurahMode')}
                </p>
              </div>
              <div className="rounded-lg bg-[#fffdf8] border border-[#e3dcc8] px-2.5 py-2">
                <p className="text-[11px] text-[#6d6f62]">{t('riwayah.recitersCountLabel')}</p>
                <p className="text-sm font-bold text-[#2c3828] tabular-nums">{def.reciters.length}</p>
              </div>
            </div>

            <p className="text-xs text-[#4f5246]">
              <span className="font-bold text-[#2c3828]">{t('riwayah.regionsLabel')}: </span>
              {isArabicUI ? def.regionAr : def.regionEn}
            </p>

            {/* Key Usul & Characteristics */}
            <div className="space-y-1.5 pt-2 border-t border-[#e5decb]">
              <h4 className="text-xs font-bold text-[#2c3828]">{t('riwayah.featuresTitle')}</h4>
              <ul className="space-y-1 text-xs text-[#42463a] list-disc ps-5 leading-relaxed">
                {(isArabicUI ? def.keyFeaturesAr : def.keyFeaturesEn).map((feat, i) => (
                  <li key={i}>{feat}</li>
                ))}
              </ul>
            </div>

            {/* Matching Reciters Summary */}
            <div className="flex items-start gap-2 rounded-lg bg-[#f1f5ee] border border-[#cad7c3] px-3 py-2 text-xs text-[#2d4228]">
              <Headphones className="w-4 h-4 shrink-0 mt-0.5 text-[#4d6b45]" />
              <div className="space-y-0.5">
                <p className="font-bold">{t('riwayah.recitersTitle')}</p>
                <p>
                  {def.reciters
                    .map((r) => (isArabicUI ? r.nameAr : r.nameEn))
                    .join(' · ')}
                </p>
              </div>
            </div>

            {/* Official Source Link */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-[#5d5f52]">{t('riwayah.sourceNote')}</span>
              <a
                href={def.officialPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-bold text-[#495e42] hover:underline"
              >
                <span>{t('riwayah.officialPortal')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* All 8 Approved KFGQPC Riwayat Quick Switcher */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-[#2c3828]">{t('riwayah.switchTitle')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {RIWAYAT_LIST.map((item) => {
                const selected = item.id === activeRiwayah;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectRiwayah(item.id);
                      onClose();
                    }}
                    className={`rounded-xl border p-3 text-start transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      selected
                        ? 'bg-[#eef3ea] border-[#5b6b54] text-[#1f2e1c]'
                        : 'bg-[#fffdf8] border-[#ddd7c5] hover:bg-[#f6f1e4] text-[#2c3828]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-bold truncate">
                        {isArabicUI ? item.nameAr : item.nameEn}
                      </p>
                      <p className="text-[11px] text-[#66685b] truncate tabular-nums">
                        {item.ayahCount} · {item.pageCount}p · {item.reciters.length}{' '}
                        {t('riwayah.reciterUnit')}
                      </p>
                    </div>
                    {selected && (
                      <span className="w-6 h-6 rounded-full bg-[#5b6b54] text-white inline-flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
