import React from 'react';
import { FileDown, Loader2, Pencil, Plus } from 'lucide-react';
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
    <div className="bg-[#fffdf8]/95 app-frame-subtle rounded-xl p-3 sm:p-3.5 space-y-2.5 w-full max-w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 w-full min-w-0">
        <span className="text-xs font-bold text-[#0d4234] whitespace-nowrap shrink-0 tabular-nums">
          خططي ({plans.length})
        </span>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onEditActivePlan}
            title="تعديل الخطة الحالية"
            aria-label="تعديل الخطة الحالية"
            className="h-8 px-2.5 rounded-lg text-xs font-semibold text-[#6a4c16] bg-[#faf2de] hover:bg-[#f2e2ba] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">تعديل</span>
          </button>

          <button
            type="button"
            disabled={isExportingPdf}
            onClick={onExportActivePdf}
            title="مشاركة / تصدير الخطة PDF"
            aria-label="مشاركة أو تصدير الخطة PDF"
            className="h-8 px-2.5 rounded-lg text-xs font-semibold text-[#0d4234] bg-[#f3efe3] hover:bg-[#e6dec9] disabled:opacity-50 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {isExportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileDown className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">PDF</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewPlan}
            className="h-8 px-3 rounded-lg text-xs font-semibold text-[#0d4234] bg-[#e6f0e9] hover:bg-[#c9d7cd] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة خطة</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 w-full max-w-full min-w-0">
        {plans.map((p) => {
          const active = p.id === activePlanId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPlan(p.id)}
              className={`max-w-full min-w-0 min-h-9 px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer text-right ${
                active
                  ? 'bg-[#0d4234] text-white shadow-sm'
                  : 'bg-[#f6f1e6] text-[#2c3a32] hover:bg-[#e7f0ea] border border-[#e3dac4]/70'
              }`}
            >
              <span className="truncate min-w-0">{p.title}</span>
              <span
                className={`tabular-nums text-[11px] shrink-0 ${
                  active ? 'text-[#f2d488] font-bold' : 'text-[#5b665e]'
                }`}
              >
                {p.percent}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
