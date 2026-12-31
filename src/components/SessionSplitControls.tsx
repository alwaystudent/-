import React, { useMemo } from 'react';
import { Split } from 'lucide-react';
import {
  buildCustomPlanDays,
  type PlanScopeConfig,
  type SessionSplitConfig,
  type SessionSplitMode,
} from '../data/quranIndex';
import {
  translateQuranRefText,
  translateSessionTitle,
  useI18n,
  type TranslationKey,
} from '../i18n';
import type { SessionConfig, SessionKey } from '../types/plan';

interface SessionSplitControlsProps {
  sessionSplit: SessionSplitConfig;
  scope: PlanScopeConfig;
  sessions: Record<SessionKey, SessionConfig>;
  onChange: (next: SessionSplitConfig) => void;
  compact?: boolean;
}

const SPLIT_TABS: { id: SessionSplitMode; labelKey: TranslationKey }[] = [
  { id: 'balanced', labelKey: 'sessSplit.modeBalanced' },
  { id: 'pages', labelKey: 'sessSplit.modePages' },
  { id: 'lines', labelKey: 'sessSplit.modeLines' },
  { id: 'ayahs', labelKey: 'sessSplit.modeAyahs' },
  { id: 'topics', labelKey: 'sessSplit.modeTopics' },
];

const HINT_BY_MODE: Record<SessionSplitMode, TranslationKey> = {
  balanced: 'sessSplit.hintBalanced',
  pages: 'sessSplit.hintPages',
  lines: 'sessSplit.hintLines',
  ayahs: 'sessSplit.hintAyahs',
  topics: 'sessSplit.hintTopics',
};

function selectAllOnFocus(e: React.FocusEvent<HTMLInputElement>) {
  const el = e.currentTarget;
  el.select();
  window.setTimeout(() => {
    if (document.activeElement === el) el.select();
  }, 0);
}

