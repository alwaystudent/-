import React, { useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { DayPlan, DayProgress, PlanSettings, SessionKey, SessionSteps } from '../types/plan';
import { formatPlanDate } from '../utils/dateUtils';

interface TodayViewProps {
  selectedDay: number;
  onSelectDay: (day: number) => void;
  startDate: string;
  planDays: DayPlan[];
  activeSessionKeys: SessionKey[];
  settings: PlanSettings;
  daysProgress: Record<number, DayProgress>;
  stats: {
    completedDays: number;
    totalDays: number;
    completedSessions: number;
    totalSessions: number;
    perDayTarget: number;
    memorizedPages: number;
    totalPages: number;
    scopeLabel: string;
    completedKhatmahDays: number;
    totalKhatmahDays: number;
    planPercent: number;
    firstIncompleteDay: number;
    masteredMutashabihat: number;
    totalMutashabihat: number;
  };
  onToggleSession: (day: number, session: SessionKey) => void;
  onUpdateStepCount: (
    day: number,
    session: SessionKey,
    field: keyof SessionSteps,
    value: number,
    max: number
  ) => void;
  onResetSessionSteps: (day: number, session: SessionKey) => void;
  onUpdateDayNote: (day: number, note: string) => void;
  onOpenSchedule: () => void;
  onOpenStats: () => void;
}

export function TodayView({
  selectedDay,
  onSelectDay,
  startDate,
  planDays,
  activeSessionKeys,
  settings,
  daysProgress,
  stats,
  onToggleSession,
  onUpdateStepCount,
  onResetSessionSteps,
  onUpdateDayNote,
  onOpenSchedule,
  onOpenStats,
}: TodayViewProps) {
  const [showMethod, setShowMethod] = useState(false);

  const targets = settings.targets;
  const dayPlan = planDays.find((d) => d.day === selectedDay) ?? planDays[0];
  const progress = daysProgress[dayPlan.day];
  const completedCount = activeSessionKeys.reduce(
    (acc, key) => acc + (progress?.completed[key] ? 1 : 0),
    0
  );

  const calendarDate = formatPlanDate(startDate, dayPlan.day - 1);
  const displayTitle = settings.customPlanTitle.trim() || 'خطة تثبيت وإتقان القرآن الكريم';
  const gridColsClass =
    activeSessionKeys.length === 1
      ? 'lg:grid-cols-1 max-w-xl'
      : activeSessionKeys.length === 2
        ? 'md:grid-cols-2'
        : 'md:grid-cols-2 xl:grid-cols-3';

  return (
    <div className="space-y-6 sm:space-y-7 w-full max-w-full min-w-0">
      {/* Focused Hero & Slim Link to Dedicated Statistics Page */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-[#0d4234] truncate">
              {settings.ownerName.trim()
                ? `خطة ${settings.ownerName.trim()} · ${stats.scopeLabel}`
                : stats.scopeLabel}
            </p>
            <h1 className="text-xl font-bold tracking-tight text-[#1c2420] sm:text-2xl leading-snug">
              {displayTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#58635b] tabular-nums">
              {activeSessionKeys.length === 1
                ? 'موعد يومي واحد'
                : activeSessionKeys.length === 2
                  ? 'موعدان يومياً'
                  : '3 مواعيد يومية'}{' '}
              · تكرار الجديد (×{targets.repeat}) · {stats.totalPages} صفحة في {planDays.length} يوماً
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {selectedDay !== stats.firstIncompleteDay && (
              <button
                type="button"
                onClick={() => onSelectDay(stats.firstIncompleteDay)}
                className="px-3.5 h-9 text-xs font-semibold text-[#0d4234] bg-[#fffdf8] border border-[#d6c9a9] rounded-lg hover:bg-[#e7f0ea] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234]"
              >
                اليوم الحالي ({stats.firstIncompleteDay})
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSchedule}
              className="px-3.5 h-9 text-xs font-semibold text-[#34423a] hover:bg-[#e9e0cc] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234]"
            >
              الجدول الكامل
            </button>
          </div>
        </div>

        {/* Sleek borderless progress strip linking to dedicated Statistics page */}
        <button
          type="button"
          onClick={onOpenStats}
          className="w-full bg-[#fffdf8]/90 hover:bg-[#fffdf8] rounded-xl px-4 py-3 flex items-center justify-between gap-3 sm:gap-5 shadow-[0_2px_10px_-4px_rgba(13,66,52,0.1)] transition-all cursor-pointer group text-right"
        >
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#e7f0ea] text-[#0d4234] flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <span className="text-xs font-bold text-[#1c2420] block">
                التقدم الكلي
              </span>
              <span className="text-[11px] text-[#5b665e] tabular-nums">
                {stats.completedDays}/{stats.totalDays} يوماً
              </span>
            </div>
          </div>

          <div className="flex-1 h-2 bg-[#e9e0cc] rounded-full overflow-hidden min-w-[60px]">
            <div
              className="h-full bg-gradient-to-l from-[#0d4234] via-[#1a6b52] to-[#c29124] rounded-full transition-transform duration-300 origin-right"
              style={{ transform: `scaleX(${Math.max(0.01, stats.planPercent / 100)})` }}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm sm:text-base font-bold text-[#0d4234] tabular-nums">
              {stats.planPercent}%
            </span>
            <span className="hidden sm:inline text-xs font-semibold text-[#996c14] group-hover:underline whitespace-nowrap">
              عرض الإحصائيات
            </span>
          </div>
        </button>
      </section>

      {/* Day Navigator Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="text-lg font-bold text-[#1c2420] whitespace-nowrap">
              اليوم {dayPlan.day}
            </h2>
            <span className="text-sm text-[#5b665e] tabular-nums whitespace-nowrap">
              ص {dayPlan.pageRange}
            </span>
            {calendarDate && (
              <>
                <span className="text-[#d4cbb6]" aria-hidden="true">·</span>
                <span className="text-sm text-[#5b665e] whitespace-nowrap truncate">
                  {calendarDate}
                </span>
              </>
            )}
            <span className="text-[#d4cbb6] hidden sm:inline" aria-hidden="true">·</span>
            <span
              className={`text-xs font-medium hidden sm:inline whitespace-nowrap tabular-nums ${
                completedCount === stats.perDayTarget ? 'text-[#0d4234]' : 'text-[#7d540d]'
              }`}
            >
              {completedCount === stats.perDayTarget
                ? 'مكتمل بالكامل'
                : `${completedCount} من ${stats.perDayTarget} مواعيد منجزة`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSelectDay(Math.max(1, dayPlan.day - 1))}
              disabled={dayPlan.day === 1}
              aria-label="اليوم السابق"
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-[#fffdf8] border border-[#e0d5be] text-[#26332c] hover:bg-[#eee7d6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onSelectDay(Math.min(planDays.length, dayPlan.day + 1))}
              disabled={dayPlan.day === planDays.length}
              aria-label="اليوم التالي"
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-[#fffdf8] border border-[#e0d5be] text-[#26332c] hover:bg-[#eee7d6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable 23-day buttons */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label="اختيار اليوم"
        >
          {planDays.map((d) => {
            const p = daysProgress[d.day];
            const c = activeSessionKeys.reduce(
              (acc, key) => acc + (p?.completed[key] ? 1 : 0),
              0
            );
            const isSelected = d.day === dayPlan.day;
            const isDone = c === stats.perDayTarget;
            const isPartial = c > 0 && c < stats.perDayTarget;

            return (
              <button
                key={d.day}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectDay(d.day)}
                className={`min-w-[44px] h-11 px-2.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-xs font-medium tabular-nums shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234] ${
                  isSelected
                    ? 'bg-[#0d4234] text-white'
                    : isDone
                      ? 'bg-[#e3ede6] text-[#0d4234] hover:bg-[#cad8ce]'
                      : isPartial
                        ? 'bg-[#f5e8c8] text-[#7d540d] hover:bg-[#ecd8a8]'
                        : 'bg-[#fffdf8] text-[#38463e] hover:bg-[#efe8d8] shadow-[0_1px_3px_rgba(13,66,52,0.06)]'
                }`}
              >
                <span className="text-[13px] font-semibold leading-none">{d.day}</span>
                <span
                  className={`text-[10px] leading-none ${
                    isSelected
                      ? 'text-white/80'
                      : isDone
                        ? 'text-[#0d4234]/80'
                        : isPartial
                          ? 'text-[#7d540d]/80'
                          : 'text-[#747d76]'
                  }`}
                >
                  {c}/{stats.perDayTarget}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Day Sessions Grid */}
      <section className={`grid grid-cols-1 ${gridColsClass} gap-5 items-stretch`}>
        {activeSessionKeys.map((sessionKey, idx) => {
          const meta = settings.sessions[sessionKey];
          const detail = dayPlan.sessions[sessionKey];
          const done = Boolean(progress?.completed[sessionKey]);
          const steps = progress?.steps[sessionKey] ?? {
            listen: 0,
            tafsir: 0,
            record: 0,
            repeat: 0,
          };

          const repeatTarget = Math.max(1, targets.repeat);
          const repeatPct = Math.min(100, Math.round((steps.repeat / repeatTarget) * 100));
          const yesterdayMax = targets.yesterday;

          return (
            <article
              key={sessionKey}
              className={`bg-[#fffdf8] rounded-xl p-5 flex flex-col justify-between gap-5 transition-all ${
                done
                  ? 'app-frame-done'
                  : sessionKey === 'dhuhr'
                    ? 'app-frame-accent-blue'
                    : sessionKey === 'isha'
                      ? 'app-frame-accent-burgundy'
                      : 'app-frame'
              }`}
            >
              <div className="space-y-5">
                {/* Session Header */}
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#efe8d8]">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-[#1c2420]">{meta.title}</h3>
                      {meta.subtitle && (
                        <span className="text-xs text-[#616c64]">· {meta.subtitle}</span>
                      )}
                    </div>
                    <p className="text-xs text-[#5b665e]">
                      {done ? 'أُنجز هذا الموعد بحمد الله' : 'وجهان من الحفظ الجديد والمراجعة'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSession(dayPlan.day, sessionKey)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234] ${
                      done
                        ? 'bg-[#0d4234] text-white hover:bg-[#093026]'
                        : 'bg-[#efe8d8] text-[#24302a] hover:bg-[#e2dac6] border border-[#d8ccb0]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    {done ? 'منجز' : 'إتمام'}
                  </button>
                </div>

                {/* Assignments */}
                <div className="space-y-4">
                  {/* Fajr Yesterday Review */}
                  {sessionKey === 'fajr' && yesterdayMax > 0 && (
                    <div className="space-y-2 pb-4 border-b border-[#efe8d8]">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[#996c14] tabular-nums">
                          الأمس (×{yesterdayMax})
                        </span>
                        {dayPlan.day > 1 && (
                          <span className="text-xs text-[#5d6860] tabular-nums">
                            {steps.yesterday ?? 0} / {yesterdayMax}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[#212b26] leading-relaxed">
                        {detail.yesterdayText}
                      </p>
                      {dayPlan.day > 1 &&
                        (yesterdayMax <= 7 ? (
                          <div className="flex items-center gap-1.5 pt-1">
                            {Array.from({ length: yesterdayMax }, (_, i) => i + 1).map((n) => {
                              const active = (steps.yesterday ?? 0) >= n;
                              return (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={() =>
                                    onUpdateStepCount(
                                      dayPlan.day,
                                      sessionKey,
                                      'yesterday',
                                      (steps.yesterday ?? 0) === n ? n - 1 : n,
                                      yesterdayMax
                                    )
                                  }
                                  aria-label={`سرد الأمس مرة ${n}`}
                                  className={`flex-1 h-9 rounded-md text-xs font-semibold tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#996c14] ${
                                    active
                                      ? 'bg-[#b8861e] text-white'
                                      : 'bg-[#f5f3ee] text-[#6d5936] hover:bg-[#ebe4d4]'
                                  }`}
                                >
                                  {n}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateStepCount(
                                  dayPlan.day,
                                  sessionKey,
                                  'yesterday',
                                  (steps.yesterday ?? 0) + 1,
                                  yesterdayMax
                                )
                              }
                              disabled={(steps.yesterday ?? 0) >= yesterdayMax}
                              className="flex-1 h-9 rounded-lg bg-[#b8861e] text-white text-xs font-semibold disabled:opacity-45 cursor-pointer"
                            >
                              +1 سرد الأمس
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateStepCount(
                                  dayPlan.day,
                                  sessionKey,
                                  'yesterday',
                                  (steps.yesterday ?? 0) - 1,
                                  yesterdayMax
                                )
                              }
                              disabled={(steps.yesterday ?? 0) <= 0}
                              className="w-9 h-9 rounded-lg bg-[#f5f3ee] text-[#6d5936] inline-flex items-center justify-center disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                    </div>
                  )}

                  {/* Primary New Portion */}
                  <div className="space-y-3 pb-4 border-b border-[#efe8d8]">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0d4234] tabular-nums">
                        الجديد (×{repeatTarget})
                      </span>
                      <span className="text-xs text-[#5d6860] tabular-nums">
                        {steps.repeat} / {repeatTarget} تكرار
                      </span>
                    </div>
                    <p className="text-base font-semibold text-[#1c2420] leading-relaxed">
                      {detail.newText}
                    </p>

                    {/* Preparation Checks */}
                    {(targets.listen > 0 || targets.tafsir > 0 || targets.record > 0) && (
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        {targets.listen > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStepCount(
                                dayPlan.day,
                                sessionKey,
                                'listen',
                                steps.listen >= targets.listen ? 0 : steps.listen + 1,
                                targets.listen
                              )
                            }
                            className={`min-h-[40px] px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234] ${
                              steps.listen >= targets.listen
                                ? 'bg-[#e3ede6] text-[#0d4234]'
                                : 'bg-[#f5f0e5] text-[#48544d] hover:bg-[#ece4d2]'
                            }`}
                          >
                            {steps.listen >= targets.listen && (
                              <Check className="w-3 h-3 shrink-0" />
                            )}
                            <span className="whitespace-nowrap">استماع</span>
                            <span className="tabular-nums text-[11px] opacity-80">
                              {steps.listen}/{targets.listen}
                            </span>
                          </button>
                        )}

                        {targets.tafsir > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStepCount(
                                dayPlan.day,
                                sessionKey,
                                'tafsir',
                                steps.tafsir >= targets.tafsir ? 0 : steps.tafsir + 1,
                                targets.tafsir
                              )
                            }
                            className={`min-h-[40px] px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234] ${
                              steps.tafsir >= targets.tafsir
                                ? 'bg-[#e3ede6] text-[#0d4234]'
                                : 'bg-[#f5f0e5] text-[#48544d] hover:bg-[#ece4d2]'
                            }`}
                          >
                            {steps.tafsir >= targets.tafsir && (
                              <Check className="w-3 h-3 shrink-0" />
                            )}
                            <span className="whitespace-nowrap">تفسير</span>
                            <span className="tabular-nums text-[11px] opacity-80">
                              {steps.tafsir}/{targets.tafsir}
                            </span>
                          </button>
                        )}

                        {targets.record > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStepCount(
                                dayPlan.day,
                                sessionKey,
                                'record',
                                steps.record >= targets.record ? 0 : steps.record + 1,
                                targets.record
                              )
                            }
                            className={`min-h-[40px] px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234] ${
                              steps.record >= targets.record
                                ? 'bg-[#e3ede6] text-[#0d4234]'
                                : 'bg-[#f5f0e5] text-[#48544d] hover:bg-[#ece4d2]'
                            }`}
                          >
                            {steps.record >= targets.record && (
                              <Check className="w-3 h-3 shrink-0" />
                            )}
                            <span className="whitespace-nowrap">تسجيل</span>
                            <span className="tabular-nums text-[11px] opacity-80">
                              {steps.record}/{targets.record}
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Dynamic Repetition Counter */}
                    <div className="space-y-2 pt-1">
                      <div className="h-1.5 w-full bg-[#e9e0cc] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0d4234] rounded-full transition-transform duration-200 origin-right"
                          style={{ transform: `scaleX(${Math.max(0.005, repeatPct / 100)})` }}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStepCount(
                              dayPlan.day,
                              sessionKey,
                              'repeat',
                              steps.repeat + 1,
                              repeatTarget
                            )
                          }
                          disabled={steps.repeat >= repeatTarget}
                          className="flex-1 h-10 rounded-lg bg-[#0d4234] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#093026] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>تكرار +1</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStepCount(
                              dayPlan.day,
                              sessionKey,
                              'repeat',
                              steps.repeat + 5,
                              repeatTarget
                            )
                          }
                          disabled={steps.repeat >= repeatTarget}
                          className="h-10 px-3 rounded-lg bg-[#e7f0ea] text-[#0d4234] text-xs font-semibold tabular-nums hover:bg-[#c9d7cd] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234]"
                        >
                          +5
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStepCount(
                              dayPlan.day,
                              sessionKey,
                              'repeat',
                              steps.repeat - 1,
                              repeatTarget
                            )
                          }
                          disabled={steps.repeat <= 0}
                          aria-label="إنقاص التكرار"
                          className="w-10 h-10 rounded-lg bg-[#f6f1e6] text-[#48544d] inline-flex items-center justify-center hover:bg-[#e2dac6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Dhuhr Far Revision */}
                  {sessionKey === 'dhuhr' && targets.far > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1d466d] tabular-nums">
                          البعيد (×{targets.far})
                        </span>
                        {detail.farPages && (
                          <span className="text-xs text-[#5d6860] tabular-nums">
                            ص {detail.farPages}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[#212b26] leading-relaxed">
                        {detail.farText}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStepCount(
                            dayPlan.day,
                            sessionKey,
                            'far',
                            (steps.far ?? 0) >= targets.far ? 0 : (steps.far ?? 0) + 1,
                            targets.far
                          )
                        }
                        className={`w-full min-h-[40px] rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d466d] tabular-nums ${
                          (steps.far ?? 0) >= targets.far
                            ? 'bg-[#e6edf4] text-[#143352]'
                            : 'bg-[#f5f0e5] text-[#48544d] hover:bg-[#ece4d2]'
                        }`}
                      >
                        {(steps.far ?? 0) >= targets.far && <Check className="w-3.5 h-3.5" />}
                        <span>
                          {(steps.far ?? 0) >= targets.far
                            ? 'تم سرد البعيد'
                            : `مراجعة البعيد (${steps.far ?? 0}/${targets.far})`}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Isha Cumulative Near Link */}
                  {sessionKey === 'isha' && targets.nearLink > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[#782c42] tabular-nums">
                          الربط القريب (×{targets.nearLink})
                        </span>
                        {detail.isFinalPlan && (
                          <span className="text-xs font-medium text-[#0d4234]">ختم الخطة</span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[#212b26] leading-relaxed">
                        {detail.nearLinkText}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStepCount(
                            dayPlan.day,
                            sessionKey,
                            'nearLink',
                            (steps.nearLink ?? 0) >= targets.nearLink
                              ? 0
                              : (steps.nearLink ?? 0) + 1,
                            targets.nearLink
                          )
                        }
                        className={`w-full min-h-[40px] rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#782c42] tabular-nums ${
                          (steps.nearLink ?? 0) >= targets.nearLink
                            ? 'bg-[#f5e9ed] text-[#5c1f32]'
                            : 'bg-[#f5f0e5] text-[#48544d] hover:bg-[#ece4d2]'
                        }`}
                      >
                        {(steps.nearLink ?? 0) >= targets.nearLink && (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {(steps.nearLink ?? 0) >= targets.nearLink
                            ? 'تم السرد التراكمي'
                            : `الربط القريب (${steps.nearLink ?? 0}/${targets.nearLink})`}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer reset link */}
              <div className="flex items-center justify-between pt-3 border-t border-[#efe8d8] text-xs text-[#69736c]">
                <span className="tabular-nums">
                  الخطوة {idx + 1} من {activeSessionKeys.length}
                </span>
                <button
                  type="button"
                  onClick={() => onResetSessionSteps(dayPlan.day, sessionKey)}
                  className="inline-flex items-center gap-1 text-[#616c64] hover:text-[#9c2f2f] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234] rounded px-1 py-0.5"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>تصفير العداد</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Personal Note + Collapsible Methodology Guide */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-[#fffdf8] app-frame rounded-xl p-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1c2420]">
              ملاحظات اليوم {dayPlan.day} ومواضع التردد
            </h3>
            <span className="text-xs text-[#616c64]">
              تُجمع تلقائياً في يوم المراجعة (اليوم 7 من جدول الختم)
            </span>
          </div>
          <textarea
            value={progress?.note ?? ''}
            onChange={(e) => onUpdateDayNote(dayPlan.day, e.target.value)}
            rows={3}
            placeholder="دوّن أي آية أو موضع متشابه احتاج تكراراً إضافياً اليوم..."
            className="w-full rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] px-3.5 py-2.5 text-sm text-[#1c2420] placeholder:text-[#868d85] focus:bg-[#fffdf8] focus:border-[#0d4234] focus:outline-none focus:ring-2 focus:ring-[#0d4234]/15 resize-y"
          />
        </div>

        <div className="lg:col-span-5 bg-[#fffdf8] app-frame-gold rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMethod((v) => !v)}
            className="w-full px-5 py-4 flex items-center justify-between gap-3 text-right hover:bg-[#f9f5eb] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234]"
          >
            <div>
              <h3 className="text-sm font-bold text-[#1c2420]">آلية العمل اليومية الحالية</h3>
              <p className="text-xs text-[#5b665e] mt-0.5">
                تعكس التكرارات المخصصة في لوحة التحكم
              </p>
            </div>
            {showMethod ? (
              <ChevronUp className="w-4 h-4 text-[#5b665e] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#5b665e] shrink-0" />
            )}
          </button>

          {showMethod ? (
            <div className="px-5 pb-5 pt-1 border-t border-[#efe8d8] space-y-3 text-xs text-[#46524b] leading-relaxed">
              <p>
                <strong className="text-[#0d4234]">1. الأمس (×{targets.yesterday}):</strong> سرد
                أوجه الأمس غيباً {targets.yesterday} مرات بعد الموعد الأول.
              </p>
              <p>
                <strong className="text-[#0d4234]">2. الجديد (×{targets.repeat}):</strong> استماع
                (×{targets.listen}) + تفسير (×{targets.tafsir}) + تسجيل غيبي (×{targets.record}) +
                تكرار غيباً بلا أخطاء (×{targets.repeat}).
              </p>
              <p>
                <strong className="text-[#0d4234]">3. البعيد (×{targets.far}):</strong> مراجعة
                الأجزاء المتأخرة من المقرر بحيث لا يتعارض البعيد مع القريب.
              </p>
              <p>
                <strong className="text-[#0d4234]">4. الربط القريب (×{targets.nearLink}):</strong>{' '}
                سرد تراكمي غيباً من بداية المقرر المحفوظ حتى نهاية ورد اليوم.
              </p>
            </div>
          ) : (
            <div className="px-5 pb-4 text-xs text-[#5a655d] flex flex-wrap gap-x-3 gap-y-1 border-t border-[#efe8d8] pt-3 tabular-nums">
              <span>1. الأمس (×{targets.yesterday})</span>
              <span aria-hidden="true">·</span>
              <span>2. الجديد (×{targets.repeat})</span>
              <span aria-hidden="true">·</span>
              <span>3. البعيد (×{targets.far})</span>
              <span aria-hidden="true">·</span>
              <span>4. الربط القريب (×{targets.nearLink})</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
