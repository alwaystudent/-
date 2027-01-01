import React, { useMemo } from 'react';
import {
  BookOpenCheck,
  CalendarCheck,
  CheckCircle2,
  Flame,
  Layers,
  Repeat,
  Share2,
  Target,
} from 'lucide-react';
import {
  DayPlan,
  DayProgress,
  PlanSettings,
  SessionKey,
} from '../types/plan';
import {
  formatDaysSummaryLocalized,
  formatTime12hLocalized,
  translatePlanOrScopeTitle,
  translateQuranRefText,
  translateSessionTitle,
  useI18n,
} from '../i18n';
import { MilestonesPanel } from './MilestonesPanel';
import { PlanSummaryItem } from './PlansManagerSection';

interface StatsViewProps {
  planDays: DayPlan[];
  activeSessionKeys: SessionKey[];
  settings: PlanSettings;
  daysProgress: Record<number, DayProgress>;
  plansSummaries: PlanSummaryItem[];
  activePlanId: string;
  examHistory: {
    id: string;
    passed: boolean | null;
  }[];
  stats: {
    completedDays: number;
    totalDays: number;
    completedSessions: number;
    totalSessions: number;
    perDayTarget: number;
    memorizedPages: number;
    totalPages: number;
    scopeLabel: string;
    firstIncompleteDay: number;
    masteredMutashabihat: number;
    totalMutashabihat: number;
    planPercent: number;
    notesWithContent: { day: number; pageRange: string; note: string }[];
  };
  onJumpToDay: (day: number) => void;
  onSelectPlan: (id: string) => void;
  onOpenShare: () => void;
  onOpenMutashabihat: () => void;
}

