import React, { useRef, useState } from 'react';
import {
  BellRing,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Download,
  FileDown,
  Hand,
  HardDrive,
  Languages,
  Layers,
  Loader2,
  Pencil,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PLAN_DAYS } from '../data/planData';
import type { PlanScopeConfig, SessionSplitConfig } from '../data/quranIndex';
import {
  RIWAYAT_LIST,
  getRiwayahDef,
  isValidRiwayahId,
  type RiwayahId,
} from '../data/riwayat';
import { getLocaleForLang, translateSessionTitle, useI18n, type TranslationKey } from '../i18n';
import { getNotificationPermissionSafe, isNotificationApiSupported } from '../utils/notifications';
import {
  AppState,
  DayPlan,
  DayPlanOverride,
  PlansStore,
  RepetitionTargets,
  SessionConfig,
  SessionKey,
  StorageMode,
} from '../types/plan';
import { getTodayISO } from '../utils/dateUtils';
import { exportOrSharePlanPdf } from '../utils/planPdf';
import { getDaySessionDetail } from '../utils/sessionSchedule';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { InstallAppButton } from './InstallAppButton';
import { getHomeFlowCopy } from './homeFlowLabels';
import { LanguageSwitcher } from './LanguageSwitcher';
import { getLegalLabels, type LegalTab } from './LegalModal';
import { PlanSummaryItem, PlansManagerSection } from './PlansManagerSection';
import { ScopeBuilderSection } from './ScopeBuilderSection';
import { SessionScheduleEditor } from './SessionScheduleEditor';
import { SessionSplitControls } from './SessionSplitControls';

type SettingsTab = 'current' | 'schedule' | 'plans' | 'data';

interface ControlPanelViewProps {
  store: PlansStore;
  plansSummaries: PlanSummaryItem[];
  activePlanId: string;
  defaultOpenCreator?: boolean;
  initialEditPlanId?: string | null;
  state: AppState;
  effectivePlanDays: DayPlan[];
  storageBytes: number;
  lastSavedAt: string | null;
  onSelectPlan: (id: string) => void;
  onAddPlan: (payload: {
    customPlanTitle: string;
    ownerName: string;
    riwayah?: RiwayahId;
    scope: PlanScopeConfig;
    startDate?: string;
    inheritSettings?: boolean;
    sessions?: Record<SessionKey, SessionConfig>;
    sessionSplit?: SessionSplitConfig;
  }) => void;
  onUpdatePlan: (
    planId: string,
    payload: {
      customPlanTitle: string;
      ownerName: string;
      riwayah?: RiwayahId;
      startDate: string;
      scope: PlanScopeConfig;
      resetProgress?: boolean;
      sessions?: Record<SessionKey, SessionConfig>;
      sessionSplit?: SessionSplitConfig;
    }
  ) => void;
  onDuplicatePlan: (id: string) => void;
  onDeletePlan: (id: string) => void;
  onUpdateOwnerInfo: (ownerName: string, customPlanTitle: string) => void;
  onUpdatePlanRiwayah?: (riwayah: RiwayahId, planId?: string) => void;
  onApplyScope: (scope: PlanScopeConfig, resetProgress: boolean) => void;
  onSetStartDate: (date: string) => void;
  onUpdateTargets: (patch: Partial<RepetitionTargets>) => void;
  onResetTargets: () => void;
  onUpdateSessionConfig: (key: SessionKey, patch: Partial<SessionConfig>) => void;
  onUpdateSessionSplit: (next: SessionSplitConfig) => void;
  onAddSession: () => void;
  onRemoveSession: (key: SessionKey) => void;
  onResetSessions: () => void;
  onUpdateReminderSettings: (patch: {
    reminderSoundEnabled?: boolean;
    browserNotificationsEnabled?: boolean;
  }) => void;
  onToggleBrowserNotifications: () => void;
  onUpdateDayOverride: (day: number, override: DayPlanOverride) => void;
  onResetDayOverride: (day: number) => void;
  onResetAllDayOverrides: () => void;
  onSetStorageMode: (mode: StorageMode) => void;
  onManualSaveNow: () => void;
  onImportState: (raw: string) => boolean;
  onResetProgressOnly: () => void;
  onResetAll: () => void;
  onOpenShare: () => void;
  onOpenSharePlan?: (planId: string) => void;
  hintsDisabled?: boolean;
  onSetHintsDisabled?: (disabled: boolean) => void;
  onOpenLegal?: (tab: LegalTab) => void;
}

