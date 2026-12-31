import React, { useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { translatePlanOrScopeTitle, translateQuranRefText, useI18n } from '../i18n';
import type { PlanSummaryItem } from './PlansManagerSection';
import { getHomeFlowCopy } from './homeFlowLabels';

interface PlansHomeViewProps {
  plans: PlanSummaryItem[];
  onOpenPlan: (planId: string) => void;
  onCreatePlan: () => void;
}

export function PlansHomeView({
  plans,
  onOpenPlan,
  onCreatePlan,
}: PlansHomeViewProps) {
  const { lang } = useI18n();
  const copy = getHomeFlowCopy(lang);
  const [selectedValue, setSelectedValue] = useState('');

  const handleSelectPlan = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const planId = e.target.value;
    if (!planId) return;
    setSelectedValue('');
    onOpenPlan(planId);
  };

  return (
    <div className="w-full max-w-md mx-auto pt-4 sm:pt-8">
      <section className="bg-[#fffdf8] app-frame-gold rounded-2xl p-6 sm:p-8 space-y-6">
        {plans.length > 0 && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <label
                htmlFor="home-plan-select"
                className="text-base font-bold text-[#1f241c] whitespace-nowrap shrink-0"
              >
                {copy.choosePlanLabel}
              </label>

              <div className="relative flex-1 min-w-0">
                <select
                  id="home-plan-select"
                  value={selectedValue}
                  onChange={handleSelectPlan}
                  className="w-full h-14 ps-4 pe-11 rounded-xl border border-[#c5c0ae] bg-[#faf7ee] hover:border-[#8f9b85] focus:border-[#4f5e48] focus:bg-[#fffdf8] text-base font-bold text-[#1f241c] appearance-none cursor-pointer transition-colors focus:outline-none truncate"
                >
                  <option value="">{copy.choosePlanPlaceholder}</option>
                  {plans.map((plan) => {
                    const displayTitle = translateQuranRefText(
                      lang,
                      translatePlanOrScopeTitle(lang, plan.title)
                    );
                    return (
                      <option key={plan.id} value={plan.id}>
                        {displayTitle}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown
                  className="w-5 h-5 text-[#4f5e48] pointer-events-none absolute end-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm font-semibold text-[#6d6a5e]">
              <span className="h-px flex-1 bg-[#e2ddd0]" aria-hidden="true" />
              <span>{copy.orLabel}</span>
              <span className="h-px flex-1 bg-[#e2ddd0]" aria-hidden="true" />
            </div>
          </>
        )}

        <button
          type="button"
          onClick={onCreatePlan}
          className="w-full min-h-[54px] px-6 rounded-xl bg-[#4f5e48] hover:bg-[#3f4d39] text-[#faf8f1] text-base font-bold inline-flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>{copy.createPlanBtn}</span>
        </button>
      </section>
    </div>
  );
}
