import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Headphones,
  Mic,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { DayPlan, DayProgress, PlanSettings, SessionKey, SessionSteps } from '../types/plan';
import { formatPlanDate } from '../utils/dateUtils';
import { formatSessionScheduleSummary, getDaySessionDetail } from '../utils/sessionSchedule';
import { PortionToolMode, PortionToolsModal } from './PortionToolsModal';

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
  onOpenMushaf: (page: number, options?: { source?: 'kfgqpc' | 'text'; showTafsir?: boolean }) => void;
  onOpenTest: () => void;
  highlightedSessionKey?: SessionKey | null;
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
  onOpenMushaf,
  onOpenTest,
  highlightedSessionKey = null,
}: TodayViewProps) {

  const targets = settings.targets;
  const dayPlan = planDays.find((d) => d.day === selectedDay) ?? planDays[0];
  const progress = daysProgress[dayPlan.day];
  const [toolModal, setToolModal] = useState<{
    mode: PortionToolMode;
    sessionKey: SessionKey;
    sessionTitle: string;
    portionLabel: string;
  } | null>(null);

  const openToolModal = (mode: PortionToolMode, sessionKey: SessionKey) => {
    const meta = settings.sessions[sessionKey];
    setToolModal({
      mode,
      sessionKey,
      sessionTitle: meta?.title ?? sessionKey,
      portionLabel: getDaySessionDetail(dayPlan, sessionKey).newText,
    });
  };

  const calendarDate = formatPlanDate(startDate, dayPlan.day - 1);
  const displayTitle = settings.customPlanTitle.trim() || 'خطة تثبيت وإتقان القرآن الكريم';
  const gridColsClass =
    activeSessionKeys.length === 1
      ? 'grid-cols-1'
      : activeSessionKeys.length === 2
        ? 'md:grid-cols-2'
        : 'md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4';

  // === Smart Guided Wird Step Detection ===
  const nextIncompleteSessionKey = activeSessionKeys.find(
    (key) => !progress?.completed[key]
  );

  const isWholePlanComplete = stats.totalDays > 0 && stats.completedDays >= stats.totalDays;
  const isDayComplete = !nextIncompleteSessionKey;

  const guidedStep = (() => {
    if (isWholePlanComplete) {
      return {
        badge: 'إنجاز مبارك',
        title: 'أتممت جميع أيام خطتك الحالية بحمد الله',
        detail: 'يمكنك الآن تثبيت الحفظ عبر خوض اختبار سرد شامل أو مراجعة اليوم الأول.',
        primaryLabel: 'اختبار شامل للخطة',
        primaryIcon: 'sparkles' as const,
        onPrimary: onOpenTest,
        secondaryLabel: 'العودة لليوم الأول',
        onSecondary: () => onSelectDay(1),
        targetSession: null as SessionKey | null,
      };
    }

    if (isDayComplete) {
      const nextDayNum =
        dayPlan.day < planDays.length ? dayPlan.day + 1 : stats.firstIncompleteDay;
      return {
        badge: `اكتمل اليوم ${dayPlan.day}`,
        title: `أحسنت! أتممت جميع مواعيد اليوم ${dayPlan.day}`,
        detail:
          dayPlan.day < planDays.length
            ? `يمكنك اختبار حفظك اليوم أو الشروع مباشرة في ورد اليوم ${nextDayNum}.`
            : 'يمكنك مراجعة الأيام غير المكتملة أو تثبيت حفظك باختبار التسميع.',
        primaryLabel:
          dayPlan.day < planDays.length
            ? `الشروع في اليوم ${nextDayNum}`
            : `الانتقال لليوم ${stats.firstIncompleteDay}`,
        primaryIcon: 'next' as const,
        onPrimary: () => onSelectDay(nextDayNum),
        secondaryLabel: 'اختبار حفظ اليوم',
        onSecondary: onOpenTest,
        targetSession: null as SessionKey | null,
      };
    }

    const sKey = nextIncompleteSessionKey;
    const sMeta = settings.sessions[sKey] ?? { title: sKey, subtitle: '', short: '', enabled: true, khatmahPages: 0 };
    const sDetail = getDaySessionDetail(dayPlan, sKey);
    const sSteps = progress?.steps[sKey] ?? {
      listen: 0,
      tafsir: 0,
      record: 0,
      repeat: 0,
    };

    const scrollToCard = () => {
      const el = document.getElementById(`session-card-${sKey}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    if (sKey === 'fajr' && dayPlan.day > 1 && targets.yesterday > 0 && (sSteps.yesterday ?? 0) < targets.yesterday) {
      const left = targets.yesterday - (sSteps.yesterday ?? 0);
      return {
        badge: sMeta.title,
        title: `ابدأ بسرد ورد الأمس القريب غيباً (متبقي ${left} مرات)`,
        detail: sDetail.yesterdayText || `مراجعة أوجه اليوم ${dayPlan.day - 1} قبل الحفظ الجديد.`,
        primaryLabel: 'ابدأ السرد بالاختبار',
        primaryIcon: 'mic' as const,
        onPrimary: onOpenTest,
        secondaryLabel: 'افتح المصحف للورد',
        onSecondary: () => onOpenMushaf(dayPlan.startPage),
        targetSession: sKey,
      };
    }

    if (targets.listen > 0 && sSteps.listen < targets.listen) {
      return {
        badge: sMeta.title,
        title: `استمع إلى الورد الجديد الآن (${sDetail.newText})`,
        detail: `صفحات اليوم ${dayPlan.pageRange} — شغّل التلاوة مباشرة للمقدار المطلوب قبل البدء بالتكرار.`,
        primaryLabel: 'استماع للورد الآن',
        primaryIcon: 'book' as const,
        onPrimary: () => openToolModal('listen', sKey),
        secondaryLabel: 'فتح المصحف',
        onSecondary: () => onOpenMushaf(dayPlan.startPage),
        targetSession: sKey,
      };
    }

    if (targets.tafsir > 0 && sSteps.tafsir < targets.tafsir) {
      return {
        badge: sMeta.title,
        title: `اقرأ التفسير الميسر لتثبيت المعاني`,
        detail: `تفهّم معاني ${sDetail.newText} (ص ${dayPlan.pageRange}) يرسّخ الحفظ بسرعة ويمنع اللبس.`,
        primaryLabel: 'عرض التفسير الميسر',
        primaryIcon: 'book' as const,
        onPrimary: () => openToolModal('tafsir', sKey),
        secondaryLabel: 'تسجيل إنجاز التفسير',
        onSecondary: () =>
          onUpdateStepCount(dayPlan.day, sKey, 'tafsir', targets.tafsir, targets.tafsir),
        targetSession: sKey,
      };
    }

    if (targets.record > 0 && sSteps.record < targets.record) {
      const left = targets.record - sSteps.record;
      return {
        badge: sMeta.title,
        title: `سمّع وسجّل تلاوتك غيباً (متبقي ${left})`,
        detail: `يُحفظ التسجيل في الذاكرة العشوائية فقط للتحقق منه ويُحذف فور انتهاء الاستماع.`,
        primaryLabel: 'تسجيل ومراجعة التلاوة',
        primaryIcon: 'mic' as const,
        onPrimary: () => openToolModal('record', sKey),
        secondaryLabel: 'الاختبار الذكي',
        onSecondary: onOpenTest,
        targetSession: sKey,
      };
    }

    if (targets.repeat > 0 && sSteps.repeat < targets.repeat) {
      const left = targets.repeat - sSteps.repeat;
      return {
        badge: sMeta.title,
        title: `كرّر الجديد غيباً (${sSteps.repeat} من ${targets.repeat})`,
        detail: `${sDetail.newText} — متبقي ${left} تكراراً متقناً لإتمام الحفظ.`,
        primaryLabel: 'إضافة تكرار (+1)',
        primaryIcon: 'plus' as const,
        onPrimary: () =>
          onUpdateStepCount(dayPlan.day, sKey, 'repeat', sSteps.repeat + 1, targets.repeat),
        secondaryLabel: 'اختبار التسميع الحي',
        onSecondary: onOpenTest,
        targetSession: sKey,
      };
    }

    if (sKey === 'dhuhr' && targets.far > 0 && (sSteps.far ?? 0) < targets.far) {
      return {
        badge: sMeta.title,
        title: 'راجع الورد البعيد لتثبيت المحفوظ القديم',
        detail: sDetail.farText || 'مراجعة الأجزاء المتقدمة وفق جدول الخطة.',
        primaryLabel: 'افتح المصحف للمراجعة',
        primaryIcon: 'book' as const,
        onPrimary: () => {
          const farMatch = sDetail.farPages?.match(/\d+/);
          const targetP = farMatch ? Math.max(1, Math.min(604, Number(farMatch[0]))) : dayPlan.startPage;
          onOpenMushaf(targetP);
        },
        secondaryLabel: 'تم سرد البعيد',
        onSecondary: () =>
          onUpdateStepCount(dayPlan.day, sKey, 'far', targets.far, targets.far),
        targetSession: sKey,
      };
    }

    if (sKey === 'isha' && targets.nearLink > 0 && (sSteps.nearLink ?? 0) < targets.nearLink) {
      return {
        badge: sMeta.title,
        title: 'الربط القريب التراكمي',
        detail: sDetail.nearLinkText || 'اسرد المقاطع القريبة متصلةً لإحكام الربط بين الآيات.',
        primaryLabel: 'ابدأ اختبار الربط',
        primaryIcon: 'mic' as const,
        onPrimary: onOpenTest,
        secondaryLabel: 'تم الربط القريب',
        onSecondary: () =>
          onUpdateStepCount(dayPlan.day, sKey, 'nearLink', targets.nearLink, targets.nearLink),
        targetSession: sKey,
      };
    }

    return {
      badge: sMeta.title,
      title: `أتممت جميع خطوات ${sMeta.title}!`,
      detail: 'اضغط «إتمام الموعد الآن» لتسجيل الإنجاز والانتقال إلى الخطوة التالية.',
      primaryLabel: `إتمام ${sMeta.title}`,
      primaryIcon: 'check' as const,
      onPrimary: () => onToggleSession(dayPlan.day, sKey),
      secondaryLabel: 'عرض البطاقة',
      onSecondary: scrollToCard,
      targetSession: sKey,
    };
  })();

  return (
    <div className="space-y-6 sm:space-y-7 w-full max-w-full min-w-0">
      {/* Focused Plan Title + Guided Wird Card (Stats intentionally hidden from Home) */}
      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1 min-w-0">
            <h1 className="text-xl sm:text-2xl xl:text-[28px] font-bold tracking-tight text-[#1f241c] leading-snug">
              {displayTitle}
            </h1>
            <p className="text-sm text-[#464b40]">
              {settings.ownerName.trim()
                ? `${settings.ownerName.trim()} · ${stats.scopeLabel}`
                : stats.scopeLabel}
            </p>
          </div>
          {selectedDay !== stats.firstIncompleteDay && (
            <button
              type="button"
              onClick={() => onSelectDay(stats.firstIncompleteDay)}
              className="px-4 h-10 text-sm font-bold text-[#2c3828] bg-[#fffdf8] border border-[#bdb7a2] rounded-lg hover:bg-[#e7e6dc] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              العودة لليوم الحالي ({stats.firstIncompleteDay})
            </button>
          )}
        </div>

        {/* Guided Wird Action Card ("مرشد الشروع في الورد") */}
        <div className="relative pt-5">
          <span className="animate-attention-pulse absolute top-0 left-1/2 z-10 items-center gap-1.5 px-5 py-1.5 rounded-full bg-[#e3cfa6] border-2 border-[#4f5e48] text-[#1f241c] text-base sm:text-lg font-bold shadow-sm whitespace-nowrap">
            <Compass className="w-5 h-5 shrink-0" />
            <span>المطلوب منك</span>
          </span>

          <div className="bg-gradient-to-l from-[#4f5e48] to-[#3f4d39] app-frame-hero rounded-2xl px-5 sm:px-6 pt-8 pb-5 sm:pb-6 text-[#faf8f1] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 min-w-0 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-sm sm:text-base font-semibold text-[#f3e6c7]">
                <span>{guidedStep.badge}</span>
                <span className="text-[#e7e4d8]/80" aria-hidden="true">·</span>
                <span className="text-[#faf8f1] tabular-nums">
                  اليوم {dayPlan.day} (ص {dayPlan.pageRange})
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold leading-snug text-white">
                {guidedStep.title}
              </h2>
              <p className="text-sm sm:text-base text-[#efece2] leading-relaxed">
                {guidedStep.detail}
              </p>
            </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={guidedStep.onPrimary}
              className="min-h-[46px] px-5 rounded-xl bg-[#e3cfa6] hover:bg-[#eddab4] text-[#1f241c] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {guidedStep.primaryIcon === 'book' && <BookOpen className="w-4 h-4" />}
              {guidedStep.primaryIcon === 'mic' && <Mic className="w-4 h-4" />}
              {guidedStep.primaryIcon === 'plus' && <Plus className="w-4 h-4" />}
              {guidedStep.primaryIcon === 'check' && <Check className="w-4 h-4" />}
              {guidedStep.primaryIcon === 'sparkles' && <Sparkles className="w-4 h-4" />}
              {guidedStep.primaryIcon === 'next' && <ChevronLeft className="w-4 h-4" />}
              <span>{guidedStep.primaryLabel}</span>
            </button>

            <button
              type="button"
              onClick={guidedStep.onSecondary}
              className="min-h-[46px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{guidedStep.secondaryLabel}</span>
            </button>
          </div>
          </div>
        </div>
      </section>

      {/* Clean Day Navigator */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <h2 className="text-xl font-bold text-[#1f241c] whitespace-nowrap">
            اليوم {dayPlan.day}
          </h2>
          <span className="text-base font-semibold text-[#464b40] tabular-nums whitespace-nowrap">
            ص {dayPlan.pageRange}
          </span>
          {calendarDate && (
            <>
              <span className="text-[#a8a290] hidden sm:inline" aria-hidden="true">·</span>
              <span className="text-sm text-[#464b40] whitespace-nowrap hidden sm:inline">
                {calendarDate}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={dayPlan.day}
            onChange={(e) => onSelectDay(Number(e.target.value))}
            aria-label="الانتقال إلى يوم محدد"
            className="h-11 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm font-bold text-[#1f241c] tabular-nums focus:border-[#4f5e48] cursor-pointer"
          >
            {planDays.map((d) => (
              <option key={d.day} value={d.day}>
                اليوم {d.day} · ص {d.pageRange}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onSelectDay(Math.max(1, dayPlan.day - 1))}
            disabled={dayPlan.day === 1}
            aria-label="اليوم السابق"
            className="w-11 h-11 inline-flex items-center justify-center rounded-lg bg-[#fffdf8] border border-[#c5c0ae] text-[#1f241c] hover:bg-[#e7e2d6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectDay(Math.min(planDays.length, dayPlan.day + 1))}
            disabled={dayPlan.day === planDays.length}
            aria-label="اليوم التالي"
            className="w-11 h-11 inline-flex items-center justify-center rounded-lg bg-[#fffdf8] border border-[#c5c0ae] text-[#1f241c] hover:bg-[#e7e2d6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Active Day Sessions Grid */}
      <section className={`grid grid-cols-1 ${gridColsClass} gap-5 items-stretch`}>
        {activeSessionKeys.map((sessionKey, idx) => {
          const meta = settings.sessions[sessionKey];
          if (!meta) return null;
          const detail = getDaySessionDetail(dayPlan, sessionKey);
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

          const isRecommended = guidedStep.targetSession === sessionKey && !done;
          const isHighlighted = highlightedSessionKey === sessionKey;
          const scheduleText = formatSessionScheduleSummary(meta, sessionKey);
          const frameAccent =
            idx % 4 === 1
              ? 'app-frame-accent-blue'
              : idx % 4 === 2
                ? 'app-frame-accent-burgundy'
                : idx % 4 === 3
                  ? 'app-frame-gold'
                  : 'app-frame';

          return (
            <article
              id={`session-card-${sessionKey}`}
              key={sessionKey}
              className={`rounded-xl p-5 flex flex-col justify-between gap-5 transition-all ${
                isHighlighted
                  ? 'bg-[#fcf6e8] border-2 border-[#4f5e48] border-t-[4px] shadow-lg'
                  : done
                    ? 'bg-[#fffdf8] app-frame-done'
                    : isRecommended
                      ? 'bg-[#fcf6e8] border-2 border-[#9a7d52] border-t-[4px] border-t-[#4f5e48] shadow-[0_6px_20px_-6px_rgba(79,94,72,0.22)]'
                      : `bg-[#fffdf8] ${frameAccent}`
              }`}
            >
              <div className="space-y-5">
                {/* Session Header */}
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#e2ddd0]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-bold text-[#1f241c]">{meta.title}</h3>
                      {isRecommended && (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#8f3228] border border-[#6e241c] text-[#fffaf4] text-xs font-bold whitespace-nowrap shadow-xs">
                          ابدأ من هنا
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-[#464b40] flex-wrap">
                      {meta.reminderEnabled !== false && (
                        <Bell className="w-3.5 h-3.5 text-[#9a7d52] shrink-0" aria-hidden="true" />
                      )}
                      <span className="tabular-nums">{scheduleText}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSession(dayPlan.day, sessionKey)}
                    className={`min-h-[42px] px-3.5 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      done
                        ? 'bg-[#4f5e48] text-white hover:bg-[#3f4d39]'
                        : 'bg-[#ebe7dc] text-[#1f241c] hover:bg-[#dcd7c7] border border-[#bfb9a6]'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    {done ? 'منجز' : 'إتمام'}
                  </button>
                </div>

                {/* Assignments */}
                <div className="space-y-4">
                  {/* Fajr Yesterday Review */}
                  {sessionKey === 'fajr' && yesterdayMax > 0 && (
                    <div className="space-y-2.5 pb-4 border-b border-[#e2ddd0]">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold text-[#6b5536] tabular-nums">
                          الأمس القريب (×{yesterdayMax})
                        </span>
                        {dayPlan.day > 1 && (
                          <span className="text-sm font-semibold text-[#464b40] tabular-nums">
                            {steps.yesterday ?? 0} / {yesterdayMax}
                          </span>
                        )}
                      </div>
                      <p className="text-base font-semibold text-[#1f241c] leading-relaxed">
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
                                  aria-label={`سرد الأمس القريب مرة ${n}`}
                                  className={`flex-1 min-h-[42px] rounded-lg text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#7a6544] text-white'
                                      : 'bg-[#f1ede3] text-[#3d3426] hover:bg-[#e5dcc9]'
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
                              className="flex-1 min-h-[42px] rounded-xl bg-[#7a6544] text-white text-sm font-bold disabled:opacity-45 cursor-pointer"
                            >
                              +1 سرد الأمس القريب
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
                              aria-label="إنقاص سرد الأمس القريب"
                              className="w-11 min-h-[42px] rounded-xl bg-[#f1ede3] text-[#3d3426] inline-flex items-center justify-center disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                    </div>
                  )}

                  {/* Primary New Portion */}
                  <div className="space-y-3 pb-4 border-b border-[#e2ddd0]">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-bold text-[#3f4d39] tabular-nums">
                        الجديد (×{repeatTarget})
                      </span>
                      <span className="text-sm font-semibold text-[#464b40] tabular-nums">
                        {steps.repeat} / {repeatTarget}
                      </span>
                    </div>
                    <p className="text-base sm:text-lg font-bold text-[#1f241c] leading-relaxed">
                      {detail.newText}
                    </p>

                    {/* Preparation Actions (Direct Listen / Tafsir / RAM Record) */}
                    {(targets.listen > 0 || targets.tafsir > 0 || targets.record > 0) && (
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        {targets.listen > 0 && (
                          <button
                            type="button"
                            onClick={() => openToolModal('listen', sessionKey)}
                            className={`min-h-[44px] px-1.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                              steps.listen >= targets.listen
                                ? 'bg-[#e3ece0] text-[#2f4528] border border-[#bfd0b9]'
                                : 'bg-[#edeae0] text-[#1f241c] hover:bg-[#e1dcd0] border border-[#c8c2b0]'
                            }`}
                          >
                            {steps.listen >= targets.listen ? (
                              <Check className="w-4 h-4 shrink-0" />
                            ) : (
                              <Headphones className="w-4 h-4 shrink-0 text-[#4f5e48]" />
                            )}
                            <span className="whitespace-nowrap">استماع</span>
                            <span className="tabular-nums text-[11px] font-semibold opacity-85">
                              {steps.listen}/{targets.listen}
                            </span>
                          </button>
                        )}

                        {targets.tafsir > 0 && (
                          <button
                            type="button"
                            onClick={() => openToolModal('tafsir', sessionKey)}
                            className={`min-h-[44px] px-1.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                              steps.tafsir >= targets.tafsir
                                ? 'bg-[#e3ece0] text-[#2f4528] border border-[#bfd0b9]'
                                : 'bg-[#edeae0] text-[#1f241c] hover:bg-[#e1dcd0] border border-[#c8c2b0]'
                            }`}
                          >
                            {steps.tafsir >= targets.tafsir ? (
                              <Check className="w-4 h-4 shrink-0" />
                            ) : (
                              <BookOpen className="w-4 h-4 shrink-0 text-[#6b5536]" />
                            )}
                            <span className="whitespace-nowrap">تفسير</span>
                            <span className="tabular-nums text-[11px] font-semibold opacity-85">
                              {steps.tafsir}/{targets.tafsir}
                            </span>
                          </button>
                        )}

                        {targets.record > 0 && (
                          <button
                            type="button"
                            onClick={() => openToolModal('record', sessionKey)}
                            className={`min-h-[44px] px-1.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                              steps.record >= targets.record
                                ? 'bg-[#e3ece0] text-[#2f4528] border border-[#bfd0b9]'
                                : 'bg-[#edeae0] text-[#1f241c] hover:bg-[#e1dcd0] border border-[#c8c2b0]'
                            }`}
                          >
                            {steps.record >= targets.record ? (
                              <Check className="w-4 h-4 shrink-0" />
                            ) : (
                              <Mic className="w-4 h-4 shrink-0 text-[#8f2424]" />
                            )}
                            <span className="whitespace-nowrap">تسجيل</span>
                            <span className="tabular-nums text-[11px] font-semibold opacity-85">
                              {steps.record}/{targets.record}
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Dynamic Repetition Counter */}
                    <div className="space-y-2.5 pt-1">
                      <div className="h-2 w-full bg-[#dedad0] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#4f5e48] rounded-full transition-transform duration-200 origin-right"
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
                          className="flex-1 min-h-[46px] rounded-xl bg-[#4f5e48] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#3f4d39] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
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
                          className="min-h-[46px] px-4 rounded-xl bg-[#e7e3d8] text-[#1f241c] text-sm font-bold tabular-nums hover:bg-[#dcd7c7] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
                          className="w-11 min-h-[46px] rounded-xl bg-[#edeae0] text-[#1f241c] inline-flex items-center justify-center hover:bg-[#dcd7c7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Dhuhr Far Revision */}
                  {sessionKey === 'dhuhr' && targets.far > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold text-[#2c4a57] tabular-nums">
                          البعيد (×{targets.far})
                        </span>
                        {detail.farPages && (
                          <span className="text-sm text-[#464b40] tabular-nums">
                            ص {detail.farPages}
                          </span>
                        )}
                      </div>
                      <p className="text-base font-semibold text-[#1f241c] leading-relaxed">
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
                        className={`w-full min-h-[44px] rounded-xl text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                          (steps.far ?? 0) >= targets.far
                            ? 'bg-[#dde6ea] text-[#1f353e]'
                            : 'bg-[#edeae0] text-[#1f241c] hover:bg-[#e1dcd0]'
                        }`}
                      >
                        {(steps.far ?? 0) >= targets.far && <Check className="w-4 h-4" />}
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
                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold text-[#6e342a] tabular-nums">
                          الربط القريب (×{targets.nearLink})
                        </span>
                        {detail.isFinalPlan && (
                          <span className="text-sm font-bold text-[#3f4d39]">ختم الخطة</span>
                        )}
                      </div>
                      <p className="text-base font-semibold text-[#1f241c] leading-relaxed">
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
                        className={`w-full min-h-[44px] rounded-xl text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                          (steps.nearLink ?? 0) >= targets.nearLink
                            ? 'bg-[#f0e2de] text-[#54251d]'
                            : 'bg-[#edeae0] text-[#1f241c] hover:bg-[#e1dcd0]'
                        }`}
                      >
                        {(steps.nearLink ?? 0) >= targets.nearLink && (
                          <Check className="w-4 h-4" />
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

              {/* Quiet footer reset */}
              <div className="flex justify-end pt-3 border-t border-[#e2ddd0]">
                <button
                  type="button"
                  onClick={() => onResetSessionSteps(dayPlan.day, sessionKey)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#464b40] hover:text-[#8f2424] transition-colors cursor-pointer rounded-lg px-2.5 py-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>تصفير</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Simple Personal Note */}
      <section className="bg-[#fffdf8] app-frame-subtle rounded-xl p-5 space-y-3">
        <h3 className="text-base font-bold text-[#1f241c]">
          ملاحظات اليوم {dayPlan.day}
        </h3>
        <textarea
          value={progress?.note ?? ''}
          onChange={(e) => onUpdateDayNote(dayPlan.day, e.target.value)}
          rows={2}
          placeholder="دوّن أي آية أو موضع متشابه احتاج تكراراً اليوم..."
          className="w-full rounded-xl border border-[#bdb7a2] bg-[#f8f6f0] px-4 py-3 text-base text-[#1f241c] placeholder:text-[#5c5f55] focus:bg-[#fffdf8] focus:border-[#4f5e48] resize-y"
        />
      </section>

      {toolModal && (
        <PortionToolsModal
          isOpen={true}
          mode={toolModal.mode}
          sessionTitle={toolModal.sessionTitle}
          portionLabel={toolModal.portionLabel}
          startPage={dayPlan.startPage}
          endPage={dayPlan.endPage}
          currentCount={
            progress?.steps[toolModal.sessionKey]?.[toolModal.mode] ?? 0
          }
          targetCount={targets[toolModal.mode]}
          onClose={() => setToolModal(null)}
          onCompleteStep={(completedMode) => {
            const current =
              progress?.steps[toolModal.sessionKey]?.[completedMode] ?? 0;
            const max = targets[completedMode];
            if (current < max) {
              onUpdateStepCount(
                dayPlan.day,
                toolModal.sessionKey,
                completedMode,
                current + 1,
                max
              );
            }
          }}
        />
      )}
    </div>
  );
}
