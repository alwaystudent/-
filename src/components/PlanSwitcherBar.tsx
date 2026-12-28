import React from 'react';
import {
  ChevronDown,
  Loader2,
  Pencil,
  Plus,
  Share2,
} from 'lucide-react';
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

function formatSessionsCountAr(count: number): string {
  if (count <= 0) return 'دون جلسات مفعّلة';
  if (count === 1) return 'جلسة يومية واحدة';
  if (count === 2) return 'جلستان يومياً';
  if (count <= 10) return `${count} جلسات يومياً`;
  return `${count} جلسة يومياً`;
}

function buildStagesListAr(targets: PlanStageSummaryData['targets']): string {
  const core: string[] = [];
  if (targets.listen > 0) core.push(`استماع (×${targets.listen})`);
  if (targets.tafsir > 0) core.push(`تفسير (×${targets.tafsir})`);
  if (targets.record > 0) core.push(`تسجيل (×${targets.record})`);
  if (targets.repeat > 0) core.push(`تكرار (×${targets.repeat})`);

  const reviews: string[] = [];
  if (targets.yesterday > 0) reviews.push('مراجعة الأمس القريب');
  if (targets.far > 0) reviews.push('بعيدة');
  if (targets.nearLink > 0) reviews.push('ربط قريب');

  const coreText = core.length > 0 ? core.join(' ثم ') : 'حفظ ومراجعة مرنة';
  if (reviews.length === 0) return coreText;
  return `${coreText}، مع ${reviews.join(' و')}`;
}

/**
 * Concisely shortens verbose Arabic plan titles while preserving clear meaning.
 */
function shortenPlanTitle(raw: string): string {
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

  if (t.length > 26) {
    t = `${t.slice(0, 25).trim()}…`;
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
  const shortScope = stageSummary ? shortenPlanTitle(stageSummary.scopeLabel) : '';
  const isDone = stageSummary
    ? stageSummary.totalDays > 0 && stageSummary.completedDays >= stageSummary.totalDays
    : false;

  return (
    <div className="bg-[#fffdf8]/95 app-frame-subtle rounded-xl p-2.5 sm:px-3.5 sm:py-3 flex flex-col gap-2 w-full max-w-full min-w-0">
      {/* Plan Dropdown Selector + Edit & Share Icon Buttons on its left */}
      <div className="flex items-center gap-1.5 w-full min-w-0">
        <label
          htmlFor="active-plan-select"
          className="text-xs font-bold text-[#5b6b54] whitespace-nowrap shrink-0 tabular-nums"
        >
          اختر الخطة
        </label>
        <div className="relative flex-1 min-w-0">
          <select
            id="active-plan-select"
            aria-label="اختر الخطة الفعّالة"
            value={activePlanId}
            onChange={(e) => onSelectPlan(e.target.value)}
            className="w-full h-8.5 pl-7 pr-2.5 rounded-lg border border-[#c5c0ae] bg-[#f5f3ec] text-xs font-bold text-[#4a5844] appearance-none truncate focus:border-[#5b6b54] focus:bg-[#fffdf8] focus:outline-none cursor-pointer transition-colors"
          >
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {shortenPlanTitle(p.title)} · {p.percent}%
              </option>
            ))}
          </select>
          <ChevronDown
            className="w-3.5 h-3.5 text-[#5b6b54] pointer-events-none absolute left-2 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>
        <button
          type="button"
          onClick={onEditActivePlan}
          title="تعديل الخطة الحالية"
          aria-label="تعديل الخطة الحالية"
          className="h-8.5 w-8.5 rounded-lg text-[#5f4e35] bg-[#f0ede2] border border-[#d2cdbd] hover:bg-[#e5e2d6] inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={isExportingPdf}
          onClick={onExportActivePdf}
          title="مشاركة الخطة (PDF)"
          aria-label="مشاركة الخطة PDF"
          className="h-8.5 w-8.5 rounded-lg text-white bg-[#5b6b54] hover:bg-[#4a5844] disabled:opacity-55 inline-flex items-center justify-center shrink-0 shadow-xs transition-colors cursor-pointer"
        >
          {isExportingPdf ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#e7d9ba]" />
          ) : (
            <Share2 className="w-3.5 h-3.5 text-[#e7d9ba]" strokeWidth={2.2} />
          )}
        </button>
      </div>

      {/* Add Plan Button on the left under the plans list */}
      <div className="flex items-center justify-end pt-0.5 w-full min-w-0">
        <button
          type="button"
          onClick={onOpenNewPlan}
          title="أضف خطة جديدة"
          aria-label="أضف خطة جديدة"
          className="h-8 px-2.5 rounded-lg text-[11px] font-semibold text-[#5b6b54] bg-[#eae6dc] border border-[#d2cdbd] hover:bg-[#dfdace] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
          <span>أضف خطة</span>
        </button>
      </div>

      {/* Concise Stage Summary Paragraph (in points) for the Selected Plan */}
      {stageSummary && (
        <p className="pt-2 border-t border-[#e5e2d6] text-[11px] sm:text-xs text-[#545549] leading-relaxed tabular-nums">
          <span className="font-bold text-[#4a5844]">مراحل الخطة: </span>
          <span className="text-[#a88c62] font-bold">•</span>{' '}
          <span>
            النطاق: {shortScope} ({stageSummary.totalPages} صفحة) على{' '}
            {stageSummary.totalDays} يوماً بـ {formatSessionsCountAr(stageSummary.activeSessionsCount)}
          </span>{' '}
          <span className="text-[#a88c62] font-bold">•</span>{' '}
          <span>كل جلسة: {buildStagesListAr(stageSummary.targets)}</span>{' '}
          <span className="text-[#a88c62] font-bold">•</span>{' '}
          <span>
            {isDone
              ? `مكتملة بالكامل (${stageSummary.completedDays}/${stageSummary.totalDays} يوماً · 100%).`
              : `التقدم: اليوم ${stageSummary.currentDay} — أنجزت ${stageSummary.completedDays} من ${stageSummary.totalDays} يوماً (${stageSummary.planPercent}%).`}
          </span>
        </p>
      )}
    </div>
  );
}
