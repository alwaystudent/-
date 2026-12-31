import React from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../i18n';
import { getHomeFlowCopy, type HomeStep } from './homeFlowLabels';

interface HomeStepBarProps {
  currentStep: HomeStep;
  onSelectStep: (step: HomeStep) => void;
  canOpenSession?: boolean;
}

const STEP_ORDER: HomeStep[] = ['plans', 'overview', 'sessions', 'session', 'notes'];

export function HomeStepBar({
  currentStep,
  onSelectStep,
  canOpenSession = true,
}: HomeStepBarProps) {
  const { lang, isRTL } = useI18n();
  const copy = getHomeFlowCopy(lang);
  const SepIcon = isRTL ? ChevronLeft : ChevronRight;
  const currentIdx = STEP_ORDER.indexOf(currentStep);

  const items: { id: HomeStep; label: string; number: number; disabled?: boolean }[] = [
    { id: 'plans', label: copy.stepPlans, number: 1 },
    { id: 'overview', label: copy.stepOverview, number: 2 },
    { id: 'sessions', label: copy.stepSessions, number: 3 },
    { id: 'session', label: copy.stepSession, number: 4, disabled: !canOpenSession },
    { id: 'notes', label: copy.stepNotes, number: 5 },
  ];

  return (
    <nav
      aria-label="خطوات الخطة"
      className="w-full overflow-x-auto pb-1 -mb-1"
    >
      <ol className="flex items-center gap-1 sm:gap-1.5 min-w-max py-0.5">
        {items.map((item, idx) => {
          const isCurrent = item.id === currentStep;
          const isDone = idx < currentIdx;
          const isDisabled = Boolean(item.disabled) && !isCurrent;

          return (
            <React.Fragment key={item.id}>
              <li>
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => onSelectStep(item.id)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`min-h-[40px] px-3 sm:px-3.5 rounded-lg inline-flex items-center gap-2 text-sm sm:text-base font-bold transition-colors whitespace-nowrap ${
                    isCurrent
                      ? 'bg-[#4f5e48] text-[#faf8f1] shadow-xs cursor-default'
                      : isDone
                        ? 'bg-[#e8eee3] text-[#283c23] hover:bg-[#dce6d5] cursor-pointer'
                        : isDisabled
                          ? 'text-[#8c8b7f] opacity-55 cursor-not-allowed'
                          : 'text-[#464b40] hover:bg-[#f0ece0] cursor-pointer'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold inline-flex items-center justify-center shrink-0 tabular-nums ${
                      isCurrent
                        ? 'bg-[#e3cfa6] text-[#1f241c]'
                        : isDone
                          ? 'bg-[#4f5e48] text-white'
                          : 'bg-[#e5e0d2] text-[#464b40]'
                    }`}
                  >
                    {isDone ? <Check className="w-3.5 h-3.5" /> : item.number}
                  </span>
                  <span>{item.label}</span>
                </button>
              </li>
              {idx < items.length - 1 && (
                <li aria-hidden="true" className="text-[#a59f8c] shrink-0">
                  <SepIcon className="w-4 h-4" />
                </li>
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
