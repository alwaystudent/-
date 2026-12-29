import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  FileDown,
  LayoutGrid,
  Loader2,
  NotebookPen,
  Search,
  Table2,
} from 'lucide-react';
import {
  formatDateLocalized,
  formatTime12hLocalized,
  translateQuranRefText,
  translateSessionTitle,
  useI18n,
} from '../i18n';
import { DayPlan, DayProgress, PlanSettings, SessionKey } from '../types/plan';
import { getDaySessionDetail } from '../utils/sessionSchedule';

interface ScheduleViewProps {
  startDate: string;
  planDays: DayPlan[];
  activeSessionKeys: SessionKey[];
  settings: PlanSettings;
  daysProgress: Record<number, DayProgress>;
  onToggleSession: (day: number, session: SessionKey) => void;
  onSelectDay: (day: number) => void;
  onUpdateDayNote?: (day: number, note: string) => void;
  onExportPdf?: () => void;
  isExportingPdf?: boolean;
}

type StatusFilter = 'all' | 'pending' | 'done';
type ViewMode = 'cards' | 'table';

interface WeekSection {
  index: number;
  label: string;
  startDay: number;
  endDay: number;
  days: DayPlan[];
  doneCount: number;
}

export function ScheduleView({
  startDate,
  planDays,
  activeSessionKeys,
  settings,
  daysProgress,
  onToggleSession,
  onSelectDay,
  onUpdateDayNote,
  onExportPdf,
  isExportingPdf = false,
}: ScheduleViewProps) {
  const { t, lang, isRTL } = useI18n();
  const DirArrow = isRTL ? ArrowLeft : ArrowRight;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [selectedWeek, setSelectedWeek] = useState<number>(0); // 0 = all weeks
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [expandedDay, setExpandedDay] = useState<number | null>(null);

  const targets = settings.targets;

  const isDayDone = (day: number) => {
    const p = daysProgress[day];
    return activeSessionKeys.every((key) => Boolean(p?.completed[key]));
  };

  const weekSections = useMemo<WeekSection[]>(() => {
    if (planDays.length <= 7) return [];
    const sections: WeekSection[] = [];
    for (let i = 0; i < planDays.length; i += 7) {
      const slice = planDays.slice(i, i + 7);
      const startDay = slice[0].day;
      const endDay = slice[slice.length - 1].day;
      const doneCount = slice.filter((d) =>
        activeSessionKeys.every((key) => Boolean(daysProgress[d.day]?.completed[key]))
      ).length;
      sections.push({
        index: Math.floor(i / 7) + 1,
        label: t('sched.weekLabel', { n: Math.floor(i / 7) + 1 }),
        startDay,
        endDay,
        days: slice,
        doneCount,
      });
    }
    return sections;
  }, [planDays, activeSessionKeys, daysProgress, t]);

  const counts = useMemo(() => {
    let done = 0;
    for (const d of planDays) {
      if (activeSessionKeys.every((key) => Boolean(daysProgress[d.day]?.completed[key]))) {
        done += 1;
      }
    }
    return {
      all: planDays.length,
      done,
      pending: planDays.length - done,
      percent: planDays.length > 0 ? Math.round((done / planDays.length) * 100) : 0,
    };
  }, [planDays, activeSessionKeys, daysProgress]);

  const filteredDays = useMemo(() => {
    const q = query.trim().toLowerCase();
    const activeWeekDays =
      selectedWeek > 0 && weekSections.length > 0
        ? weekSections.find((w) => w.index === selectedWeek)?.days ?? planDays
        : planDays;

    return activeWeekDays.filter((d) => {
      const done = activeSessionKeys.every((key) =>
        Boolean(daysProgress[d.day]?.completed[key])
      );
      if (filter === 'done' && !done) return false;
      if (filter === 'pending' && done) return false;

      if (!q) return true;
      const hay = [
        String(d.day),
        t('common.dayNum', { n: d.day }),
        d.pageRange,
        ...d.surahTags,
        ...d.surahTags.map((s) => translateQuranRefText(lang, s)),
        ...activeSessionKeys.map((k) => getDaySessionDetail(d, k).newText),
        ...activeSessionKeys.map((k) => translateQuranRefText(lang, getDaySessionDetail(d, k).newText)),
        d.sessions.fajr?.yesterdayText ?? '',
        d.sessions.dhuhr?.farText ?? '',
        d.sessions.isha?.nearLinkText ?? '',
        daysProgress[d.day]?.note ?? '',
      ]
        .join(' ')
        .toLowerCase();

      return hay.includes(q);
    });
  }, [query, filter, selectedWeek, weekSections, planDays, activeSessionKeys, daysProgress, lang, t]);

  return (
    <div className="space-y-5">
      {/* Header & Summary Progress */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#30332b]">
              {t('nav.schedule.title')} ({t('common.daysCount', { n: planDays.length })})
            </h1>
            <span className="px-2 py-0.5 rounded-md bg-[#e8eee3] text-[#5b6b54] text-[11px] font-semibold tabular-nums">
              {counts.percent}%
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#5a5a4e]">
            {t('nav.schedule.sub')}
          </p>
          <div className="h-1.5 w-full max-w-sm bg-[#dcd9cc] rounded-full overflow-hidden pt-0">
            <div
              className={`h-full bg-gradient-to-l from-[#6a7a63] to-[#5b6b54] rounded-full transition-transform duration-300 ${
                isRTL ? 'origin-right' : 'origin-left'
              }`}
              style={{ transform: `scaleX(${Math.max(0.01, counts.percent / 100)})` }}
            />
          </div>
        </div>

        {/* Search, Status Filter, View Toggle & Export */}
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#69665a] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('sched.searchPlaceholder')}
              className="w-full sm:w-52 h-8 ps-8 pe-2.5 rounded-lg bg-[#fffdf8] border border-[#c5c0ae] text-xs text-[#30332b] placeholder:text-[#7d7a6e] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15"
            />
          </div>

          <div
            className="inline-flex items-center p-0.5 bg-[#e5e2d6] rounded-lg shrink-0"
            role="group"
            aria-label={t('sched.filterAll')}
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`h-7 px-2.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                filter === 'all'
                  ? 'bg-[#fffdf8] text-[#30332b] shadow-xs'
                  : 'text-[#5a5a4e] hover:text-[#30332b]'
              }`}
            >
              {t('sched.filterAll')} ({counts.all})
            </button>
            <button
              type="button"
              onClick={() => setFilter('pending')}
              className={`h-7 px-2.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                filter === 'pending'
                  ? 'bg-[#fffdf8] text-[#30332b] shadow-xs'
                  : 'text-[#5a5a4e] hover:text-[#30332b]'
              }`}
            >
              {t('sched.filterPending')} ({counts.pending})
            </button>
            <button
              type="button"
              onClick={() => setFilter('done')}
              className={`h-7 px-2.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                filter === 'done'
                  ? 'bg-[#fffdf8] text-[#30332b] shadow-xs'
                  : 'text-[#5a5a4e] hover:text-[#30332b]'
              }`}
            >
              {t('sched.filterDone')} ({counts.done})
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className="hidden lg:inline-flex items-center p-0.5 bg-[#e5e2d6] rounded-lg"
              role="group"
              aria-label={t('sched.viewModeAria')}
            >
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title={t('sched.viewTable')}
                aria-label={t('sched.viewTable')}
                className={`h-7 w-7 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs'
                    : 'text-[#5a5a4e] hover:text-[#30332b]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                title={t('sched.viewCards')}
                aria-label={t('sched.viewCards')}
                className={`h-7 w-7 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs'
                    : 'text-[#5a5a4e] hover:text-[#30332b]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>

            {onExportPdf && (
              <button
                type="button"
                disabled={isExportingPdf}
                onClick={onExportPdf}
                className="h-8 px-2.5 rounded-lg bg-[#5b6b54] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#4a5844] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isExportingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileDown className="w-3.5 h-3.5" />
                )}
                <span>{isExportingPdf ? t('sched.exporting') : 'PDF'}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Browsable Week / Section Tabs */}
      {weekSections.length > 0 && (
        <nav
          aria-label={t('sched.weeksAria')}
          className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
        >
          <button
            type="button"
            onClick={() => setSelectedWeek(0)}
            className={`h-8 px-3 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
              selectedWeek === 0
                ? 'bg-[#5b6b54] border-[#5b6b54] text-white'
                : 'bg-[#fffdf8] border-[#d2cdbd] text-[#505246] hover:bg-[#f0ede2]'
            }`}
          >
            {t('sched.allWeeks', { n: weekSections.length })}
          </button>
          {weekSections.map((week) => {
            const active = selectedWeek === week.index;
            const complete = week.doneCount === week.days.length;
            return (
              <button
                key={week.index}
                type="button"
                onClick={() => setSelectedWeek(week.index)}
                className={`h-8 px-2.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer border tabular-nums ${
                  active
                    ? 'bg-[#5b6b54] border-[#5b6b54] text-white font-semibold'
                    : complete
                      ? 'bg-[#e8eee3] border-[#c2cebb] text-[#4a5844] hover:bg-[#dde5d7]'
                      : 'bg-[#fffdf8] border-[#d2cdbd] text-[#505246] hover:bg-[#f0ede2]'
                }`}
              >
                <span>{week.label}</span>
                <span
                  className={`text-[10px] ${
                    active ? 'text-[#e8eee3]' : 'text-[#69665a]'
                  }`}
                >
                  {week.doneCount}/{week.days.length}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {filteredDays.length === 0 ? (
        <div className="bg-[#fffdf8] app-frame rounded-xl p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[#3d4036]">
            {t('sched.noResults')}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
              setSelectedWeek(0);
            }}
            className="h-8 px-3.5 text-xs font-medium text-[#5b6b54] bg-[#eeebe2] rounded-lg hover:bg-[#e3dfd3] transition-colors cursor-pointer"
          >
            {t('sched.showAllDays')}
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Structured Table View */}
          {viewMode === 'table' && (
            <div className="hidden lg:block bg-[#fffdf8] app-frame rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="bg-[#5b6b54] text-white text-xs sm:text-sm">
                      <th className="py-3 px-4 font-semibold whitespace-nowrap w-[132px]">
                        {t('sched.colDayPages')}
                      </th>
                      {activeSessionKeys.map((key) => {
                        const cfg = settings.sessions[key];
                        if (!cfg) return null;
                        return (
                          <th key={key} className="py-3 px-4 font-semibold whitespace-nowrap">
                            {translateSessionTitle(lang, key, cfg.title)} ({formatTime12hLocalized(lang, cfg.time)})
                          </th>
                        );
                      })}
                      <th className="py-3 px-4 font-semibold whitespace-nowrap w-[136px] text-center">
                        {t('sched.colProgress')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5e2d6] text-sm">
                    {filteredDays.map((d) => {
                      const p = daysProgress[d.day];
                      const allDone = isDayDone(d.day);
                      const dateLabel = formatDateLocalized(lang, startDate, d.day - 1);

                      return (
                        <tr
                          key={d.day}
                          className={`transition-colors ${
                            allDone ? 'bg-[#f1f3ee]' : 'hover:bg-[#f5f2eb]'
                          }`}
                        >
                          <td className="py-3.5 px-4 align-top">
                            <button
                              type="button"
                              onClick={() => onSelectDay(d.day)}
                              className="text-start group space-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54] rounded"
                            >
                              <div className="flex items-center gap-1 font-bold text-[#5b6b54] group-hover:underline">
                                <span>{t('common.dayNum', { n: d.day })}</span>
                                <DirArrow className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <div className="text-xs font-medium text-[#5c5b4f] tabular-nums">
                                {t('common.pageShort', { range: d.pageRange })}
                              </div>
                              {dateLabel && (
                                <div className="text-[11px] text-[#68665a]">{dateLabel}</div>
                              )}
                            </button>
                          </td>

                          {activeSessionKeys.map((key) => {
                            const sDetail = getDaySessionDetail(d, key);
                            return (
                              <td key={key} className="py-3.5 px-4 align-top space-y-1">
                                {key === 'fajr' && targets.yesterday > 0 && (
                                  <div className="text-xs leading-relaxed">
                                    <span className="font-semibold text-[#7a6544] tabular-nums">
                                      {t('sched.yesterdayLabel', { n: targets.yesterday })}
                                    </span>
                                    <span className="text-[#43453b]">
                                      {translateQuranRefText(lang, sDetail.yesterdayText ?? '')}
                                    </span>
                                  </div>
                                )}
                                <div className="text-xs leading-relaxed">
                                  <span className="font-semibold text-[#5b6b54] tabular-nums">
                                    {t('sched.newLabel', { n: targets.repeat })}
                                  </span>
                                  <span className="text-[#30332b] font-medium">
                                    {translateQuranRefText(lang, sDetail.newText)}
                                  </span>
                                </div>
                                {key === 'dhuhr' && targets.far > 0 && (
                                  <div className="text-xs leading-relaxed">
                                    <span className="font-semibold text-[#3f5d6b] tabular-nums">
                                      {t('sched.farLabel', { n: targets.far })}
                                    </span>
                                    <span className="text-[#43453b]">
                                      {translateQuranRefText(lang, sDetail.farText ?? '')}
                                    </span>
                                    {sDetail.farPages && (
                                      <span className="text-[#656357] tabular-nums">
                                        {' '}
                                        [{t('common.pageShort', { range: sDetail.farPages })}]
                                      </span>
                                    )}
                                  </div>
                                )}
                                {key === 'isha' && targets.nearLink > 0 && (
                                  <div className="text-xs leading-relaxed">
                                    <span className="font-semibold text-[#803f34] tabular-nums">
                                      {t('sched.nearLinkLabel', { n: targets.nearLink })}
                                    </span>
                                    <span className="text-[#43453b]">
                                      {translateQuranRefText(lang, sDetail.nearLinkText ?? '')}
                                    </span>
                                    {sDetail.isFinalPlan && (
                                      <span className="font-semibold text-[#5b6b54]">
                                        {' '}
                                        {t('sched.planEnd')}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </td>
                            );
                          })}

                          <td className="py-3.5 px-4 align-top">
                            <div className="flex flex-col gap-1 items-stretch">
                              {activeSessionKeys.map((key) => {
                                const done = Boolean(p?.completed[key]);
                                return (
                                  <button
                                    key={key}
                                    type="button"
                                    onClick={() => onToggleSession(d.day, key)}
                                    className={`h-7 px-2 rounded-md text-[11px] font-medium inline-flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54] ${
                                      done
                                        ? 'bg-[#e8eee3] text-[#4a5844]'
                                        : 'bg-[#eeebe2] text-[#505246] hover:bg-[#e3dfd3]'
                                    }`}
                                  >
                                    <span className="truncate">{translateSessionTitle(lang, key, settings.sessions[key]?.title)}</span>
                                    <span
                                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                                        done
                                          ? 'bg-[#5b6b54] border-[#5b6b54] text-white'
                                          : 'border-[#c5c0ae] bg-[#fffdf8]'
                                      }`}
                                    >
                                      {done && <Check className="w-2.5 h-2.5" />}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Interactive Expandable Cards View (Always on Mobile/Tablet, toggleable on Desktop) */}
          <div
            className={
              viewMode === 'cards'
                ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start'
                : 'lg:hidden space-y-3'
            }
          >
            {filteredDays.map((d) => {
              const p = daysProgress[d.day];
              const count = activeSessionKeys.reduce(
                (acc, key) => acc + (p?.completed[key] ? 1 : 0),
                0
              );
              const allDone = count === activeSessionKeys.length;
              const isExpanded = expandedDay === d.day;
              const dateLabel = formatDateLocalized(lang, startDate, d.day - 1);
              const noteText = p?.note ?? '';

              return (
                <article
                  key={d.day}
                  className={`bg-[#fffdf8] rounded-xl p-4 space-y-3 transition-all ${
                    allDone ? 'app-frame-done' : 'app-frame app-frame-interactive'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectDay(d.day)}
                      className="text-start space-y-0.5 cursor-pointer group min-w-0"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm sm:text-base font-bold text-[#5b6b54] group-hover:underline">
                          {t('common.dayNum', { n: d.day })}
                        </span>
                        <span className="text-[11px] font-medium text-[#5c5b4f] tabular-nums">
                          {t('common.pageShort', { range: d.pageRange })}
                        </span>
                        {dateLabel && (
                          <span className="text-[10px] text-[#68665a]">· {dateLabel}</span>
                        )}
                      </div>
                      {d.surahTags.length > 0 && (
                        <p className="text-[11px] text-[#69665a] truncate">
                          {d.surahTags.slice(0, 3).map((s) => translateQuranRefText(lang, s)).join(' · ')}
                        </p>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold tabular-nums ${
                          allDone
                            ? 'bg-[#e8eee3] text-[#4a5844]'
                            : 'bg-[#f0ede2] text-[#5c5b4f]'
                        }`}
                      >
                        {count}/{activeSessionKeys.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedDay(isExpanded ? null : d.day)}
                        aria-label={isExpanded ? t('sched.hideDetails') : t('sched.showDetails')}
                        className="w-7 h-7 rounded-md bg-[#eeebe2] hover:bg-[#e3dfd3] text-[#505246] inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Quick session summary */}
                  <div className="space-y-1.5 text-xs border-t border-[#e5e2d6] pt-2.5">
                    {activeSessionKeys.map((key) => (
                      <div key={key} className="leading-relaxed">
                        <span className="font-semibold text-[#5b6b54]">
                          {translateSessionTitle(lang, key, settings.sessions[key]?.title)}:{' '}
                        </span>
                        <span className="text-[#373a30]">{translateQuranRefText(lang, getDaySessionDetail(d, key).newText)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Collapsible Detailed Assignments + Quick Note Form */}
                  {isExpanded && (
                    <div className="space-y-2.5 bg-[#f8f6f0] border border-[#e5e2d6] rounded-lg p-3 text-xs">
                      {targets.yesterday > 0 && d.sessions.fajr?.yesterdayText && (
                        <p className="leading-relaxed text-[#43453b]">
                          <span className="font-semibold text-[#7a6544]">
                            {t('sched.yesterdayLong', { n: targets.yesterday })}
                          </span>
                          {translateQuranRefText(lang, d.sessions.fajr.yesterdayText)}
                        </p>
                      )}
                      {targets.far > 0 && d.sessions.dhuhr?.farText && (
                        <p className="leading-relaxed text-[#43453b]">
                          <span className="font-semibold text-[#3f5d6b]">
                            {t('sched.farLong', { n: targets.far })}
                          </span>
                          {translateQuranRefText(lang, d.sessions.dhuhr.farText)}
                        </p>
                      )}
                      {targets.nearLink > 0 && d.sessions.isha?.nearLinkText && (
                        <p className="leading-relaxed text-[#43453b]">
                          <span className="font-semibold text-[#803f34]">
                            {t('sched.nearLinkLabel', { n: targets.nearLink })}
                          </span>
                          {translateQuranRefText(lang, d.sessions.isha.nearLinkText)}
                        </p>
                      )}

                      {onUpdateDayNote && (
                        <label className="block space-y-1 pt-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5b6b54]">
                            <NotebookPen className="w-3 h-3" />
                            {t('sched.noteTitle', { day: d.day })}
                          </span>
                          <textarea
                            rows={2}
                            value={noteText}
                            onChange={(e) => onUpdateDayNote(d.day, e.target.value)}
                            placeholder={t('sched.notePlaceholder')}
                            className="w-full rounded-md border border-[#d2cdbd] bg-[#fffdf8] px-2.5 py-1.5 text-xs text-[#30332b] placeholder:text-[#7d7a6e] focus:border-[#5b6b54] focus:outline-none resize-y"
                          />
                        </label>
                      )}
                    </div>
                  )}

                  {/* Quick Completion Buttons + Open Day */}
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <div
                      className={`grid gap-1.5 flex-1 ${
                        activeSessionKeys.length === 1
                          ? 'grid-cols-1'
                          : activeSessionKeys.length === 2
                            ? 'grid-cols-2'
                            : activeSessionKeys.length === 3
                              ? 'grid-cols-3'
                              : 'grid-cols-2 sm:grid-cols-3'
                      }`}
                    >
                      {activeSessionKeys.map((key) => {
                        const done = Boolean(p?.completed[key]);
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => onToggleSession(d.day, key)}
                            className={`h-8 px-1.5 rounded-lg text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                              done
                                ? 'bg-[#5b6b54] text-white'
                                : 'bg-[#eeebe2] text-[#43453b] border border-[#d2cdbd] hover:bg-[#e3dfd3]'
                            }`}
                          >
                            {done && <Check className="w-3 h-3 shrink-0" />}
                            <span className="truncate">{translateSessionTitle(lang, key, settings.sessions[key]?.title)}</span>
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectDay(d.day)}
                      title={t('sched.openDayTitle')}
                      aria-label={t('sched.openDayAria', { day: d.day })}
                      className="h-8 px-2 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] hover:bg-[#f0ede2] text-[#5b6b54] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <span>{t('sched.openDay')}</span>
                      <DirArrow className="w-3 h-3" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
