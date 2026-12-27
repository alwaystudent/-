import type { DayPlan, SessionConfig, SessionDetail, SessionKey, WeekdayIndex } from '../types/plan';

export const ALL_WEEKDAYS_ORDER: { value: WeekdayIndex; short: string; full: string }[] = [
  { value: 6, short: 'سبت', full: 'السبت' },
  { value: 0, short: 'أحد', full: 'الأحد' },
  { value: 1, short: 'إثن', full: 'الإثنين' },
  { value: 2, short: 'ثلا', full: 'الثلاثاء' },
  { value: 3, short: 'أرب', full: 'الأربعاء' },
  { value: 4, short: 'خمي', full: 'الخميس' },
  { value: 5, short: 'جمع', full: 'الجمعة' },
];

export const ALL_DAYS: WeekdayIndex[] = [6, 0, 1, 2, 3, 4, 5];
export const WORK_DAYS: WeekdayIndex[] = [0, 1, 2, 3, 4]; // Sun-Thu
export const WEEKEND_DAYS: WeekdayIndex[] = [5, 6]; // Fri-Sat

export const DEFAULT_SESSION_SCHEDULE: Record<string, { time: string; days: WeekdayIndex[] }> = {
  fajr: { time: '05:15', days: [...ALL_DAYS] },
  dhuhr: { time: '13:30', days: [...ALL_DAYS] },
  isha: { time: '20:30', days: [...ALL_DAYS] },
};

const EXTRA_TIME_SUGGESTIONS = ['10:00', '16:30', '22:00', '04:15', '08:30', '18:00', '12:00'];

const ORDINAL_NAMES_AR = [
  'الأول',
  'الثاني',
  'الثالث',
  'الرابع',
  'الخامس',
  'السادس',
  'السابع',
  'الثامن',
  'التاسع',
  'العاشر',
];

export function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export function suggestNewSessionMeta(existingSessions: Record<SessionKey, SessionConfig>): {
  title: string;
  short: string;
  time: string;
} {
  const count = Object.keys(existingSessions).length;
  const ordinal = ORDINAL_NAMES_AR[count] ?? `${count + 1}`;
  const usedTimes = new Set(Object.values(existingSessions).map((s) => s.time ?? ''));
  const suggestedTime =
    EXTRA_TIME_SUGGESTIONS.find((t) => !usedTimes.has(t)) ?? '17:00';
  return {
    title: `الموعد ${ordinal}`,
    short: `م ${count + 1}`,
    time: suggestedTime,
  };
}

export function normalizeSessionTime(raw?: string, key?: SessionKey): string {
  if (raw && /^\d{2}:\d{2}$/.test(raw)) return raw;
  if (key && DEFAULT_SESSION_SCHEDULE[key]) return DEFAULT_SESSION_SCHEDULE[key].time;
  return '09:00';
}

export function normalizeSessionDays(raw?: WeekdayIndex[]): WeekdayIndex[] {
  if (Array.isArray(raw) && raw.length > 0) {
    const valid = raw.filter((d): d is WeekdayIndex => Number.isInteger(d) && d >= 0 && d <= 6);
    if (valid.length > 0) return Array.from(new Set(valid));
  }
  return [...ALL_DAYS];
}

export function formatTime12hAr(hhmm?: string): string {
  const safe = normalizeSessionTime(hhmm);
  const [hStr, mStr] = safe.split(':');
  const h24 = Math.max(0, Math.min(23, Number(hStr) || 0));
  const m = Math.max(0, Math.min(59, Number(mStr) || 0));
  const period = h24 >= 12 ? 'م' : 'ص';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatDaysSummaryAr(
  days?: WeekdayIndex[],
  repeatWeekly = true,
  onceDate?: string
): string {
  if (!repeatWeekly) {
    if (onceDate && /^\d{4}-\d{2}-\d{2}$/.test(onceDate)) {
      try {
        const dt = new Date(`${onceDate}T12:00:00`);
        const formatted = new Intl.DateTimeFormat('ar-SA-u-nu-latn', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }).format(dt);
        return `مرة واحدة · ${formatted}`;
      } catch {
        return `مرة واحدة · ${onceDate}`;
      }
    }
    return 'مرة واحدة';
  }

  const normalized = normalizeSessionDays(days);
  if (normalized.length === 7) return 'يومياً';

  const set = new Set(normalized);
  if (normalized.length === 5 && WORK_DAYS.every((d) => set.has(d))) {
    return 'أيام العمل · أسبوعياً';
  }
  if (normalized.length === 2 && WEEKEND_DAYS.every((d) => set.has(d))) {
    return 'نهاية الأسبوع';
  }

  const names = ALL_WEEKDAYS_ORDER.filter((w) => set.has(w.value)).map((w) => w.short);
  if (names.length <= 3) return `${names.join('، ')} · أسبوعياً`;
  return `${names.slice(0, 2).join('، ')} +${names.length - 2} أيام`;
}

