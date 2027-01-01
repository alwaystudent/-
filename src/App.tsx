import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Menu, PlayCircle, Undo2, X } from 'lucide-react';
import { FontSizeControl } from './components/FontSizeControl';
import { InstallAppButton } from './components/InstallAppButton';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PlanSwitcherBar } from './components/PlanSwitcherBar';
import { PlanVerseHeader } from './components/PlanVerseHeader';
import { ReminderBellControl } from './components/SessionReminderBanner';
import { Sidebar } from './components/Sidebar';
import { HomeStepBar } from './components/HomeStepBar';
import { getHomeFlowCopy, type HomeStep } from './components/homeFlowLabels';
import { LegalModal, getLegalLabels, type LegalTab } from './components/LegalModal';
import { PlansHomeView } from './components/PlansHomeView';
import type { PortionToolMode } from './components/PortionToolsModal';
import { TodayView } from './components/TodayView';
import { APP_INFO } from './config/appInfo';
import { translatePlanOrScopeTitle, translateSessionTitle, translateUndoLabel, useI18n } from './i18n';
import { usePlanState } from './hooks/usePlanState';
import { useSessionReminders } from './hooks/useSessionReminders';
import { useWakeLock } from './hooks/useWakeLock';
import {
  getNotificationPermissionSafe,
  isNotificationApiSupported,
  requestNotificationPermissionSafe,
} from './utils/notifications';
import {
  RESUME_COPY,
  clearLastActiveStage,
  loadLastActiveStage,
  loadResumeCheckpoint,
  saveLastActiveStage,
  saveResumeCheckpoint,
  type ResumeCheckpoint,
} from './utils/resumeCheckpoint';
import { MUTASHABIHAT_DATA, PLAN_DAYS } from './data/planData';
import { buildCustomPlanDays, resolveScopeSummary } from './data/quranIndex';
import { getRiwayahDef, type RiwayahId } from './data/riwayat';
import { ActiveTab, DayPlan, SavedPlan, SessionKey } from './types/plan';

// Lazy-load secondary views and modals so initial mobile startup stays small and fast
const AboutView = lazy(() =>
  import('./components/AboutView').then((m) => ({ default: m.AboutView }))
);
const ControlPanelView = lazy(() =>
  import('./components/ControlPanelView').then((m) => ({ default: m.ControlPanelView }))
);
const FeedbackModal = lazy(() =>
  import('./components/FeedbackModal').then((m) => ({ default: m.FeedbackModal }))
);
const VisualGuideModal = lazy(() =>
  import('./components/VisualGuideModal').then((m) => ({ default: m.VisualGuideModal }))
);
const MushafView = lazy(() =>
  import('./components/MushafView').then((m) => ({ default: m.MushafView }))
);
const MutashabihatView = lazy(() =>
  import('./components/MutashabihatView').then((m) => ({ default: m.MutashabihatView }))
);
const PlanCreatorModal = lazy(() =>
  import('./components/PlanCreatorModal').then((m) => ({ default: m.PlanCreatorModal }))
);
const RecitationTestView = lazy(() =>
  import('./components/RecitationTestView').then((m) => ({ default: m.RecitationTestView }))
);
const ScheduleView = lazy(() =>
  import('./components/ScheduleView').then((m) => ({ default: m.ScheduleView }))
);
const ShareModal = lazy(() =>
  import('./components/ShareModal').then((m) => ({ default: m.ShareModal }))
);
const StatsView = lazy(() =>
  import('./components/StatsView').then((m) => ({ default: m.StatsView }))
);

function ViewFallback() {
  const { t } = useI18n();
  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full py-12 flex flex-col items-center justify-center gap-2.5 text-[#5c5b4f]"
    >
      <div className="w-6 h-6 rounded-full border-2 border-[#d3cebe] border-t-[#5b6b54] animate-spin" />
      <span className="text-xs font-medium">{t('app.loadingPage')}</span>
    </div>
  );
}

const VALID_TABS = new Set<ActiveTab>([
  'today',
  'mushaf',
  'test',
  'stats',
  'schedule',
  'mutashabihat',
  'settings',
  'about',
]);

