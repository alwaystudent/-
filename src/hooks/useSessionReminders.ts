import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DayPlan, PlanSettings, SessionKey } from '../types/plan';
import {
  formatTime12hLocalized,
  translate,
  translateQuranRefText,
  translateSessionTitle,
  useI18n,
  type LanguageCode,
} from '../i18n';
import {
  getDaySessionDetail,
  getLocalDateISO,
  getNextReminderOccurrence,
  normalizeSessionDays,
  normalizeSessionTime,
  playGentleReminderChime,
  UpcomingReminder,
} from '../utils/sessionSchedule';

export interface ActiveReminderAlert {
  key: SessionKey;
  title: string;
  timeLabel: string;
  portionText: string;
  isTest?: boolean;
}

const FIRED_STORAGE_KEY = 'quran_tikrar_fired_reminders_v1';

function loadFiredSet(): Set<string> {
  try {
    const raw = window.sessionStorage.getItem(FIRED_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

function saveFiredSet(set: Set<string>): void {
  try {
    window.sessionStorage.setItem(FIRED_STORAGE_KEY, JSON.stringify(Array.from(set).slice(-60)));
  } catch {
    // ignore storage limits
  }
}

function showBrowserNotification(alert: ActiveReminderAlert, lang: LanguageCode): void {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    const notif = new Notification(translate(lang, 'reminder.timeFor', { title: alert.title }), {
      body: alert.portionText || `${alert.timeLabel} — ${translate(lang, 'reminder.title')}`,
      icon: '/logo.png',
      tag: `quran-reminder-${alert.key}`,
    });
    window.setTimeout(() => notif.close(), 12000);
  } catch {
    // ignore browser notification failures
  }
}

export function useSessionReminders(
  settings: PlanSettings,
  currentDayPlan: DayPlan | undefined,
  completedTodayMap: Record<SessionKey, boolean> | undefined
) {
  const { lang } = useI18n();
  const [activeReminder, setActiveReminder] = useState<ActiveReminderAlert | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const firedRef = useRef<Set<string>>(loadFiredSet());
  const snoozeUntilRef = useRef<Record<SessionKey, number>>({});

  const fireAlert = useCallback(
    (alert: ActiveReminderAlert) => {
      setActiveReminder(alert);
      if (settings.reminderSoundEnabled !== false) {
        playGentleReminderChime();
      }
      if (settings.browserNotificationsEnabled) {
        showBrowserNotification(alert, lang);
      }
    },
    [settings.reminderSoundEnabled, settings.browserNotificationsEnabled, lang]
  );

  // Check schedules every 15 seconds (and immediately on mount / settings change)
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const nowMs = now.getTime();
      setNowTick(nowMs);

      const dateISO = getLocalDateISO(now);
      const weekday = now.getDay();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      for (const [key, cfg] of Object.entries(settings.sessions)) {
        if (!cfg.enabled || cfg.reminderEnabled === false) continue;

        // Check snoozed trigger first
        const snoozeUntil = snoozeUntilRef.current[key];
        if (snoozeUntil && nowMs >= snoozeUntil) {
          delete snoozeUntilRef.current[key];
          const detail = currentDayPlan ? getDaySessionDetail(currentDayPlan, key) : undefined;
          fireAlert({
            key,
            title: translateSessionTitle(lang, key, cfg.title),
            timeLabel: formatTime12hLocalized(lang, hhmm),
            portionText: detail?.newText
              ? translateQuranRefText(lang, detail.newText)
              : translate(lang, 'session.fallbackDaily'),
          });
          return;
        }

        const scheduledTime = normalizeSessionTime(cfg.time, key);
        if (scheduledTime !== hhmm) continue;

        const repeatWeekly = cfg.repeatWeekly !== false;
        if (!repeatWeekly) {
          if (cfg.onceDate !== dateISO) continue;
        } else {
          const days = normalizeSessionDays(cfg.days);
          if (!days.includes(weekday as 0 | 1 | 2 | 3 | 4 | 5 | 6)) continue;
        }

        const fireToken = `${dateISO}_${key}_${hhmm}`;
        if (firedRef.current.has(fireToken)) continue;

        // Skip if already completed on the active day
        if (completedTodayMap?.[key]) {
          firedRef.current.add(fireToken);
          saveFiredSet(firedRef.current);
          continue;
        }

        firedRef.current.add(fireToken);
        saveFiredSet(firedRef.current);

        const detail = currentDayPlan ? getDaySessionDetail(currentDayPlan, key) : undefined;
        fireAlert({
          key,
          title: translateSessionTitle(lang, key, cfg.title),
          timeLabel: formatTime12hLocalized(lang, scheduledTime),
          portionText: detail?.newText
            ? translateQuranRefText(lang, detail.newText)
            : translate(lang, 'session.fallbackDaily'),
        });
        return;
      }
    };

    checkReminders();
    const id = window.setInterval(checkReminders, 15_000);
    return () => window.clearInterval(id);
  }, [settings.sessions, currentDayPlan, completedTodayMap, fireAlert, lang]);

  const nextReminder: UpcomingReminder | null = useMemo(
    () => getNextReminderOccurrence(settings.sessions, new Date(nowTick)),
    [settings.sessions, nowTick]
  );

  const activeRemindersCount = useMemo(
    () =>
      Object.values(settings.sessions).filter(
        (s) => s.enabled && s.reminderEnabled !== false
      ).length,
    [settings.sessions]
  );

  const dismissReminder = useCallback(() => {
    setActiveReminder(null);
  }, []);

  const snoozeReminder = useCallback(
    (minutes = 10) => {
      if (!activeReminder) return;
      snoozeUntilRef.current[activeReminder.key] = Date.now() + minutes * 60_000;
      setActiveReminder(null);
    },
    [activeReminder]
  );

  const triggerTestReminder = useCallback(() => {
    const firstEnabledEntry =
      Object.entries(settings.sessions).find(([, s]) => s.enabled) ??
      Object.entries(settings.sessions)[0];
    const key = firstEnabledEntry?.[0] ?? 'fajr';
    const cfg = firstEnabledEntry?.[1];
    const detail = currentDayPlan ? getDaySessionDetail(currentDayPlan, key) : undefined;
    fireAlert({
      key,
      title: translateSessionTitle(lang, key, cfg?.title),
      timeLabel: formatTime12hLocalized(lang, normalizeSessionTime(cfg?.time, key)),
      portionText: detail?.newText
        ? translateQuranRefText(lang, detail.newText)
        : translate(lang, 'session.fallbackDaily'),
      isTest: true,
    });
  }, [settings.sessions, currentDayPlan, fireAlert, lang]);

  return {
    activeReminder,
    nextReminder,
    activeRemindersCount,
    dismissReminder,
    snoozeReminder,
    triggerTestReminder,
  };
}