export function formatSessionScheduleSummary(cfg: SessionConfig, key?: SessionKey): string {
  const timeStr = formatTime12hAr(normalizeSessionTime(cfg.time, key));
  const repeatWeekly = cfg.repeatWeekly !== false;
  const daysStr = formatDaysSummaryAr(cfg.days, repeatWeekly, cfg.onceDate);
  return `${timeStr} · ${daysStr}`;
}

export function getDaySessionDetail(dayPlan: DayPlan, sessionKey: SessionKey): SessionDetail {
  const existing = dayPlan.sessions[sessionKey];
  if (existing) return existing;
  return {
    newText: dayPlan.pageRange ? `مراجعة وتثبيت صفحات اليوم (${dayPlan.pageRange})` : 'مراجعة وتثبيت الورد اليومي',
  };
}

export function getLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface UpcomingReminder {
  key: SessionKey;
  title: string;
  time: string;
  timeLabel: string;
  targetDate: Date;
  diffMinutes: number;
}

export function getNextReminderOccurrence(
  sessions: Record<SessionKey, SessionConfig>,
  now: Date
): UpcomingReminder | null {
  let best: UpcomingReminder | null = null;

  for (const [key, cfg] of Object.entries(sessions)) {
    if (!cfg.enabled || cfg.reminderEnabled === false) continue;

    const time = normalizeSessionTime(cfg.time, key);
    const [hh, mm] = time.split(':').map((n) => Number(n) || 0);
    const repeatWeekly = cfg.repeatWeekly !== false;

    if (!repeatWeekly && cfg.onceDate && /^\d{4}-\d{2}-\d{2}$/.test(cfg.onceDate)) {
      const candidate = new Date(`${cfg.onceDate}T${time}:00`);
      const diffMs = candidate.getTime() - now.getTime();
      if (diffMs >= -60_000) {
        const diffMinutes = Math.max(0, Math.ceil(diffMs / 60_000));
        if (!best || diffMs < best.targetDate.getTime() - now.getTime()) {
          best = {
            key,
            title: cfg.title,
            time,
            timeLabel: formatTime12hAr(time),
            targetDate: candidate,
            diffMinutes,
          };
        }
      }
      continue;
    }

    const activeDays = new Set(normalizeSessionDays(cfg.days));
    for (let offset = 0; offset <= 7; offset++) {
      const candidate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + offset,
        hh,
        mm,
        0,
        0
      );
      if (!activeDays.has(candidate.getDay() as WeekdayIndex)) continue;
      const diffMs = candidate.getTime() - now.getTime();
      if (diffMs < -59_000) continue;

      if (!best || candidate.getTime() < best.targetDate.getTime()) {
        best = {
          key,
          title: cfg.title,
          time,
          timeLabel: formatTime12hAr(time),
          targetDate: candidate,
          diffMinutes: Math.max(0, Math.ceil(diffMs / 60_000)),
        };
      }
      break;
    }
  }

  return best;
}

export function formatCountdownAr(diffMinutes: number): string {
  if (diffMinutes <= 0) return 'الآن';
  if (diffMinutes < 60) return `بعد ${diffMinutes} د`;
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hours < 24) {
    return mins > 0 ? `بعد ${hours} س و${mins} د` : `بعد ${hours} س`;
  }
  const days = Math.floor(hours / 24);
  if (days === 1) return 'غداً';
  if (days === 2) return 'بعد يومين';
  return `بعد ${days} أيام`;
}

/**
 * Calm, harmonic double chime rendered entirely via Web Audio API (offline-safe, no files).
 */
export function playGentleReminderChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }

    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, start: 0, dur: 0.9, gain: 0.085 }, // C5
      { freq: 659.25, start: 0.22, dur: 1.05, gain: 0.075 }, // E5
      { freq: 783.99, start: 0.46, dur: 1.35, gain: 0.065 }, // G5
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      gainNode.gain.setValueAtTime(0.0001, now + n.start);
      gainNode.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.045);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.05);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 2400);
  } catch {
    // Gracefully ignore autoplay/audio restrictions
  }
}
