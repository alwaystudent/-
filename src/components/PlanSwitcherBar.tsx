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
    <div className="bg-[#fffdf8]/95 app-frame-subtle rounded-xl p-2.5 sm:px-3.5 sm:py-2.5 flex flex-wrap sm:flex-nowrap items-center gap-2 w-full max-w-full min-w-0">
      {/* Compact Plan Dropdown Selector */}
      <div className="flex items-center gap-2 flex-1 min-w-[200px]">
        <label
          htmlFor="active-plan-select"
          className="text-xs font-bold text-[#0d4234] whitespace-nowrap shrink-0 tabular-nums"
        >
          الخطة
          <span className="hidden sm:inline text-[#67716a] font-medium mr-1">
            ({plans.length})
          </span>
        </label>
        <div className="relative flex-1 min-w-0">
          <select
            id="active-plan-select"
            aria-label="اختيار الخطة الفعّالة"
            value={activePlanId}
            onChange={(e) => onSelectPlan(e.target.value)}
            className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#d8ccb0] bg-[#f8f4ea] text-xs sm:text-[13px] font-bold text-[#0d4234] appearance-none truncate focus:border-[#0d4234] focus:bg-[#fffdf8] focus:outline-none cursor-pointer transition-colors"
          >
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} — {p.percent}%
              </option>
            ))}
          </select>
          <ChevronDown
            className="w-4 h-4 text-[#0d4234] pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Compact Action Buttons */}
      <div className="flex items-center gap-1.5 shrink-0 mr-auto sm:mr-0">
        <button
          type="button"
          onClick={onEditActivePlan}
          title="تعديل الخطة الحالية"
          aria-label="تعديل الخطة الحالية"
          className="h-9 px-2.5 rounded-lg text-xs font-semibold text-[#6a4c16] bg-[#faf2de] border border-[#e6d19e] hover:bg-[#f2e2ba] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span className="hidden md:inline">تعديل</span>
        </button>

        <button
          type="button"
          disabled={isExportingPdf}
          onClick={onExportActivePdf}
          title="مشاركة الخطة (PDF)"
          aria-label="مشاركة الخطة PDF"
          className="h-9 px-3 rounded-lg text-xs font-bold text-white bg-[#0d4234] hover:bg-[#093026] disabled:opacity-55 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs transition-colors cursor-pointer"
        >
          {isExportingPdf ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#f2d488]" />
          ) : (
            <Share2 className="w-4 h-4 text-[#f2d488]" strokeWidth={2.25} />
          )}
          <span>مشاركة</span>
        </button>

        <button
          type="button"
          onClick={onOpenNewPlan}
          title="إضافة خطة جديدة"
          aria-label="إضافة خطة جديدة"
          className="h-9 px-2.5 sm:px-3 rounded-lg text-xs font-semibold text-[#0d4234] bg-[#e6f0e9] border border-[#c6d7cb] hover:bg-[#d5e5da] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2.25} />
          <span className="hidden sm:inline">خطة جديدة</span>
        </button>
      </div>
    </div>
  );
}
