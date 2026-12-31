import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DayPlan, DayProgress, PlanSettings, SessionKey } from '../types/plan';
import {
  formatTime12hLocalized,
  translate,
  translatePlanOrScopeTitle,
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
import { showSafeNotification } from '../utils/notifications';

export interface ActiveReminderAlert {
  kind: 'scheduled' | 'missed' | 'daily';
  key: SessionKey;
  title: string;
  timeLabel: string;
  portionText: string;
  planTitle: string;
  dayNumber: number;
  missedDaysCount?: number;
  missedSessionsCount?: number;
  /** Optional jump target for Today's daily portion when a missed-day banner is shown */
  dailyKey?: SessionKey;
  dailyDayNumber?: number;
}

export interface DailyTargetInfo {
  key: SessionKey;
  title: string;
  timeLabel: string;
  portionText: string;
  day: number;
}

export interface OverdueTodayItem {
  key: SessionKey;
  title: string;
  time: string;
  timeLabel: string;
  day: number;
}

export interface MissedSummary {
  missedDaysCount: number;
  missedSessionsCount: number;
  firstMissedDay: number | null;
  firstMissedSessionKey: SessionKey | null;
  overdueTodayCount: number;
  overdueTodaySessions: OverdueTodayItem[];
  totalActionable: number;
}

const FIRED_STORAGE_KEY = 'quran_tikrar_fired_reminders_v3';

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
    window.sessionStorage.setItem(FIRED_STORAGE_KEY, JSON.stringify(Array.from(set).slice(-80)));
  } catch {
    // ignore storage limits
  }
}

function parseLocalDate(iso?: string): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

function showBrowserNotification(alert: ActiveReminderAlert, lang: LanguageCode): void {
  const title =
    alert.kind === 'missed'
      ? translate(lang, 'reminder.missedBannerTitle')
      : alert.kind === 'daily'
        ? translate(lang, 'reminder.dailyBannerTitle')
        : translate(lang, 'reminder.timeFor', { title: alert.title });
  const body =
    alert.portionText ||
    `${alert.planTitle ? `${alert.planTitle} · ` : ''}${alert.timeLabel}`;
  showSafeNotification(title, {
    body,
    icon: '/pwa-192x192.png',
    tag: `quran-reminder-${alert.kind}-${alert.key}`,
  });
}