const TARGET_FIELDS: {
  key: keyof RepetitionTargets;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
  min: number;
  max: number;
}[] = [
  { key: 'repeat', labelKey: 'target.repeat', hintKey: 'target.repeatHint', min: 1, max: 100 },
  { key: 'yesterday', labelKey: 'target.yesterday', hintKey: 'target.yesterdayHint', min: 0, max: 30 },
  { key: 'listen', labelKey: 'target.listen', hintKey: 'target.listenHint', min: 0, max: 10 },
  { key: 'tafsir', labelKey: 'target.tafsir', hintKey: 'target.tafsirHint', min: 0, max: 10 },
  { key: 'record', labelKey: 'target.record', hintKey: 'target.recordHint', min: 0, max: 15 },
  { key: 'far', labelKey: 'target.far', hintKey: 'target.farHint', min: 0, max: 10 },
  { key: 'nearLink', labelKey: 'target.nearLink', hintKey: 'target.nearLinkHint', min: 0, max: 10 },
];

const SETTINGS_TABS: {
  id: SettingsTab;
  labelKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'current', labelKey: 'ctrl.tab.targets', icon: BookOpen },
  { id: 'schedule', labelKey: 'ctrl.tab.sessions', icon: Clock },
  { id: 'plans', labelKey: 'ctrl.tab.plans', icon: Layers },
  { id: 'data', labelKey: 'ctrl.tab.storage', icon: HardDrive },
];

