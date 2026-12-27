import React from 'react';
import {
  Bell,
  BellOff,
  CalendarDays,
  Clock,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import type { SessionConfig, SessionKey, WeekdayIndex } from '../types/plan';
import { getTodayISO } from '../utils/dateUtils';
import {
  ALL_DAYS,
  ALL_WEEKDAYS_ORDER,
  formatSessionScheduleSummary,
  formatTime12hAr,
  normalizeSessionDays,
  normalizeSessionTime,
  WEEKEND_DAYS,
  WORK_DAYS,
} from '../utils/sessionSchedule';

interface SessionScheduleEditorProps {
  sessions: Record<SessionKey, SessionConfig>;
  onUpdateSession: (key: SessionKey, patch: Partial<SessionConfig>) => void;
  onAddSession: () => void;
  onRemoveSession: (key: SessionKey) => void;
  compact?: boolean;
}

const ACCENT_DOTS = [
  'bg-[#5b6b54]',
  'bg-[#3f5d6b]',
  'bg-[#803f34]',
  'bg-[#8d7550]',
  'bg-[#587051]',
  'bg-[#646f78]',
];

function getTomorrowISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function SessionScheduleEditor({
  sessions,
  onUpdateSession,
  onAddSession,
  onRemoveSession,
  compact = false,
}: SessionScheduleEditorProps) {
  const entries = Object.entries(sessions);
  const enabledCount = entries.filter(([, cfg]) => cfg.enabled).length;

  const toggleDay = (key: SessionKey, cfg: SessionConfig, day: WeekdayIndex) => {
    const current = normalizeSessionDays(cfg.days);
    const exists = current.includes(day);
    if (exists && current.length <= 1) return; // keep at least 1 day selected
    const next = exists ? current.filter((d) => d !== day) : [...current, day];
    onUpdateSession(key, { days: next });
  };

  return (
    <div className="space-y-3">
      <div className={compact ? 'space-y-2.5' : 'space-y-3.5'}>
        {entries.map(([key, cfg], idx) => {
          const isOnlyEnabled = cfg.enabled && enabledCount <= 1;
          const canRemove = entries.length > 1;
          const dotColor = ACCENT_DOTS[idx % ACCENT_DOTS.length];
          const timeValue = normalizeSessionTime(cfg.time, key);
          const daysList = normalizeSessionDays(cfg.days);
          const repeatWeekly = cfg.repeatWeekly !== false;
          const reminderOn = cfg.reminderEnabled !== false;
          const summary = formatSessionScheduleSummary(cfg, key);

          return (
            <div
              key={key}
              className={`rounded-xl border p-3 transition-colors space-y-2.5 ${
                cfg.enabled
                  ? 'bg-[#f8f6f0] border-[#d2cdbd]'
                  : 'bg-[#f2efe8]/60 border-[#e5e2d6] opacity-75'
              }`}
            >
              {/* Top Row: Session index + Name + Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColor}`}
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={cfg.title}
                    aria-label={`اسم الجلسة ${idx + 1}`}
                    onChange={(e) => onUpdateSession(key, { title: e.target.value })}
                    placeholder={`الجلسة ${idx + 1}`}
                    className="flex-1 min-w-0 h-8 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-2.5 text-xs font-bold text-[#30332b] focus:border-[#5b6b54] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSession(key, { reminderEnabled: !reminderOn })
                    }
                    title={reminderOn ? 'إيقاف تذكير هذه الجلسة' : 'تفعيل تذكير هذه الجلسة'}
                    aria-label={reminderOn ? 'إيقاف تذكير الجلسة' : 'تفعيل تذكير الجلسة'}
                    className={`h-7 px-2 rounded-md text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      reminderOn
                        ? 'bg-[#ede5d2] text-[#695232] hover:bg-[#e5d9bc]'
                        : 'bg-[#e6e3d8] text-[#7a786b] hover:bg-[#dcd8ca]'
                    }`}
                  >
                    {reminderOn ? (
                      <Bell className="w-3 h-3" />
                    ) : (
                      <BellOff className="w-3 h-3" />
                    )}
                    <span className="hidden sm:inline">تذكير</span>
                  </button>

                  <button
                    type="button"
                    disabled={isOnlyEnabled}
                    onClick={() => onUpdateSession(key, { enabled: !cfg.enabled })}
                    className={`h-7 px-2 rounded-md text-[10px] font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${
                      cfg.enabled
                        ? 'bg-[#5b6b54] text-white hover:bg-[#4a5844]'
                        : 'bg-[#d4cfbf] text-[#505246] hover:bg-[#c8c2b0]'
                    }`}
                  >
                    {cfg.enabled ? 'مفعّلة' : 'معطّلة'}
                  </button>

                  {canRemove && (
                    <button
                      type="button"
                      onClick={() => onRemoveSession(key)}
                      title="حذف هذه الجلسة"
                      aria-label={`حذف ${cfg.title}`}
                      className="w-7 h-7 rounded-md bg-[#f6e8e6] text-[#9b3a30] hover:bg-[#edd6d3] inline-flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Middle Row: Time Picker + Repeat Mode + Khatmah Pages */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <label className="sm:col-span-4 block space-y-1">
                  <span className="text-[11px] font-semibold text-[#505246] inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#5b6b54]" />
                    <span>الوقت ({formatTime12hAr(timeValue)})</span>
                  </span>
                  <input
                    type="time"
                    value={timeValue}
                    onChange={(e) =>
                      onUpdateSession(key, {
                        time: e.target.value,
                        subtitle: formatTime12hAr(e.target.value),
                      })
                    }
                    className="w-full h-8 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-2 text-xs font-semibold tabular-nums text-[#30332b] focus:border-[#5b6b54] focus:outline-none"
                  />
                </label>

                <div className="sm:col-span-5 space-y-1">
                  <span className="text-[11px] font-semibold text-[#505246] inline-flex items-center gap-1">
                    <Repeat className="w-3 h-3 text-[#7a6544]" />
                    <span>نمط التكرار</span>
                  </span>
                  <div className="grid grid-cols-2 p-0.5 bg-[#e5e2d6] rounded-lg gap-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSession(key, { repeatWeekly: true })
                      }
                      className={`h-7 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                        repeatWeekly
                          ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs font-bold'
                          : 'text-[#505246]'
                      }`}
                    >
                      تكرار أسبوعياً
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSession(key, {
                          repeatWeekly: false,
                          onceDate: cfg.onceDate || getTodayISO(),
                        })
                      }
                      className={`h-7 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                        !repeatWeekly
                          ? 'bg-[#fffdf8] text-[#7a6544] shadow-xs font-bold'
                          : 'text-[#505246]'
                      }`}
                    >
                      مرة واحدة
                    </button>
                  </div>
                </div>

                <label className="sm:col-span-3 block space-y-1">
                  <span className="text-[11px] font-semibold text-[#505246] block truncate">
                    صفحات الختمة
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={138}
                    value={cfg.khatmahPages}
                    onChange={(e) =>
                      onUpdateSession(key, {
                        khatmahPages: Math.max(
                          0,
                          Math.min(138, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="w-full h-8 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-2 text-center text-xs font-bold tabular-nums focus:border-[#5b6b54] focus:outline-none"
                  />
                </label>
              </div>

              {/* Bottom Row: Weekday Selector (Weekly) OR Date Picker (One-time) */}
              {repeatWeekly ? (
                <div className="space-y-1.5 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[10px] font-semibold text-[#5f5e52] inline-flex items-center gap-1">
                      <CalendarDays className="w-3 h-3 text-[#5b6b54]" />
                      <span>أيام التكرار الأسبوعي</span>
                    </span>
                    <div className="flex items-center gap-1 text-[10px]">
                      <button
                        type="button"
                        onClick={() => onUpdateSession(key, { days: [...ALL_DAYS] })}
                        className="px-1.5 py-0.5 rounded bg-[#e8e5da] hover:bg-[#dad6c7] text-[#4a5844] font-semibold cursor-pointer"
                      >
                        يومياً
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSession(key, { days: [...WORK_DAYS] })}
                        className="px-1.5 py-0.5 rounded bg-[#e8e5da] hover:bg-[#dad6c7] text-[#4a5844] font-semibold cursor-pointer"
                      >
                        أيام العمل
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSession(key, { days: [...WEEKEND_DAYS] })}
                        className="px-1.5 py-0.5 rounded bg-[#e8e5da] hover:bg-[#dad6c7] text-[#4a5844] font-semibold cursor-pointer"
                      >
                        الإجازة
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {ALL_WEEKDAYS_ORDER.map((day) => {
                      const active = daysList.includes(day.value);
                      return (
                        <button
                          key={day.value}
                          type="button"
                          onClick={() => toggleDay(key, cfg, day.value)}
                          title={day.full}
                          aria-pressed={active}
                          className={`h-7 rounded-md text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#5b6b54] text-[#faf8f1] shadow-2xs'
                              : 'bg-[#ebe8de] text-[#666458] hover:bg-[#dedacf]'
                          }`}
                        >
                          {day.short}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-[#5f5e52] inline-flex items-center gap-1 shrink-0">
                    <CalendarDays className="w-3 h-3 text-[#7a6544]" />
                    <span>تاريخ الموعد:</span>
                  </span>
                  <input
                    type="date"
                    value={cfg.onceDate || getTodayISO()}
                    onChange={(e) => onUpdateSession(key, { onceDate: e.target.value })}
                    className="h-8 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-2 text-xs tabular-nums focus:border-[#5b6b54] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdateSession(key, { onceDate: getTodayISO() })}
                    className="h-7 px-2 rounded-md bg-[#e8e5da] hover:bg-[#dad6c7] text-[#4a5844] text-[10px] font-semibold cursor-pointer"
                  >
                    اليوم
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSession(key, { onceDate: getTomorrowISO() })}
                    className="h-7 px-2 rounded-md bg-[#e8e5da] hover:bg-[#dad6c7] text-[#4a5844] text-[10px] font-semibold cursor-pointer"
                  >
                    غداً
                  </button>
                </div>
              )}

              {/* Subtle live summary */}
              <p className="text-[10px] text-[#636156] pt-1 border-t border-[#e7e4d9] flex items-center justify-between gap-2">
                <span className="truncate">{summary}</span>
                <span className={reminderOn ? 'text-[#5b6b54] font-semibold shrink-0' : 'text-[#878578] shrink-0'}>
                  {reminderOn ? 'التذكير مفعّل' : 'التذكير موقوف'}
                </span>
              </p>
            </div>
          );
        })}
      </div>

      {/* Add Session Button */}
      <button
        type="button"
        onClick={onAddSession}
        className="w-full h-9 rounded-xl border border-dashed border-[#a8a48f] bg-[#f5f3ec] hover:bg-[#ebe7dc] hover:border-[#5b6b54] text-[#5b6b54] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>إضافة جلسة جديدة (أكثر من 3 جلسات)</span>
      </button>
    </div>
  );
}
