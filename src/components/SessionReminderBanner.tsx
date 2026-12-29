import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Clock,
  Play,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ActiveReminderAlert } from '../hooks/useSessionReminders';
import {
  formatCountdownLocalized,
  formatTime12hLocalized,
  translateSessionTitle,
  useI18n,
} from '../i18n';
import type { UpcomingReminder } from '../utils/sessionSchedule';

interface SessionReminderBannerProps {
  alert: ActiveReminderAlert | null;
  onStartSession: (sessionKey: string) => void;
  onSnooze: (minutes: number) => void;
  onDismiss: () => void;
}

export function SessionReminderBanner({
  alert,
  onStartSession,
  onSnooze,
  onDismiss,
}: SessionReminderBannerProps) {
  const { t, lang } = useI18n();
  if (!alert) return null;

  const localizedTitle = translateSessionTitle(lang, alert.key, alert.title);

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-3 sm:top-4 left-1/2 -translate-x-1/2 z-[60] w-[calc(100vw-20px)] max-w-md animate-reminder-in"
    >
      <div className="rounded-2xl bg-gradient-to-l from-[#fffdf8] via-[#f7f4ec] to-[#fffdf8] border border-[#a88c62]/55 border-t-[3px] border-t-[#5b6b54] p-3.5 sm:p-4 text-[#30332b]">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#5b6b54] to-[#465340] text-[#e7d9ba] inline-flex items-center justify-center shrink-0 shadow-sm">
            <BellRing className="w-5 h-5 animate-gentle-bell" />
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#7a6544]">
                {alert.isTest ? t('reminder.preview') : t('reminder.title')} · {alert.timeLabel}
              </p>
              <button
                type="button"
                onClick={onDismiss}
                aria-label={t('reminder.closeAria')}
                className="w-6 h-6 rounded-md text-[#6a685b] hover:bg-[#eae6dc] inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <h3 className="text-sm font-bold text-[#30332b] leading-snug truncate">
              {t('reminder.timeFor', { title: localizedTitle })}
            </h3>
            {alert.portionText && (
              <p className="text-xs text-[#545348] line-clamp-2 leading-relaxed">
                {alert.portionText}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-[#e5e2d6]">
          <button
            type="button"
            onClick={() => onStartSession(alert.key)}
            className="flex-1 h-8 px-3 rounded-lg bg-[#5b6b54] hover:bg-[#4a5844] text-[#faf8f1] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{t('reminder.startSession')}</span>
          </button>
          <button
            type="button"
            onClick={() => onSnooze(10)}
            className="h-8 px-3 rounded-lg bg-[#ede8db] hover:bg-[#e1dac9] border border-[#d2cdbd] text-[#5f4e35] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
          >
            <Clock className="w-3 h-3" />
            <span>{t('reminder.snooze10')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface ReminderBellControlProps {
  activeRemindersCount: number;
  nextReminder: UpcomingReminder | null;
  soundEnabled: boolean;
  browserNotificationsEnabled: boolean;
  onToggleSound: () => void;
  onToggleBrowserNotifications: () => void;
  onTestReminder: () => void;
  onOpenSettings: () => void;
}

export function ReminderBellControl({
  activeRemindersCount,
  nextReminder,
  soundEnabled,
  browserNotificationsEnabled,
  onToggleSound,
  onToggleBrowserNotifications,
  onTestReminder,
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

  const showAlertDot = activeRemindersCount > 0 && seenSignature !== reminderSignature;

  const notificationsSupported =
    typeof window !== 'undefined' && 'Notification' in window;
  const permissionState = notificationsSupported ? Notification.permission : 'denied';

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
            : 'bg-[#ece8de] border-[#d2cdbd] text-[#5b6b54] hover:bg-[#e1ddd0]'
        }`}
      >
        {activeRemindersCount > 0 ? (
          <Bell className="w-4 h-4" />
        ) : (
          <BellOff className="w-4 h-4 opacity-65" />
        )}
        {showAlertDot && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full bg-[#a63d33] ring-1 ring-[#fffdf8] animate-alert-dot"
          />
        )}
      </button>

      {open && (
        <div className="absolute end-0 top-12 z-40 w-72 max-w-[calc(100vw-24px)] rounded-xl bg-[#fffdf8] border border-[#d2cdbd] shadow-xl p-3.5 space-y-3 text-start">
          <div className="flex items-center justify-between pb-2 border-b border-[#e5e2d6]">
            <span className="text-xs font-bold text-[#30332b]">{t('reminder.systemTitle')}</span>
            <span className="text-[11px] font-semibold text-[#5b6b54] tabular-nums">
              {t('reminder.activeCount', { count: activeRemindersCount })}
            </span>
          </div>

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

          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#e5e2d6]">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onTestReminder();
              }}
              className="h-9 rounded-lg bg-[#5b6b54] hover:bg-[#4a5844] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <BellRing className="w-3 h-3" />
              <span>{t('reminder.testBtn')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenSettings();
              }}
              className="h-9 rounded-lg bg-[#ece8de] hover:bg-[#e1ddd0] text-[#383b31] text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>{t('reminder.appointmentsBtn')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
