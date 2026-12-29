import React, { useMemo, useState } from 'react';
import { BookOpen, Check, RotateCcw } from 'lucide-react';
import {
  ALL_JUZ,
  ALL_SURAHS,
  PlanScopeConfig,
  ScopeMode,
  getSurahByNumber,
  resolveScopeSummary,
} from '../data/quranIndex';
import { DEFAULT_SCOPE } from '../hooks/usePlanState';
import {
  translateJuzLabel,
  translateQuranRefText,
  translateSurahName,
  useI18n,
  type TranslationKey,
} from '../i18n';

interface ScopeBuilderSectionProps {
  currentScope: PlanScopeConfig;
  onApplyScope: (scope: PlanScopeConfig, resetProgress: boolean) => void;
  onNotify: (msg: string) => void;
}

const MODE_TABS: { id: Exclude<ScopeMode, 'default'>; labelKey: TranslationKey }[] = [
  { id: 'surahs', labelKey: 'scope.modeSurahs' },
  { id: 'juz', labelKey: 'scope.modeJuz' },
  { id: 'pages', labelKey: 'scope.modePages' },
  { id: 'ayahs', labelKey: 'scope.modeAyahs' },
];

export function ScopeBuilderSection({
  currentScope,
  onApplyScope,
  onNotify,
}: ScopeBuilderSectionProps) {
  const { t, lang } = useI18n();
  const [draft, setDraft] = useState<PlanScopeConfig>(() => ({
    ...currentScope,
    mode: currentScope.mode === 'default' ? 'surahs' : currentScope.mode,
  }));
  const [resetOnApply, setResetOnApply] = useState(false);

  const fromSurahMeta = useMemo(() => getSurahByNumber(draft.fromSurah), [draft.fromSurah]);
  const toSurahMeta = useMemo(() => getSurahByNumber(draft.toSurah), [draft.toSurah]);

  const previewSummary = useMemo(() => resolveScopeSummary(draft), [draft]);
  const activeSummary = useMemo(() => resolveScopeSummary(currentScope), [currentScope]);

  const handleModeChange = (mode: Exclude<ScopeMode, 'default'>) => {
    setDraft((prev) => ({ ...prev, mode }));
  };

  const handleApply = () => {
    onApplyScope(draft, resetOnApply);
    onNotify(
      t('scope.appliedNotice', {
        label: translateQuranRefText(lang, previewSummary.label),
        pages: previewSummary.totalPages,
        days: previewSummary.estimatedDays,
      })
    );
  };

  const handleRestoreDefault = () => {
    const def = { ...DEFAULT_SCOPE };
    setDraft({ ...def, mode: 'surahs' });
    onApplyScope(def, false);
    onNotify(t('scope.restoredNotice'));
  };

  return (
    <section className="bg-[#fffdf8] app-frame rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#e5e2d6]">
        <div>
          <h2 className="text-base font-bold text-[#30332b] inline-flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#5b6b54]" />
            <span>{t('scope.heading')}</span>
          </h2>
          <p className="text-xs text-[#5c5b4f] mt-0.5 tabular-nums">
            {t('scope.currentLabel')}{' '}
            <strong className="text-[#5b6b54]">
              {translateQuranRefText(lang, activeSummary.label)}
            </strong>{' '}
            · {t('common.pagesCount', { n: activeSummary.totalPages })} ·{' '}
            {t('common.daysCount', { n: activeSummary.estimatedDays })}
          </p>
        </div>

        {currentScope.mode !== 'default' && (
          <button
            type="button"
            onClick={handleRestoreDefault}
            className="text-xs font-medium text-[#5c5b4f] hover:text-[#5b6b54] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t('scope.restoreDefault')}</span>
          </button>
        )}
      </div>

      {/* Mode Switcher */}
      <div
        className="inline-flex flex-wrap items-center p-1 bg-[#dcd9cc] rounded-lg gap-1"
        role="tablist"
        aria-label={t('scope.modeAria')}
      >
        {MODE_TABS.map((tab) => {
          const active = draft.mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleModeChange(tab.id)}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#fffdf8] text-[#5b6b54] shadow-sm'
                  : 'text-[#5a5a4e] hover:text-[#30332b]'
              }`}
            >
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>

      {/* Mode-Specific Controls */}
      {draft.mode === 'surahs' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238]">{t('scope.fromSurah')}</span>
            <select
              value={draft.fromSurah}
              onChange={(e) => {
                const num = Number(e.target.value);
                setDraft((prev) => ({
                  ...prev,
                  fromSurah: num,
                  toSurah: Math.max(num, prev.toSurah),
                }));
              }}
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            >
              {ALL_SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {translateSurahName(lang, s.number, s.name)} ({t('common.pageShort', { range: s.startPage })})
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238]">{t('scope.toSurah')}</span>
            <select
              value={draft.toSurah}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, toSurah: Number(e.target.value) }))
              }
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            >
              {ALL_SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {translateSurahName(lang, s.number, s.name)} ({translateQuranRefText(lang, `${s.ayahs} آية`)})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {draft.mode === 'juz' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238]">{t('scope.fromJuz')}</span>
            <select
              value={draft.fromJuz}
              onChange={(e) => {
                const num = Number(e.target.value);
                setDraft((prev) => ({
                  ...prev,
                  fromJuz: num,
                  toJuz: Math.max(num, prev.toJuz),
                }));
              }}
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            >
              {ALL_JUZ.map((j) => (
                <option key={j.number} value={j.number}>
                  {translateJuzLabel(lang, j.number)} ({t('common.pageShort', { range: `${j.startPage}–${j.endPage}` })})
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238]">{t('scope.toJuz')}</span>
            <select
              value={draft.toJuz}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, toJuz: Number(e.target.value) }))
              }
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            >
              {ALL_JUZ.map((j) => (
                <option key={j.number} value={j.number}>
                  {translateJuzLabel(lang, j.number)} ({t('common.pageShort', { range: `${j.startPage}–${j.endPage}` })})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {draft.mode === 'pages' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238]">{t('scope.fromPageRange')}</span>
            <input
              type="number"
              min={1}
              max={604}
              value={draft.fromPage}
              onChange={(e) => {
                const v = Math.max(1, Math.min(604, Number(e.target.value) || 1));
                setDraft((prev) => ({ ...prev, fromPage: v }));
              }}
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238]">{t('scope.toPageRange')}</span>
            <input
              type="number"
              min={1}
              max={604}
              value={draft.toPage}
              onChange={(e) => {
                const v = Math.max(1, Math.min(604, Number(e.target.value) || 1));
                setDraft((prev) => ({ ...prev, toPage: v }));
              }}
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            />
          </label>
        </div>
      )}

      {draft.mode === 'ayahs' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238]">{t('scope.fromSurah')}</span>
            <select
              value={draft.fromSurah}
              onChange={(e) => {
                const num = Number(e.target.value);
                setDraft((prev) => {
                  const nextToSurah = prev.toSurah < num ? num : prev.toSurah;
                  const nextToMeta = getSurahByNumber(nextToSurah);
                  return {
                    ...prev,
                    fromSurah: num,
                    fromAyah: 1,
                    toSurah: nextToSurah,
                    toAyah:
                      nextToSurah === prev.toSurah
                        ? Math.min(prev.toAyah, nextToMeta.ayahs)
                        : nextToMeta.ayahs,
                  };
                });
              }}
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            >
              {ALL_SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {translateSurahName(lang, s.number, s.name)}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238] tabular-nums">
              {t('scope.fromAyahRange', { max: fromSurahMeta.ayahs })}
            </span>
            <select
              value={Math.min(draft.fromAyah, fromSurahMeta.ayahs)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setDraft((prev) => ({
                  ...prev,
                  fromAyah: val,
                  toAyah:
                    prev.fromSurah === prev.toSurah && prev.toAyah < val
                      ? val
                      : prev.toAyah,
                }));
              }}
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            >
              {Array.from({ length: fromSurahMeta.ayahs }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {t('scope.ayahNum', { n })}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238]">{t('scope.toSurah')}</span>
            <select
              value={draft.toSurah}
              onChange={(e) => {
                const num = Number(e.target.value);
                const meta = getSurahByNumber(num);
                setDraft((prev) => ({
                  ...prev,
                  toSurah: num,
                  toAyah: meta.ayahs,
                }));
              }}
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            >
              {ALL_SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {translateSurahName(lang, s.number, s.name)}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238] tabular-nums">
              {t('scope.toAyahRange', { max: toSurahMeta.ayahs })}
            </span>
            <select
              value={Math.min(draft.toAyah, toSurahMeta.ayahs)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setDraft((prev) => ({
                  ...prev,
                  toAyah: val,
                  fromAyah:
                    prev.fromSurah === prev.toSurah && prev.fromAyah > val
                      ? val
                      : prev.fromAyah,
                }));
              }}
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            >
              {Array.from({ length: toSurahMeta.ayahs }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {t('scope.ayahNum', { n })}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Distribution Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 border-t border-[#e5e2d6] items-end">
        <div className="md:col-span-5 space-y-1.5">
          <span className="text-xs font-semibold text-[#3f4238]">{t('scope.distMode')}</span>
          <div className="inline-flex w-full p-1 bg-[#f0e4d4] rounded-lg">
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({ ...prev, distributionMode: 'pagesPerDay' }))
              }
              className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                draft.distributionMode === 'pagesPerDay'
                  ? 'bg-[#fffdf8] text-[#5b6b54] shadow-sm'
                  : 'text-[#5a5a4e]'
              }`}
            >
              {t('scope.pagesPerDay')}
            </button>
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({ ...prev, distributionMode: 'totalDays' }))
              }
              className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                draft.distributionMode === 'totalDays'
                  ? 'bg-[#fffdf8] text-[#5b6b54] shadow-sm'
                  : 'text-[#5a5a4e]'
              }`}
            >
              {t('scope.totalDays')}
            </button>
          </div>
        </div>

        <div className="md:col-span-3">
          {draft.distributionMode === 'pagesPerDay' ? (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#3f4238]">{t('scope.dailyAmount')}</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={30}
                value={draft.pagesPerDay}
                onFocus={(e) => {
                  const el = e.currentTarget;
                  el.select();
                  window.setTimeout(() => {
                    if (document.activeElement === el) el.select();
                  }, 0);
                }}
                onClick={(e) => e.currentTarget.select()}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    pagesPerDay: Math.max(1, Math.min(30, Number(e.target.value) || 1)),
                  }))
                }
                className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15"
              />
            </label>
          ) : (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#3f4238]">{t('scope.allDaysInput')}</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={365}
                value={draft.targetDays}
                onFocus={(e) => {
                  const el = e.currentTarget;
                  el.select();
                  window.setTimeout(() => {
                    if (document.activeElement === el) el.select();
                  }, 0);
                }}
                onClick={(e) => e.currentTarget.select()}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    targetDays: Math.max(1, Math.min(365, Number(e.target.value) || 1)),
                  }))
                }
                className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15"
              />
            </label>
          )}
        </div>

        <div className="md:col-span-4 bg-[#ebe7dd] rounded-lg px-4 py-2.5 flex items-center justify-between text-xs tabular-nums">
          <div>
            <span className="text-[#5c5b4f]">{t('scope.preview')} </span>
            <strong className="text-[#30332b]">{t('common.pagesCount', { n: previewSummary.totalPages })}</strong>
          </div>
          <span className="text-[#bfb9a4]" aria-hidden="true">·</span>
          <div>
            <strong className="text-[#5b6b54]">{t('common.daysCount', { n: previewSummary.estimatedDays })}</strong>
          </div>
        </div>
      </div>

      {/* Apply Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <label className="inline-flex items-center gap-2 text-xs text-[#554134] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={resetOnApply}
            onChange={(e) => setResetOnApply(e.target.checked)}
            className="w-4 h-4 rounded border-[#c6b093] accent-[#5b6b54]"
          />
          <span>{t('scope.resetOnApply')}</span>
        </label>

        <button
          type="button"
          onClick={handleApply}
          className="h-10 px-5 rounded-lg bg-[#5b6b54] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#4a5844] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{t('scope.applyBtn')}</span>
        </button>
      </div>
    </section>
  );
}
