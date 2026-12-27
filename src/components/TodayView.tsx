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
  onOpenMushaf: (page: number, options?: { source?: 'kfgqpc' | 'text'; showTafsir?: boolean }) => void;
  onOpenTest: () => void;
  onOpenKhatmah: () => void;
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
  onOpenKhatmah,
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
        detail: 'يمكنك الآن تثبيت الحفظ عبر جدول ختم الأسبوعين أو خوض اختبار سرد شامل.',
        primaryLabel: 'الانتقال لجدول الختم',
        primaryIcon: 'sparkles' as const,
        onPrimary: onOpenKhatmah,
        secondaryLabel: 'اختبار شامل للخطة',
        onSecondary: onOpenTest,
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

    const sessionIdx = activeSessionKeys.indexOf(sKey);
    const scrollToCard = () => {
      const el = document.getElementById(`session-card-${sKey}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    if (sKey === 'fajr' && dayPlan.day > 1 && targets.yesterday > 0 && (sSteps.yesterday ?? 0) < targets.yesterday) {
      const left = targets.yesterday - (sSteps.yesterday ?? 0);
      return {
        badge: `الخطوة ${sessionIdx + 1} · ${sMeta.title}`,
        title: `ابدأ بسرد ورد الأمس غيباً (متبقي ${left} مرات)`,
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
        badge: `الخطوة ${sessionIdx + 1} · ${sMeta.title}`,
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
        badge: `الخطوة ${sessionIdx + 1} · ${sMeta.title}`,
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
        badge: `الخطوة ${sessionIdx + 1} · ${sMeta.title}`,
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
        badge: `الخطوة ${sessionIdx + 1} · ${sMeta.title}`,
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
        badge: `الخطوة ${sessionIdx + 1} · ${sMeta.title}`,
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
        badge: `الخطوة ${sessionIdx + 1} · ${sMeta.title}`,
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
      badge: `الخطوة ${sessionIdx + 1} · ${sMeta.title}`,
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
            <h1 className="text-xl font-bold tracking-tight text-[#30332b] sm:text-2xl leading-snug truncate">
              {displayTitle}
            </h1>
            <p className="text-xs text-[#5c5b4f] truncate">
              {settings.ownerName.trim()
                ? `${settings.ownerName.trim()} · ${stats.scopeLabel}`
                : stats.scopeLabel}
            </p>
          </div>
          {selectedDay !== stats.firstIncompleteDay && (
            <button
              type="button"
              onClick={() => onSelectDay(stats.firstIncompleteDay)}
              className="px-2.5 h-8 text-[11px] font-semibold text-[#5b6b54] bg-[#fffdf8] border border-[#c1bc9e] rounded-lg hover:bg-[#e7e6dc] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54] self-start sm:self-auto"
            >
              العودة لليوم الحالي ({stats.firstIncompleteDay})
            </button>
          )}
        </div>

        {/* Guided Wird Action Card ("مرشد الشروع في الورد") */}
        <div className="bg-gradient-to-l from-[#5b6b54] via-[#66765e] to-[#4a5844] app-frame-hero rounded-2xl p-5 sm:p-6 text-[#faf8f1] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#dccaa5]">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>{guidedStep.badge}</span>
              <span className="text-[#e0ddd1]/70" aria-hidden="true">·</span>
              <span className="text-[#e0ddd1] tabular-nums">
                اليوم {dayPlan.day} (ص {dayPlan.pageRange})
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold leading-snug">
              {guidedStep.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#e0ddd1] leading-relaxed">
              {guidedStep.detail}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={guidedStep.onPrimary}
              className="h-9 px-3.5 rounded-lg bg-[#a88c62] hover:bg-[#b5996e] text-[#2b2e26] text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              {guidedStep.primaryIcon === 'book' && <BookOpen className="w-3.5 h-3.5" />}
              {guidedStep.primaryIcon === 'mic' && <Mic className="w-3.5 h-3.5" />}
              {guidedStep.primaryIcon === 'plus' && <Plus className="w-3.5 h-3.5" />}
              {guidedStep.primaryIcon === 'check' && <Check className="w-3.5 h-3.5" />}
              {guidedStep.primaryIcon === 'sparkles' && <Sparkles className="w-3.5 h-3.5" />}
              {guidedStep.primaryIcon === 'next' && <ChevronLeft className="w-3.5 h-3.5" />}
              <span>{guidedStep.primaryLabel}</span>
            </button>

            <button
              type="button"
              onClick={guidedStep.onSecondary}
              className="h-9 px-3 rounded-lg bg-white/12 hover:bg-white/20 text-[#faf8f1] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{guidedStep.secondaryLabel}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Clean Compact Day Navigator */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-lg font-bold text-[#30332b] whitespace-nowrap">
            اليوم {dayPlan.day}
          </h2>
          <span className="text-sm text-[#5c5b4f] tabular-nums whitespace-nowrap">
            ص {dayPlan.pageRange}
          </span>
          {calendarDate && (
            <>
              <span className="text-[#bfb9a4] hidden sm:inline" aria-hidden="true">·</span>
              <span className="text-sm text-[#5c5b4f] whitespace-nowrap truncate hidden sm:inline">
                {calendarDate}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <select
            value={dayPlan.day}
            onChange={(e) => onSelectDay(Number(e.target.value))}
            aria-label="الانتقال إلى يوم محدد"
            className="h-8 rounded-lg border border-[#cfc9b8] bg-[#fffdf8] px-2 text-[11px] font-semibold text-[#383b31] tabular-nums focus:border-[#5b6b54] focus:outline-none cursor-pointer"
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
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-[#fffdf8] border border-[#cfc9b8] text-[#383b31] hover:bg-[#e3dfd3] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectDay(Math.min(planDays.length, dayPlan.day + 1))}
            disabled={dayPlan.day === planDays.length}
            aria-label="اليوم التالي"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-[#fffdf8] border border-[#cfc9b8] text-[#383b31] hover:bg-[#e3dfd3] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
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
              className={`bg-[#fffdf8] rounded-xl p-5 flex flex-col justify-between gap-5 transition-all ${
                isHighlighted
                  ? 'app-frame-gold ring-2 ring-[#5b6b54] shadow-lg'
                  : done
                    ? 'app-frame-done'
                    : isRecommended
                      ? 'app-frame-gold ring-2 ring-[#a88c62]/40'
                      : frameAccent
              }`}
            >
              <div className="space-y-5">
                {/* Session Header */}
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#e5e2d6]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-[#30332b]">{meta.title}</h3>
                      {isRecommended && (
                        <span className="px-2 py-0.5 rounded bg-[#ede5d2] text-[#5a4a33] text-[10px] font-bold">
                          ابدأ من هنا
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#616054] flex-wrap">
                      {meta.reminderEnabled !== false && (
                        <Bell className="w-3 h-3 text-[#a88c62] shrink-0" aria-hidden="true" />
                      )}
                      <span className="tabular-nums">{scheduleText}</span>
                    </div>
                    <p className="text-xs text-[#5c5b4f]">
                      {done ? 'أُنجز هذا الموعد بحمد الله' : 'وجهان من الحفظ الجديد والمراجعة'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSession(dayPlan.day, sessionKey)}
                    className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54] ${
                      done
                        ? 'bg-[#5b6b54] text-white hover:bg-[#4a5844]'
                        : 'bg-[#e5e2d6] text-[#373a30] hover:bg-[#d1ccbc] border border-[#c5c0ae]'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                    {done ? 'منجز' : 'إتمام'}
                  </button>
                </div>

                {/* Assignments */}
                <div className="space-y-4">
                  {/* Fajr Yesterday Review */}
                  {sessionKey === 'fajr' && yesterdayMax > 0 && (
                    <div className="space-y-2 pb-4 border-b border-[#e5e2d6]">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[#7a6544] tabular-nums">
                          الأمس (×{yesterdayMax})
                        </span>
                        {dayPlan.day > 1 && (
                          <span className="text-xs text-[#5f5e52] tabular-nums">
                            {steps.yesterday ?? 0} / {yesterdayMax}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[#32352c] leading-relaxed">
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
                                  className={`flex-1 h-8 rounded-md text-[11px] font-semibold tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a6544] ${
                                    active
                                      ? 'bg-[#8d7550] text-white'
                                      : 'bg-[#f5f3ee] text-[#564d3b] hover:bg-[#ebe4d4]'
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
                              className="flex-1 h-8 rounded-lg bg-[#8d7550] text-white text-[11px] font-semibold disabled:opacity-45 cursor-pointer"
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
                              className="w-8 h-8 rounded-lg bg-[#f5f3ee] text-[#564d3b] inline-flex items-center justify-center disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                    </div>
                  )}

                  {/* Primary New Portion */}
                  <div className="space-y-3 pb-4 border-b border-[#e5e2d6]">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#5b6b54] tabular-nums">
                        الجديد (×{repeatTarget})
                      </span>
                      <span className="text-xs text-[#5f5e52] tabular-nums">
                        {steps.repeat} / {repeatTarget} تكرار
                      </span>
                    </div>
                    <p className="text-base font-semibold text-[#30332b] leading-relaxed">
                      {detail.newText}
                    </p>

                    {/* Preparation Actions (Direct Listen / Tafsir / RAM Record) */}
                    {(targets.listen > 0 || targets.tafsir > 0 || targets.record > 0) && (
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        {targets.listen > 0 && (
                          <button
                            type="button"
                            onClick={() => openToolModal('listen', sessionKey)}
                            className={`h-8 px-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54] ${
                              steps.listen >= targets.listen
                                ? 'bg-[#e8eee3] text-[#5b6b54]'
                                : 'bg-[#edeae0] text-[#3d4036] hover:bg-[#e7e6dc] border border-[#d2cdbd]/80'
                            }`}
                          >
                            {steps.listen >= targets.listen ? (
                              <Check className="w-3 h-3 shrink-0" />
                            ) : (
                              <Headphones className="w-3 h-3 shrink-0 text-[#5b6b54]" />
                            )}
                            <span className="whitespace-nowrap">استماع</span>
                            <span className="tabular-nums text-[10px] opacity-80">
                              {steps.listen}/{targets.listen}
                            </span>
                          </button>
                        )}

                        {targets.tafsir > 0 && (
                          <button
                            type="button"
                            onClick={() => openToolModal('tafsir', sessionKey)}
                            className={`h-8 px-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54] ${
                              steps.tafsir >= targets.tafsir
                                ? 'bg-[#e8eee3] text-[#5b6b54]'
                                : 'bg-[#edeae0] text-[#3d4036] hover:bg-[#e7e6dc] border border-[#d2cdbd]/80'
                            }`}
                          >
                            {steps.tafsir >= targets.tafsir ? (
                              <Check className="w-3 h-3 shrink-0" />
                            ) : (
                              <BookOpen className="w-3 h-3 shrink-0 text-[#7a6544]" />
                            )}
                            <span className="whitespace-nowrap">تفسير</span>
                            <span className="tabular-nums text-[10px] opacity-80">
                              {steps.tafsir}/{targets.tafsir}
                            </span>
                          </button>
                        )}

                        {targets.record > 0 && (
                          <button
                            type="button"
                            onClick={() => openToolModal('record', sessionKey)}
                            className={`h-8 px-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54] ${
                              steps.record >= targets.record
                                ? 'bg-[#e8eee3] text-[#5b6b54]'
                                : 'bg-[#edeae0] text-[#3d4036] hover:bg-[#e7e6dc] border border-[#d2cdbd]/80'
                            }`}
                          >
                            {steps.record >= targets.record ? (
                              <Check className="w-3 h-3 shrink-0" />
                            ) : (
                              <Mic className="w-3 h-3 shrink-0 text-[#9b2c2c]" />
                            )}
                            <span className="whitespace-nowrap">تسجيل</span>
                            <span className="tabular-nums text-[10px] opacity-80">
                              {steps.record}/{targets.record}
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Dynamic Repetition Counter */}
                    <div className="space-y-2 pt-1">
                      <div className="h-1.5 w-full bg-[#dcd9cc] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#5b6b54] rounded-full transition-transform duration-200 origin-right"
                          style={{ transform: `scaleX(${Math.max(0.005, repeatPct / 100)})` }}
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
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
                          className="flex-1 h-8 rounded-lg bg-[#5b6b54] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#4a5844] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54]"
                        >
                          <Plus className="w-3 h-3" />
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
                          className="h-8 px-2.5 rounded-lg bg-[#e7e6dc] text-[#5b6b54] text-[11px] font-semibold tabular-nums hover:bg-[#ddd0bf] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54]"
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
                          className="w-8 h-8 rounded-lg bg-[#eeebe2] text-[#505246] inline-flex items-center justify-center hover:bg-[#d1ccbc] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Dhuhr Far Revision */}
                  {sessionKey === 'dhuhr' && targets.far > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[#3f5d6b] tabular-nums">
                          البعيد (×{targets.far})
                        </span>
                        {detail.farPages && (
                          <span className="text-xs text-[#5f5e52] tabular-nums">
                            ص {detail.farPages}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[#32352c] leading-relaxed">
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
                        className={`w-full h-8 rounded-lg text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3f5d6b] tabular-nums ${
                          (steps.far ?? 0) >= targets.far
                            ? 'bg-[#e6ecee] text-[#2c434d]'
                            : 'bg-[#edeae0] text-[#505246] hover:bg-[#ece4d2]'
                        }`}
                      >
                        {(steps.far ?? 0) >= targets.far && <Check className="w-3 h-3" />}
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
                        <span className="text-xs font-semibold text-[#803f34] tabular-nums">
                          الربط القريب (×{targets.nearLink})
                        </span>
                        {detail.isFinalPlan && (
                          <span className="text-xs font-medium text-[#5b6b54]">ختم الخطة</span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[#32352c] leading-relaxed">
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
                        className={`w-full h-8 rounded-lg text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#803f34] tabular-nums ${
                          (steps.nearLink ?? 0) >= targets.nearLink
                            ? 'bg-[#f4eae7] text-[#612e25]'
                            : 'bg-[#edeae0] text-[#505246] hover:bg-[#ece4d2]'
                        }`}
                      >
                        {(steps.nearLink ?? 0) >= targets.nearLink && (
                          <Check className="w-3 h-3" />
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
              <div className="flex justify-end pt-3 border-t border-[#e5e2d6] text-xs">
                <button
                  type="button"
                  onClick={() => onResetSessionSteps(dayPlan.day, sessionKey)}
                  className="inline-flex items-center gap-1 text-[#616054] hover:text-[#9c2f2f] transition-colors cursor-pointer rounded px-1 py-0.5"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>تصفير</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Simple Personal Note */}
      <section className="bg-[#fffdf8] app-frame-subtle rounded-xl p-4 sm:p-5 space-y-2.5">
        <h3 className="text-sm font-bold text-[#30332b]">
          ملاحظات اليوم {dayPlan.day}
        </h3>
        <textarea
          value={progress?.note ?? ''}
          onChange={(e) => onUpdateDayNote(dayPlan.day, e.target.value)}
          rows={2}
          placeholder="دوّن أي آية أو موضع متشابه احتاج تكراراً اليوم..."
          className="w-full rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3.5 py-2.5 text-sm text-[#30332b] placeholder:text-[#7d7a6e] focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15 resize-y"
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
