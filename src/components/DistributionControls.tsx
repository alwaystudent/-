import React from 'react';
import { DistributionMode, PlanScopeConfig } from '../data/quranIndex';
import { LINES_PER_MUSHAF_PAGE } from '../data/quranAyahMetrics';
import { useI18n, type TranslationKey } from '../i18n';

interface DistributionSummary {
  totalPages: number;
  totalAyahs: number;
  totalLines: number;
  totalTopics: number;
  estimatedDays: number;
}

interface DistributionControlsProps {
  draft: PlanScopeConfig;
  preview: DistributionSummary;
  onChange: (updater: (prev: PlanScopeConfig) => PlanScopeConfig) => void;
  compact?: boolean;
}

const DIST_TABS: { id: DistributionMode; labelKey: TranslationKey }[] = [
  { id: 'pagesPerDay', labelKey: 'scope.distPages' },
  { id: 'linesPerDay', labelKey: 'scope.distLines' },
  { id: 'ayahsPerDay', labelKey: 'scope.distAyahs' },
  { id: 'topics', labelKey: 'scope.distTopics' },
  { id: 'totalDays', labelKey: 'scope.distDays' },
];

function selectAllOnFocus(e: React.FocusEvent<HTMLInputElement>) {
  const el = e.currentTarget;
  el.select();
  window.setTimeout(() => {
    if (document.activeElement === el) el.select();
  }, 0);
}

export function DistributionControls({
  draft,
  preview,
  onChange,
  compact = false,
}: DistributionControlsProps) {
  const { t } = useI18n();
  const mode = draft.distributionMode;
  const inputH = compact ? 'h-9' : 'h-10';
  const inputBg = compact ? 'bg-[#f8f6f0]' : 'bg-[#fffdf8]';

  const linesValue = draft.linesPerDay ?? 15;
  const ayahsValue = draft.ayahsPerDay ?? 10;
  const topicsValue = draft.topicsPerDay ?? 1;

  const secondaryMetric = (() => {
    if (mode === 'topics') {
      return t('scope.topicsCount', { n: preview.totalTopics });
    }
    if (mode === 'linesPerDay') {
      return t('scope.linesCount', { n: preview.totalLines });
    }
    return t('scope.ayahsCount', { n: preview.totalAyahs });
  })();

  const hintText = (() => {
    if (mode === 'linesPerDay') {
      const approxPages = (linesValue / LINES_PER_MUSHAF_PAGE).toFixed(linesValue % 15 === 0 ? 0 : 1);
      return t('scope.linesHint', { pages: approxPages });
    }
    if (mode === 'topics') {
      return t('scope.topicsHint');
    }
    if (mode === 'ayahsPerDay' || mode === 'pagesPerDay' || mode === 'totalDays') {
      return t('scope.ayahsHint');
    }
    return '';
  })();

  return (
    <div className="space-y-3">
      {/* 5-Way Portion Split Mode Selector */}
      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-[#3f4238] block">{t('scope.distMode')}</span>
        <div
          className="grid grid-cols-3 sm:grid-cols-5 p-1 bg-[#e5e2d6] rounded-lg gap-1"
          role="radiogroup"
          aria-label={t('scope.distMode')}
        >
          {DIST_TABS.map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    distributionMode: tab.id,
                    linesPerDay: prev.linesPerDay ?? 15,
                    ayahsPerDay: prev.ayahsPerDay ?? 10,
                    topicsPerDay: prev.topicsPerDay ?? 1,
                  }))
                }
                className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer truncate ${
                  active
                    ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs font-bold'
                    : 'text-[#555449] hover:text-[#30332b]'
                }`}
              >
                {t(tab.labelKey)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode-specific numeric input + live summary */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-5">
          {mode === 'pagesPerDay' && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#3f4238]">{t('scope.dailyAmount')}</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={30}
                value={draft.pagesPerDay}
                onFocus={selectAllOnFocus}
                onClick={(e) => e.currentTarget.select()}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    pagesPerDay: Math.max(1, Math.min(30, Number(e.target.value) || 1)),
                  }))
                }
                className={`w-full ${inputH} rounded-lg border border-[#c5c0ae] ${inputBg} px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15`}
              />
            </label>
          )}

          {mode === 'linesPerDay' && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#3f4238]">{t('scope.linesPerDayInput')}</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={225}
                value={linesValue}
                onFocus={selectAllOnFocus}
                onClick={(e) => e.currentTarget.select()}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    linesPerDay: Math.max(1, Math.min(225, Number(e.target.value) || 1)),
                  }))
                }
                className={`w-full ${inputH} rounded-lg border border-[#c5c0ae] ${inputBg} px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15`}
              />
            </label>
          )}

          {mode === 'ayahsPerDay' && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#3f4238]">{t('scope.ayahsPerDayInput')}</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                value={ayahsValue}
                onFocus={selectAllOnFocus}
                onClick={(e) => e.currentTarget.select()}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    ayahsPerDay: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                  }))
                }
                className={`w-full ${inputH} rounded-lg border border-[#c5c0ae] ${inputBg} px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15`}
              />
            </label>
          )}

          {mode === 'topics' && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#3f4238]">{t('scope.topicsPerDayInput')}</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={10}
                value={topicsValue}
                onFocus={selectAllOnFocus}
                onClick={(e) => e.currentTarget.select()}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    topicsPerDay: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                  }))
                }
                className={`w-full ${inputH} rounded-lg border border-[#c5c0ae] ${inputBg} px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15`}
              />
            </label>
          )}

          {mode === 'totalDays' && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#3f4238]">{t('scope.allDaysInput')}</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={365}
                value={draft.targetDays}
                onFocus={selectAllOnFocus}
                onClick={(e) => e.currentTarget.select()}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    targetDays: Math.max(1, Math.min(365, Number(e.target.value) || 1)),
                  }))
                }
                className={`w-full ${inputH} rounded-lg border border-[#c5c0ae] ${inputBg} px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15`}
              />
            </label>
          )}
        </div>

        <div
          className={`sm:col-span-7 ${inputH} rounded-lg bg-[#f1efe8] border border-[#d2cdbd] px-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs tabular-nums`}
        >
          <span className="text-[#505246]">
            {t('common.pagesCount', { n: preview.totalPages })}
          </span>
          <span className="text-[#b5b0a0]" aria-hidden="true">·</span>
          <span className="text-[#505246]">{secondaryMetric}</span>
          <span className="text-[#b5b0a0]" aria-hidden="true">·</span>
          <span className="font-bold text-[#5b6b54]">
            {t('common.daysCount', { n: preview.estimatedDays })}
          </span>
        </div>
      </div>

      {hintText && (
        <p className="text-[11px] text-[#5f5d50] leading-relaxed">{hintText}</p>
      )}
    </div>
  );
}
