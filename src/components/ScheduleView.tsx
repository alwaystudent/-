import React, { useMemo, useState } from 'react';
import { Check, Search, ArrowLeft, FileDown, Loader2 } from 'lucide-react';
import { DayPlan, DayProgress, PlanSettings, SessionKey } from '../types/plan';
import { formatPlanDate } from '../utils/dateUtils';

interface ScheduleViewProps {
  startDate: string;
  planDays: DayPlan[];
  activeSessionKeys: SessionKey[];
  settings: PlanSettings;
  daysProgress: Record<number, DayProgress>;
  onToggleSession: (day: number, session: SessionKey) => void;
  onSelectDay: (day: number) => void;
  onExportPdf?: () => void;
  isExportingPdf?: boolean;
}

type StatusFilter = 'all' | 'pending' | 'done';

export function ScheduleView({
  startDate,
  planDays,
  activeSessionKeys,
  settings,
  daysProgress,
  onToggleSession,
  onSelectDay,
  onExportPdf,
  isExportingPdf = false,
}: ScheduleViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');

  const targets = settings.targets;

  const isDayDone = (day: number) => {
    const p = daysProgress[day];
    return activeSessionKeys.every((key) => Boolean(p?.completed[key]));
  };

  const counts = useMemo(() => {
    let done = 0;
    for (const d of planDays) {
      if (activeSessionKeys.every((key) => Boolean(daysProgress[d.day]?.completed[key]))) {
        done += 1;
      }
    }
    return { all: planDays.length, done, pending: planDays.length - done };
  }, [planDays, activeSessionKeys, daysProgress]);

  const filteredDays = useMemo(() => {
    const q = query.trim().toLowerCase();
    return planDays.filter((d) => {
      const done = activeSessionKeys.every((key) =>
        Boolean(daysProgress[d.day]?.completed[key])
      );
      if (filter === 'done' && !done) return false;
      if (filter === 'pending' && done) return false;

      if (!q) return true;
      const hay = [
        String(d.day),
        `اليوم ${d.day}`,
        d.pageRange,
        ...d.surahTags,
        d.sessions.fajr.yesterdayText ?? '',
        d.sessions.fajr.newText,
        d.sessions.dhuhr.newText,
        d.sessions.dhuhr.farText ?? '',
        d.sessions.isha.newText,
        d.sessions.isha.nearLinkText ?? '',
      ]
        .join(' ')
        .toLowerCase();

      return hay.includes(q);
    });
  }, [query, filter, planDays, activeSessionKeys, daysProgress]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#1c2420]">
            جدول خطة الـ {planDays.length} يوماً
          </h1>
          <p className="text-sm text-[#58635b]">
            اضغط على أي موعد للتحديد المباشر، أو اضغط على رقم اليوم لفتح عدادات التكرار والملاحظات.
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6d776f] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بسورة أو صفحة أو يوم..."
              className="w-full sm:w-64 h-10 pr-9 pl-3 rounded-lg bg-[#fffdf8] border border-[#d8ccb0] text-sm text-[#1c2420] placeholder:text-[#868d85] focus:border-[#0d4234] focus:outline-none focus:ring-2 focus:ring-[#0d4234]/15"
            />
          </div>

          <div
            className="inline-flex items-center p-1 bg-[#e9e0cc] rounded-lg shrink-0"
            role="group"
            aria-label="تصفية الأيام"
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                filter === 'all'
                  ? 'bg-[#fffdf8] text-[#1c2420] shadow-sm'
                  : 'text-[#58635b] hover:text-[#1c2420]'
              }`}
            >
              الكل ({counts.all})
            </button>
            <button
              type="button"
              onClick={() => setFilter('pending')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                filter === 'pending'
                  ? 'bg-[#fffdf8] text-[#1c2420] shadow-sm'
                  : 'text-[#58635b] hover:text-[#1c2420]'
              }`}
            >
              قيد الإنجاز ({counts.pending})
            </button>
            <button
              type="button"
              onClick={() => setFilter('done')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                filter === 'done'
                  ? 'bg-[#fffdf8] text-[#1c2420] shadow-sm'
                  : 'text-[#58635b] hover:text-[#1c2420]'
              }`}
            >
              مكتمل ({counts.done})
            </button>
          </div>

          {onExportPdf && (
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={onExportPdf}
              className="h-10 px-3.5 rounded-lg bg-[#0d4234] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#093026] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              <span>{isExportingPdf ? 'جارٍ الإنشاء...' : 'تصدير PDF'}</span>
            </button>
          )}
        </div>
      </div>

      {filteredDays.length === 0 ? (
        <div className="bg-[#fffdf8] app-frame rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#2c3a32]">
            لا توجد أيام مطابقة للبحث أو التصفية الحالية.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="px-4 py-2 text-sm font-medium text-[#0d4234] bg-[#e6f0e9] rounded-lg hover:bg-[#c9d7cd] transition-colors cursor-pointer"
          >
            إظهار جميع الأيام
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Structured Table */}
          <div className="hidden lg:block bg-[#fffdf8] app-frame rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-[#0d4234] text-white text-sm">
                    <th className="py-3.5 px-4 font-semibold whitespace-nowrap w-[132px]">
                      اليوم والصفحات
                    </th>
                    {activeSessionKeys.map((key) => {
                      const cfg = settings.sessions[key];
                      return (
                        <th key={key} className="py-3.5 px-4 font-semibold">
                          {cfg.title}
                          {cfg.subtitle ? ` (${cfg.subtitle})` : ''}
                        </th>
                      );
                    })}
                    <th className="py-3.5 px-4 font-semibold whitespace-nowrap w-[140px] text-center">
                      الإنجاز
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe8d8] text-sm">
                  {filteredDays.map((d) => {
                    const p = daysProgress[d.day];
                    const allDone = isDayDone(d.day);
                    const dateLabel = formatPlanDate(startDate, d.day - 1);

                    return (
                      <tr
                        key={d.day}
                        className={`transition-colors ${
                          allDone ? 'bg-[#ecf3ee]' : 'hover:bg-[#faf6ec]'
                        }`}
                      >
                        <td className="py-4 px-4 align-top">
                          <button
                            type="button"
                            onClick={() => onSelectDay(d.day)}
                            className="text-right group space-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234] rounded"
                          >
                            <div className="flex items-center gap-1.5 font-bold text-[#0d4234] group-hover:underline">
                              <span>اليوم {d.day}</span>
                              <ArrowLeft className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <div className="text-xs font-medium text-[#5b665e] tabular-nums">
                              ص {d.pageRange}
                            </div>
                            {dateLabel && (
                              <div className="text-[11px] text-[#747d76]">{dateLabel}</div>
                            )}
                          </button>
                        </td>

                        {activeSessionKeys.map((key) => (
                          <td key={key} className="py-4 px-4 align-top space-y-1.5">
                            {key === 'fajr' && targets.yesterday > 0 && (
                              <div className="text-xs leading-relaxed">
                                <span className="font-semibold text-[#996c14] tabular-nums">
                                  الأمس (×{targets.yesterday}):{' '}
                                </span>
                                <span className="text-[#34423a]">
                                  {d.sessions.fajr.yesterdayText}
                                </span>
                              </div>
                            )}
                            <div className="text-xs leading-relaxed">
                              <span className="font-semibold text-[#0d4234] tabular-nums">
                                الجديد (×{targets.repeat}):{' '}
                              </span>
                              <span className="text-[#1c2420] font-medium">
                                {d.sessions[key].newText}
                              </span>
                            </div>
                            {key === 'dhuhr' && targets.far > 0 && (
                              <div className="text-xs leading-relaxed">
                                <span className="font-semibold text-[#1d466d] tabular-nums">
                                  البعيد (×{targets.far}):{' '}
                                </span>
                                <span className="text-[#34423a]">
                                  {d.sessions.dhuhr.farText}
                                </span>
                                {d.sessions.dhuhr.farPages && (
                                  <span className="text-[#67716a] tabular-nums">
                                    {' '}
                                    [ص {d.sessions.dhuhr.farPages}]
                                  </span>
                                )}
                              </div>
                            )}
                            {key === 'isha' && targets.nearLink > 0 && (
                              <div className="text-xs leading-relaxed">
                                <span className="font-semibold text-[#782c42] tabular-nums">
                                  الربط القريب (×{targets.nearLink}):{' '}
                                </span>
                                <span className="text-[#34423a]">
                                  {d.sessions.isha.nearLinkText}
                                </span>
                                {d.sessions.isha.isFinalPlan && (
                                  <span className="font-semibold text-[#0d4234]"> [ختم الخطة]</span>
                                )}
                              </div>
                            )}
                          </td>
                        ))}

                        <td className="py-4 px-4 align-top">
                          <div className="flex flex-col gap-1.5 items-stretch">
                            {activeSessionKeys.map((key) => {
                              const done = Boolean(p?.completed[key]);
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => onToggleSession(d.day, key)}
                                  className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d4234] ${
                                    done
                                      ? 'bg-[#e4eee7] text-[#0d4234]'
                                      : 'bg-[#f6f1e6] text-[#48544d] hover:bg-[#ede6d6]'
                                  }`}
                                >
                                  <span className="truncate">{settings.sessions[key].title}</span>
                                  <span
                                    className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                      done
                                        ? 'bg-[#0d4234] border-[#0d4234] text-white'
                                        : 'border-[#cfc7b2] bg-[#fffdf8]'
                                    }`}
                                  >
                                    {done && <Check className="w-3 h-3" />}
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

          {/* Mobile / Tablet Stacked Cards */}
          <div className="lg:hidden space-y-3">
            {filteredDays.map((d) => {
              const p = daysProgress[d.day];
              const count = activeSessionKeys.reduce(
                (acc, key) => acc + (p?.completed[key] ? 1 : 0),
                0
              );

              return (
                <article
                  key={d.day}
                  className={`bg-[#fffdf8] rounded-xl p-4 space-y-3 ${
                    count === activeSessionKeys.length ? 'app-frame-done' : 'app-frame'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectDay(d.day)}
                      className="flex items-center gap-2 text-right cursor-pointer"
                    >
                      <span className="text-base font-bold text-[#0d4234]">اليوم {d.day}</span>
                      <span className="text-xs text-[#5b665e] tabular-nums">
                        ص {d.pageRange}
                      </span>
                    </button>
                    <span className="text-xs font-medium text-[#5b665e] tabular-nums">
                      {count}/{activeSessionKeys.length}
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs border-t border-[#efe8d8] pt-3">
                    {activeSessionKeys.map((key) => (
                      <div key={key}>
                        <span className="font-semibold text-[#0d4234]">
                          {settings.sessions[key].title}:{' '}
                        </span>
                        <span className="text-[#24302a]">{d.sessions[key].newText}</span>
                      </div>
                    ))}
                  </div>

                  <div
                    className={`grid gap-2 pt-1 ${
                      activeSessionKeys.length === 1
                        ? 'grid-cols-1'
                        : activeSessionKeys.length === 2
                          ? 'grid-cols-2'
                          : 'grid-cols-3'
                    }`}
                  >
                    {activeSessionKeys.map((key) => {
                      const done = Boolean(p?.completed[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => onToggleSession(d.day, key)}
                          className={`min-h-[40px] px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            done
                              ? 'bg-[#0d4234] text-white'
                              : 'bg-[#f6f1e6] text-[#34423a] border border-[#ddd2ba]'
                          }`}
                        >
                          {done && <Check className="w-3.5 h-3.5 shrink-0" />}
                          <span className="truncate">{settings.sessions[key].title}</span>
                        </button>
                      );
                    })}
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
