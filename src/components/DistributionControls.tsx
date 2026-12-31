import React from 'react';
import { DistributionMode, PlanScopeConfig } from '../data/quranIndex';
import { useI18n, type TranslationKey } from '../i18n';

interface DistributionSummary {
  totalPages: number;
  totalAyahs: number;
  estimatedDays: number;
}

interface DistributionControlsProps {
  draft: PlanScopeConfig;
  preview: DistributionSummary;
  onChange: (updater: (prev: PlanScopeConfig) => PlanScopeConfig) => void;
  compact?: boolean;
}

const DIST_TABS: { id: DistributionMode; labelKey: TranslationKey }[] = [
  { id: 'pagesPerDay', labelKey: 'scope.pagesPerDay' },
  { id: 'totalDays', labelKey: 'scope.totalDaysShort' },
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

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-[#3f4238] block">{t('scope.distMode')}</span>
        <div
          className="grid grid-cols-2 p-1 bg-[#e5e2d6] rounded-lg gap-1 max-w-md"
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
                  }))
                }
                className={`py-1.5 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer truncate ${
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

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-5">
          {mode === 'totalDays' ? (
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
          ) : (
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
        </div>

        <div
          className={`sm:col-span-7 ${inputH} rounded-lg bg-[#f1efe8] border border-[#d2cdbd] px-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs tabular-nums`}
        >
          <span className="text-[#505246]">
            {t('common.pagesCount', { n: preview.totalPages })}
          </span>
          <span className="text-[#b5b0a0]" aria-hidden="true">·</span>
          <span className="text-[#505246]">
            {t('scope.ayahsCount', { n: preview.totalAyahs })}
          </span>
          <span className="text-[#b5b0a0]" aria-hidden="true">·</span>
          <span className="font-bold text-[#5b6b54]">
            {t('common.daysCount', { n: preview.estimatedDays })}
          </span>
        </div>
      </div>

      <p className="text-[11px] text-[#5f5d50] leading-relaxed">{t('scope.ayahsHint')}</p>
    </div>
  );
}