export default function App() {
  const { t, lang, isRTL } = useI18n();
  const pageMeta: Record<ActiveTab, { title: string; subtitle: string }> = {
    today: { title: t('nav.today'), subtitle: t('nav.today.sub') },
    mushaf: { title: t('nav.mushaf.title'), subtitle: t('nav.mushaf.sub') },
    test: { title: t('nav.test'), subtitle: t('nav.test.sub') },
    stats: { title: t('nav.stats.title'), subtitle: t('nav.stats.sub') },
    schedule: { title: t('nav.schedule.title'), subtitle: t('nav.schedule.sub') },
    mutashabihat: { title: t('nav.mutashabihat.title'), subtitle: t('nav.mutashabihat.sub') },
    settings: { title: t('nav.settings'), subtitle: t('nav.settings.sub') },
    about: {
      title: t('nav.about'),
      subtitle: t('nav.about.sub', { version: APP_INFO.version }),
    },
  };
  const {
    store,
    activePlan,
    activePlanId,
    plansSummaries,
    state,
    effectivePlanDays,
    activeSessionKeys,
    allMutashabihat,
    stats,
    lastSavedAt,
    storageBytes,
    selectPlan,
    addPlan,
    updatePlan,
    duplicatePlan,
    deletePlan,
    manualSaveNow,
    setStorageMode,
    updateOwnerInfo,
    updatePlanRiwayah,
    applyPlanScope,
    updateTargets,
    resetTargetsToDefault,
    updateSessionConfig,
    updateSessionSplit,
    addSession,
    removeSession,
    updateReminderSettings,
    resetSessionsToDefault,
    updateDayOverride,
    resetDayOverride,
    resetAllDayOverrides,
    toggleSession,
    updateStepCount,
    resetSessionSteps,
    updateDayNote,
    toggleMutashabih,
    addCustomMutashabih,
    removeCustomMutashabih,
    addExamRecord,
    markExamResult,
    clearExamHistory,
    setStartDate,
    importState,
    resetProgressOnly,
    resetAll,
    canUndo,
    lastUndoAction,
    undoLastAction,
  } = usePlanState();

  // Keep the mobile screen awake throughout the app session
  useWakeLock(true, 'app');

  const homeCopy = getHomeFlowCopy(lang);
  const resumeCopy = RESUME_COPY[lang];
  const initialCheckpointRef = useRef<ResumeCheckpoint | null | undefined>(undefined);
  if (initialCheckpointRef.current === undefined) {
    const saved = loadResumeCheckpoint();
    initialCheckpointRef.current =
      saved && saved.planId === activePlanId ? saved : null;
  }
  const initialCp = initialCheckpointRef.current;

  const isValidSavedDay = (day: number) =>
    effectivePlanDays.some((d) => d.day === day);
  const isValidSavedSession = (key: SessionKey | null) =>
    Boolean(key && activeSessionKeys.includes(key));

  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    initialCp ? initialCp.tab : 'today'
  );
  const [homeStep, setHomeStep] = useState<HomeStep>(() =>
    initialCp ? initialCp.homeStep : 'plans'
  );
  const [focusedSessionKey, setFocusedSessionKey] = useState<SessionKey | null>(() =>
    initialCp && isValidSavedSession(initialCp.sessionKey) ? initialCp.sessionKey : null
  );
  const [selectedDay, setSelectedDay] = useState<number>(() =>
    initialCp && isValidSavedDay(initialCp.day) ? initialCp.day : stats.firstIncompleteDay
  );
  const [lastActiveStage, setLastActiveStage] = useState<ResumeCheckpoint | null>(() => {
    const savedStage = loadLastActiveStage();
    if (savedStage && savedStage.planId === activePlanId && savedStage.homeStep !== 'plans') {
      return savedStage;
    }
    if (initialCp && initialCp.homeStep !== 'plans') {
      return initialCp;
    }
    return null;
  });
  const [resumeToolRequest, setResumeToolRequest] = useState<{
    sessionKey: SessionKey;
    mode: PortionToolMode;
    token: number;
  } | null>(() => {
    // Auto-resume audio/tafsir modal on cold reopen (never auto-start microphone silently)
    if (
      initialCp &&
      initialCp.tab === 'today' &&
      initialCp.homeStep === 'session' &&
      initialCp.sessionKey &&
      isValidSavedSession(initialCp.sessionKey) &&
      (initialCp.toolMode === 'listen' || initialCp.toolMode === 'tafsir')
    ) {
      return {
        sessionKey: initialCp.sessionKey,
        mode: initialCp.toolMode,
        token: 1,
      };
    }
    return null;
  });
  const activeToolRef = useRef<{ mode: PortionToolMode | null; sessionKey: SessionKey | null }>({
    mode: null,
    sessionKey: null,
  });
  const resumeTokenRef = useRef<number>(1);
  const prevActivePlanIdRef = useRef<string>(activePlanId);
  const [sharePlanId, setSharePlanId] = useState<string | null>(null);
  const [createPlanModalOpen, setCreatePlanModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalTab | null>(null);
  const legalLabels = getLegalLabels(lang);
  const openLegal = useCallback((tab: LegalTab) => {
    setFeedbackModalOpen(false);
    setGuideModalOpen(false);
    setLegalModalTab(tab);
  }, []);
  const [highlightedSessionKey, setHighlightedSessionKey] = useState<SessionKey | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openCreatorOnSettings, setOpenCreatorOnSettings] = useState(false);
  const [editPlanIdOnSettings, setEditPlanIdOnSettings] = useState<string | null>(null);
  const [isExportingActivePdf, setIsExportingActivePdf] = useState(false);
  const [appToast, setAppToast] = useState<{ text: string } | null>(null);
  const [hintsDisabled, setHintsDisabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('quran_app_guided_hints_disabled_v1') === '1';
    } catch {
      return false;
    }
  });
  const handleSetHintsDisabled = useCallback((disabled: boolean) => {
    setHintsDisabled(disabled);
    try {
      if (disabled) {
        window.localStorage.setItem('quran_app_guided_hints_disabled_v1', '1');
      } else {
        window.localStorage.removeItem('quran_app_guided_hints_disabled_v1');
      }
    } catch {
      // ignore storage errors
    }
  }, []);
  const [navHistory, setNavHistory] = useState<
    { tab: ActiveTab; day: number; step: HomeStep; sessionKey: SessionKey | null }[]
  >([]);
  const toastTimerRef = useRef<number | null>(null);
  const isPoppingRef = useRef(false);
  const activeTabRef = useRef<ActiveTab>(activeTab);
  const selectedDayRef = useRef<number>(selectedDay);
  const homeStepRef = useRef<HomeStep>(homeStep);
  const focusedSessionKeyRef = useRef<SessionKey | null>(focusedSessionKey);
  const [mushafJump, setMushafJump] = useState<{
    page: number;
    riwayah?: RiwayahId;
    source?: 'kfgqpc' | 'text';
    showTafsir?: boolean;
    token: number;
  } | null>(null);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    selectedDayRef.current = selectedDay;
  }, [selectedDay]);

  useEffect(() => {
    homeStepRef.current = homeStep;
  }, [homeStep]);

  useEffect(() => {
    focusedSessionKeyRef.current = focusedSessionKey;
  }, [focusedSessionKey]);

  const activePlanIdRef = useRef<string>(activePlanId);
  useEffect(() => {
    activePlanIdRef.current = activePlanId;
  }, [activePlanId]);

  const persistCurrentCheckpoint = useCallback(() => {
    const currTab = activeTabRef.current;
    const currStep = homeStepRef.current;
    const currDay = selectedDayRef.current;
    const currSession = focusedSessionKeyRef.current;
    const currPlanId = activePlanIdRef.current;
    const currTool =
      currTab === 'today' && currStep === 'session' ? activeToolRef.current.mode : null;
    const cp: ResumeCheckpoint = {
      planId: currPlanId,
      tab: currTab,
      homeStep: currStep,
      day: currDay,
      sessionKey: currSession,
      toolMode: currTool,
      savedAt: Date.now(),
    };
    saveResumeCheckpoint(cp);
    if (currTab === 'today' && currStep !== 'plans') {
      saveLastActiveStage(cp);
      setLastActiveStage(cp);
    }
  }, []);

  const handleToolModeChange = useCallback(
    (mode: PortionToolMode | null, sessionKey: SessionKey | null) => {
      activeToolRef.current = { mode, sessionKey };
      if (activeTabRef.current === 'today' && homeStepRef.current === 'session') {
        const cp: ResumeCheckpoint = {
          planId: activePlanIdRef.current,
          tab: 'today',
          homeStep: 'session',
          day: selectedDayRef.current,
          sessionKey: sessionKey ?? focusedSessionKeyRef.current,
          toolMode: mode,
          savedAt: Date.now(),
        };
        saveResumeCheckpoint(cp);
        saveLastActiveStage(cp);
        setLastActiveStage(cp);
      }
    },
    []
  );

  // Auto-save checkpoint whenever navigation/stage state changes
  useEffect(() => {
    persistCurrentCheckpoint();
  }, [activePlanId, activeTab, homeStep, selectedDay, focusedSessionKey, persistCurrentCheckpoint]);

  // Flush checkpoint immediately when app is backgrounded, switched, or closed
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        persistCurrentCheckpoint();
      }
    };
    const onPageHide = () => {
      persistCurrentCheckpoint();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [persistCurrentCheckpoint]);

  const showToast = useCallback((msg: string, opts?: { duration?: number }) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setAppToast({ text: msg });
    toastTimerRef.current = window.setTimeout(() => {
      setAppToast(null);
      toastTimerRef.current = null;
    }, opts?.duration ?? 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleUndo = useCallback(() => {
    const undone = undoLastAction();
    if (undone) {
      showToast(t('common.undone', { label: translateUndoLabel(lang, undone) }), {
        duration: 3500,
      });
    }
  }, [undoLastAction, showToast, t, lang]);

  // Sync browser/Android hardware Back button with in-app navigation history
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const popState = e.state as {
        quranTab?: ActiveTab;
        quranDay?: number;
        quranStep?: HomeStep;
        quranSessionKey?: SessionKey | null;
      } | null;
      isPoppingRef.current = true;
      setNavHistory((prev) => {
        if (prev.length > 0) {
          const nextStack = prev.slice(0, -1);
          const target = prev[prev.length - 1];
          setActiveTab(target.tab);
          setSelectedDay(target.day);
          setHomeStep(target.step);
          setFocusedSessionKey(target.sessionKey);
          return nextStack;
        }
        if (popState?.quranTab && VALID_TABS.has(popState.quranTab)) {
          setActiveTab(popState.quranTab);
          if (typeof popState.quranDay === 'number') setSelectedDay(popState.quranDay);
          if (popState.quranStep) setHomeStep(popState.quranStep);
          if (popState.quranSessionKey !== undefined) {
            setFocusedSessionKey(popState.quranSessionKey);
          }
        } else {
          setActiveTab('today');
          setHomeStep('plans');
        }
        return prev;
      });
      window.setTimeout(() => {
        isPoppingRef.current = false;
      }, 0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback(
    (
      nextTab: ActiveTab,
      options?: { day?: number; step?: HomeStep; sessionKey?: SessionKey | null }
    ) => {
      const currTab = activeTabRef.current;
      const currDay = selectedDayRef.current;
      const currStep = homeStepRef.current;
      const currSession = focusedSessionKeyRef.current;

      const targetDay = options?.day ?? currDay;
      const targetStep =
        options?.step ?? (nextTab === 'today' ? 'plans' : currStep);
      const targetSession =
        options?.sessionKey !== undefined ? options.sessionKey : currSession;

      const changed =
        nextTab !== currTab ||
        targetDay !== currDay ||
        (nextTab === 'today' && (targetStep !== currStep || targetSession !== currSession));

      if (changed) {
        setNavHistory((prev) => {
          const top = prev[prev.length - 1];
          if (
            top &&
            top.tab === currTab &&
            top.day === currDay &&
            top.step === currStep &&
            top.sessionKey === currSession
          ) {
            return prev;
          }
          const next = [
            ...prev,
            { tab: currTab, day: currDay, step: currStep, sessionKey: currSession },
          ];
          return next.length > 25 ? next.slice(-25) : next;
        });
        if (!isPoppingRef.current) {
          try {
            window.history.pushState(
              {
                quranTab: nextTab,
                quranDay: targetDay,
                quranStep: targetStep,
                quranSessionKey: targetSession,
              },
              ''
            );
          } catch {
            // ignore history restriction in sandboxed environments
          }
        }
      }

      if (nextTab !== 'settings') {
        setOpenCreatorOnSettings(false);
        setEditPlanIdOnSettings(null);
      }
      setActiveTab(nextTab);
      if (options?.day !== undefined) {
        setSelectedDay(options.day);
      }
      if (nextTab === 'today') {
        setHomeStep(targetStep);
        if (options?.sessionKey !== undefined) {
          setFocusedSessionKey(options.sessionKey);
        }
      }
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleResumeSavedStage = useCallback(() => {
    if (!lastActiveStage) return;
    const targetDay = effectivePlanDays.some((d) => d.day === lastActiveStage.day)
      ? lastActiveStage.day
      : stats.firstIncompleteDay;
    const targetSession =
      lastActiveStage.sessionKey && activeSessionKeys.includes(lastActiveStage.sessionKey)
        ? lastActiveStage.sessionKey
        : null;
    navigateTo('today', {
      day: targetDay,
      step: lastActiveStage.homeStep,
      sessionKey: targetSession,
    });
    if (
      lastActiveStage.homeStep === 'session' &&
      targetSession &&
      lastActiveStage.toolMode
    ) {
      resumeTokenRef.current += 1;
      setResumeToolRequest({
        sessionKey: targetSession,
        mode: lastActiveStage.toolMode,
        token: resumeTokenRef.current,
      });
    }
  }, [lastActiveStage, effectivePlanDays, stats.firstIncompleteDay, activeSessionKeys, navigateTo]);

  const handleDismissResumeBar = useCallback(() => {
    clearLastActiveStage();
    setLastActiveStage(null);
  }, []);

  const handleGoBack = useCallback(() => {
    setMobileMenuOpen(false);
    if (navHistory.length > 0) {
      const target = navHistory[navHistory.length - 1];
      setNavHistory((prev) => prev.slice(0, -1));
      if (target.tab !== 'settings') {
        setOpenCreatorOnSettings(false);
        setEditPlanIdOnSettings(null);
      }
      setActiveTab(target.tab);
      setSelectedDay(target.day);
      setHomeStep(target.step);
      setFocusedSessionKey(target.sessionKey);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (activeTab === 'today' && homeStep !== 'plans') {
      const fallbackStep: HomeStep =
        homeStep === 'session'
          ? 'sessions'
          : homeStep === 'notes'
            ? 'sessions'
            : homeStep === 'sessions'
              ? 'overview'
              : 'plans';
      setHomeStep(fallbackStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (activeTab !== 'today') {
      setOpenCreatorOnSettings(false);
      setEditPlanIdOnSettings(null);
      setActiveTab('today');
      setHomeStep('plans');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [navHistory, activeTab, homeStep]);

  // Keep selectedDay synced cleanly when switching between plans of different lengths
  // (skip initial mount so a restored checkpoint day is preserved!)
  useEffect(() => {
    if (prevActivePlanIdRef.current === activePlanId) return;
    prevActivePlanIdRef.current = activePlanId;
    setSelectedDay(stats.firstIncompleteDay);
    const savedStage = loadLastActiveStage();
    setLastActiveStage(
      savedStage && savedStage.planId === activePlanId && savedStage.homeStep !== 'plans'
        ? savedStage
        : null
    );
  }, [activePlanId, stats.firstIncompleteDay]);

  const currentDayPlan =
    effectivePlanDays.find((d) => d.day === selectedDay) ?? effectivePlanDays[0];

  const activePlanTitle =
    state.settings.customPlanTitle.trim() || stats.scopeLabel;

  const {
    nextReminder,
    activeRemindersCount,
    missedSummary,
    dailyTarget,
  } = useSessionReminders({
    activePlanId,
    activePlanTitle,
    startDate: state.startDate,
    planDays: effectivePlanDays,
    daysProgress: state.days,
    activeSessionKeys,
    settings: state.settings,
    currentDayPlan,
  });

  const handleToggleBrowserNotifications = async () => {
    if (!isNotificationApiSupported()) {
      showToast(t('reminder.notifUnsupported'));
      return;
    }
    const perm = getNotificationPermissionSafe();
    if (state.settings.browserNotificationsEnabled && perm === 'granted') {
      updateReminderSettings({ browserNotificationsEnabled: false });
      showToast(t('reminder.notifDisabled'));
      return;
    }
    if (perm === 'granted') {
      updateReminderSettings({ browserNotificationsEnabled: true });
      showToast(t('reminder.notifEnabled'));
      return;
    }
    if (perm === 'denied') {
      showToast(t('reminder.notifDenied'));
      return;
    }
    try {
      const result = await requestNotificationPermissionSafe();
      if (result === 'granted') {
        updateReminderSettings({ browserNotificationsEnabled: true });
        showToast(t('reminder.notifGranted'));
      } else {
        updateReminderSettings({ browserNotificationsEnabled: false });
        showToast(t('reminder.notifFallback'));
      }
    } catch {
      showToast(t('reminder.notifFallback'));
    }
  };

  const handleStartFromReminder = (sessionKey: string, dayNumber?: number) => {
    navigateTo('today', {
      day: typeof dayNumber === 'number' && dayNumber >= 1 ? dayNumber : undefined,
      step: 'session',
      sessionKey,
    });
    setHighlightedSessionKey(sessionKey);
    window.setTimeout(() => {
      setHighlightedSessionKey((curr) => (curr === sessionKey ? null : curr));
    }, 5200);
  };

  const handleJumpToDay = (day: number) => {
    navigateTo('today', { day, step: 'overview' });
  };

  const handleOpenNewPlan = () => {
    setCreatePlanModalOpen(true);
  };

  const handleEditActivePlan = () => {
    setOpenCreatorOnSettings(false);
    setEditPlanIdOnSettings(activePlanId);
    navigateTo('settings');
  };

  const openShareForPlan = (planId?: string) => {
    setSharePlanId(planId ?? activePlanId);
  };

  const handleExportActivePdf = async () => {
    if (isExportingActivePdf) return;
    setIsExportingActivePdf(true);
    try {
      const { exportOrSharePlanPdf } = await import('./utils/planPdf');
      const result = await exportOrSharePlanPdf(activePlan, 'download', undefined, undefined, lang);
      showToast(result.message);
    } catch {
      showToast(t('toast.pdfError'));
    } finally {
      setIsExportingActivePdf(false);
    }
  };

  const handleOpenMushaf = (
    page: number,
    options?: { source?: 'kfgqpc' | 'text'; showTafsir?: boolean }
  ) => {
    setMushafJump({
      page: Math.max(1, Math.min(604, page)),
      riwayah: state.settings.riwayah ?? 'hafs',
      source: options?.source,
      showTafsir: options?.showTafsir,
      token: Date.now(),
    });
    navigateTo('mushaf');
  };

  const handleSelectPlanWithGuide = (planId: string) => {
    selectPlan(planId);
  };

  const handleOpenPlanScreen = (planId: string) => {
    selectPlan(planId);
    navigateTo('today', { step: 'overview', sessionKey: null });
  };

  const handleNavigateHomeStep = (nextStep: HomeStep, sessionKey?: SessionKey | null) => {
    navigateTo('today', {
      step: nextStep,
      ...(sessionKey !== undefined ? { sessionKey } : {}),
    });
  };

  const handleNavClick = (id: ActiveTab) => {
    if (id === 'today') {
      // If returning from another tab (e.g., accidental bottom-nav tap), jump straight back to active stage
      if (
        activeTab !== 'today' &&
        lastActiveStage &&
        lastActiveStage.planId === activePlanId &&
        lastActiveStage.homeStep !== 'plans'
      ) {
        const targetDay = effectivePlanDays.some((d) => d.day === lastActiveStage.day)
          ? lastActiveStage.day
          : selectedDay;
        const targetSession =
          lastActiveStage.sessionKey && activeSessionKeys.includes(lastActiveStage.sessionKey)
            ? lastActiveStage.sessionKey
            : null;
        navigateTo('today', {
          day: targetDay,
          step: lastActiveStage.homeStep,
          sessionKey: targetSession,
        });
        return;
      }
      navigateTo('today', { step: 'plans', sessionKey: null });
      return;
    }
    navigateTo(id);
  };

  const stepMetaLabel: Record<HomeStep, string> = {
    plans: homeCopy.stepPlans,
    overview: homeCopy.stepOverview,
    sessions: homeCopy.stepSessions,
    session: homeCopy.stepSession,
    notes: homeCopy.stepNotes,
  };
  const currentMeta =
    activeTab === 'today'
      ? {
          title:
            homeStep === 'plans'
              ? homeCopy.stepPlans
              : homeStep === 'overview'
                ? homeCopy.stepOverview
                : homeStep === 'sessions'
                  ? homeCopy.stepSessions
                  : homeStep === 'session'
                    ? homeCopy.stepSession
                    : homeCopy.stepNotes,
          subtitle:
            homeStep === 'plans' ? homeCopy.plansHeaderSub : pageMeta.today.subtitle,
        }
      : pageMeta[activeTab];
  const prevNavEntry = navHistory[navHistory.length - 1];
  const canGoBack = activeTab !== 'today' || homeStep !== 'plans' || navHistory.length > 0;
  const backTargetLabel = prevNavEntry
    ? prevNavEntry.tab === 'today'
      ? stepMetaLabel[prevNavEntry.step]
      : pageMeta[prevNavEntry.tab].title
    : stepMetaLabel.plans;
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const isMushafTab = activeTab === 'mushaf';

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex text-[#1f241c]">
      {/* Right-Hand RTL Sidebar (persistent on desktop, drawer on mobile) */}
      <Sidebar
        activeTab={activeTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectTab={handleNavClick}
        onOpenFeedback={() => {
          setLegalModalTab(null);
          setGuideModalOpen(false);
          setFeedbackModalOpen(true);
        }}
        onOpenLegal={openLegal}
        ownerName={state.settings.ownerName}
        planPercent={stats.planPercent}
        completedDays={stats.completedDays}
        totalDays={stats.totalDays}
        currentDay={selectedDay}
        masteredMutashabihat={stats.masteredMutashabihat}
        totalMutashabihat={stats.totalMutashabihat}
        hideProgress={activeTab === 'today' && homeStep === 'plans'}
      />

      {/* Main Column */}
      <div className="flex-1 min-w-0 w-full max-w-full flex flex-col">
        {/* Clean Alabaster Top Bar */}
        <header className="sticky top-0 z-20 min-h-[56px] sm:min-h-[60px] w-full bg-[#fffdf8] border-b border-[#d6d1c3] border-t-[3px] border-t-[#9a7d52] px-2.5 sm:px-5 lg:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t('common.openMenu')}
              className="lg:hidden w-10 h-10 rounded-lg inline-flex items-center justify-center bg-[#edeae0] border border-[#c8c2b0] text-[#2c3828] hover:bg-[#e1dcd0] transition-colors shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {canGoBack && (
              <button
                type="button"
                onClick={handleGoBack}
                title={t('common.backTo', { target: backTargetLabel })}
                aria-label={t('common.backTo', { target: backTargetLabel })}
                className="h-10 px-3 sm:px-4 rounded-lg inline-flex items-center gap-1.5 bg-[#f6f1e4] border border-[#b9a276] text-[#1f241c] hover:bg-[#ebe2cc] text-sm sm:text-base font-bold transition-colors shrink-0 cursor-pointer whitespace-nowrap"
              >
                <BackArrow className="w-4 h-4 shrink-0" />
                <span>{t('common.back')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNavClick('today')}
              aria-label={t('app.name')}
              className={`${canGoBack ? 'hidden sm:inline-flex' : 'inline-flex'} w-9 h-9 sm:w-10 sm:h-10 rounded-lg overflow-hidden border border-[#c7b899] bg-[#5b6b54] shrink-0 cursor-pointer hover:brightness-105 transition`}
            >
              <img
                src="/logo.png"
                alt={t('app.name')}
                className="w-full h-full object-cover"
              />
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[#1f241c] truncate leading-tight">
                {currentMeta.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canUndo && (
              <button
                type="button"
                onClick={handleUndo}
                title={
                  lastUndoAction
                    ? t('common.undoTooltip', { label: translateUndoLabel(lang, lastUndoAction.label) })
                    : t('common.undoLast')
                }
                aria-label={
                  lastUndoAction
                    ? t('common.undoAction', { label: translateUndoLabel(lang, lastUndoAction.label) })
                    : t('common.undoLast')
                }
                className="h-10 px-3 sm:px-3.5 rounded-lg inline-flex items-center gap-1.5 bg-[#fcf4f2] border border-[#c9928b] text-[#8f3228] hover:bg-[#f7e5e2] text-sm sm:text-base font-bold transition-colors shrink-0 cursor-pointer whitespace-nowrap"
              >
                <Undo2 className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">{t('common.undo')}</span>
              </button>
            )}
            <ReminderBellControl
              activePlanTitle={activePlanTitle}
              activeRemindersCount={activeRemindersCount}
              nextReminder={nextReminder}
              missedSummary={missedSummary}
              dailyTarget={dailyTarget}
              soundEnabled={state.settings.reminderSoundEnabled !== false}
              browserNotificationsEnabled={Boolean(state.settings.browserNotificationsEnabled)}
              onToggleSound={() =>
                updateReminderSettings({
                  reminderSoundEnabled: !(state.settings.reminderSoundEnabled !== false),
                })
              }
              onToggleBrowserNotifications={handleToggleBrowserNotifications}
              onCatchUp={(sessionKey, dayNumber) => {
                if (sessionKey) {
                  handleStartFromReminder(sessionKey, dayNumber);
                } else {
                  navigateTo('today', dayNumber ? { day: dayNumber } : undefined);
                }
              }}
              onGoToDaily={(sessionKey, dayNumber) => {
                handleStartFromReminder(sessionKey, dayNumber);
              }}
              onOpenSettings={() => handleNavClick('settings')}
            />
            <FontSizeControl />
            <InstallAppButton variant="header" label={t('common.install')} autoPromptOnUrl />
            <LanguageSwitcher />
          </div>
        </header>

        {/* Main Content */}
        <main
          className={
            isMushafTab
              ? 'flex-1 w-full max-w-full min-w-0 px-2 sm:px-4 pt-2 pb-20 sm:pt-3 lg:pb-3 flex flex-col'
              : 'flex-1 w-full min-w-0 px-3 sm:px-5 lg:px-8 xl:px-10 2xl:px-12 pt-4 pb-24 lg:pt-6 lg:pb-10 space-y-6'
          }
        >
        {lastActiveStage &&
          lastActiveStage.planId === activePlanId &&
          lastActiveStage.homeStep !== 'plans' &&
          (activeTab !== 'today' || homeStep === 'plans') && (
            <div
              role="region"
              aria-label={resumeCopy.pausedAtLabel}
              className="w-full rounded-xl bg-[#f4ebd6]/90 border border-[#cbb07b] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-xs"
            >
              <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm text-[#493616]">
                <PlayCircle className="w-4 h-4 text-[#8c631c] shrink-0" aria-hidden="true" />
                <span className="truncate font-semibold">
                  {resumeCopy.pausedAtLabel}:{' '}
                  <strong className="font-bold text-[#2f220d]">
                    {[
                      resumeCopy.dayWord(lastActiveStage.day),
                      lastActiveStage.sessionKey
                        ? translateSessionTitle(
                            lang,
                            lastActiveStage.sessionKey,
                            state.settings.sessions[lastActiveStage.sessionKey]?.title
                          )
                        : resumeCopy.stepNames[lastActiveStage.homeStep],
                      lastActiveStage.toolMode
                        ? `(${resumeCopy.toolNames[lastActiveStage.toolMode]})`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleResumeSavedStage}
                  className="h-8 px-3 rounded-lg bg-[#5b6b54] hover:bg-[#4a5844] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <PlayCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{resumeCopy.resumeBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDismissResumeBar}
                  aria-label={resumeCopy.dismissAria}
                  className="w-7 h-7 rounded-lg bg-[#e6d7b6] hover:bg-[#dbc79c] text-[#5e4418] inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        {isMushafTab && (
          <Suspense fallback={<ViewFallback />}>
            <MushafView
              todayStartPage={currentDayPlan.startPage}
              todayDayNumber={currentDayPlan.day}
              activePlanRiwayah={state.settings.riwayah ?? 'hafs'}
              onChangePlanRiwayah={updatePlanRiwayah}
              jumpRequest={mushafJump}
            />
          </Suspense>
        )}
        {activeTab === 'schedule' && (
          <div className="space-y-2.5 w-full max-w-full min-w-0">
            <PlanVerseHeader />
            <PlanSwitcherBar
              plans={plansSummaries}
              activePlanId={activePlanId}
              onSelectPlan={handleSelectPlanWithGuide}
              onOpenNewPlan={handleOpenNewPlan}
              onEditActivePlan={handleEditActivePlan}
              onExportActivePdf={() => openShareForPlan(activePlanId)}
              onChangeRiwayah={(riwayah) => {
                updatePlanRiwayah(riwayah);
                const def = getRiwayahDef(riwayah);
                showToast(
                  t('riwayah.linkedToast', {
                    name: lang === 'ar' || lang === 'ur' ? def.nameAr : def.nameEn,
                  })
                );
              }}
              isExportingPdf={false}
              stageSummary={{
                scopeLabel: stats.scopeLabel,
                riwayah: state.settings.riwayah ?? 'hafs',
                totalPages: stats.totalPages,
                totalDays: stats.totalDays,
                completedDays: stats.completedDays,
                currentDay: selectedDay,
                planPercent: stats.planPercent,
                activeSessionsCount: activeSessionKeys.length,
                targets: state.settings.targets,
              }}
            />
          </div>
        )}

        {activeTab === 'today' && homeStep === 'plans' && (
          <div className="space-y-5 w-full max-w-full min-w-0">
            <PlanVerseHeader />
            <PlansHomeView
              plans={plansSummaries}
              onOpenPlan={handleOpenPlanScreen}
              onCreatePlan={handleOpenNewPlan}
            />
          </div>
        )}

        {activeTab === 'today' && homeStep !== 'plans' && (
          <div className="space-y-5 w-full max-w-full min-w-0">
            <HomeStepBar
              currentStep={homeStep}
              onSelectStep={(step) => handleNavigateHomeStep(step)}
              canOpenSession={activeSessionKeys.length > 0}
            />
            <TodayView
              step={homeStep}
              focusedSessionKey={focusedSessionKey}
              onNavigateStep={handleNavigateHomeStep}
              onGoToPlans={() => handleNavigateHomeStep('plans', null)}
              onEditPlan={handleEditActivePlan}
              onSharePlan={() => openShareForPlan(activePlanId)}
              onChangeRiwayah={(riwayah) => {
                updatePlanRiwayah(riwayah);
                const def = getRiwayahDef(riwayah);
                showToast(
                  t('riwayah.linkedToast', {
                    name: lang === 'ar' || lang === 'ur' ? def.nameAr : def.nameEn,
                  })
                );
              }}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
              startDate={state.startDate}
              planDays={effectivePlanDays}
              activeSessionKeys={activeSessionKeys}
              settings={state.settings}
              daysProgress={state.days}
              stats={stats}
              onToggleSession={toggleSession}
              onUpdateStepCount={updateStepCount}
              onResetSessionSteps={resetSessionSteps}
              onUpdateDayNote={updateDayNote}
              onOpenMushaf={handleOpenMushaf}
              onOpenTest={() => handleNavClick('test')}
              highlightedSessionKey={highlightedSessionKey}
              hintsDisabled={hintsDisabled}
              onSetHintsDisabled={handleSetHintsDisabled}
              resumeToolRequest={resumeToolRequest}
              onToolModeChange={handleToolModeChange}
            />
          </div>
        )}

        {activeTab === 'test' && (
          <Suspense fallback={<ViewFallback />}>
            <RecitationTestView
              planDays={effectivePlanDays}
              currentDayPlan={currentDayPlan}
              planTitle={state.settings.customPlanTitle}
              scopeLabel={stats.scopeLabel}
              examHistory={state.examHistory}
              onAddExamRecord={addExamRecord}
              onMarkExamResult={markExamResult}
              onClearExamHistory={clearExamHistory}
            />
          </Suspense>
        )}

        {activeTab === 'stats' && (
          <Suspense fallback={<ViewFallback />}>
            <StatsView
              planDays={effectivePlanDays}
              activeSessionKeys={activeSessionKeys}
              settings={state.settings}
              daysProgress={state.days}
              plansSummaries={plansSummaries}
              activePlanId={activePlanId}
              examHistory={state.examHistory}
              stats={stats}
              onJumpToDay={handleJumpToDay}
              onSelectPlan={selectPlan}
              onOpenShare={() => openShareForPlan(activePlanId)}
              onOpenMutashabihat={() => handleNavClick('mutashabihat')}
            />
          </Suspense>
        )}

        {activeTab === 'schedule' && (
          <Suspense fallback={<ViewFallback />}>
            <ScheduleView
              startDate={state.startDate}
              planDays={effectivePlanDays}
              activeSessionKeys={activeSessionKeys}
              settings={state.settings}
              daysProgress={state.days}
              onToggleSession={toggleSession}
              onSelectDay={handleJumpToDay}
              onUpdateDayNote={updateDayNote}
              onExportPdf={handleExportActivePdf}
              isExportingPdf={isExportingActivePdf}
            />
          </Suspense>
        )}

        {activeTab === 'mutashabihat' && (
          <Suspense fallback={<ViewFallback />}>
            <MutashabihatView
              items={allMutashabihat}
              mastered={state.mutashabihatMastered}
              onToggleMastered={toggleMutashabih}
              onAddCustom={addCustomMutashabih}
              onRemoveCustom={removeCustomMutashabih}
            />
          </Suspense>
        )}

        {activeTab === 'settings' && (
          <Suspense fallback={<ViewFallback />}>
            <ControlPanelView
              store={store}
              plansSummaries={plansSummaries}
              activePlanId={activePlanId}
              defaultOpenCreator={openCreatorOnSettings}
              initialEditPlanId={editPlanIdOnSettings}
              state={state}
              effectivePlanDays={effectivePlanDays}
              storageBytes={storageBytes}
              lastSavedAt={lastSavedAt}
              onSelectPlan={selectPlan}
              onAddPlan={(payload) => {
                addPlan(payload);
                setOpenCreatorOnSettings(false);
                setEditPlanIdOnSettings(null);
              }}
              onUpdatePlan={(id, payload) => {
                updatePlan(id, payload);
                setEditPlanIdOnSettings(null);
              }}
              onDuplicatePlan={duplicatePlan}
              onDeletePlan={deletePlan}
              onUpdateOwnerInfo={updateOwnerInfo}
              onUpdatePlanRiwayah={updatePlanRiwayah}
              onApplyScope={(scope, reset) => {
                applyPlanScope(scope, reset);
                setSelectedDay(1);
              }}
              onSetStartDate={setStartDate}
              onUpdateTargets={updateTargets}
              onResetTargets={resetTargetsToDefault}
              onUpdateSessionConfig={updateSessionConfig}
              onUpdateSessionSplit={updateSessionSplit}
              onAddSession={addSession}
              onRemoveSession={removeSession}
              onResetSessions={resetSessionsToDefault}
              onUpdateReminderSettings={updateReminderSettings}
              onToggleBrowserNotifications={handleToggleBrowserNotifications}
              onUpdateDayOverride={updateDayOverride}
              onResetDayOverride={resetDayOverride}
              onResetAllDayOverrides={resetAllDayOverrides}
              onSetStorageMode={setStorageMode}
              onManualSaveNow={manualSaveNow}
              onImportState={importState}
              onResetProgressOnly={resetProgressOnly}
              onResetAll={resetAll}
              onOpenShare={() => openShareForPlan(activePlanId)}
              onOpenSharePlan={(planId) => openShareForPlan(planId)}
              hintsDisabled={hintsDisabled}
              onSetHintsDisabled={handleSetHintsDisabled}
              onOpenLegal={openLegal}
            />
          </Suspense>
        )}
        {activeTab === 'about' && (
          <Suspense fallback={<ViewFallback />}>
            <AboutView
              totalPlans={plansSummaries.length}
              storageMode={state.settings.storageMode}
              onOpenSettings={() => handleNavClick('settings')}
              onSelectTab={(tab) => handleNavClick(tab)}
              onOpenLegal={openLegal}
            />
          </Suspense>
        )}
        </main>

        {/* Quiet Footer (hidden on Mushaf reader and focused sequential home flow) */}
        {!isMushafTab && activeTab !== 'today' && (
          <footer className="border-t border-[#d2cdbd] bg-[#fffdf8] w-full mb-16 lg:mb-0">
            <div className="w-full px-3 sm:px-5 lg:px-8 xl:px-10 2xl:px-12 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-[#464b40]">
              <span className="font-semibold text-[#1f241c]">
                {translatePlanOrScopeTitle(
                  lang,
                  state.settings.customPlanTitle.trim() || stats.scopeLabel
                )}
                {state.settings.ownerName.trim() ? ` · ${state.settings.ownerName.trim()}` : ''}
              </span>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <button
                  type="button"
                  onClick={() => openLegal('privacy')}
                  className="text-[#4f5e48] font-semibold hover:underline cursor-pointer"
                >
                  {legalLabels.privacyLabel}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => openLegal('terms')}
                  className="text-[#4f5e48] font-semibold hover:underline cursor-pointer"
                >
                  {legalLabels.termsLabel}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleNavClick('about')}
                  className="text-[#4f5e48] font-bold hover:underline cursor-pointer tabular-nums"
                >
                  {t('app.version', { version: APP_INFO.version })}
                </button>
                <span aria-hidden="true">·</span>
                <span>
                  {state.settings.storageMode === 'session'
                    ? t('app.sessionSaved')
                    : t('app.autoSaved')}
                </span>
              </div>
            </div>
          </footer>
        )}
      </div>

      {/* Ergonomic Mobile Bottom Navigation Dock */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setGuideModalOpen(false);
          setFeedbackModalOpen(false);
          handleNavClick(tab);
        }}
        onOpenFeedback={() => {
          setGuideModalOpen(false);
          setFeedbackModalOpen(true);
        }}
        onOpenGuide={() => {
          setFeedbackModalOpen(false);
          setGuideModalOpen(true);
        }}
        feedbackOpen={feedbackModalOpen}
        guideOpen={guideModalOpen}
      />

      {sharePlanId !== null &&
        (() => {
          const targetPlan: SavedPlan =
            store.plans.find((p) => p.id === sharePlanId) ?? activePlan;
          const isTargetActive = targetPlan.id === activePlanId;

          let shareDayPlan: DayPlan = currentDayPlan;
          let shareStats = stats;

          if (!isTargetActive) {
            const targetAllKeys = Object.keys(targetPlan.settings.sessions);
            const targetEnabledKeys = targetAllKeys.filter(
              (k) => targetPlan.settings.sessions[k]?.enabled
            );
            const splitOpts = {
              sessionKeys:
                targetEnabledKeys.length > 0
                  ? targetEnabledKeys
                  : targetAllKeys.length > 0
                    ? [targetAllKeys[0]]
                    : ['fajr'],
              sessionSplit: targetPlan.settings.sessionSplit,
            };
            const baseList = buildCustomPlanDays(targetPlan.settings.scope, splitOpts);
            const effectiveDays: DayPlan[] = baseList.map((baseDay) => {
              const ov = targetPlan.dayOverrides[baseDay.day];
              if (!ov) return baseDay;
              const mergedSessions: DayPlan['sessions'] = { ...baseDay.sessions };
              if (ov.sessions) {
                for (const [k, sOv] of Object.entries(ov.sessions)) {
                  if (!sOv) continue;
                  const baseSession = baseDay.sessions[k] ?? { newText: '' };
                  mergedSessions[k] = { ...baseSession, ...sOv };
                }
              }
              return {
                ...baseDay,
                pageRange: ov.pageRange ?? baseDay.pageRange,
                sessions: mergedSessions,
              };
            });
            const allKeys = Object.keys(targetPlan.settings.sessions);
            const enabledKeys = allKeys.filter((k) => targetPlan.settings.sessions[k]?.enabled);
            const sessionKeys = enabledKeys.length > 0 ? enabledKeys : allKeys.length > 0 ? [allKeys[0]] : ['fajr'];
            const scopeSummary = resolveScopeSummary(targetPlan.settings.scope);

            let completedDays = 0;
            let completedSessions = 0;
            let firstIncompleteDay = 1;
            let foundIncomplete = false;
            const totalSessions = effectiveDays.length * sessionKeys.length;

            for (const d of effectiveDays) {
              const p = targetPlan.days[d.day];
              const count = sessionKeys.reduce((acc, k) => acc + (p?.completed[k] ? 1 : 0), 0);
              completedSessions += count;
              if (count === sessionKeys.length) {
                completedDays += 1;
              } else if (!foundIncomplete) {
                firstIncompleteDay = d.day;
                foundIncomplete = true;
              }
            }
            if (!foundIncomplete) firstIncompleteDay = effectiveDays.length;

            const targetMutashabihat = [...MUTASHABIHAT_DATA, ...(targetPlan.customMutashabihat ?? [])];
            const masteredMutashabihat = targetMutashabihat.filter((m) =>
              Boolean(targetPlan.mutashabihatMastered[m.id])
            ).length;

            shareDayPlan =
              effectiveDays.find((d) => d.day === firstIncompleteDay) ?? effectiveDays[0];
            shareStats = {
              ...stats,
              completedDays,
              totalDays: effectiveDays.length,
              completedSessions,
              totalSessions,
              memorizedPages: Math.round(
                (completedSessions / Math.max(1, totalSessions)) * scopeSummary.totalPages
              ),
              totalPages: scopeSummary.totalPages,
              planPercent:
                totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0,
              masteredMutashabihat,
              totalMutashabihat: targetMutashabihat.length,
              scopeLabel: scopeSummary.label,
            };
          }

          return (
            <Suspense fallback={null}>
              <ShareModal
                isOpen={true}
                onClose={() => setSharePlanId(null)}
                activePlan={targetPlan}
                ownerName={targetPlan.settings.ownerName}
                planTitle={targetPlan.settings.customPlanTitle}
                currentDayPlan={shareDayPlan}
                stats={shareStats}
              />
            </Suspense>
          );
        })()}

      {createPlanModalOpen && (
        <Suspense fallback={null}>
          <PlanCreatorModal
            isOpen={createPlanModalOpen}
            onClose={() => setCreatePlanModalOpen(false)}
            onCreatePlan={(payload) => {
              addPlan(payload);
              setSelectedDay(1);
              navigateTo('today', { day: 1, step: 'overview', sessionKey: null });
              showToast(t('toast.planCreated', { title: payload.customPlanTitle }));
            }}
          />
        </Suspense>
      )}

      {feedbackModalOpen && (
        <Suspense fallback={null}>
          <FeedbackModal
            open={feedbackModalOpen}
            onClose={() => setFeedbackModalOpen(false)}
          />
        </Suspense>
      )}

      {guideModalOpen && (
        <Suspense fallback={null}>
          <VisualGuideModal
            open={guideModalOpen}
            onClose={() => setGuideModalOpen(false)}
          />
        </Suspense>
      )}

      {legalModalTab && (
        <LegalModal
          open={true}
          initialTab={legalModalTab}
          onChangeTab={setLegalModalTab}
          onClose={() => setLegalModalTab(null)}
          onOpenFeedback={() => {
            setLegalModalTab(null);
            setFeedbackModalOpen(true);
          }}
        />
      )}

      {appToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[94vw] sm:max-w-lg px-3.5 py-2.5 rounded-xl bg-[#2f3a2b] text-[#faf8f1] text-xs sm:text-sm font-semibold shadow-xl border-2 border-[#cbb589] flex items-center gap-2.5"
        >
          <span className="truncate flex-1">{appToast.text}</span>
          <button
            type="button"
            onClick={() => setAppToast(null)}
            aria-label={t('common.closeNotice')}
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#e0ddd1] hover:bg-white/15 shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