function computeMissedSummary(
  activePlanDays: DayPlan[],
  daysProgress: Record<number, DayProgress>,
  activeSessionKeys: SessionKey[],
  settings: PlanSettings,
  startDate: string,
  now: Date,
  lang: LanguageCode
): MissedSummary {
  const empty: MissedSummary = {
    missedDaysCount: 0,
    missedSessionsCount: 0,
    firstMissedDay: null,
    firstMissedSessionKey: null,
    overdueTodayCount: 0,
    overdueTodaySessions: [],
    totalActionable: 0,
  };
  if (activePlanDays.length === 0 || activeSessionKeys.length === 0) return empty;

  const start = parseLocalDate(startDate);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const elapsedDays = start
    ? Math.floor((todayStart.getTime() - start.getTime()) / 86_400_000)
    : 0;
  const expectedTodayDay = elapsedDays + 1;
  if (expectedTodayDay < 1) return empty;

  let missedDaysCount = 0;
  let missedSessionsCount = 0;
  let firstMissedDay: number | null = null;
  let firstMissedSessionKey: SessionKey | null = null;

  for (const d of activePlanDays) {
    if (d.day >= expectedTodayDay) break;
    const progress = daysProgress[d.day];
    let incompleteHere = 0;
    let firstIncompleteKeyHere: SessionKey | null = null;
    for (const key of activeSessionKeys) {
      if (!progress?.completed?.[key]) {
        incompleteHere += 1;
        if (!firstIncompleteKeyHere) firstIncompleteKeyHere = key;
      }
    }
    if (incompleteHere > 0) {
      missedDaysCount += 1;
      missedSessionsCount += incompleteHere;
      if (firstMissedDay === null) {
        firstMissedDay = d.day;
        firstMissedSessionKey = firstIncompleteKeyHere;
      }
    }
  }

  // Check overdue sessions scheduled for today
  const overdueTodaySessions: OverdueTodayItem[] = [];
  const todayDayPlan =
    activePlanDays.find((d) => d.day === expectedTodayDay) ??
    (expectedTodayDay > activePlanDays.length ? null : activePlanDays[0]);

  if (todayDayPlan) {
    const todayProgress = daysProgress[todayDayPlan.day];
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const todayISO = getLocalDateISO(now);
    const weekday = now.getDay();

    for (const key of activeSessionKeys) {
      const cfg = settings.sessions[key];
      if (!cfg || !cfg.enabled || cfg.reminderEnabled === false) continue;
      if (todayProgress?.completed?.[key]) continue;

      const repeatWeekly = cfg.repeatWeekly === true;
      if (!repeatWeekly) {
        if (cfg.onceDate && cfg.onceDate !== todayISO) continue;
      } else {
        const days = normalizeSessionDays(cfg.days);
        if (!days.includes(weekday as 0 | 1 | 2 | 3 | 4 | 5 | 6)) continue;
      }

      const scheduled = normalizeSessionTime(cfg.time, key);
      const [hh, mm] = scheduled.split(':').map((n) => Number(n) || 0);
      const scheduledMinutes = hh * 60 + mm;

      if (nowMinutes - scheduledMinutes >= 15) {
        overdueTodaySessions.push({
          key,
          title: translateSessionTitle(lang, key, cfg.title),
          time: scheduled,
          timeLabel: formatTime12hLocalized(lang, scheduled),
          day: todayDayPlan.day,
        });
      }
    }
  }

  const overdueTodayCount = overdueTodaySessions.length;
  return {
    missedDaysCount,
    missedSessionsCount,
    firstMissedDay,
    firstMissedSessionKey,
    overdueTodayCount,
    overdueTodaySessions,
    totalActionable: missedSessionsCount + overdueTodayCount,
  };
}

function computeDailyTarget(
  activePlanDays: DayPlan[],
  daysProgress: Record<number, DayProgress>,
  activeSessionKeys: SessionKey[],
  settings: PlanSettings,
  startDate: string,
  now: Date,
  lang: LanguageCode
): DailyTargetInfo | null {
  if (activePlanDays.length === 0 || activeSessionKeys.length === 0) return null;

  const start = parseLocalDate(startDate);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const elapsedDays = start
    ? Math.floor((todayStart.getTime() - start.getTime()) / 86_400_000)
    : 0;
  const expectedTodayDay = Math.max(1, Math.min(activePlanDays.length, elapsedDays + 1));

  // Prefer today's scheduled day if it has an incomplete session; otherwise first incomplete day in plan
  let chosenDay = activePlanDays.find((d) => d.day === expectedTodayDay) ?? null;
  let chosenKey: SessionKey | null = chosenDay
    ? activeSessionKeys.find((k) => !daysProgress[chosenDay!.day]?.completed?.[k]) ?? null
    : null;

  if (!chosenDay || !chosenKey) {
    for (const d of activePlanDays) {
      const k = activeSessionKeys.find((sk) => !daysProgress[d.day]?.completed?.[sk]);
      if (k) {
        chosenDay = d;
        chosenKey = k;
        break;
      }
    }
  }

  if (!chosenDay || !chosenKey) return null;

  const cfg = settings.sessions[chosenKey];
  const detail = getDaySessionDetail(chosenDay, chosenKey);
  return {
    key: chosenKey,
    title: translateSessionTitle(lang, chosenKey, cfg?.title),
    timeLabel: formatTime12hLocalized(lang, normalizeSessionTime(cfg?.time, chosenKey)),
    portionText: detail?.newText
      ? translateQuranRefText(lang, detail.newText)
      : translate(lang, 'session.fallbackDaily'),
    day: chosenDay.day,
  };
}

