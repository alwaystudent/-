import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { FontSizeControl } from './components/FontSizeControl';
import { InstallAppButton } from './components/InstallAppButton';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PlanSwitcherBar } from './components/PlanSwitcherBar';
import { PlanVerseHeader } from './components/PlanVerseHeader';
import {
  ReminderBellControl,
  SessionReminderBanner,
} from './components/SessionReminderBanner';
import { Sidebar } from './components/Sidebar';
import { SplashScreen } from './components/SplashScreen';
import { TodayView } from './components/TodayView';
import { APP_INFO } from './config/appInfo';
import { usePlanState } from './hooks/usePlanState';
import { useSessionReminders } from './hooks/useSessionReminders';
import { ActiveTab } from './types/plan';

// Lazy-load secondary views and modals so initial mobile startup stays small and fast
const AboutView = lazy(() =>
  import('./components/AboutView').then((m) => ({ default: m.AboutView }))
);
const ControlPanelView = lazy(() =>
  import('./components/ControlPanelView').then((m) => ({ default: m.ControlPanelView }))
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
  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full py-12 flex flex-col items-center justify-center gap-2.5 text-[#5c5b4f]"
    >
      <div className="w-6 h-6 rounded-full border-2 border-[#d3cebe] border-t-[#5b6b54] animate-spin" />
      <span className="text-xs font-medium">جارٍ فتح الصفحة...</span>
    </div>
  );
}

const PAGE_META: Record<ActiveTab, { title: string; subtitle: string }> = {
  today: {
    title: 'الرئيسية',
    subtitle: 'المتابعة اليومية وتكرار المحفوظ',
  },
  mushaf: {
    title: 'المصحف الشريف',
    subtitle: 'مجمع الملك فهد والنص التفاعلي مع التلاوة والتكرار التراكمي',
  },
  test: {
    title: 'اختبار التسميع',
    subtitle: 'إخفاء وكشف تدريجي من الخطة مع تسجيل مؤقت اختياري',
  },
  stats: {
    title: 'إحصائيات التقدم',
    subtitle: 'متابعة الإنجاز وسلاسل الالتزام وخريطة الأيام',
  },
  schedule: {
    title: 'جدول الخطة',
    subtitle: 'استعراض جميع الأيام وتصفية الحالة',
  },
  mutashabihat: {
    title: 'المتشابهات اللفظية',
    subtitle: 'الضوابط الذهنية ووضع الاختبار الذاتي',
  },
  settings: {
    title: 'الإعدادات',
    subtitle: 'إدارة الخطط والتكرارات والذاكرة',
  },
  about: {
    title: 'حول التطبيق',
    subtitle: `المميزات والخصوصية · الإصدار ${APP_INFO.version}`,
  },
};

