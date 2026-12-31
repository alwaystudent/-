import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Headphones,
  Lock,
  Mic,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  formatDateLocalized,
  formatDaysSummaryLocalized,
  formatTime12hLocalized,
  translatePlanOrScopeTitle,
  translateSessionTitle,
  useI18n,
} from '../i18n';
import { DayPlan, DayProgress, PlanSettings, SessionKey, SessionSteps } from '../types/plan';
import { getDaySessionDetail, normalizeSessionTime } from '../utils/sessionSchedule';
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

  const { t, lang, isRTL } = useI18n();
  const PrevChevron = isRTL ? ChevronRight : ChevronLeft;
  const NextChevron = isRTL ? ChevronLeft : ChevronRight;
  const targets = settings.targets;
  const dayPlan = planDays.find((d) => d.day === selectedDay) ?? planDays[0];
  const progress = daysProgress[dayPlan.day];
  const [toolModal, setToolModal] = useState<{
    mode: PortionToolMode;
    sessionKey: SessionKey;
    sessionTitle: string;
    portionLabel: string;
  } | null>(null);
  const [completedPromptSession, setCompletedPromptSession] = useState<{
    sessionKey: SessionKey;
    title: string;
  } | null>(null);
  const [lockedPrompt, setLockedPrompt] = useState<{
    title: string;
    message: string;
    blockerSessionKey?: SessionKey;
    blockerDay?: number;
    blockerLabel: string;
  } | null>(null);

  useEffect(() => {
    if (!completedPromptSession && !lockedPrompt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCompletedPromptSession(null);
        setLockedPrompt(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [completedPromptSession, lockedPrompt]);

  const getBlockingSessionKey = (sessionKey: SessionKey): SessionKey | null => {
    const idx = activeSessionKeys.indexOf(sessionKey);
    if (idx <= 0) return null;
    for (let j = 0; j < idx; j++) {
      const prevKey = activeSessionKeys[j];
      if (!progress?.completed[prevKey]) return prevKey;
    }
    return null;
  };

  const openLockedPromptForSession = (sessionKey: SessionKey, blockerKey: SessionKey) => {
    const targetTitle = translateSessionTitle(lang, sessionKey, settings.sessions[sessionKey]?.title);
    const blockerTitle = translateSessionTitle(lang, blockerKey, settings.sessions[blockerKey]?.title);
    setLockedPrompt({
      title: t('today.wirdLockedTitle'),
      message: t('today.wirdLockedMsg', { target: targetTitle, blocker: blockerTitle }),
      blockerSessionKey: blockerKey,
      blockerLabel: t('today.goToSession', { title: blockerTitle }),
    });
  };

  const openToolModal = (mode: PortionToolMode, sessionKey: SessionKey) => {
    const meta = settings.sessions[sessionKey];
    const title = translateSessionTitle(lang, sessionKey, meta?.title);
    const blockerKey = getBlockingSessionKey(sessionKey);
    if (blockerKey && !progress?.completed[sessionKey]) {
      openLockedPromptForSession(sessionKey, blockerKey);
      return;
    }
    if (progress?.completed[sessionKey]) {
      setCompletedPromptSession({ sessionKey, title });
      return;
    }
    setToolModal({
      mode,
      sessionKey,
      sessionTitle: title,
      portionLabel: getDaySessionDetail(dayPlan, sessionKey).newText,
    });
  };

  const calendarDate = formatDateLocalized(lang, startDate, dayPlan.day - 1);
  const displayTitle = translatePlanOrScopeTitle(lang, settings.customPlanTitle);
  const displayScopeLabel = translatePlanOrScopeTitle(lang, stats.scopeLabel);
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
        badge: t('guided.planDoneBadge'),
        title: t('guided.planDoneTitle'),
        detail: t('guided.planDoneDetail'),
        primaryLabel: t('guided.planDonePrimary'),
        primaryIcon: 'sparkles' as const,
        onPrimary: onOpenTest,
        secondaryLabel: t('guided.planDoneSecondary'),
        onSecondary: () => onSelectDay(1),
        targetSession: null as SessionKey | null,
      };
    }

    if (isDayComplete) {
      const nextDayNum =
        dayPlan.day < planDays.length ? dayPlan.day + 1 : stats.firstIncompleteDay;
      return {
        badge: t('guided.dayDoneBadge', { day: dayPlan.day }),
        title: t('guided.dayDoneTitle', { day: dayPlan.day }),
        detail:
          dayPlan.day < planDays.length
            ? t('guided.dayDoneDetailNext', { next: nextDayNum })
            : t('guided.dayDoneDetailLast'),
        primaryLabel:
          dayPlan.day < planDays.length
            ? t('guided.startDay', { day: nextDayNum })
            : t('guided.goToDay', { day: stats.firstIncompleteDay }),
        primaryIcon: 'next' as const,
        onPrimary: () => onSelectDay(nextDayNum),
        secondaryLabel: t('guided.testToday'),
        onSecondary: onOpenTest,
        targetSession: null as SessionKey | null,
      };
    }

    const sKey = nextIncompleteSessionKey;
    const sMeta = settings.sessions[sKey] ?? { title: sKey, subtitle: '', short: '', enabled: true, khatmahPages: 0 };
    const sTitle = translateSessionTitle(lang, sKey, sMeta.title);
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
        badge: sTitle,
        title: t('guided.yesterdayTitle', { left }),
        detail: sDetail.yesterdayText || t('guided.yesterdayDetailFallback', { day: dayPlan.day - 1 }),
        primaryLabel: t('guided.yesterdayPrimary'),
        primaryIcon: 'mic' as const,
        onPrimary: onOpenTest,
        secondaryLabel: t('guided.yesterdaySecondary'),
        onSecondary: () => onOpenMushaf(dayPlan.startPage),
        targetSession: sKey,
      };
    }

    if (targets.listen > 0 && sSteps.listen < targets.listen) {
      return {
        badge: sTitle,
        title: t('guided.listenTitle', { text: sDetail.newText }),
        detail: t('guided.listenDetail', { range: dayPlan.pageRange }),
        primaryLabel: t('guided.listenPrimary'),
        primaryIcon: 'book' as const,
        onPrimary: () => openToolModal('listen', sKey),
        secondaryLabel: t('guided.listenSecondary'),
        onSecondary: () => onOpenMushaf(dayPlan.startPage),
        targetSession: sKey,
      };
    }

    if (targets.tafsir > 0 && sSteps.tafsir < targets.tafsir) {
      return {
        badge: sTitle,
        title: t('guided.tafsirTitle'),
        detail: t('guided.tafsirDetail', { text: sDetail.newText, range: dayPlan.pageRange }),
        primaryLabel: t('guided.tafsirPrimary'),
        primaryIcon: 'book' as const,
        onPrimary: () => openToolModal('tafsir', sKey),
        secondaryLabel: t('guided.tafsirSecondary'),
        onSecondary: () =>
          onUpdateStepCount(dayPlan.day, sKey, 'tafsir', targets.tafsir, targets.tafsir),
        targetSession: sKey,
      };
    }

    if (targets.record > 0 && sSteps.record < targets.record) {
      const left = targets.record - sSteps.record;
      return {
        badge: sTitle,
        title: t('guided.recordTitle', { left }),
        detail: t('guided.recordDetail'),
        primaryLabel: t('guided.recordPrimary'),
        primaryIcon: 'mic' as const,
        onPrimary: () => openToolModal('record', sKey),
        secondaryLabel: t('guided.recordSecondary'),
        onSecondary: onOpenTest,
        targetSession: sKey,
      };
    }

    if (targets.repeat > 0 && sSteps.repeat < targets.repeat) {
      const left = targets.repeat - sSteps.repeat;
      return {
        badge: sTitle,
        title: t('guided.repeatTitle', { count: sSteps.repeat, max: targets.repeat }),
        detail: t('guided.repeatDetail', { text: sDetail.newText, left }),
        primaryLabel: t('guided.repeatPrimary'),
        primaryIcon: 'plus' as const,
        onPrimary: () =>
          onUpdateStepCount(dayPlan.day, sKey, 'repeat', sSteps.repeat + 1, targets.repeat),
        secondaryLabel: t('guided.repeatSecondary'),
        onSecondary: onOpenTest,
        targetSession: sKey,
      };
    }

    if (sKey === 'dhuhr' && targets.far > 0 && (sSteps.far ?? 0) < targets.far) {
      return {
        badge: sTitle,
        title: t('guided.farTitle'),
        detail: sDetail.farText || t('guided.farDetailFallback'),
        primaryLabel: t('guided.farPrimary'),
        primaryIcon: 'book' as const,
        onPrimary: () => {
          const farMatch = sDetail.farPages?.match(/\d+/);
          const targetP = farMatch ? Math.max(1, Math.min(604, Number(farMatch[0]))) : dayPlan.startPage;
          onOpenMushaf(targetP);
        },
        secondaryLabel: t('guided.farSecondary'),
        onSecondary: () =>
          onUpdateStepCount(dayPlan.day, sKey, 'far', targets.far, targets.far),
        targetSession: sKey,
      };
    }

    if (sKey === 'isha' && targets.nearLink > 0 && (sSteps.nearLink ?? 0) < targets.nearLink) {
      return {
        badge: sTitle,
        title: t('guided.nearTitle'),
        detail: sDetail.nearLinkText || t('guided.nearDetailFallback'),
        primaryLabel: t('guided.nearPrimary'),
        primaryIcon: 'mic' as const,
        onPrimary: onOpenTest,
        secondaryLabel: t('guided.nearSecondary'),
        onSecondary: () =>
          onUpdateStepCount(dayPlan.day, sKey, 'nearLink', targets.nearLink, targets.nearLink),
        targetSession: sKey,
      };
    }

    return {
      badge: sTitle,
      title: t('guided.finishTitle', { title: sTitle }),
      detail: t('guided.finishDetail'),
      primaryLabel: t('guided.finishPrimary', { title: sTitle }),
      primaryIcon: 'check' as const,
      onPrimary: () => onToggleSession(dayPlan.day, sKey),
      secondaryLabel: t('guided.finishSecondary'),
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
                ? `${settings.ownerName.trim()} · ${displayScopeLabel}`
                : displayScopeLabel}
            </p>
          </div>
          {selectedDay !== stats.firstIncompleteDay && (
            <button
              type="button"
              onClick={() => onSelectDay(stats.firstIncompleteDay)}
              className="px-4 h-10 text-sm font-bold text-[#2c3828] bg-[#fffdf8] border border-[#bdb7a2] rounded-lg hover:bg-[#e7e6dc] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              {t('today.returnCurrentDay', { day: stats.firstIncompleteDay })}
            </button>
          )}
        </div>

        {/* Guided Wird Action Card ("مرشد الشروع في الورد") */}
        <div className="relative pt-5">
          <span className="inline-flex -translate-x-1/2 absolute top-0 left-1/2 z-10 items-center gap-1.5 px-5 py-1.5 rounded-full bg-[#e3cfa6] border-2 border-[#4f5e48] text-[#1f241c] text-base sm:text-lg font-bold shadow-sm whitespace-nowrap">
            <Compass className="w-5 h-5 shrink-0" />
            <span>{t('today.requiredOfYou')}</span>
          </span>

          <div className="bg-gradient-to-l from-[#4f5e48] to-[#3f4d39] app-frame-hero rounded-2xl px-5 sm:px-6 pt-8 pb-5 sm:pb-6 text-[#faf8f1] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 min-w-0 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-sm sm:text-base font-semibold text-[#f3e6c7]">
                <span>{guidedStep.badge}</span>
                <span className="text-[#e7e4d8]/80" aria-hidden="true">·</span>
                <span className="text-[#faf8f1] tabular-nums">
                  {t('common.dayNum', { n: dayPlan.day })} ({t('common.pageShort', { range: dayPlan.pageRange })})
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
              {guidedStep.primaryIcon === 'next' && <NextChevron className="w-4 h-4" />}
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
            {t('common.dayNum', { n: dayPlan.day })}
          </h2>
          <span className="text-base font-semibold text-[#464b40] tabular-nums whitespace-nowrap">
            {t('common.pageShort', { range: dayPlan.pageRange })}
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
            onChange={(e) => {
              const targetDay = Number(e.target.value);
              if (!isWholePlanComplete && targetDay > stats.firstIncompleteDay) {
                setLockedPrompt({
                  title: t('today.dayLockedTitle'),
                  message: t('today.dayLockedMsg', {
                    target: targetDay,
                    current: stats.firstIncompleteDay,
                  }),
                  blockerDay: stats.firstIncompleteDay,
                  blockerLabel: t('today.backToDay', { day: stats.firstIncompleteDay }),
                });
                return;
              }
              onSelectDay(targetDay);
            }}
            aria-label={t('today.jumpDayAria')}
            className="h-11 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm font-bold text-[#1f241c] tabular-nums focus:border-[#4f5e48] cursor-pointer"
          >
            {planDays.map((d) => {
              const dayLocked = !isWholePlanComplete && d.day > stats.firstIncompleteDay;
              return (
                <option key={d.day} value={d.day}>
                  {dayLocked ? '🔒 ' : ''}
                  {t('common.dayNum', { n: d.day })} · {t('common.pageShort', { range: d.pageRange })}
                </option>
              );
            })}
          </select>
          <button
            type="button"
            onClick={() => onSelectDay(Math.max(1, dayPlan.day - 1))}
            disabled={dayPlan.day === 1}
            aria-label={t('today.prevDay')}
            className="w-11 h-11 inline-flex items-center justify-center rounded-lg bg-[#fffdf8] border border-[#c5c0ae] text-[#1f241c] hover:bg-[#e7e2d6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <PrevChevron className="w-5 h-5" />
          </button>
          {(() => {
            const nextDayNum = Math.min(planDays.length, dayPlan.day + 1);
            const nextDayLocked =
              !isWholePlanComplete &&
              dayPlan.day < planDays.length &&
              nextDayNum > stats.firstIncompleteDay;
            return (
              <button
                type="button"
                aria-disabled={nextDayLocked}
                onClick={() => {
                  if (nextDayLocked) {
                    setLockedPrompt({
                      title: t('today.nextDayLockedTitle'),
                      message: t('today.dayLockedMsg', {
                        target: nextDayNum,
                        current: stats.firstIncompleteDay,
                      }),
                      blockerDay: stats.firstIncompleteDay,
                      blockerLabel: t('today.completeDay', { day: stats.firstIncompleteDay }),
                    });
                    return;
                  }
                  onSelectDay(nextDayNum);
                }}
                disabled={dayPlan.day === planDays.length}
                aria-label={nextDayLocked ? t('today.nextDayLocked') : t('today.nextDay')}
                title={
                  nextDayLocked
                    ? t('today.opensAfterDay', { day: stats.firstIncompleteDay })
                    : t('today.nextDay')
                }
                className={`w-11 h-11 inline-flex items-center justify-center rounded-lg border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  nextDayLocked
                    ? 'bg-[#e3dfd4] border-[#bfb9a8] text-[#5b5649] cursor-not-allowed'
                    : 'bg-[#fffdf8] border-[#c5c0ae] text-[#1f241c] hover:bg-[#e7e2d6] cursor-pointer'
                }`}
              >
                {nextDayLocked ? <Lock className="w-4 h-4" /> : <NextChevron className="w-5 h-5" />}
              </button>
            );
          })()}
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
          const blockerKey = done ? null : getBlockingSessionKey(sessionKey);
          const isLocked = blockerKey !== null;
          const sessionTitle = translateSessionTitle(lang, sessionKey, meta.title);
          const blockerTitle = blockerKey
            ? translateSessionTitle(lang, blockerKey, settings.sessions[blockerKey]?.title)
            : '';
          const timeStr = formatTime12hLocalized(lang, normalizeSessionTime(meta.time, sessionKey));
          const daysStr = formatDaysSummaryLocalized(
            lang,
            meta.days,
            meta.repeatWeekly === true,
            meta.onceDate
          );
          const scheduleText = `${timeStr} · ${daysStr}`;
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
              className={`relative rounded-xl p-5 flex flex-col justify-between gap-5 transition-all ${
                isLocked
                  ? 'bg-[#ece9e0] border border-[#c6c1b2] border-t-[3px] border-t-[#8d8676] overflow-hidden'
                  : isHighlighted
                    ? 'bg-[#fcf6e8] border-2 border-[#4f5e48] border-t-[4px] shadow-lg'
                    : done
                      ? 'app-frame-done'
                      : isRecommended
                        ? 'bg-[#fcf6e8] border-2 border-[#9a7d52] border-t-[4px] border-t-[#4f5e48] shadow-[0_6px_20px_-6px_rgba(79,94,72,0.22)]'
                        : `bg-[#fffdf8] ${frameAccent}`
              }`}
            >
              <div className="space-y-4">
                {/* Session Header */}
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#e2ddd0]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3
                        className={`text-lg font-bold ${
                          isLocked
                            ? 'text-[#4e4b41]'
                            : done
                              ? 'text-[#2f342b]'
                              : 'text-[#1f241c]'
                        }`}
                      >
                        {sessionTitle}
                      </h3>
                      {isRecommended && (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#8f3228] border border-[#6e241c] text-[#fffaf4] text-xs font-bold whitespace-nowrap shadow-xs">
                          {t('today.startHere')}
                        </span>
                      )}
                      {done && (
                        <span className="px-2 py-0.5 rounded-md bg-[#d4d8cc] border border-[#b6bea9] text-[#2f402a] text-xs font-bold whitespace-nowrap">
                          {t('today.completedBadge')}
                        </span>
                      )}
                      {isLocked && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#d8d3c5] border border-[#bcb6a6] text-[#454137] text-xs font-bold whitespace-nowrap">
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>{t('today.lockedBadge')}</span>
                        </span>
                      )}
                    </div>
                    <div
                      className={`flex items-center gap-1.5 text-xs text-[#464b40] flex-wrap ${
                        done ? 'done-soft-text' : isLocked ? 'opacity-70' : ''
                      }`}
                    >
                      {meta.reminderEnabled !== false && (
                        <Bell
                          className={`w-3.5 h-3.5 shrink-0 ${
                            done || isLocked ? 'text-[#878477]' : 'text-[#9a7d52]'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <span className="tabular-nums">{scheduleText}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-done-toggle={done ? 'true' : undefined}
                    aria-disabled={done || isLocked}
                    onClick={() => {
                      if (isLocked && blockerKey) {
                        openLockedPromptForSession(sessionKey, blockerKey);
                        return;
                      }
                      if (done) {
                        setCompletedPromptSession({ sessionKey, title: sessionTitle });
                        return;
                      }
                      onToggleSession(dayPlan.day, sessionKey);
                    }}
                    className={`min-h-[42px] px-3.5 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      isLocked
                        ? 'bg-[#d8d3c5] text-[#4c483d] border border-[#bbb5a4] cursor-not-allowed'
                        : done
                          ? 'bg-[#63725b]/80 text-[#f8f7f2] border border-[#52604b]/70 cursor-not-allowed'
                          : 'bg-[#ebe7dc] text-[#1f241c] hover:bg-[#dcd7c7] border border-[#bfb9a6] cursor-pointer'
                    }`}
                  >
                    {isLocked ? (
                      <>
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>{t('today.lockedBadge')}</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>{done ? t('today.doneBtn') : t('today.completeBtn')}</span>
                      </>
                    )}
                  </button>
                </div>

                {isLocked && blockerKey && (
                  <button
                    type="button"
                    onClick={() => openLockedPromptForSession(sessionKey, blockerKey)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#e1ddd0] hover:bg-[#d7d2c3] border border-[#c3bda9] px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#3f3c32] transition-colors cursor-pointer"
                  >
                    <Lock className="w-4 h-4 text-[#6d6657] shrink-0" />
                    <span>{t('today.opensAfterSession', { title: blockerTitle })}</span>
                  </button>
                )}

                {/* Assignments */}
                <div
                  className={`space-y-4 ${
                    done
                      ? 'done-dim-content done-soft-text'
                      : isLocked
                        ? 'opacity-50 pointer-events-none select-none'
                        : ''
                  }`}
                >
                  {/* Fajr Yesterday Review */}
                  {sessionKey === 'fajr' && yesterdayMax > 0 && (
                    <div className="space-y-2.5 pb-4 border-b border-[#e2ddd0]">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold text-[#6b5536] tabular-nums">
                          {t('today.yesterdayLabel', { max: yesterdayMax })}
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
                                  aria-label={t('today.yesterdayBtnAria', { n })}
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
                              {t('today.yesterdayPlus1')}
                            </button>
                            <button
                              type="button"
                              aria-disabled={done}
                              onClick={() => {
                                if (done) {
                                  setCompletedPromptSession({ sessionKey, title: sessionTitle });
                                  return;
                                }
                                onUpdateStepCount(
                                  dayPlan.day,
                                  sessionKey,
                                  'yesterday',
                                  (steps.yesterday ?? 0) - 1,
                                  yesterdayMax
                                );
                              }}
                              disabled={!done && (steps.yesterday ?? 0) <= 0}
                              aria-label={t('today.yesterdayMinusAria')}
                              className={`w-11 min-h-[42px] rounded-xl inline-flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${
                                done
                                  ? 'bg-[#d9d7ce] text-[#5c6056] border border-[#bdbab0] opacity-75 cursor-not-allowed'
                                  : 'bg-[#f1ede3] text-[#3d3426] cursor-pointer'
                              }`}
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
                        {t('today.newLabel', { max: repeatTarget })}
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
                            aria-disabled={done}
                            onClick={() => openToolModal('listen', sessionKey)}
                            className={`min-h-[44px] px-1.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                              done
                                ? 'bg-[#d9d7ce] text-[#5c6056] border border-[#bdbab0] opacity-75 cursor-not-allowed'
                                : steps.listen >= targets.listen
                                  ? 'bg-[#e3ece0] text-[#2f4528] border border-[#bfd0b9] cursor-pointer'
                                  : 'bg-[#edeae0] text-[#1f241c] hover:bg-[#e1dcd0] border border-[#c8c2b0] cursor-pointer'
                            }`}
                          >
                            {steps.listen >= targets.listen ? (
                              <Check className="w-4 h-4 shrink-0" />
                            ) : (
                              <Headphones className="w-4 h-4 shrink-0 text-[#4f5e48]" />
                            )}
                            <span className="truncate">{t('today.listen')}</span>
                            <span className="tabular-nums text-[11px] font-semibold opacity-85">
                              {steps.listen}/{targets.listen}
                            </span>
                          </button>
                        )}

                        {targets.tafsir > 0 && (
                          <button
                            type="button"
                            aria-disabled={done}
                            onClick={() => openToolModal('tafsir', sessionKey)}
                            className={`min-h-[44px] px-1.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                              done
                                ? 'bg-[#d9d7ce] text-[#5c6056] border border-[#bdbab0] opacity-75 cursor-not-allowed'
                                : steps.tafsir >= targets.tafsir
                                  ? 'bg-[#e3ece0] text-[#2f4528] border border-[#bfd0b9] cursor-pointer'
                                  : 'bg-[#edeae0] text-[#1f241c] hover:bg-[#e1dcd0] border border-[#c8c2b0] cursor-pointer'
                            }`}
                          >
                            {steps.tafsir >= targets.tafsir ? (
                              <Check className="w-4 h-4 shrink-0" />
                            ) : (
                              <BookOpen className="w-4 h-4 shrink-0 text-[#6b5536]" />
                            )}
                            <span className="truncate">{t('today.tafsir')}</span>
                            <span className="tabular-nums text-[11px] font-semibold opacity-85">
                              {steps.tafsir}/{targets.tafsir}
                            </span>
                          </button>
                        )}

                        {targets.record > 0 && (
                          <button
                            type="button"
                            aria-disabled={done}
                            onClick={() => openToolModal('record', sessionKey)}
                            className={`min-h-[44px] px-1.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                              done
                                ? 'bg-[#d9d7ce] text-[#5c6056] border border-[#bdbab0] opacity-75 cursor-not-allowed'
                                : steps.record >= targets.record
                                  ? 'bg-[#e3ece0] text-[#2f4528] border border-[#bfd0b9] cursor-pointer'
                                  : 'bg-[#edeae0] text-[#1f241c] hover:bg-[#e1dcd0] border border-[#c8c2b0] cursor-pointer'
                            }`}
                          >
                            {steps.record >= targets.record ? (
                              <Check className="w-4 h-4 shrink-0" />
                            ) : (
                              <Mic className="w-4 h-4 shrink-0 text-[#8f2424]" />
                            )}
                            <span className="truncate">{t('today.record')}</span>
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
                          className={`h-full bg-[#4f5e48] rounded-full transition-transform duration-200 ${
                            isRTL ? 'origin-right' : 'origin-left'
                          }`}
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
                          <span>{t('today.repeatPlus1')}</span>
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
                          aria-disabled={done}
                          onClick={() => {
                            if (done) {
                              setCompletedPromptSession({ sessionKey, title: sessionTitle });
                              return;
                            }
                            onUpdateStepCount(
                              dayPlan.day,
                              sessionKey,
                              'repeat',
                              steps.repeat - 1,
                              repeatTarget
                            );
                          }}
                          disabled={!done && steps.repeat <= 0}
                          aria-label={t('today.repeatMinusAria')}
                          className={`w-11 min-h-[46px] rounded-xl inline-flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${
                            done
                              ? 'bg-[#d9d7ce] text-[#5c6056] border border-[#bdbab0] opacity-75 cursor-not-allowed'
                              : 'bg-[#edeae0] text-[#1f241c] hover:bg-[#dcd7c7] cursor-pointer'
                          }`}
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
                          {t('today.farLabel', { max: targets.far })}
                        </span>
                        {detail.farPages && (
                          <span className="text-sm text-[#464b40] tabular-nums">
                            {t('common.pageShort', { range: detail.farPages })}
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
                            ? t('today.farDone')
                            : t('today.farReview', { count: steps.far ?? 0, max: targets.far })}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Isha Cumulative Near Link */}
                  {sessionKey === 'isha' && targets.nearLink > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold text-[#6e342a] tabular-nums">
                          {t('today.nearLinkLabel', { max: targets.nearLink })}
                        </span>
                        {detail.isFinalPlan && (
                          <span className="text-sm font-bold text-[#3f4d39]">{t('today.planFinal')}</span>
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
                            ? t('today.nearLinkDone')
                            : t('today.nearLinkProgress', {
                                count: steps.nearLink ?? 0,
                                max: targets.nearLink,
                              })}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Quiet footer reset / redo */}
              <div
                className={`flex justify-end pt-3 border-t border-[#e2ddd0] ${
                  isLocked ? 'opacity-50 pointer-events-none select-none' : ''
                }`}
              >
                <button
                  type="button"
                  data-done-toggle={done ? 'true' : undefined}
                  disabled={isLocked}
                  onClick={() => onResetSessionSteps(dayPlan.day, sessionKey)}
                  className={`inline-flex items-center gap-1.5 text-sm font-bold transition-colors cursor-pointer rounded-lg px-3 py-1.5 ${
                    done
                      ? 'bg-[#f6f1e4] border border-[#b9a276] text-[#1f241c] hover:bg-[#ebe2cc]'
                      : 'text-[#464b40] hover:text-[#8f2424]'
                  }`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{done ? t('common.redo') : t('common.reset')}</span>
                </button>
              </div>

              {isLocked && blockerKey && (
                <button
                  type="button"
                  aria-label={t('today.lockedSessionAria', {
                    title: sessionTitle,
                    blocker: blockerTitle,
                  })}
                  onClick={() => openLockedPromptForSession(sessionKey, blockerKey)}
                  className="absolute inset-0 z-10 w-full h-full bg-transparent cursor-not-allowed"
                />
              )}
            </article>
          );
        })}
      </section>

      {/* Simple Personal Note */}
      <section className="bg-[#fffdf8] app-frame-subtle rounded-xl p-5 space-y-3">
        <h3 className="text-base font-bold text-[#1f241c]">
          {t('today.notesTitle', { day: dayPlan.day })}
        </h3>
        <textarea
          value={progress?.note ?? ''}
          onChange={(e) => onUpdateDayNote(dayPlan.day, e.target.value)}
          rows={2}
          placeholder={t('today.notesPlaceholder')}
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
            if (progress?.completed[toolModal.sessionKey]) return;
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

      {completedPromptSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1f241c]/55"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="completed-wird-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCompletedPromptSession(null);
          }}
        >
          <div className="w-full max-w-sm bg-[#fffdf8] border-2 border-[#bdb39c] border-t-[4px] border-t-[#4f5e48] rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-[#e3ece0] border border-[#bfd0b9] text-[#2f4528] inline-flex items-center justify-center shrink-0">
                <Check className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h3
                  id="completed-wird-dialog-title"
                  className="text-base font-bold text-[#1f241c]"
                >
                  {t('today.completedDialogTitle')}
                </h3>
                <p className="text-sm text-[#464b40] leading-relaxed">
                  {t('today.completedDialogMsg', { title: completedPromptSession.title })}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const targetKey = completedPromptSession.sessionKey;
                  setCompletedPromptSession(null);
                  onResetSessionSteps(dayPlan.day, targetKey);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#4f5e48] hover:bg-[#3f4d39] text-[#faf8f1] text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>{t('common.redo')}</span>
              </button>
              <button
                type="button"
                onClick={() => setCompletedPromptSession(null)}
                className="min-h-[44px] px-4 rounded-xl bg-[#edeae0] hover:bg-[#ddd7c6] border border-[#c8c2b0] text-[#1f241c] text-sm font-bold inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {lockedPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1f241c]/55"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="locked-wird-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLockedPrompt(null);
          }}
        >
          <div className="w-full max-w-sm bg-[#fffdf8] border-2 border-[#bdb39c] border-t-[4px] border-t-[#8d8676] rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-[#e6e2d6] border border-[#c3bda9] text-[#454137] inline-flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h3
                  id="locked-wird-dialog-title"
                  className="text-base font-bold text-[#1f241c]"
                >
                  {lockedPrompt.title}
                </h3>
                <p className="text-sm text-[#464b40] leading-relaxed">
                  {lockedPrompt.message}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const sKey = lockedPrompt.blockerSessionKey;
                  const bDay = lockedPrompt.blockerDay;
                  setLockedPrompt(null);
                  if (bDay !== undefined) {
                    onSelectDay(bDay);
                    return;
                  }
                  if (sKey) {
                    const el = document.getElementById(`session-card-${sKey}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#4f5e48] hover:bg-[#3f4d39] text-[#faf8f1] text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{lockedPrompt.blockerLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setLockedPrompt(null)}
                className="min-h-[44px] px-4 rounded-xl bg-[#edeae0] hover:bg-[#ddd7c6] border border-[#c8c2b0] text-[#1f241c] text-sm font-bold inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                {t('common.ok')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