interface UseSessionRemindersOptions {
  activePlanId: string;
  activePlanTitle: string;
  startDate: string;
  planDays: DayPlan[];
  daysProgress: Record<number, DayProgress>;
  activeSessionKeys: SessionKey[];
  settings: PlanSettings;
  currentDayPlan: DayPlan | undefined;
}

export function useSessionReminders({
  activePlanId,
  activePlanTitle,
  startDate,
  planDays,
  daysProgress,
  activeSessionKeys,
  settings,
  currentDayPlan,
}: UseSessionRemindersOptions) {
  const { lang } = useI18n();
  const [activeReminder, setActiveReminder] = useState<ActiveReminderAlert | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const firedRef = useRef<Set<string>>(loadFiredSet());
  const snoozeUntilRef = useRef<Record<string, number>>({});
  const missedSnoozeRef = useRef<Record<string, number>>({});
  const dailySnoozeRef = useRef<Record<string, number>>({});

  const localizedPlanTitle = useMemo(
    () => translatePlanOrScopeTitle(lang, activePlanTitle),
    [lang, activePlanTitle]
  );

  // Restore original document.title when flashing an alert in the browser tab
  const baseTitleRef = useRef<string>('');
  useEffect(() => {
    if (!activeReminder) {
      if (baseTitleRef.current) {
        document.title = baseTitleRef.current;
        baseTitleRef.current = '';
      }
      return;
    }
    if (!baseTitleRef.current) {
      baseTitleRef.current = document.title;
    }
    const base = baseTitleRef.current;
    const prefix =
      activeReminder.kind === 'missed'
        ? '⚠️ '
        : activeReminder.kind === 'daily'
          ? '📖 '
          : '🔔 ';
    let flip = true;
    document.title = `${prefix}${base}`;
    const timer = window.setInterval(() => {
      flip = !flip;
      document.title = flip ? `${prefix}${base}` : base;
    }, 1100);
    return () => {
      window.clearInterval(timer);
      document.title = base;
    };
  }, [activeReminder]);

  const fireAlert = useCallback(
    (alert: ActiveReminderAlert) => {
      setActiveReminder(alert);
      if (settings.reminderSoundEnabled !== false) {
        playGentleReminderChime(alert.kind === 'missed' ? 'missed' : 'scheduled');
      }
      if (settings.browserNotificationsEnabled) {
        showBrowserNotification(alert, lang);
      }
    },
    [settings.reminderSoundEnabled, settings.browserNotificationsEnabled, lang]
  );

  const missedSummary: MissedSummary = useMemo(
    () =>
      computeMissedSummary(
        planDays,
        daysProgress,
        activeSessionKeys,
        settings,
        startDate,
        new Date(nowTick),
        lang
      ),
    [planDays, daysProgress, activeSessionKeys, settings, startDate, nowTick, lang]
  );

  const dailyTarget: DailyTargetInfo | null = useMemo(
    () =>
      computeDailyTarget(
        planDays,
        daysProgress,
        activeSessionKeys,
        settings,
        startDate,
        new Date(nowTick),
        lang
      ),
    [planDays, daysProgress, activeSessionKeys, settings, startDate, nowTick, lang]
  );

  const buildMissedAlert = useCallback(
    (summary: MissedSummary, daily: DailyTargetInfo | null): ActiveReminderAlert => {
      const firstOverdue = summary.overdueTodaySessions[0];
      const fallbackKey = activeSessionKeys[0] ?? 'fajr';
      const fallbackCfg = settings.sessions[fallbackKey];
      const targetDay =
        summary.firstMissedDay ?? firstOverdue?.day ?? daily?.day ?? currentDayPlan?.day ?? 1;
      const targetKey =
        summary.firstMissedSessionKey ?? firstOverdue?.key ?? daily?.key ?? fallbackKey;

      const targetCfg = settings.sessions[targetKey] ?? fallbackCfg;
      const portionText =
        summary.missedDaysCount > 0
          ? translate(lang, 'reminder.missedDaysDetail', {
              days: summary.missedDaysCount,
              day: targetDay,
            })
          : firstOverdue
            ? translate(lang, 'reminder.overdueTodayDetail', {
                title: firstOverdue.title,
                time: firstOverdue.timeLabel,
              })
            : translate(lang, 'reminder.missedHeadline', {
                count: Math.max(1, summary.totalActionable),
              });

      return {
        kind: 'missed',
        key: targetKey,
        title: translateSessionTitle(lang, targetKey, targetCfg?.title),
        timeLabel: firstOverdue
          ? firstOverdue.timeLabel
          : formatTime12hLocalized(lang, normalizeSessionTime(targetCfg?.time, targetKey)),
        portionText,
        planTitle: localizedPlanTitle,
        dayNumber: targetDay,
        missedDaysCount: summary.missedDaysCount,
        missedSessionsCount: Math.max(1, summary.totalActionable),
        ...(daily && (daily.day !== targetDay || daily.key !== targetKey)
          ? { dailyDayNumber: daily.day, dailyKey: daily.key }
          : {}),
      };
    },
    [activeSessionKeys, settings.sessions, currentDayPlan?.day, lang, localizedPlanTitle]
  );

  const buildDailyAlert = useCallback(
    (daily: DailyTargetInfo): ActiveReminderAlert => ({
      kind: 'daily',
      key: daily.key,
      title: daily.title,
      timeLabel: daily.timeLabel,
      portionText: daily.portionText,
      planTitle: localizedPlanTitle,
      dayNumber: daily.day,
    }),
    [localizedPlanTitle]
  );

  // Immediately alert on app open (or when switching active plan) about missed or daily portion
  useEffect(() => {
    const launchKey = `launch_${activePlanId}`;
    if (firedRef.current.has(launchKey)) return;

    const timer = window.setTimeout(() => {
      if (firedRef.current.has(launchKey)) return;
      if (missedSummary.totalActionable > 0) {
        firedRef.current.add(launchKey);
        saveFiredSet(firedRef.current);
        fireAlert(buildMissedAlert(missedSummary, dailyTarget));
      } else if (dailyTarget) {
        firedRef.current.add(launchKey);
        saveFiredSet(firedRef.current);
        fireAlert(buildDailyAlert(dailyTarget));
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [activePlanId, missedSummary, dailyTarget, buildMissedAlert, buildDailyAlert, fireAlert]);

  // Check scheduled reminders every 15s and immediately when returning to the tab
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

      const completedTodayMap = daysProgress[currentDayPlan?.day ?? 1]?.completed;

      // 1. Check snoozed missed alert
      const missedSnooze = missedSnoozeRef.current[activePlanId];
      if (missedSnooze && nowMs >= missedSnooze) {
        delete missedSnoozeRef.current[activePlanId];
        const freshSummary = computeMissedSummary(
          planDays,
          daysProgress,
          activeSessionKeys,
          settings,
          startDate,
          now,
          lang
        );
        if (freshSummary.totalActionable > 0) {
          const freshDaily = computeDailyTarget(
            planDays,
            daysProgress,
            activeSessionKeys,
            settings,
            startDate,
            now,
            lang
          );
          fireAlert(buildMissedAlert(freshSummary, freshDaily));
          return;
        }
      }

      // 2. Check snoozed daily portion alert
      const dailySnooze = dailySnoozeRef.current[activePlanId];
      if (dailySnooze && nowMs >= dailySnooze) {
        delete dailySnoozeRef.current[activePlanId];
        const freshDaily = computeDailyTarget(
          planDays,
          daysProgress,
          activeSessionKeys,
          settings,
          startDate,
          now,
          lang
        );
        if (freshDaily) {
          fireAlert(buildDailyAlert(freshDaily));
          return;
        }
      }

      // 3. Check exact scheduled appointments and snoozed sessions
      for (const [key, cfg] of Object.entries(settings.sessions)) {
        if (!cfg.enabled || cfg.reminderEnabled === false) continue;

        const snoozeToken = `${activePlanId}:${key}`;
        const snoozeUntil = snoozeUntilRef.current[snoozeToken];
        if (snoozeUntil && nowMs >= snoozeUntil) {
          delete snoozeUntilRef.current[snoozeToken];
          const detail = currentDayPlan ? getDaySessionDetail(currentDayPlan, key) : undefined;
          fireAlert({
            kind: 'scheduled',
            key,
            title: translateSessionTitle(lang, key, cfg.title),
            timeLabel: formatTime12hLocalized(lang, hhmm),
            portionText: detail?.newText
              ? translateQuranRefText(lang, detail.newText)
              : translate(lang, 'session.fallbackDaily'),
            planTitle: localizedPlanTitle,
            dayNumber: currentDayPlan?.day ?? 1,
          });
          return;
        }

        const scheduledTime = normalizeSessionTime(cfg.time, key);
        if (scheduledTime !== hhmm) continue;

        const repeatWeekly = cfg.repeatWeekly === true;
        if (!repeatWeekly) {
          if (cfg.onceDate && cfg.onceDate !== dateISO) continue;
        } else {
          const days = normalizeSessionDays(cfg.days);
          if (!days.includes(weekday as 0 | 1 | 2 | 3 | 4 | 5 | 6)) continue;
        }

        const fireToken = `${activePlanId}_${dateISO}_${key}_${hhmm}`;
        if (firedRef.current.has(fireToken)) continue;

        if (completedTodayMap?.[key]) {
          firedRef.current.add(fireToken);
          saveFiredSet(firedRef.current);
          continue;
        }

        firedRef.current.add(fireToken);
        saveFiredSet(firedRef.current);

        const detail = currentDayPlan ? getDaySessionDetail(currentDayPlan, key) : undefined;
        fireAlert({
          kind: 'scheduled',
          key,
          title: translateSessionTitle(lang, key, cfg.title),
          timeLabel: formatTime12hLocalized(lang, scheduledTime),
          portionText: detail?.newText
            ? translateQuranRefText(lang, detail.newText)
            : translate(lang, 'session.fallbackDaily'),
          planTitle: localizedPlanTitle,
          dayNumber: currentDayPlan?.day ?? 1,
        });
        return;
      }
    };

    checkReminders();
    const id = window.setInterval(checkReminders, 15_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkReminders();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [
    activePlanId,
    localizedPlanTitle,
    planDays,
    daysProgress,
    activeSessionKeys,
    settings,
    startDate,
    currentDayPlan,
    fireAlert,
    buildMissedAlert,
    buildDailyAlert,
    lang,
  ]);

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
      const until = Date.now() + minutes * 60_000;
      if (activeReminder.kind === 'missed') {
        missedSnoozeRef.current[activePlanId] = until;
      } else if (activeReminder.kind === 'daily') {
        dailySnoozeRef.current[activePlanId] = until;
      } else {
        snoozeUntilRef.current[`${activePlanId}:${activeReminder.key}`] = until;
      }
      setActiveReminder(null);
    },
    [activeReminder, activePlanId]
  );

  const replayAlertSound = useCallback(() => {
    playGentleReminderChime(activeReminder?.kind === 'missed' ? 'missed' : 'scheduled');
  }, [activeReminder]);

  return {
    activeReminder,
    nextReminder,
    activeRemindersCount,
    missedSummary,
    dailyTarget,
    dismissReminder,
    snoozeReminder,
    replayAlertSound,
  };
}
