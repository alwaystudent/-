import React from 'react';
import {
  ChevronDown,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Share2,
} from 'lucide-react';
import { translatePlanOrScopeTitle, translateQuranRefText, useI18n } from '../i18n';
import { PlanSummaryItem } from './PlansManagerSection';
import { RepetitionTargets } from '../types/plan';

export interface PlanStageSummaryData {
  scopeLabel: string;
  totalPages: number;
  totalDays: number;
  completedDays: number;
  currentDay: number;
  planPercent: number;
  activeSessionsCount: number;
  targets: RepetitionTargets;
}

interface PlanSwitcherBarProps {
  plans: PlanSummaryItem[];
  activePlanId: string;
  onSelectPlan: (id: string) => void;
  onOpenNewPlan: () => void;
  onEditActivePlan: () => void;
  onExportActivePdf: () => void;
  isExportingPdf?: boolean;
  stageSummary?: PlanStageSummaryData;
}

function shortenPlanTitle(raw: string, lang: ReturnType<typeof useI18n>['lang']): string {
  const translated = translateQuranRefText(lang, translatePlanOrScopeTitle(lang, raw));
  if (lang !== 'ar') {
    return translated.length > 32 ? `${translated.slice(0, 31).trim()}…` : translated;
  }
  let t = raw.trim();
  t = t
    .replace(/^خطة\s+تثبيت\s+وإتقان\s+القرآن\s+الكريم$/g, 'كامل القرآن')
    .replace(/^خطة\s+تثبيت\s+وإتقان\s+/g, '')
    .replace(/^خطة\s+حفظ\s+ومراجعة\s+/g, '')
    .replace(/^خطة\s+مراجعة\s+/g, 'مراجعة ')
    .replace(/^خطة\s+حفظ\s+/g, 'حفظ ')
    .replace(/^خطة\s+/g, '')
    .replace(/من\s+سورة\s+(\S+)\s+إلى\s+سورة\s+(\S+)/g, '$1 – $2')
    .replace(/من\s+الجزء\s+(\d+)\s+إلى\s+الجزء\s+(\d+)/g, 'ج $1 – $2')
    .replace(/القرآن\s+الكريم\s+كاملاً/g, 'كامل القرآن')
    .replace(/المصحف\s+كاملاً/g, 'كامل القرآن')
    .trim();

  if (t.length > 28) {
    t = `${t.slice(0, 27).trim()}…`;
  }
  return t || raw;
}

export function PlanSwitcherBar({
  plans,
  activePlanId,
  onSelectPlan,
  onOpenNewPlan,
  onEditActivePlan,
  onExportActivePdf,
  isExportingPdf = false,
  stageSummary,
}: PlanSwitcherBarProps) {
  const { t, lang } = useI18n();
  const shortScope = stageSummary ? shortenPlanTitle(stageSummary.scopeLabel, lang) : '';
  const isDone = stageSummary
    ? stageSummary.totalDays > 0 && stageSummary.completedDays >= stageSummary.totalDays
    : false;

  return (
    <div className="relative pt-5 w-full min-w-0">
      <label
        htmlFor="active-plan-select"
        className="absolute top-0 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 px-5 py-1.5 rounded-full bg-[#f6f1e4] border-2 border-[#4f5e48] text-[#1f241c] text-base sm:text-lg font-bold shadow-sm whitespace-nowrap cursor-pointer"
      >
        <Layers className="w-5 h-5 shrink-0" />
        <span>{t('switcher.label')}</span>
      </label>

      <div className="bg-[#f9f5ec] border-2 border-[#bdb39c] border-t-[3px] border-t-[#4f5e48] shadow-[0_2px_10px_-2px_rgba(47,56,43,0.08)] rounded-xl px-3 sm:px-4 pt-8 pb-3.5 sm:pb-4 flex flex-col gap-2.5 w-full min-w-0">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full min-w-0">
          <div className="relative flex-1 min-w-[160px]">
            <select
              id="active-plan-select"
              aria-label={t('switcher.selectAria')}
              value={activePlanId}
              onChange={(e) => onSelectPlan(e.target.value)}
              className="w-full h-11 pe-9 ps-3 rounded-lg border border-[#d6cebc] bg-[#fffdf8] text-sm font-bold text-[#1f241c] appearance-none truncate focus:border-[#4f5e48] focus:bg-white cursor-pointer transition-colors"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {shortenPlanTitle(p.title, lang)} · {p.percent}%
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-[#3f4d39] pointer-events-none absolute end-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEditActivePlan}
              title={t('switcher.editPlan')}
              aria-label={t('switcher.editPlan')}
              className="h-11 w-11 rounded-lg text-[#1f241c] bg-[#fffaf0] border border-[#b9a276] hover:bg-[#f2e8d2] inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={onExportActivePdf}
              title={t('switcher.sharePdf')}
              aria-label={t('switcher.sharePdf')}
              className="h-11 w-11 rounded-lg text-[#faf8f1] bg-[#4f5e48] hover:bg-[#3f4d39] disabled:opacity-55 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              {isExportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenNewPlan}
              title={t('switcher.addNewPlan')}
              aria-label={t('switcher.addNewPlan')}
              className="h-11 px-3.5 rounded-lg text-sm font-bold text-[#1f241c] bg-[#fffaf0] border border-[#b9a276] hover:bg-[#f2e8d2] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('switcher.newPlan')}</span>
            </button>
          </div>
        </div>

        {stageSummary && (
          <p className="text-sm font-medium text-[#2f352a] tabular-nums leading-relaxed">
            {shortScope} · {t('common.pagesCount', { n: stageSummary.totalPages })} ·{' '}
            {isDone
              ? t('switcher.completedAll', {
                  done: stageSummary.completedDays,
                  total: stageSummary.totalDays,
                })
              : t('switcher.progressSummary', {
                  day: stageSummary.currentDay,
                  done: stageSummary.completedDays,
                  total: stageSummary.totalDays,
                  percent: stageSummary.planPercent,
                })}
          </p>
        )}
      </div>
    </div>
  );
}
