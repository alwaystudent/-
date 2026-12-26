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
          className="text-xs font-bold text-[#5b6b54] whitespace-nowrap shrink-0 tabular-nums"
        >
          الخطة
          <span className="hidden sm:inline text-[#656357] font-medium mr-1">
            ({plans.length})
          </span>
        </label>
        <div className="relative flex-1 min-w-0">
          <select
            id="active-plan-select"
            aria-label="اختيار الخطة الفعّالة"
            value={activePlanId}
            onChange={(e) => onSelectPlan(e.target.value)}
            className="w-full h-8 pl-7 pr-2.5 rounded-lg border border-[#c5c0ae] bg-[#f7eee1] text-xs font-bold text-[#5b6b54] appearance-none truncate focus:border-[#5b6b54] focus:bg-[#fffdf8] focus:outline-none cursor-pointer transition-colors"
          >
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} — {p.percent}%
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
          className="h-8 px-2 rounded-lg text-[11px] font-semibold text-[#634121] bg-[#f0ede2] border border-[#e3caa2] hover:bg-[#ecd7b3] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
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
          title="إضافة خطة جديدة"
          aria-label="إضافة خطة جديدة"
          className="h-8 px-2 sm:px-2.5 rounded-lg text-[11px] font-semibold text-[#5b6b54] bg-[#ece4d7] border border-[#dcd0be] hover:bg-[#e4dacf] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
          <span className="hidden sm:inline">خطة جديدة</span>
        </button>
      </div>
    </div>
  );
}
