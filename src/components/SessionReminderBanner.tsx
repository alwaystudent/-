import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  CheckCircle2,
  Clock,
  Play,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ActiveReminderAlert, DailyTargetInfo, MissedSummary } from '../hooks/useSessionReminders';
import {
  formatCountdownLocalized,
  formatTime12hLocalized,
  translatePlanOrScopeTitle,
  translateSessionTitle,
  useI18n,
} from '../i18n';
import type { UpcomingReminder } from '../utils/sessionSchedule';
import { getNotificationPermissionSafe, isNotificationApiSupported } from '../utils/notifications';

interface SessionReminderBannerProps {
  alert: ActiveReminderAlert | null;
  onStartSession: (sessionKey: string, dayNumber?: number) => void;
  onSnooze: (minutes: number) => void;
  onReplaySound: () => void;
  onDismiss: () => void;
}

export function SessionReminderBanner({
  alert,
  onStartSession,
  onSnooze,
  onReplaySound,
  onDismiss,
}: SessionReminderBannerProps) {
  const { t, lang } = useI18n();
  if (!alert) return null;

  const isMissed = alert.kind === 'missed';
  const isDaily = alert.kind === 'daily';
  const localizedTitle = translateSessionTitle(lang, alert.key, alert.title);
  const localizedPlan = alert.planTitle
    ? translatePlanOrScopeTitle(lang, alert.planTitle)
    : '';

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`fixed top-3 sm:top-4 inset-x-3 mx-auto z-[60] w-auto max-w-md max-h-[calc(100vh-24px)] overflow-y-auto rounded-2xl ${
        isMissed ? 'animate-reminder-missed' : 'animate-reminder-in'
      }`}
    >
      <div
        className={`rounded-2xl p-3.5 sm:p-4 border-2 border-t-[4px] ${
          isMissed
            ? 'bg-gradient-to-l from-[#fff7f5] via-[#fdf0ec] to-[#fff7f5] border-[#c87d71] border-t-[#96362c] text-[#2e1e1b]'
            : 'bg-gradient-to-l from-[#fffdf6] via-[#f4f1e4] to-[#fffdf6] border-[#b49663] border-t-[#4e6146] text-[#262b22]'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-xl inline-flex items-center justify-center shrink-0 shadow-md ${
              isMissed
                ? 'bg-gradient-to-br from-[#a33b30] to-[#7c2a21] text-[#fce7d9]'
                : 'bg-gradient-to-br from-[#4f6147] to-[#3c4a35] text-[#f0e0bd]'
            }`}
          >
            {isMissed ? (
              <AlertTriangle className="w-5 h-5 animate-gentle-bell" />
            ) : isDaily ? (
              <BookOpen className="w-5 h-5 animate-gentle-bell" />
            ) : (
              <BellRing className="w-5 h-5 animate-gentle-bell" />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                <span
                  className={`text-[11px] font-bold uppercase tracking-wide ${
                    isMissed ? 'text-[#96362c]' : 'text-[#755e3b]'
                  }`}
                >
                  {isMissed
                    ? t('reminder.missedBannerTitle')
                    : isDaily
                      ? t('reminder.dailyBannerTitle')
                      : t('reminder.title')}
                </span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                    isMissed
                      ? 'bg-[#f4dcd8] text-[#842e25]'
                      : 'bg-[#e7e2cf] text-[#4a5844]'
                  }`}
                >
                  {t('reminder.dayShort', { day: alert.dayNumber })} · {alert.timeLabel}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onReplaySound}
                  title={t('reminder.replaySound')}
                  aria-label={t('reminder.replaySound')}
                  className={`w-7 h-7 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
                    isMissed
                      ? 'text-[#842e25] hover:bg-[#f2d8d3]'
                      : 'text-[#5b6b54] hover:bg-[#e5e0cf]'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label={t('reminder.closeAria')}
                  className="w-7 h-7 rounded-lg text-[#6a685b] hover:bg-black/8 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {localizedPlan && (
              <p className="text-[11px] font-semibold text-[#5f5d50] truncate">
                {t('reminder.activePlanLabel', { plan: localizedPlan })}
              </p>
            )}

            <h3 className="text-sm sm:text-[15px] font-bold leading-snug">
              {isMissed
                ? t('reminder.missedHeadline', {
                    count: Math.max(1, alert.missedSessionsCount ?? 1),
                  })
                : isDaily
                  ? t('reminder.dailyHeadline', { title: localizedTitle })
                  : t('reminder.timeFor', { title: localizedTitle })}
            </h3>

            {alert.portionText && (
              <p
                className={`text-xs line-clamp-2 leading-relaxed ${
                  isMissed ? 'text-[#5a322d]' : 'text-[#4f4e43]'
                }`}
              >
                {alert.portionText}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 mt-3 pt-2.5 border-t border-black/10">
          <button
            type="button"
            onClick={() => onStartSession(alert.key, alert.dayNumber)}
            className={`flex-1 min-w-[125px] h-9 px-3 rounded-lg text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm ${
              isMissed
                ? 'bg-[#96362c] hover:bg-[#7d2b22]'
                : 'bg-[#4e6146] hover:bg-[#3f4f38]'
            }`}
          >
            {isDaily ? (
              <BookOpen className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span>
              {isMissed
                ? t('reminder.catchUpNow')
                : isDaily
                  ? t('reminder.goToDailyBtn')
                  : t('reminder.startSession')}
            </span>
          </button>

          {isMissed && alert.dailyKey && typeof alert.dailyDayNumber === 'number' && (
            <button
              type="button"
              onClick={() => onStartSession(alert.dailyKey!, alert.dailyDayNumber)}
              className="h-9 px-3 rounded-lg bg-[#4e6146] hover:bg-[#3f4f38] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{t('reminder.goToDailyBtn')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onSnooze(10)}
            className="h-9 px-2.5 rounded-lg bg-white/85 hover:bg-white border border-black/15 text-[#4a372a] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
          >
            <Clock className="w-3 h-3" />
            <span>{t('reminder.snooze10')}</span>
          </button>
          <button
            type="button"
            onClick={() => onSnooze(30)}
            className="h-9 px-2.5 rounded-lg bg-white/75 hover:bg-white border border-black/12 text-[#5c5347] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
          >
            <span>{t('reminder.snooze30')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface ReminderBellControlProps {
  activePlanTitle: string;
  activeRemindersCount: number;
  nextReminder: UpcomingReminder | null;
  missedSummary: MissedSummary;
  dailyTarget: DailyTargetInfo | null;
  soundEnabled: boolean;
  browserNotificationsEnabled: boolean;
  onToggleSound: () => void;
  onToggleBrowserNotifications: () => void;
  onCatchUp: (sessionKey?: string, dayNumber?: number) => void;
  onGoToDaily: (sessionKey: string, dayNumber: number) => void;
  onOpenSettings: () => void;
}

export function ReminderBellControl({
  activePlanTitle,
  activeRemindersCount,
  nextReminder,
  missedSummary,
  dailyTarget,
  soundEnabled,
  browserNotificationsEnabled,
  onToggleSound,
  onToggleBrowserNotifications,
  onCatchUp,
  onGoToDaily,
  onOpenSettings,
}: ReminderBellControlProps) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const reminderSignature = `${activeRemindersCount}|${nextReminder?.key ?? ''}|${nextReminder?.timeLabel ?? ''}`;
  const [seenSignature, setSeenSignature] = useState<string>(() => {
    try {
      return window.sessionStorage.getItem('quran_tikrar_seen_reminder_sig') ?? '';
    } catch {
      return '';
    }
  });

  const markRemindersSeen = () => {
    setSeenSignature(reminderSignature);
    try {
      window.sessionStorage.setItem('quran_tikrar_seen_reminder_sig', reminderSignature);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (open) {
      markRemindersSeen();
    }
  }, [open, reminderSignature]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const hasMissed = missedSummary.totalActionable > 0;
  const showAlertDot = !hasMissed && activeRemindersCount > 0 && seenSignature !== reminderSignature;
  const notificationsSupported = isNotificationApiSupported();
  const permissionState = getNotificationPermissionSafe();
  const localizedPlan = translatePlanOrScopeTitle(lang, activePlanTitle);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          if (next) markRemindersSeen();
          setOpen(next);
        }}
        aria-label={t('reminder.bellAria')}
        title={t('reminder.bellTitle')}
        className={`relative h-10 w-10 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer ${
          open
            ? 'bg-[#5b6b54] border-[#5b6b54] text-[#faf8f1]'
            : hasMissed
              ? 'bg-[#fcf0ed] border-[#cf897e] text-[#96362c] hover:bg-[#f8dfd9]'
              : 'bg-[#ece8de] border-[#d2cdbd] text-[#5b6b54] hover:bg-[#e1ddd0]'
        }`}
      >
        {hasMissed ? (
          <BellRing className="w-4 h-4 animate-gentle-bell" />
        ) : activeRemindersCount > 0 ? (
          <Bell className="w-4 h-4" />
        ) : (
          <BellOff className="w-4 h-4 opacity-65" />
        )}

        {hasMissed && (
          <span
            aria-label={t('reminder.missedCountBadge', { count: missedSummary.totalActionable })}
            className="absolute -top-1.5 -end-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#9e3126] text-white text-[10px] font-bold inline-flex items-center justify-center ring-2 ring-[#fffdf8] tabular-nums animate-alert-dot"
          >
            {missedSummary.totalActionable > 99 ? '99+' : missedSummary.totalActionable}
          </span>
        )}

        {showAlertDot && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 end-1.5 w-2.5 h-2.5 rounded-full bg-[#a63d33] ring-2 ring-[#fffdf8] animate-alert-dot"
          />
        )}
      </button>

      {open && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/20 lg:hidden"
          />
          <div
            role="dialog"
            aria-label={t('reminder.systemTitle')}
            className="fixed top-[64px] inset-x-3 mx-auto w-auto max-w-[360px] max-h-[calc(100vh-80px)] overflow-y-auto z-50 lg:inset-x-auto lg:mx-0 lg:end-6 lg:w-80 lg:max-w-[calc(100vw-32px)] lg:max-h-[calc(100vh-84px)] rounded-xl bg-[#fffdf8] border border-[#d2cdbd] shadow-2xl p-3.5 space-y-3 text-start"
          >
            <div className="space-y-0.5 pb-2 border-b border-[#e5e2d6]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#30332b]">{t('reminder.systemTitle')}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-[#5b6b54] tabular-nums">
                    {t('reminder.activeCount', { count: activeRemindersCount })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label={t('reminder.closeAria')}
                    className="w-6 h-6 rounded-md text-[#6a685b] hover:bg-[#eae6dc] inline-flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {localizedPlan && (
                <p className="text-[11px] text-[#6b685a] truncate">
                {t('reminder.activePlanLabel', { plan: localizedPlan })}
              </p>
            )}
          </div>

          {/* Catch-Up / Missed Section */}
          {hasMissed ? (
            <div className="rounded-lg bg-[#fdf1ee] border border-[#dcaba2] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#96362c]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('reminder.missedSectionTitle')}</span>
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#96362c] text-white tabular-nums">
                  {t('reminder.missedCountBadge', { count: missedSummary.totalActionable })}
                </span>
              </div>

              <div className="space-y-1 text-[11px] text-[#5e2f29] leading-relaxed">
                {missedSummary.missedDaysCount > 0 && missedSummary.firstMissedDay !== null && (
                  <p>
                    {t('reminder.missedDaysDetail', {
                      days: missedSummary.missedDaysCount,
                      day: missedSummary.firstMissedDay,
                    })}
                  </p>
                )}
                {missedSummary.overdueTodaySessions.slice(0, 2).map((item) => (
                  <p key={item.key} className="truncate">
                    •{' '}
                    {t('reminder.overdueTodayDetail', {
                      title: item.title,
                      time: item.timeLabel,
                    })}
                  </p>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  const firstOverdue = missedSummary.overdueTodaySessions[0];
                  onCatchUp(
                    missedSummary.firstMissedSessionKey ?? firstOverdue?.key,
                    missedSummary.firstMissedDay ?? firstOverdue?.day
                  );
                }}
                className="w-full h-8 rounded-lg bg-[#96362c] hover:bg-[#7d2b22] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{t('reminder.catchUpNow')}</span>
              </button>
            </div>
          ) : (
            <div className="rounded-lg bg-[#eef3ea] border border-[#cad5c4] px-2.5 py-2 flex items-center gap-2 text-[11px] font-semibold text-[#42543b]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t('reminder.allCaughtUp')}</span>
            </div>
          )}

          {dailyTarget && (
            <div className="rounded-lg bg-[#f3f5ee] border border-[#c8d2be] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#42543b]">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('reminder.dailySectionTitle')}</span>
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#dfe7d8] text-[#3d4c36] tabular-nums">
                  {t('reminder.dayShort', { day: dailyTarget.day })}
                </span>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#2b3027] truncate">{dailyTarget.title}</p>
                <p className="text-[11px] text-[#555a4e] line-clamp-1">{dailyTarget.portionText}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onGoToDaily(dailyTarget.key, dailyTarget.day);
                }}
                className="w-full h-8 rounded-lg bg-[#4e6146] hover:bg-[#3f4f38] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <BookOpen className="w-3 h-3" />
                <span>{t('reminder.goToDailyBtn')}</span>
              </button>
            </div>
          )}

          {nextReminder ? (
            <div className="rounded-lg bg-[#f5f3ec] border border-[#e0ddd1] p-2.5 space-y-0.5">
              <p className="text-[10px] font-semibold text-[#7a6544]">
                {t('reminder.nextAppointment')}
              </p>
              <p className="text-xs font-bold text-[#30332b] truncate">
                {translateSessionTitle(lang, nextReminder.key, nextReminder.title)}
              </p>
              <p className="text-[11px] text-[#5b6b54] font-semibold tabular-nums">
                {formatTime12hLocalized(lang, nextReminder.time)} ·{' '}
                {formatCountdownLocalized(lang, nextReminder.diffMinutes)}
              </p>
            </div>
          ) : (
            <p className="text-[11px] text-[#6a685b] bg-[#f5f3ec] rounded-lg p-2.5">
              {t('reminder.noneActive')}
            </p>
          )}

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onToggleSound}
              className="w-full h-9 px-2.5 rounded-lg bg-[#f8f6f0] hover:bg-[#eeeae0] border border-[#e0ddd1] flex items-center justify-between text-xs cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-1.5 text-[#383b31]">
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#5b6b54]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-[#858274]" />
                )}
                <span>{t('reminder.chimeLabel')}</span>
              </span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  soundEnabled
                    ? 'bg-[#e8eee3] text-[#4a5844]'
                    : 'bg-[#e5e2d6] text-[#6b695c]'
                }`}
              >
                {soundEnabled ? t('common.enabled') : t('common.silent')}
              </span>
            </button>

            {notificationsSupported && (
              <button
                type="button"
                onClick={onToggleBrowserNotifications}
                className="w-full h-9 px-2.5 rounded-lg bg-[#f8f6f0] hover:bg-[#eeeae0] border border-[#e0ddd1] flex items-center justify-between text-xs cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 text-[#383b31]">
                  <BellRing className="w-3.5 h-3.5 text-[#7a6544]" />
                  <span>{t('reminder.browserLabel')}</span>
                </span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    browserNotificationsEnabled && permissionState === 'granted'
                      ? 'bg-[#e8eee3] text-[#4a5844]'
                      : permissionState === 'denied'
                        ? 'bg-[#f4e5e5] text-[#8c3232]'
                        : 'bg-[#e5e2d6] text-[#6b695c]'
                  }`}
                >
                  {permissionState === 'denied'
                    ? t('common.denied')
                    : browserNotificationsEnabled && permissionState === 'granted'
                      ? t('common.enabled')
                      : t('common.disabled')}
                </span>
              </button>
            )}
          </div>

          <div className="pt-1 border-t border-[#e5e2d6]">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenSettings();
              }}
              className="w-full h-9 rounded-lg bg-[#ece8de] hover:bg-[#e1ddd0] text-[#383b31] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{t('reminder.appointmentsBtn')}</span>
            </button>
          </div>
          </div>
        </>
      )}
    </div>
  );
}