export default function App() {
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
    applyPlanScope,
    updateTargets,
    resetTargetsToDefault,
    updateSessionConfig,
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
  } = usePlanState();

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [selectedDay, setSelectedDay] = useState<number>(() => stats.firstIncompleteDay);
  const [shareOpen, setShareOpen] = useState(false);
  const [createPlanModalOpen, setCreatePlanModalOpen] = useState(false);
  const [highlightedSessionKey, setHighlightedSessionKey] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openCreatorOnSettings, setOpenCreatorOnSettings] = useState(false);
  const [editPlanIdOnSettings, setEditPlanIdOnSettings] = useState<string | null>(null);
  const [isExportingActivePdf, setIsExportingActivePdf] = useState(false);
  const [appToast, setAppToast] = useState<string | null>(null);
  const [mushafJump, setMushafJump] = useState<{
    page: number;
    source?: 'kfgqpc' | 'text';
    showTafsir?: boolean;
    token: number;
  } | null>(null);

  const showToast = (msg: string) => {
    setAppToast(msg);
    window.setTimeout(() => {
      setAppToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  // Keep selectedDay synced cleanly when switching between plans of different lengths
  useEffect(() => {
    setSelectedDay(stats.firstIncompleteDay);
  }, [activePlanId]);

  // Defer Firebase/visitor stats loading until the browser is idle so older phones stay responsive
  useEffect(() => {
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      import('./utils/visitorStats')
        .then((mod) => {
          if (!cancelled) void mod.recordUniqueVisitorOnce();
        })
        .catch(() => {
          // Non-critical background analytics
        });
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(run, { timeout: 4000 });
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(idleId);
      };
    }

    const timerId = window.setTimeout(run, 3000);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, []);

  const currentDayPlan =
    effectivePlanDays.find((d) => d.day === selectedDay) ?? effectivePlanDays[0];

  const {
    activeReminder,
    nextReminder,
    activeRemindersCount,
    dismissReminder,
    snoozeReminder,
    triggerTestReminder,
  } = useSessionReminders(
    state.settings,
    currentDayPlan,
    state.days[currentDayPlan?.day ?? 1]?.completed
  );

  const handleToggleBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('المتصفح لا يدعم إشعارات سطح المكتب.');
      return;
    }
    if (state.settings.browserNotificationsEnabled && Notification.permission === 'granted') {
      updateReminderSettings({ browserNotificationsEnabled: false });
      showToast('تم إيقاف إشعارات المتصفح.');
      return;
    }
    if (Notification.permission === 'granted') {
      updateReminderSettings({ browserNotificationsEnabled: true });
      showToast('تم تفعيل إشعارات المتصفح للمواعيد.');
      return;
    }
    if (Notification.permission === 'denied') {
      showToast('إشعارات المتصفح مرفوضة — يمكنك تفعيلها من إعدادات الموقع.');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      if (result === 'granted') {
        updateReminderSettings({ browserNotificationsEnabled: true });
        showToast('تم تفعيل إشعارات المتصفح بنجاح.');
      } else {
        updateReminderSettings({ browserNotificationsEnabled: false });
        showToast('سيستمر التذكير السلس داخل التطبيق.');
      }
    } catch {
      showToast('سيستمر التذكير السلس داخل التطبيق.');
    }
  };

  const handleStartFromReminder = (sessionKey: string) => {
    dismissReminder();
    setActiveTab('today');
    setHighlightedSessionKey(sessionKey);
    window.setTimeout(() => {
      const el = document.getElementById(`session-card-${sessionKey}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
    window.setTimeout(() => {
      setHighlightedSessionKey((curr) => (curr === sessionKey ? null : curr));
    }, 4500);
  };

  const handleJumpToDay = (day: number) => {
    setSelectedDay(day);
    setActiveTab('today');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNewPlan = () => {
    setCreatePlanModalOpen(true);
  };

  const handleEditActivePlan = () => {
    setOpenCreatorOnSettings(false);
    setEditPlanIdOnSettings(activePlanId);
    setActiveTab('settings');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExportActivePdf = async () => {
    if (isExportingActivePdf) return;
    setIsExportingActivePdf(true);
    try {
      const { exportOrSharePlanPdf } = await import('./utils/planPdf');
      const result = await exportOrSharePlanPdf(activePlan, 'share');
      showToast(result.message);
    } catch {
      showToast('تعذر إنشاء ملف PDF للخطة. حاول مرة أخرى.');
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
      source: options?.source,
      showTafsir: options?.showTafsir,
      token: Date.now(),
    });
    setActiveTab('mushaf');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectPlanWithGuide = (planId: string) => {
    selectPlan(planId);
    const chosen = plansSummaries.find((p) => p.id === planId);
    if (chosen) {
      showToast(`تم تفعيل خطة «${chosen.title}» — يمكنك الشروع في وردك الحالي الآن`);
    }
  };

  const handleNavClick = (id: ActiveTab) => {
    if (id !== 'settings') {
      setOpenCreatorOnSettings(false);
      setEditPlanIdOnSettings(null);
    }
    setActiveTab(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentMeta = PAGE_META[activeTab];

  const isMushafTab = activeTab === 'mushaf';

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex text-[#30332b]">
      <SplashScreen />
      {/* Right-Hand RTL Sidebar (persistent on desktop, drawer on mobile) */}
      <Sidebar
        activeTab={activeTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectTab={handleNavClick}
        ownerName={state.settings.ownerName}
        planPercent={stats.planPercent}
        completedDays={stats.completedDays}
        totalDays={stats.totalDays}
        currentDay={selectedDay}
        masteredMutashabihat={stats.masteredMutashabihat}
        totalMutashabihat={stats.totalMutashabihat}
      />

      {/* Main Column */}
      <div className="flex-1 min-w-0 w-full max-w-full flex flex-col">
        {/* Clean Alabaster Top Bar */}
        <header className="sticky top-0 z-20 h-12 sm:h-14 w-full max-w-full bg-gradient-to-l from-[#fffdf8] via-[#f5f3ec] to-[#fffdf8] border-t-[3px] border-t-[#a88c62] shadow-[0_2px_12px_-4px_rgba(78,92,72,0.08)] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="فتح القائمة الجانبية"
              className="lg:hidden w-8 h-8 rounded-lg inline-flex items-center justify-center bg-[#ece8de] border border-[#d2cdbd] text-[#5b6b54] hover:bg-[#dcd9cc] transition-colors shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('today')}
              aria-label={APP_INFO.name}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg overflow-hidden border border-[#c7b899] bg-[#64745d] shadow-xs shrink-0 cursor-pointer hover:brightness-105 transition"
            >
              <img
                src="/logo.png"
                alt={APP_INFO.name}
                className="w-full h-full object-cover"
              />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#30332b] truncate leading-tight">
                {currentMeta.title}
              </h2>
              <p className="hidden sm:block text-[11px] text-[#5c5b4f] truncate">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <ReminderBellControl
              activeRemindersCount={activeRemindersCount}
              nextReminder={nextReminder}
              soundEnabled={state.settings.reminderSoundEnabled !== false}
              browserNotificationsEnabled={Boolean(state.settings.browserNotificationsEnabled)}
              onToggleSound={() =>
                updateReminderSettings({
                  reminderSoundEnabled: !(state.settings.reminderSoundEnabled !== false),
                })
              }
              onToggleBrowserNotifications={handleToggleBrowserNotifications}
              onTestReminder={triggerTestReminder}
              onOpenSettings={() => handleNavClick('settings')}
            />
            <FontSizeControl />
            <InstallAppButton variant="header" label="تثبيت" />
          </div>
        </header>

        {/* Main Content */}
        <main
          className={
            isMushafTab
              ? 'flex-1 w-full max-w-full min-w-0 px-2 sm:px-3 py-2 sm:py-2.5 flex flex-col'
              : 'flex-1 w-full max-w-[1080px] min-w-0 mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 pb-24 lg:pt-5 lg:pb-8 space-y-6'
          }
        >
        {isMushafTab && (
          <Suspense fallback={<ViewFallback />}>
            <MushafView
              todayStartPage={currentDayPlan.startPage}
              todayDayNumber={currentDayPlan.day}
              jumpRequest={mushafJump}
            />
          </Suspense>
        )}
        {(activeTab === 'today' || activeTab === 'schedule') && (
          <div className="space-y-2.5 w-full max-w-full min-w-0">
            <PlanVerseHeader />
            <PlanSwitcherBar
              plans={plansSummaries}
              activePlanId={activePlanId}
              onSelectPlan={handleSelectPlanWithGuide}
              onOpenNewPlan={handleOpenNewPlan}
              onEditActivePlan={handleEditActivePlan}
              onExportActivePdf={handleExportActivePdf}
              isExportingPdf={isExportingActivePdf}
              stageSummary={{
                scopeLabel: stats.scopeLabel,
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

        {activeTab === 'today' && (
          <TodayView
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
          />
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
              onOpenShare={() => setShareOpen(true)}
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
              onApplyScope={(scope, reset) => {
                applyPlanScope(scope, reset);
                setSelectedDay(1);
              }}
              onSetStartDate={setStartDate}
              onUpdateTargets={updateTargets}
              onResetTargets={resetTargetsToDefault}
              onUpdateSessionConfig={updateSessionConfig}
              onAddSession={addSession}
              onRemoveSession={removeSession}
              onResetSessions={resetSessionsToDefault}
              onUpdateReminderSettings={updateReminderSettings}
              onTestReminder={triggerTestReminder}
              onToggleBrowserNotifications={handleToggleBrowserNotifications}
              onUpdateDayOverride={updateDayOverride}
              onResetDayOverride={resetDayOverride}
              onResetAllDayOverrides={resetAllDayOverrides}
              onSetStorageMode={setStorageMode}
              onManualSaveNow={manualSaveNow}
              onImportState={importState}
              onResetProgressOnly={resetProgressOnly}
              onResetAll={resetAll}
              onOpenShare={() => setShareOpen(true)}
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
            />
          </Suspense>
        )}
        </main>

        {/* Quiet Footer (hidden on Mushaf tab so reader fills screen height) */}
        {!isMushafTab && (
          <footer className="border-t border-[#d2cdbd] bg-[#fffdf8] w-full max-w-full mb-16 lg:mb-0">
            <div className="max-w-[1080px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5a5a4e]">
              <span>
                {state.settings.customPlanTitle.trim() || stats.scopeLabel}
                {state.settings.ownerName.trim() ? ` · ${state.settings.ownerName.trim()}` : ''}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleNavClick('about')}
                  className="text-[#5b6b54] font-medium hover:underline cursor-pointer tabular-nums"
                >
                  الإصدار {APP_INFO.version}
                </button>
                <span className="text-[#c6b093]" aria-hidden="true">·</span>
                <span>
                  {state.settings.storageMode === 'session'
                    ? 'وضع الذاكرة العشوائية المؤقتة (الجلسة)'
                    : 'يُحفظ التقدم تلقائياً في ذاكرة المتصفح'}
                </span>
              </div>
            </div>
          </footer>
        )}
      </div>

      {/* Ergonomic Mobile Bottom Navigation Dock (hidden on Mushaf to avoid double bars) */}
      {!isMushafTab && (
        <MobileBottomNav
          activeTab={activeTab}
          onSelectTab={handleNavClick}
        />
      )}

      {shareOpen && (
        <Suspense fallback={null}>
          <ShareModal
            isOpen={shareOpen}
            onClose={() => setShareOpen(false)}
            activePlan={activePlan}
            ownerName={state.settings.ownerName}
            planTitle={state.settings.customPlanTitle}
            currentDayPlan={currentDayPlan}
            stats={stats}
          />
        </Suspense>
      )}

      {createPlanModalOpen && (
        <Suspense fallback={null}>
          <PlanCreatorModal
            isOpen={createPlanModalOpen}
            onClose={() => setCreatePlanModalOpen(false)}
            onCreatePlan={(payload) => {
              addPlan(payload);
              setSelectedDay(1);
              setActiveTab('today');
              showToast(`تم إنشاء خطة «${payload.customPlanTitle}» وتفعيلها`);
            }}
          />
        </Suspense>
      )}

      <SessionReminderBanner
        alert={activeReminder}
        onStartSession={handleStartFromReminder}
        onSnooze={(mins) => {
          snoozeReminder(mins);
          showToast(`تم تأجيل التذكير لمدة ${mins} دقائق.`);
        }}
        onDismiss={dismissReminder}
      />

      {appToast && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-4 py-2.5 rounded-xl bg-[#5b6b54] text-[#faf8f1] text-xs font-semibold shadow-lg border-t-2 border-t-[#cbb589] text-center">
          {appToast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