export function ControlPanelView({
  store,
  plansSummaries,
  activePlanId,
  defaultOpenCreator = false,
  initialEditPlanId = null,
  state,
  effectivePlanDays,
  storageBytes,
  lastSavedAt,
  onSelectPlan,
  onAddPlan,
  onUpdatePlan,
  onDuplicatePlan,
  onDeletePlan,
  onUpdateOwnerInfo,
  onUpdatePlanRiwayah,
  onApplyScope,
  onSetStartDate,
  onUpdateTargets,
  onResetTargets,
  onUpdateSessionConfig,
  onUpdateSessionSplit,
  onAddSession,
  onRemoveSession,
  onResetSessions,
  onUpdateReminderSettings,
  onToggleBrowserNotifications,
  onUpdateDayOverride,
  onResetDayOverride,
  onResetAllDayOverrides,
  onSetStorageMode,
  onManualSaveNow,
  onImportState,
  onResetProgressOnly,
  onResetAll,
  onOpenShare,
  onOpenSharePlan,
  hintsDisabled = false,
  onSetHintsDisabled,
  onOpenLegal,
}: ControlPanelViewProps) {
  const { t, lang } = useI18n();
  const legalLabels = getLegalLabels(lang);
  const homeCopy = getHomeFlowCopy(lang);
  const isArabicUI = lang === 'ar' || lang === 'ur';
  const { isInstalled } = usePWAInstall();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<SettingsTab>(() =>
    initialEditPlanId || defaultOpenCreator ? 'plans' : 'current'
  );
  const [editingDay, setEditingDay] = useState<number>(1);
  const [showDayOverride, setShowDayOverride] = useState(false);
  const [showSessionsEditor, setShowSessionsEditor] = useState(false);
  const [confirmMode, setConfirmMode] = useState<'none' | 'progress' | 'all'>('none');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [managerFormMode, setManagerFormMode] = useState<'closed' | 'create' | 'edit'>(() =>
    initialEditPlanId ? 'edit' : defaultOpenCreator ? 'create' : 'closed'
  );

  const currentDayPlan =
    effectivePlanDays.find((d) => d.day === editingDay) ?? effectivePlanDays[0];
  const baseDayPlan = PLAN_DAYS.find((d) => d.day === editingDay) ?? PLAN_DAYS[0];
  const hasOverride = Boolean(state.dayOverrides[editingDay]);
  const overriddenCount = Object.keys(state.dayOverrides).length;

  const sessionEntries = Object.entries(state.settings.sessions);
  const activeRemindersCount = sessionEntries.filter(
    ([, s]) => s.enabled && s.reminderEnabled !== false
  ).length;
  const soundOn = state.settings.reminderSoundEnabled !== false;
  const browserNotifOn = Boolean(state.settings.browserNotificationsEnabled);

  const showNotice = (text: string, type: 'ok' | 'err' = 'ok') => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  };

  const updateDaySessionField = (
    session: SessionKey,
    field: 'newText' | 'yesterdayText' | 'farText' | 'farPages' | 'nearLinkText',
    value: string
  ) => {
    const prev = state.dayOverrides[editingDay] ?? {};
    onUpdateDayOverride(editingDay, {
      ...prev,
      sessions: {
        ...prev.sessions,
        [session]: {
          ...prev.sessions?.[session],
          [field]: value,
        },
      },
    });
  };

  const handleExport = () => {
    const json = JSON.stringify(store, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quran-plans-backup-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotice(t('ctrl.exportedNotice'));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportState(String(reader.result ?? ''));
      if (ok) {
        showNotice(t('ctrl.importedNotice'));
      } else {
        showNotice(t('ctrl.importError'), 'err');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return t('ctrl.bytesUnit', { n: bytes });
    return t('ctrl.kbUnit', { n: (bytes / 1024).toFixed(1) });
  };

  const formattedTime = lastSavedAt
    ? new Intl.DateTimeFormat(getLocaleForLang(lang), {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(lastSavedAt))
    : null;

  const handleSaveAll = () => {
    onManualSaveNow();
    showNotice(
      state.settings.storageMode === 'session'
        ? t('ctrl.savedSessionNotice')
        : t('ctrl.savedLocalNotice')
    );
  };

  return (
    <div className="space-y-5 w-full max-w-full min-w-0">
      {/* Clean Compact Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3.5 border-b border-[#d2cdbd]">
        <div className="space-y-0.5 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#30332b]">
            {t('nav.settings')}
          </h1>
          <p className="text-xs sm:text-sm text-[#5c5b4f]">
            {t('nav.settings.sub')}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isExportingPdf}
            onClick={async () => {
              const target = store.plans.find((p) => p.id === activePlanId) ?? store.plans[0];
              if (!target || isExportingPdf) return;
              setIsExportingPdf(true);
              try {
                const res = await exportOrSharePlanPdf(target, 'download', undefined, undefined, lang);
                showNotice(res.message);
              } catch {
                showNotice(t('ctrl.pdfError'), 'err');
              } finally {
                setIsExportingPdf(false);
              }
            }}
            className="h-8 px-3 rounded-lg bg-[#ebe7dd] border border-[#d2cdbd] text-[#5b6b54] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#e0dcd0] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isExportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileDown className="w-3.5 h-3.5" />
            )}
            <span>PDF</span>
          </button>

          <button
            type="button"
            onClick={onOpenShare}
            className="h-8 px-3 rounded-lg bg-[#5b6b54] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#4a5844] transition-colors cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{t('common.share')}</span>
          </button>
        </div>
      </header>

      {/* Notice Banner */}
      {notice && (
        <div
          role="status"
          className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border ${
            notice.type === 'ok'
              ? 'bg-[#e8eee3] border-[#c2cebb] text-[#44543e]'
              : 'bg-[#fbf1f1] border-[#e7c5c5] text-[#9c2f2f]'
          }`}
        >
          {notice.type === 'ok' && <Check className="w-3.5 h-3.5 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Language Selector Card */}
      <section className="bg-[#fffdf8] app-frame-gold rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-[#2c3828]">
          <Languages className="w-4 h-4 text-[#7a6544] shrink-0" />
          <h2 className="text-sm font-bold">{t('lang.choose')}</h2>
        </div>
        <LanguageSwitcher variant="inline" />
      </section>

      {/* Guided Step Hints Toggle */}
      {onSetHintsDisabled && (
        <section className="bg-[#fffdf8] app-frame-subtle rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-[#2c3828]">
              <Hand className="w-4 h-4 text-[#9e6d1c] shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-bold">{homeCopy.hintsToggleTitle}</h2>
            </div>
            <p className="text-xs text-[#5a5a4e] leading-relaxed">{homeCopy.hintsToggleDesc}</p>
          </div>
          <button
            type="button"
            onClick={() => onSetHintsDisabled(!hintsDisabled)}
            aria-pressed={!hintsDisabled}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
              hintsDisabled
                ? 'bg-[#c28b2c] hover:bg-[#a6741e] text-white'
                : 'bg-[#e3ece0] hover:bg-[#d5e3d0] text-[#284222] border border-[#b7c7ad]'
            }`}
          >
            <Hand className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{hintsDisabled ? homeCopy.enableHintsBtn : homeCopy.disableHintsBtn}</span>
          </button>
        </section>
      )}

      {/* Cross-Device Install Card */}
      {!isInstalled && (
        <section className="bg-[#fffdf8] app-frame-gold rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-[#2c3828]">
              <Download className="w-4 h-4 text-[#7a6544] shrink-0" />
              <h2 className="text-sm font-bold">{t('common.install')}</h2>
            </div>
            <p className="text-xs text-[#5a5a4e] leading-relaxed">{t('install.cardDesc')}</p>
          </div>
          <InstallAppButton variant="primary" showLabelAlways className="h-10 px-4 shrink-0" />
        </section>
      )}

      {/* Clean 4-Category Navigation Tabs */}
      <nav
        aria-label={t('nav.settings')}
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#e7e4da] border border-[#d6d1c2]"
      >
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`h-10 px-3 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#fffdf8] text-[#4a5844] shadow-xs font-bold'
                  : 'text-[#5c5a4e] hover:text-[#30332b] hover:bg-[#eeebe2]/60'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{t(tab.labelKey)}</span>
            </button>
          );
        })}
      </nav>

      {/* === TAB 1: CURRENT PLAN === */}
      {activeTab === 'current' && (
        <div className="space-y-4">
          {/* Basic Info */}
          <section className="bg-[#fffdf8] app-frame rounded-xl p-4 sm:p-5 space-y-4">
            <h2 className="text-base font-bold text-[#30332b] pb-2 border-b border-[#e8e5da]">
              {t('ctrl.basicInfo')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <label className="block space-y-1">
                <span className="text-sm font-semibold text-[#44473d]">{t('ctrl.planTitle')}</span>
                <input
                  type="text"
                  value={state.settings.customPlanTitle}
                  onChange={(e) =>
                    onUpdateOwnerInfo(state.settings.ownerName, e.target.value)
                  }
                  placeholder={t('ctrl.planNamePh')}
                  className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-xs sm:text-sm text-[#30332b] focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#44473d]">{t('ctrl.ownerName')}</span>
                <input
                  type="text"
                  value={state.settings.ownerName}
                  onChange={(e) =>
                    onUpdateOwnerInfo(e.target.value, state.settings.customPlanTitle)
                  }
                  placeholder={t('ctrl.ownerPh')}
                  className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-xs sm:text-sm text-[#30332b] focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                />
              </label>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="cp-start-date"
                    className="text-xs font-semibold text-[#44473d] inline-flex items-center gap-1"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#5b6b54]" />
                    <span>{t('ctrl.startDate')}</span>
                  </label>
                  {state.startDate && (
                    <button
                      type="button"
                      onClick={() => onSetStartDate('')}
                      className="text-[11px] text-[#787568] hover:text-[#30332b] cursor-pointer"
                    >
                      {t('ctrl.clearDate')}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    id="cp-start-date"
                    type="date"
                    value={state.startDate}
                    onChange={(e) => onSetStartDate(e.target.value)}
                    className="flex-1 min-w-0 h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onSetStartDate(getTodayISO())}
                    className="h-9 px-2.5 rounded-lg bg-[#ebe7dd] text-[#5b6b54] text-[11px] font-semibold whitespace-nowrap hover:bg-[#e0dcd0] cursor-pointer"
                  >
                    {t('sessEd.today')}
                  </button>
                </div>
              </div>
            </div>

            {onUpdatePlanRiwayah && (
              <div className="pt-2 border-t border-[#ece9de] flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <label className="block space-y-1 sm:w-80">
                  <span className="text-xs font-semibold text-[#44473d] inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#5b6b54]" />
                    <span>{t('riwayah.planFieldLabel')}</span>
                  </span>
                  <select
                    value={
                      isValidRiwayahId(state.settings.riwayah)
                        ? state.settings.riwayah
                        : 'hafs'
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!isValidRiwayahId(val)) return;
                      onUpdatePlanRiwayah(val);
                      const def = getRiwayahDef(val);
                      showNotice(
                        t('riwayah.linkedToast', {
                          name: isArabicUI ? def.nameAr : def.nameEn,
                        })
                      );
                    }}
                    className="w-full h-9 rounded-lg border border-[#b7ab8f] bg-[#f3ede0] px-2.5 text-xs sm:text-sm font-semibold text-[#2c3828] focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none cursor-pointer"
                  >
                    {RIWAYAT_LIST.map((r) => (
                      <option key={r.id} value={r.id}>
                        {isArabicUI ? r.nameAr : r.nameEn}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-xs text-[#5c5b4f] sm:pt-5 leading-relaxed">
                  {t('riwayah.planHint')}
                </p>
              </div>
            )}
          </section>

          {/* Scope Builder */}
          <ScopeBuilderSection
            currentScope={state.settings.scope}
            onApplyScope={onApplyScope}
            onNotify={(msg) => showNotice(msg)}
          />

          {/* Collapsible Custom Day Override */}
          <section className="bg-[#fffdf8] app-frame-subtle rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-sm font-bold text-[#30332b] truncate">
                  {t('ctrl.overrideTitle')}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowDayOverride((v) => !v)}
                  title={showDayOverride ? t('ctrl.overrideHide') : t('ctrl.overrideTitle')}
                  aria-label={t('ctrl.overrideTitle')}
                  aria-expanded={showDayOverride}
                  className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    showDayOverride
                      ? 'bg-[#5b6b54] text-[#faf8f1]'
                      : 'bg-[#eae6dc] text-[#5b6b54] hover:bg-[#ddd8cb]'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className="text-[11px] text-[#6a685b] tabular-nums shrink-0">
                {overriddenCount > 0
                  ? t('ctrl.overrideCount', { n: overriddenCount })
                  : t('ctrl.overrideOptional')}
              </span>
            </div>

            {showDayOverride && (
              <div className="space-y-4 pt-3 border-t border-[#e8e5da]">
                <div className="flex flex-wrap items-end gap-3">
                  <label className="block space-y-1 flex-1 min-w-[160px]">
                    <span className="text-xs font-semibold text-[#44473d]">{t('common.day')}</span>
                    <select
                      value={editingDay}
                      onChange={(e) => setEditingDay(Number(e.target.value))}
                      className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs font-medium focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                    >
                      {effectivePlanDays.map((d) => (
                        <option key={d.day} value={d.day}>
                          {t('common.day')} {d.day} ({t('common.pageAbbr')} {d.pageRange})
                          {state.dayOverrides[d.day] ? t('ctrl.overrideModified') : ''}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1 w-36">
                    <span className="text-xs font-semibold text-[#44473d]">{t('ctrl.overridePages')}</span>
                    <input
                      type="text"
                      value={currentDayPlan.pageRange}
                      onChange={(e) =>
                        onUpdateDayOverride(editingDay, {
                          ...(state.dayOverrides[editingDay] ?? {}),
                          pageRange: e.target.value,
                        })
                      }
                      placeholder={baseDayPlan.pageRange}
                      className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                    />
                  </label>

                  <div className="flex items-center gap-2 pb-1">
                    {hasOverride && (
                      <button
                        type="button"
                        onClick={() => {
                          onResetDayOverride(editingDay);
                          showNotice(t('ctrl.dayRestoredNotice', { day: editingDay }));
                        }}
                        className="text-xs font-medium text-[#7a6544] hover:underline cursor-pointer"
                      >
                        {t('ctrl.restoreDay')}
                      </button>
                    )}
                    {overriddenCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onResetAllDayOverrides();
                          showNotice(t('ctrl.allDaysRestoredNotice'));
                        }}
                        className="text-xs font-medium text-[#9c2f2f] hover:underline cursor-pointer"
                      >
                        {t('ctrl.restoreAll')}
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {sessionEntries.map(([key, cfg]) => {
                    const detail = getDaySessionDetail(currentDayPlan, key);
                    return (
                      <div
                        key={key}
                        className="rounded-lg bg-[#f8f6f0] border border-[#e2ded1] p-3 space-y-2.5"
                      >
                        <h3 className="text-xs font-bold text-[#5b6b54]">
                          {translateSessionTitle(lang, key, cfg.title)}
                        </h3>
                        <label className="block space-y-1">
                          <span className="text-[11px] text-[#5c5b4f]">{t('ctrl.newPortion')}</span>
                          <input
                            type="text"
                            value={detail.newText}
                            onChange={(e) =>
                              updateDaySessionField(key, 'newText', e.target.value)
                            }
                            className="w-full h-8 rounded-md border border-[#c5c0ae] bg-[#fffdf8] px-2.5 text-xs focus:border-[#5b6b54] focus:outline-none"
                          />
                        </label>

                        {key === 'fajr' && (
                          <label className="block space-y-1">
                            <span className="text-[11px] text-[#5c5b4f]">{t('target.yesterday')}</span>
                            <input
                              type="text"
                              value={detail.yesterdayText ?? ''}
                              onChange={(e) =>
                                updateDaySessionField(key, 'yesterdayText', e.target.value)
                              }
                              className="w-full h-8 rounded-md border border-[#c5c0ae] bg-[#fffdf8] px-2.5 text-xs focus:border-[#5b6b54] focus:outline-none"
                            />
                          </label>
                        )}

                        {key === 'dhuhr' && (
                          <div className="grid grid-cols-3 gap-1.5">
                            <label className="col-span-2 block space-y-1">
                              <span className="text-[11px] text-[#5c5b4f]">{t('target.farShort')}</span>
                              <input
                                type="text"
                                value={detail.farText ?? ''}
                                onChange={(e) =>
                                  updateDaySessionField(key, 'farText', e.target.value)
                                }
                                className="w-full h-8 rounded-md border border-[#c5c0ae] bg-[#fffdf8] px-2 text-xs focus:border-[#5b6b54] focus:outline-none"
                              />
                            </label>
                            <label className="block space-y-1">
                              <span className="text-[11px] text-[#5c5b4f]">{t('ctrl.farPages')}</span>
                              <input
                                type="text"
                                value={detail.farPages ?? ''}
                                onChange={(e) =>
                                  updateDaySessionField(key, 'farPages', e.target.value)
                                }
                                className="w-full h-8 rounded-md border border-[#c5c0ae] bg-[#fffdf8] px-2 text-xs tabular-nums focus:border-[#5b6b54] focus:outline-none"
                              />
                            </label>
                          </div>
                        )}

                        {key === 'isha' && (
                          <label className="block space-y-1">
                            <span className="text-[11px] text-[#5c5b4f]">{t('target.nearLink')}</span>
                            <input
                              type="text"
                              value={detail.nearLinkText ?? ''}
                              onChange={(e) =>
                                updateDaySessionField(key, 'nearLinkText', e.target.value)
                              }
                              className="w-full h-8 rounded-md border border-[#c5c0ae] bg-[#fffdf8] px-2.5 text-xs focus:border-[#5b6b54] focus:outline-none"
                            />
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* === TAB 2: SCHEDULE & REPETITION === */}
      {activeTab === 'schedule' && (
        <div className="space-y-4">
          {/* Session Portion Splitting (Pages / Lines / Ayahs / Topics / Balanced) */}
          <section className="bg-[#fffdf8] app-frame rounded-xl p-4 sm:p-5">
            <SessionSplitControls
              sessionSplit={state.settings.sessionSplit ?? { mode: 'balanced' }}
              scope={state.settings.scope}
              sessions={state.settings.sessions}
              onChange={(next) => {
                onUpdateSessionSplit(next);
                showNotice(t('sessSplit.savedNotice'));
              }}
            />
          </section>

          {/* Sessions, Schedule & Reminders (collapsed behind pencil icon) */}
          <section className="bg-[#fffdf8] app-frame rounded-xl p-4 sm:p-5 space-y-4">
            <div
              className={`flex flex-wrap items-center justify-between gap-2 ${
                showSessionsEditor ? 'pb-3 border-b border-[#e8e5da]' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-[#30332b]">
                    {t('ctrl.sessionsTitle')}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowSessionsEditor((v) => !v)}
                    title={
                      showSessionsEditor
                        ? t('ctrl.sessionsHide')
                        : t('ctrl.sessionsEdit')
                    }
                    aria-label={t('ctrl.sessionsEdit')}
                    aria-expanded={showSessionsEditor}
                    className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      showSessionsEditor
                        ? 'bg-[#5b6b54] text-[#faf8f1]'
                        : 'bg-[#eae6dc] text-[#5b6b54] hover:bg-[#ddd8cb]'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[#636156] mt-0.5 tabular-nums">
                  {t('ctrl.sessionsSummary', {
                    sessions: sessionEntries.length,
                    reminders: activeRemindersCount,
                  })}
                </p>
              </div>

              {showSessionsEditor && (
                <button
                  type="button"
                  onClick={() => {
                    onResetSessions();
                    showNotice(t('ctrl.sessionsRestored'));
                  }}
                  className="text-xs font-medium text-[#5c5b4f] hover:text-[#5b6b54] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t('ctrl.restoreOrigin')}</span>
                </button>
              )}
            </div>

            {showSessionsEditor && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#f1efe8] border border-[#ddd9cb] p-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateReminderSettings({ reminderSoundEnabled: !soundOn })
                    }
                    className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      soundOn
                        ? 'bg-[#e8eee3] text-[#4a5844] border border-[#c5d0be]'
                        : 'bg-[#fffdf8] text-[#6a685b] border border-[#d2cdbd]'
                    }`}
                  >
                    {soundOn ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {t('ctrl.chimeState', {
                        state: soundOn ? t('mushaf.on') : t('mushaf.off'),
                      })}
                    </span>
                  </button>

                  {isNotificationApiSupported() && (() => {
                    const notifPerm = getNotificationPermissionSafe();
                    return (
                      <button
                        type="button"
                        onClick={onToggleBrowserNotifications}
                        className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          browserNotifOn && notifPerm === 'granted'
                            ? 'bg-[#e8eee3] text-[#4a5844] border border-[#c5d0be]'
                            : 'bg-[#fffdf8] text-[#6a685b] border border-[#d2cdbd]'
                        }`}
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        <span>
                          {t('ctrl.notifState', {
                            state:
                              notifPerm === 'denied'
                                ? t('mushaf.off')
                                : browserNotifOn && notifPerm === 'granted'
                                  ? t('mushaf.on')
                                  : t('mushaf.off'),
                          })}
                        </span>
                      </button>
                    );
                  })()}

                </div>

                <SessionScheduleEditor
                  sessions={state.settings.sessions}
                  onUpdateSession={onUpdateSessionConfig}
                  onAddSession={() => {
                    onAddSession();
                    showNotice(t('ctrl.sessionAdded'));
                  }}
                  onRemoveSession={(key) => {
                    onRemoveSession(key);
                    showNotice(t('ctrl.sessionRemoved'));
                  }}
                />
              </div>
            )}
          </section>

          {/* Compact Repetition Targets Grid */}
          <section className="bg-[#fffdf8] app-frame rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#e8e5da]">
              <h2 className="text-sm font-bold text-[#30332b]">
                {t('ctrl.targetsTitle')}
              </h2>
              <button
                type="button"
                onClick={() => {
                  onResetTargets();
                  showNotice(t('ctrl.targetsRestored'));
                }}
                className="text-xs font-medium text-[#5c5b4f] hover:text-[#5b6b54] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t('ctrl.defaultBtn')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TARGET_FIELDS.map((field) => {
                const label = t(field.labelKey);
                const hint = t(field.hintKey);
                return (
                  <div
                    key={field.key}
                    className="rounded-lg bg-[#f8f6f0] border border-[#e5e2d6] px-3 py-2 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#30332b] truncate">{label}</p>
                      <p className="text-[11px] text-[#6d6a5d] truncate">{hint}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        min={field.min}
                        max={field.max}
                        aria-label={label}
                        value={state.settings.targets[field.key]}
                        onChange={(e) => {
                          const v = Math.max(
                            field.min,
                            Math.min(field.max, Math.round(Number(e.target.value) || field.min))
                          );
                          onUpdateTargets({ [field.key]: v });
                        }}
                        className="w-16 h-8 rounded-md border border-[#c5c0ae] bg-[#fffdf8] px-2 text-center text-xs font-bold tabular-nums text-[#5b6b54] focus:border-[#5b6b54] focus:outline-none"
                      />
                      <span className="text-[11px] text-[#6e6b5e]">{t('target.timesUnit')}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* === TAB 3: MULTI-PLAN MANAGER === */}
      {activeTab === 'plans' && (
        <PlansManagerSection
          plans={plansSummaries}
          savedPlans={store.plans}
          activePlanId={activePlanId}
          defaultOpenCreator={defaultOpenCreator}
          initialEditPlanId={initialEditPlanId}
          onSelectPlan={onSelectPlan}
          onAddPlan={onAddPlan}
          onUpdatePlan={onUpdatePlan}
          onDuplicatePlan={onDuplicatePlan}
          onDeletePlan={onDeletePlan}
          onChangePlanRiwayah={
            onUpdatePlanRiwayah
              ? (planId, riwayah) => onUpdatePlanRiwayah(riwayah, planId)
              : undefined
          }
          onNotify={(msg, type) => showNotice(msg, type)}
          onFormModeChange={setManagerFormMode}
          onOpenSharePlan={onOpenSharePlan}
        />
      )}

      {/* === TAB 4: DATA, STORAGE & BACKUP === */}
      {activeTab === 'data' && (
        <div className="space-y-4">
          {/* Storage Mode */}
          <section className="bg-[#fffdf8] app-frame rounded-xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#e8e5da]">
              <h2 className="text-sm font-bold text-[#30332b]">{t('ctrl.storageTitle')}</h2>
              <span className="text-[11px] text-[#666457] tabular-nums">
                {t('ctrl.spaceLabel', { size: formatBytes(storageBytes) })}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onSetStorageMode('local');
                  showNotice(t('ctrl.storageLocalNotice'));
                }}
                className={`text-start p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                  state.settings.storageMode === 'local'
                    ? 'border-[#5b6b54] bg-[#eef2eb]'
                    : 'border-[#d2cdbd] bg-[#f8f6f0] hover:bg-[#f0ede4]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#30332b]">
                    {t('ctrl.storageLocalRec')}
                  </span>
                  {state.settings.storageMode === 'local' && (
                    <Check className="w-3.5 h-3.5 text-[#5b6b54] shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-[#5c5b4f]">
                  {t('ctrl.storageLocalDesc')}
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSetStorageMode('session');
                  showNotice(t('ctrl.storageSessionNotice'));
                }}
                className={`text-start p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                  state.settings.storageMode === 'session'
                    ? 'border-[#8d7550] bg-[#f5efe4]'
                    : 'border-[#d2cdbd] bg-[#f8f6f0] hover:bg-[#f0ede4]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#30332b]">
                    {t('ctrl.storageSessionOnly')}
                  </span>
                  {state.settings.storageMode === 'session' && (
                    <Check className="w-3.5 h-3.5 text-[#7a6544] shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-[#5c5b4f]">
                  {t('ctrl.storageSessionDesc')}
                </p>
              </button>
            </div>
          </section>

          {/* Backup & Restore */}
          <section className="bg-[#fffdf8] app-frame-subtle rounded-xl p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#30332b] pb-2 border-b border-[#e8e5da]">
              {t('ctrl.backupTitle')}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="h-9 px-3.5 rounded-lg bg-[#5b6b54] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#4a5844] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t('ctrl.exportJson')}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3.5 rounded-lg bg-[#ebe7dd] border border-[#c5c0ae] text-[#373a30] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#e0dcd0] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t('ctrl.importJson')}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </section>

          {/* Reset & Delete */}
          <section className="bg-[#fdf9f8] border border-[#e8d5d3] rounded-xl p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#7a312c] pb-2 border-b border-[#eeddda]">
              {t('ctrl.dangerTitle')}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmMode('progress')}
                className="h-9 px-3.5 rounded-lg bg-[#f3ede2] border border-[#e2c89e] text-[#69563a] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#eadcc3] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('ctrl.resetProgress')}</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmMode('all')}
                className="h-9 px-3.5 rounded-lg bg-[#fbf2f2] border border-[#e7c5c5] text-[#9c2f2f] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#f5e0e0] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t('ctrl.deleteAllBtn')}</span>
              </button>
            </div>

            {confirmMode !== 'none' && (
              <div className="bg-[#fff7f7] border border-[#e6c3c3] rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs font-medium text-[#7b2323]">
                  {confirmMode === 'progress'
                    ? t('ctrl.confirmProgress')
                    : t('ctrl.confirmAll')}
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmMode('none')}
                    className="h-8 px-3 rounded-md text-xs font-medium bg-[#fffdf8] border border-[#c5c0ae] text-[#43453b] cursor-pointer"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmMode === 'progress') {
                        onResetProgressOnly();
                        showNotice(t('ctrl.progressResetNotice'));
                      } else {
                        onResetAll();
                        showNotice(t('ctrl.allResetNotice'));
                      }
                      setConfirmMode('none');
                    }}
                    className="h-8 px-3 rounded-md text-xs font-semibold bg-[#9c2f2f] text-white hover:bg-[#822626] cursor-pointer"
                  >
                    {t('ctrl.confirmBtn')}
                  </button>
                </div>
              </div>
            )}
          </section>

          {onOpenLegal && (
            <section className="bg-[#f7f4ec] border border-[#ddd7c7] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#4e5044]">
                {legalLabels.privacyLabel} &amp; {legalLabels.termsLabel}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="font-bold text-[#4f5e48] hover:underline cursor-pointer"
                >
                  {legalLabels.privacyLabel}
                </button>
                <span aria-hidden="true" className="text-[#a5a092]">·</span>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="font-bold text-[#4f5e48] hover:underline cursor-pointer"
                >
                  {legalLabels.termsLabel}
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Single Bottom Save Bar (after all options) */}
      {!(activeTab === 'plans' && managerFormMode !== 'closed') && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#d8d3c4]">
          <span className="text-xs text-[#666457] tabular-nums">
            {formattedTime ? t('ctrl.lastSaved', { time: formattedTime }) : t('ctrl.autoSaveHint')}
          </span>
          <button
            type="button"
            onClick={handleSaveAll}
            className="h-10 px-6 rounded-xl bg-[#5b6b54] hover:bg-[#4a5844] text-white text-sm font-bold inline-flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{t('common.save')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