export function StatsView({
  planDays,
  activeSessionKeys,
  settings,
  daysProgress,
  plansSummaries,
  activePlanId,
  examHistory,
  stats,
  onJumpToDay,
  onSelectPlan,
  onOpenShare,
  onOpenMutashabihat,
}: StatsViewProps) {
  const { t, lang, isRTL } = useI18n();
  const displayTitle = translateQuranRefText(
    lang,
    translatePlanOrScopeTitle(lang, settings.customPlanTitle.trim() || stats.scopeLabel)
  );
  const remainingDays = Math.max(0, stats.totalDays - stats.completedDays);
  const remainingPages = Math.max(0, stats.totalPages - stats.memorizedPages);

  // Per-session breakdown, total repetitions, partial days & active streak
  const analytics = useMemo(() => {
    const sessionCounts: Record<SessionKey, number> = {};
    for (const k of activeSessionKeys) {
      sessionCounts[k] = 0;
    }
    let totalRepeats = 0;
    let partialDays = 0;
    let currentStreak = 0;
    let bestStreak = 0;
    let runningStreak = 0;

    for (const d of planDays) {
      const p = daysProgress[d.day];
      let doneToday = 0;
      for (const k of activeSessionKeys) {
        if (p?.completed[k]) {
          sessionCounts[k] += 1;
          doneToday += 1;
        }
        totalRepeats += p?.steps[k]?.repeat ?? 0;
      }
      if (doneToday === activeSessionKeys.length && activeSessionKeys.length > 0) {
        runningStreak += 1;
        if (runningStreak > bestStreak) bestStreak = runningStreak;
      } else {
        if (doneToday > 0) partialDays += 1;
        runningStreak = 0;
      }
    }

    // Current trailing streak up to the latest completed day
    for (let i = planDays.length - 1; i >= 0; i--) {
      const d = planDays[i];
      const p = daysProgress[d.day];
      const doneToday = activeSessionKeys.reduce(
        (acc, k) => acc + (p?.completed[k] ? 1 : 0),
        0
      );
      if (doneToday === activeSessionKeys.length && activeSessionKeys.length > 0) {
        currentStreak += 1;
      } else if (currentStreak > 0) {
        break;
      }
    }

    const passedExams = examHistory.filter((e) => e.passed === true).length;

    return {
      sessionCounts,
      totalRepeats,
      partialDays,
      currentStreak,
      bestStreak,
      passedExams,
      totalExams: examHistory.length,
    };
  }, [planDays, daysProgress, activeSessionKeys, examHistory]);

  const mutPercent =
    stats.totalMutashabihat > 0
      ? Math.round((stats.masteredMutashabihat / stats.totalMutashabihat) * 100)
      : 0;
  const daysPercent =
    stats.totalDays > 0
      ? Math.round((stats.completedDays / stats.totalDays) * 100)
      : 0;
  const pagesPercent =
    stats.totalPages > 0
      ? Math.round((stats.memorizedPages / stats.totalPages) * 100)
      : 0;

  // SVG Ring calculation
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (stats.planPercent / 100) * circumference;

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      {/* Hero Summary Card with Circular Progress Ring */}
      <section className="bg-gradient-to-l from-[#5b6b54] via-[#66765e] to-[#424e3d] app-frame-hero rounded-2xl p-5 sm:p-7 text-[#faf8f1] w-full max-w-full">
        <div className="flex flex-col md:flex-row md:items-center gap-6">
          {/* Circular Ring */}
          <div className="relative w-32 h-32 mx-auto md:mx-0 shrink-0 flex items-center justify-center">
            <svg
              viewBox="0 0 120 120"
              className="w-full h-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="9"
              />
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="#dccaa5"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-bold text-[#faf8f1] tabular-nums leading-none">
                {stats.planPercent}%
              </span>
              <span className="text-xs text-[#d8d5c9] mt-1">{t('stats.overallProgress')}</span>
            </div>
          </div>

          {/* Copy + Actions */}
          <div className="flex-1 min-w-0 text-center md:text-start space-y-3">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#dccaa5]">
                {settings.ownerName.trim()
                  ? settings.ownerName.trim()
                  : t('nav.stats.title')}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-[#faf8f1] leading-snug">
                {displayTitle}
              </h1>
              <p className="text-sm sm:text-base text-[#e4dfd2] tabular-nums">
                {remainingDays === 0
                  ? t('guided.planDoneTitle')
                  : `${t('common.daysCount', { n: remainingDays })} · ${t('common.pagesCount', { n: remainingPages })}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onJumpToDay(stats.firstIncompleteDay)}
                className="h-11 px-5 rounded-lg bg-[#a88c62] text-[#2b2e26] text-sm sm:text-base font-bold hover:bg-[#ca9c60] transition-colors cursor-pointer whitespace-nowrap"
              >
                {t('common.dayNum', { n: stats.firstIncompleteDay })}
              </button>
              <button
                type="button"
                onClick={onOpenShare}
                className="h-11 px-5 rounded-lg bg-white/12 border border-white/25 text-[#faf8f1] text-sm sm:text-base font-semibold inline-flex items-center gap-2 hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" />
                <span>{t('stats.shareBtn')}</span>
              </button>
            </div>
          </div>

          {/* Quick Streak Side Highlight */}
          <div className="grid grid-cols-2 md:grid-cols-1 gap-2.5 shrink-0 md:w-48">
            <div className="rounded-xl bg-white/10 px-3.5 py-3 flex items-center gap-2.5">
              <Flame className="w-5 h-5 text-[#dccaa5] shrink-0" />
              <div className="min-w-0">
                <p className="text-base font-bold text-[#faf8f1] tabular-nums leading-tight">
                  {t('common.daysCount', { n: analytics.bestStreak })}
                </p>
                <p className="text-xs text-[#d8d5c9] truncate">{t('stats.bestStreak')}</p>
              </div>
            </div>
            <div className="rounded-xl bg-white/10 px-3.5 py-3 flex items-center gap-2.5">
              <Repeat className="w-5 h-5 text-[#dccaa5] shrink-0" />
              <div className="min-w-0">
                <p className="text-base font-bold text-[#faf8f1] tabular-nums leading-tight">
                  {analytics.totalRepeats}
                </p>
                <p className="text-xs text-[#d8d5c9] truncate">{t('ctrl.tab.targets')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Primary KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 w-full max-w-full">
        <div className="bg-[#fffdf8] app-frame rounded-xl p-4 sm:p-5 space-y-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#5c5b4f] truncate">{t('stats.completedDays')}</span>
            <CalendarCheck className="w-5 h-5 text-[#5b6b54] shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-[#30332b]">{stats.completedDays}</span>
            <span className="text-sm text-[#656357]">/ {stats.totalDays}</span>
          </div>
          <div className="h-2 bg-[#e5e2d6] rounded-full overflow-hidden">
            <div
              className={`h-full bg-[#5b6b54] rounded-full transition-transform duration-300 ${isRTL ? 'origin-right' : 'origin-left'}`}
              style={{ transform: `scaleX(${Math.max(0.01, daysPercent / 100)})` }}
            />
          </div>
        </div>

        <div className="bg-[#fffdf8] app-frame-gold rounded-xl p-4 sm:p-5 space-y-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#5c5b4f] truncate">{t('stats.pagesFixed')}</span>
            <Target className="w-5 h-5 text-[#7a6544] shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-[#30332b]">{stats.memorizedPages}</span>
            <span className="text-sm text-[#656357]">/ {stats.totalPages}</span>
          </div>
          <div className="h-2 bg-[#e5e2d6] rounded-full overflow-hidden">
            <div
              className={`h-full bg-[#a88c62] rounded-full transition-transform duration-300 ${isRTL ? 'origin-right' : 'origin-left'}`}
              style={{ transform: `scaleX(${Math.max(0.01, pagesPercent / 100)})` }}
            />
          </div>
        </div>

        <div className="bg-[#fffdf8] app-frame rounded-xl p-4 sm:p-5 space-y-3 min-w-0 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#5c5b4f] truncate">{t('stats.appointmentsDone')}</span>
            <CheckCircle2 className="w-5 h-5 text-[#5b6b54] shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-[#30332b]">{stats.completedSessions}</span>
            <span className="text-sm text-[#656357]">/ {stats.totalSessions}</span>
          </div>
          <div className="h-2 bg-[#e5e2d6] rounded-full overflow-hidden">
            <div
              className={`h-full bg-[#587051] rounded-full transition-transform duration-300 ${isRTL ? 'origin-right' : 'origin-left'}`}
              style={{ transform: `scaleX(${Math.max(0.01, stats.planPercent / 100)})` }}
            />
          </div>
        </div>
      </section>

      {/* Session Breakdown & Quality Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch w-full max-w-full">
        {/* Session Performance */}
        <section className="lg:col-span-6 bg-[#fffdf8] app-frame rounded-xl p-5 space-y-4 min-w-0">
          <div className="pb-3 border-b border-[#e5e2d6]">
            <h2 className="text-sm font-bold text-[#30332b]">{t('stats.sessionPerfTitle')}</h2>
            <p className="text-xs text-[#5c5b4f] mt-0.5">
              {t('stats.sessionPerfSub')}
            </p>
          </div>
          <div className="space-y-4">
            {activeSessionKeys.map((key, idx) => {
              const cfg = settings.sessions[key];
              if (!cfg) return null;
              const count = analytics.sessionCounts[key] ?? 0;
              const pct =
                stats.totalDays > 0 ? Math.round((count / stats.totalDays) * 100) : 0;
              const palette = [
                'bg-[#5b6b54]',
                'bg-[#3f5d6b]',
                'bg-[#803f34]',
                'bg-[#8d7550]',
                'bg-[#587051]',
                'bg-[#646f78]',
              ];
              const barColor = palette[idx % palette.length];

              const scheduleSummary = `${formatTime12hLocalized(lang, cfg.time)} · ${formatDaysSummaryLocalized(
                lang,
                cfg.days,
                cfg.repeatWeekly === true,
                cfg.onceDate
              )}`;

              return (
                <div key={key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#30332b] truncate">
                      {translateSessionTitle(lang, key, cfg.title)}
                      <span className="font-normal text-[#656357] tabular-nums">
                        {' '}
                        · {scheduleSummary}
                      </span>
                    </span>
                    <span className="font-bold text-[#5b6b54] tabular-nums shrink-0">
                      {count}/{stats.totalDays} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#e5e2d6] rounded-full overflow-hidden">
                    <div
                      className={`h-full ${barColor} rounded-full transition-transform duration-300 ${isRTL ? 'origin-right' : 'origin-left'}`}
                      style={{ transform: `scaleX(${Math.max(0.008, pct / 100)})` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Mastery & Review Summary */}
        <section className="lg:col-span-6 bg-[#fffdf8] app-frame-gold rounded-xl p-5 space-y-4 min-w-0">
          <div className="pb-3 border-b border-[#e5e2d6]">
            <h2 className="text-sm font-bold text-[#30332b]">{t('stats.masteryTitle')}</h2>
            <p className="text-xs text-[#5c5b4f] mt-0.5">
              {t('stats.masterySub')}
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={onOpenMutashabihat}
              className="w-full text-start p-3.5 rounded-xl bg-[#f5f2eb] hover:bg-[#e8e4d8] transition-colors space-y-2 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#30332b] inline-flex items-center gap-1.5">
                  <BookOpenCheck className="w-4 h-4 text-[#5b6b54]" />
                  <span>{t('stats.mutaMastered')}</span>
                </span>
                <span className="font-bold text-[#5b6b54] tabular-nums">
                  {stats.masteredMutashabihat} / {stats.totalMutashabihat} ({mutPercent}%)
                </span>
              </div>
              <div className="h-1.5 bg-[#d7d3c5] rounded-full overflow-hidden">
                <div
                  className={`h-full bg-[#5b6b54] rounded-full transition-transform duration-300 ${isRTL ? 'origin-right' : 'origin-left'}`}
                  style={{ transform: `scaleX(${Math.max(0.008, mutPercent / 100)})` }}
                />
              </div>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[#f5f2eb] text-center">
                <p className="text-lg font-bold text-[#30332b] tabular-nums">
                  {stats.notesWithContent.length}
                </p>
                <p className="text-[11px] text-[#5c5b4f]">{t('stats.notesCount')}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#f5f2eb] text-center">
                <p className="text-lg font-bold text-[#30332b] tabular-nums">
                  {analytics.totalExams > 0
                    ? `${analytics.passedExams}/${analytics.totalExams}`
                    : '0'}
                </p>
                <p className="text-[11px] text-[#5c5b4f]">{t('stats.examsPassed')}</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Interactive Day-by-Day Completion Map */}
      <section className="bg-[#fffdf8] app-frame rounded-xl p-5 space-y-4 w-full max-w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#e5e2d6]">
          <div>
            <h2 className="text-sm font-bold text-[#30332b]">{t('stats.dayMapTitle')}</h2>
            <p className="text-xs text-[#5c5b4f] mt-0.5">
              {t('stats.dayMapSub')}
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#5c5b4f] flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#5b6b54]" />
              {t('stats.legendDone', { n: stats.completedDays })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#e3c9a0] border border-[#a88c62]/60" />
              {t('stats.legendPartial', { n: analytics.partialDays })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#efe2d1] border border-[#cbc6b4]" />
              {t('stats.legendPending')}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-12 lg:grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5 sm:gap-2">
          {planDays.map((d) => {
            const p = daysProgress[d.day];
            const c = activeSessionKeys.reduce(
              (acc, k) => acc + (p?.completed[k] ? 1 : 0),
              0
            );
            const isDone = c === activeSessionKeys.length && activeSessionKeys.length > 0;
            const isPartial = c > 0 && !isDone;
            return (
              <button
                key={d.day}
                type="button"
                onClick={() => onJumpToDay(d.day)}
                title={t('stats.dayTileTitle', {
                  day: d.day,
                  range: d.pageRange,
                  done: c,
                  total: activeSessionKeys.length,
                })}
                className={`h-10 rounded-lg text-xs font-bold tabular-nums transition-transform active:scale-95 cursor-pointer flex items-center justify-center ${
                  isDone
                    ? 'bg-[#5b6b54] text-[#faf8f1] hover:bg-[#4a5844]'
                    : isPartial
                      ? 'bg-[#f0dfc2] text-[#5f4e35] hover:bg-[#e8d2ae]'
                      : 'bg-[#ece8de] text-[#5f4c3d] hover:bg-[#dcd9cc]'
                }`}
              >
                {d.day}
              </button>
            );
          })}
        </div>
      </section>

      {/* Badges & Milestones for Stages, Streaks, Juzs & Surahs */}
      <MilestonesPanel
        planDays={planDays}
        activeSessionKeys={activeSessionKeys}
        daysProgress={daysProgress}
        completedDays={stats.completedDays}
        bestStreak={analytics.bestStreak}
        planPercent={stats.planPercent}
      />

      {/* Multi-Plan Comparison (shown when user has >1 plan) */}
      {plansSummaries.length > 1 && (
        <section className="bg-[#fffdf8] app-frame-gold rounded-xl p-5 space-y-4 w-full max-w-full">
          <div className="flex items-center gap-2 pb-3 border-b border-[#e5e2d6]">
            <Layers className="w-4 h-4 text-[#5b6b54]" />
            <h2 className="text-sm font-bold text-[#30332b]">{t('stats.compareTitle')}</h2>
          </div>
          <div className="divide-y divide-[#e5e2d6]">
            {plansSummaries.map((p) => {
              const isCurrent = p.id === activePlanId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPlan(p.id)}
                  className="w-full py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-start hover:bg-[#f5f2eb] px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#30332b] truncate">
                        {translateQuranRefText(lang, translatePlanOrScopeTitle(lang, p.title))}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-bold text-[#5f4e35] bg-[#f1ede1] border border-[#dec194] px-1.5 py-0.5 rounded shrink-0">
                          {t('stats.activeBadge')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5c5b4f] truncate tabular-nums">
                      {t('stats.daysPagesSummary', {
                        done: p.completedDays,
                        total: p.totalDays,
                        pages: p.totalPages,
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 sm:w-52 shrink-0">
                    <div className="flex-1 h-2 bg-[#e5e2d6] rounded-full overflow-hidden">
                      <div
                        className={`h-full bg-[#5b6b54] rounded-full ${isRTL ? 'origin-right' : 'origin-left'}`}
                        style={{ transform: `scaleX(${Math.max(0.01, p.percent / 100)})` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-[#5b6b54] tabular-nums w-9 text-end">
                      {p.percent}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