export function SessionSplitControls({
  sessionSplit,
  scope,
  sessions,
  onChange,
  compact = false,
}: SessionSplitControlsProps) {
  const { t, lang } = useI18n();
  const mode = sessionSplit.mode ?? 'balanced';

  const activeKeys = useMemo(() => {
    const all = Object.keys(sessions);
    const enabled = all.filter((k) => sessions[k]?.enabled);
    if (enabled.length > 0) return enabled;
    return all.length > 0 ? [all[0]] : ['fajr'];
  }, [sessions]);

  const currentFixedValue = (() => {
    if (mode === 'pages') return sessionSplit.pagesPerSession ?? 0;
    if (mode === 'lines') return sessionSplit.linesPerSession ?? 0;
    if (mode === 'ayahs') return sessionSplit.ayahsPerSession ?? 0;
    if (mode === 'topics') return sessionSplit.topicsPerSession ?? 0;
    return 0;
  })();

  const isCustomAmount = mode !== 'balanced' && currentFixedValue > 0;

  const setFixedValue = (val: number) => {
    if (mode === 'pages') {
      onChange({ ...sessionSplit, mode, pagesPerSession: val });
    } else if (mode === 'lines') {
      onChange({ ...sessionSplit, mode, linesPerSession: val });
    } else if (mode === 'ayahs') {
      onChange({ ...sessionSplit, mode, ayahsPerSession: val });
    } else if (mode === 'topics') {
      onChange({ ...sessionSplit, mode, topicsPerSession: val });
    }
  };

  const defaultCustomValue = (m: SessionSplitMode): number => {
    if (m === 'pages') return 1;
    if (m === 'lines') return 5;
    if (m === 'ayahs') return 5;
    if (m === 'topics') return 1;
    return 0;
  };

  const previewDay = useMemo(() => {
    const days = buildCustomPlanDays(scope, {
      sessionKeys: activeKeys,
      sessionSplit,
    });
    return days[0] ?? null;
  }, [scope, activeKeys, sessionSplit]);

  const inputMeta = (() => {
    if (mode === 'pages') {
      return {
        label: t('sessSplit.pagesInput'),
        min: 0.5,
        max: 30,
        step: 0.5,
        value: currentFixedValue > 0 ? currentFixedValue : 1,
      };
    }
    if (mode === 'lines') {
      return {
        label: t('sessSplit.linesInput'),
        min: 1,
        max: 150,
        step: 1,
        value: currentFixedValue > 0 ? currentFixedValue : 5,
      };
    }
    if (mode === 'ayahs') {
      return {
        label: t('sessSplit.ayahsInput'),
        min: 1,
        max: 100,
        step: 1,
        value: currentFixedValue > 0 ? currentFixedValue : 5,
      };
    }
    return {
      label: t('sessSplit.topicsInput'),
      min: 1,
      max: 10,
      step: 1,
      value: currentFixedValue > 0 ? currentFixedValue : 1,
    };
  })();

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-[#30332b] inline-flex items-center gap-2">
          <Split className="w-4 h-4 text-[#5b6b54]" />
          <span>{t('sessSplit.title')}</span>
        </h3>
        <p className="text-xs text-[#5f5d50] leading-relaxed">
          {t('sessSplit.sub')}
        </p>
      </div>

      {/* 5-Way Split Mode Selector */}
      <div
        className="grid grid-cols-3 sm:grid-cols-5 p-1 bg-[#e5e2d6] rounded-lg gap-1"
        role="radiogroup"
        aria-label={t('sessSplit.title')}
      >
        {SPLIT_TABS.map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() =>
                onChange({
                  ...sessionSplit,
                  mode: tab.id,
                })
              }
              className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer truncate ${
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

      {/* Auto Evenly vs Fixed Amount per Session (only for unit modes) */}
      {mode !== 'balanced' && (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-7 space-y-1">
            <span className="text-[11px] font-semibold text-[#505246] block">
              {t('sessSplit.amountModeLabel')}
            </span>
            <div className="grid grid-cols-2 p-0.5 bg-[#e5e2d6] rounded-lg gap-0.5">
              <button
                type="button"
                onClick={() => setFixedValue(0)}
                className={`h-8 rounded-md text-[11px] font-semibold cursor-pointer transition-colors px-2 truncate ${
                  !isCustomAmount
                    ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs font-bold'
                    : 'text-[#505246]'
                }`}
              >
                {t('sessSplit.autoEqual')}
              </button>
              <button
                type="button"
                onClick={() =>
                  setFixedValue(
                    currentFixedValue > 0 ? currentFixedValue : defaultCustomValue(mode)
                  )
                }
                className={`h-8 rounded-md text-[11px] font-semibold cursor-pointer transition-colors px-2 truncate ${
                  isCustomAmount
                    ? 'bg-[#fffdf8] text-[#7a6544] shadow-xs font-bold'
                    : 'text-[#505246]'
                }`}
              >
                {t('sessSplit.customAmount')}
              </button>
            </div>
          </div>

          {isCustomAmount && (
            <label className="sm:col-span-5 block space-y-1">
              <span className="text-[11px] font-semibold text-[#505246] block">
                {inputMeta.label}
              </span>
              <input
                type="number"
                inputMode="decimal"
                min={inputMeta.min}
                max={inputMeta.max}
                step={inputMeta.step}
                value={inputMeta.value}
                onFocus={selectAllOnFocus}
                onClick={(e) => e.currentTarget.select()}
                onChange={(e) => {
                  const raw = Number(e.target.value);
                  if (!Number.isFinite(raw)) return;
                  const clamped = Math.max(inputMeta.min, Math.min(inputMeta.max, raw));
                  const rounded =
                    inputMeta.step < 1
                      ? Math.round(clamped * 2) / 2
                      : Math.round(clamped);
                  setFixedValue(rounded);
                }}
                className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm font-semibold tabular-nums text-[#30332b] focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
          )}
        </div>
      )}

      {/* Explanatory Hint */}
      <p className="text-[11px] text-[#5f5d50] leading-relaxed">
        {t(HINT_BY_MODE[mode])}
        {isCustomAmount ? ` ${t('sessSplit.remainingNote')}` : ''}
      </p>

      {/* Live Day 1 Session Breakdown Preview */}
      {previewDay && (
        <div className="rounded-xl bg-[#f5f3ec] border border-[#ddd9cb] p-3 space-y-2">
          <p className="text-[11px] font-bold text-[#505246]">
            {t('sessSplit.previewLabel', { n: activeKeys.length })}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {activeKeys.map((k) => {
              const cfg = sessions[k];
              const detail = previewDay.sessions[k];
              const title = translateSessionTitle(lang, k, cfg?.title ?? k);
              const refText = detail?.newText
                ? translateQuranRefText(lang, detail.newText)
                : '—';
              return (
                <div
                  key={k}
                  className="rounded-lg bg-[#fffdf8] border border-[#e2ded1] px-2.5 py-2 space-y-0.5 min-w-0"
                >
                  <span className="text-[10px] font-bold text-[#5b6b54] block truncate">
                    {title}
                  </span>
                  <span className="text-xs font-semibold text-[#30332b] block break-words">
                    {refText}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
