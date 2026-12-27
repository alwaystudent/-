import React from 'react';
import {
  ChevronDown,
  Loader2,
  Pencil,
  Plus,
  Share2,
} from 'lucide-react';
import { PlanSummaryItem } from './PlansManagerSection';

interface PlanSwitcherBarProps {
  plans: PlanSummaryItem[];
  activePlanId: string;
  onSelectPlan: (id: string) => void;
  onOpenNewPlan: () => void;
  onEditActivePlan: () => void;
  onExportActivePdf: () => void;
  isExportingPdf?: boolean;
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
}: PlanSwitcherBarProps) {
  return (
    <div className="bg-[#fffdf8]/95 app-frame-subtle rounded-xl p-2 sm:px-3.5 sm:py-2.5 flex flex-wrap sm:flex-nowrap items-center gap-2 w-full max-w-full min-w-0">
      {/* Compact Plan Dropdown Selector */}
      <div className="flex items-center gap-2 flex-1 min-w-0 w-full">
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
            className="w-full h-8 pl-7 pr-2.5 rounded-lg border border-[#c5c0ae] bg-[#f5f3ec] text-xs font-bold text-[#4a5844] appearance-none truncate focus:border-[#5b6b54] focus:bg-[#fffdf8] focus:outline-none cursor-pointer transition-colors"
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
      </div>

      {/* Compact Action Buttons */}
      <div className="flex items-center gap-1 shrink-0 mr-auto sm:mr-0">
        <button
          type="button"
          onClick={onEditActivePlan}
          title="تعديل الخطة الحالية"
          aria-label="تعديل الخطة الحالية"
          className="h-8 px-2 rounded-lg text-[11px] font-semibold text-[#5f4e35] bg-[#f0ede2] border border-[#d2cdbd] hover:bg-[#e5e2d6] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Pencil className="w-3 h-3" />
          <span className="hidden md:inline">تعديل</span>
        </button>

        <button
          type="button"
          disabled={isExportingPdf}
          onClick={onExportActivePdf}
          title="مشاركة الخطة (PDF)"
          aria-label="مشاركة الخطة PDF"
          className="h-8 px-2.5 rounded-lg text-[11px] font-bold text-white bg-[#5b6b54] hover:bg-[#4a5844] disabled:opacity-55 inline-flex items-center gap-1 whitespace-nowrap shrink-0 shadow-xs transition-colors cursor-pointer"
        >
          {isExportingPdf ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#e7d9ba]" />
          ) : (
            <Share2 className="w-3.5 h-3.5 text-[#e7d9ba]" strokeWidth={2.2} />
          )}
          <span>مشاركة</span>
        </button>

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
    </div>
  );
}
