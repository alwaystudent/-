import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KHATMAH_DAYS, MUTASHABIHAT_DATA, PLAN_DAYS, SESSION_LABELS } from '../data/planData';
import {
  PlanScopeConfig,
  SessionSplitConfig,
  buildCustomPlanDays,
  buildDefaultBalancedPlanDays,
  resolveScopeSummary,
} from '../data/quranIndex';
import { isValidRiwayahId, type RiwayahId } from '../data/riwayat';
import {
  AppState,
  DayPlan,
  DayPlanOverride,
  DayProgress,
  KhatmahDayProgress,
  MutashabihItem,
  PlanSettings,
  PlansStore,
  RepetitionTargets,
  SavedPlan,
  SessionConfig,
  SessionKey,
  SessionSteps,
  StorageMode,
} from '../types/plan';
import {
  ALL_DAYS,
  DEFAULT_SESSION_SCHEDULE,
  generateSessionId,
  normalizeSessionDays,
  normalizeSessionTime,
  suggestNewSessionMeta,
} from '../utils/sessionSchedule';
import { getTodayISO } from '../utils/dateUtils';

const STORAGE_KEY_V2 = 'quran_tikrar_plans_v2';
const LEGACY_STORAGE_KEY_V1 = 'quran_tikrar_plan_v1';
const MODE_PREF_KEY = 'quran_tikrar_storage_mode';

export const DEFAULT_TARGETS: RepetitionTargets = {
  yesterday: 5,
  listen: 1,
  tafsir: 1,
  record: 3,
  repeat: 20,
  far: 1,
  nearLink: 1,
};

export const DEFAULT_SESSION_SPLIT: SessionSplitConfig = {
  mode: 'balanced',
  pagesPerSession: 0,
  linesPerSession: 0,
  ayahsPerSession: 0,
  topicsPerSession: 0,
};

export const DEFAULT_SCOPE: PlanScopeConfig = {
  mode: 'surahs',
  fromSurah: 1,
  toSurah: 114,
  fromAyah: 1,
  toAyah: 6,
  fromJuz: 1,
  toJuz: 30,
  fromPage: 1,
  toPage: 604,
  pagesPerDay: 6,
  distributionMode: 'pagesPerDay',
  targetDays: 101,
};

export const DEFAULT_SETTINGS: PlanSettings = {
  ownerName: '',
  customPlanTitle: '',
  riwayah: 'hafs',
  scope: { ...DEFAULT_SCOPE },
  targets: { ...DEFAULT_TARGETS },
  sessionSplit: { ...DEFAULT_SESSION_SPLIT },
  sessions: {
    fajr: {
      title: SESSION_LABELS.fajr.title,
      subtitle: SESSION_LABELS.fajr.subtitle,
      short: SESSION_LABELS.fajr.short,
      enabled: true,
      khatmahPages: SESSION_LABELS.fajr.khatmahPages,
      time: DEFAULT_SESSION_SCHEDULE.fajr.time,
      days: [...ALL_DAYS],
      repeatWeekly: false,
      reminderEnabled: true,
    },
    dhuhr: {
      title: SESSION_LABELS.dhuhr.title,
      subtitle: SESSION_LABELS.dhuhr.subtitle,
      short: SESSION_LABELS.dhuhr.short,
      enabled: true,
      khatmahPages: SESSION_LABELS.dhuhr.khatmahPages,
      time: DEFAULT_SESSION_SCHEDULE.dhuhr.time,
      days: [...ALL_DAYS],
      repeatWeekly: false,
      reminderEnabled: true,
    },
    isha: {
      title: SESSION_LABELS.isha.title,
      subtitle: SESSION_LABELS.isha.subtitle,
      short: SESSION_LABELS.isha.short,
      enabled: true,
      khatmahPages: SESSION_LABELS.isha.khatmahPages,
      time: DEFAULT_SESSION_SCHEDULE.isha.time,
      days: [...ALL_DAYS],
      repeatWeekly: false,
      reminderEnabled: true,
    },
  },
  storageMode: 'local',
  reminderSoundEnabled: true,
  browserNotificationsEnabled: false,
};

function generatePlanId(): string {
  return `plan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptySteps(
  session: SessionKey,
  day: number,
  targets: RepetitionTargets = DEFAULT_TARGETS
): SessionSteps {
  return {
    listen: 0,
    tafsir: 0,
    record: 0,
    repeat: 0,
    ...(session === 'fajr' ? { yesterday: day === 1 ? targets.yesterday : 0 } : {}),
    ...(session === 'dhuhr' ? { far: 0 } : {}),
    ...(session === 'isha' ? { nearLink: 0 } : {}),
  };
}

function createEmptyDayProgress(
  day: number,
  targets?: RepetitionTargets,
  sessionKeys: SessionKey[] = ['fajr', 'dhuhr', 'isha']
): DayProgress {
  const completed: Record<SessionKey, boolean> = {};
  const steps: Record<SessionKey, SessionSteps> = {};
  for (const k of sessionKeys) {
    completed[k] = false;
    steps[k] = createEmptySteps(k, day, targets);
  }
  return {
    completed,
    steps,
    note: '',
  };
}

function createEmptyKhatmahProgress(): KhatmahDayProgress {
  return {
    done: false,
    slots: { fajr: false, asr: false, isha: false },
    note: '',
  };
}

function createDefaultDays(
  dayCount = PLAN_DAYS.length,
  targets: RepetitionTargets = DEFAULT_TARGETS
) {
  const days: Record<number, DayProgress> = {};
  for (let i = 1; i <= dayCount; i++) {
    days[i] = createEmptyDayProgress(i, targets);
  }
  return days;
}

function createDefaultKhatmahDays() {
  const khatmahDays: Record<number, KhatmahDayProgress> = {};
  for (const k of KHATMAH_DAYS) {
    khatmahDays[k.day] = createEmptyKhatmahProgress();
  }
  return khatmahDays;
}

function sanitizePositiveInt(val: unknown, fallback: number, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function mergeScope(incScope: Partial<PlanScopeConfig> | undefined): PlanScopeConfig {
  const rawSelected = Array.isArray(incScope?.selectedSurahs)
    ? Array.from(
        new Set(
          incScope.selectedSurahs
            .map((n) => Math.round(Number(n)))
            .filter((n) => Number.isFinite(n) && n >= 1 && n <= 114)
        )
      ).sort((a, b) => a - b)
    : undefined;
  return {
    mode:
      incScope?.mode === 'surahs' ||
      incScope?.mode === 'selectedSurahs' ||
      incScope?.mode === 'juz' ||
      incScope?.mode === 'pages' ||
      incScope?.mode === 'ayahs' ||
      incScope?.mode === 'default'
        ? incScope.mode
        : DEFAULT_SCOPE.mode,
    fromSurah: sanitizePositiveInt(incScope?.fromSurah, DEFAULT_SCOPE.fromSurah, 1, 114),
    toSurah: sanitizePositiveInt(incScope?.toSurah, DEFAULT_SCOPE.toSurah, 1, 114),
    ...(rawSelected && rawSelected.length > 0 ? { selectedSurahs: rawSelected } : {}),
    fromAyah: sanitizePositiveInt(incScope?.fromAyah, DEFAULT_SCOPE.fromAyah, 1, 286),
    toAyah: sanitizePositiveInt(incScope?.toAyah, DEFAULT_SCOPE.toAyah, 1, 286),
    fromJuz: sanitizePositiveInt(incScope?.fromJuz, DEFAULT_SCOPE.fromJuz, 1, 30),
    toJuz: sanitizePositiveInt(incScope?.toJuz, DEFAULT_SCOPE.toJuz, 1, 30),
    fromPage: sanitizePositiveInt(incScope?.fromPage, DEFAULT_SCOPE.fromPage, 1, 604),
    toPage: sanitizePositiveInt(incScope?.toPage, DEFAULT_SCOPE.toPage, 1, 604),
    pagesPerDay: sanitizePositiveInt(incScope?.pagesPerDay, DEFAULT_SCOPE.pagesPerDay, 1, 30),
    distributionMode:
      incScope?.distributionMode === 'totalDays' ? 'totalDays' : 'pagesPerDay',
    targetDays: sanitizePositiveInt(incScope?.targetDays, DEFAULT_SCOPE.targetDays, 1, 365),
  };
}

function mergeSessionSplit(
  inc: Partial<SessionSplitConfig> | undefined
): SessionSplitConfig {
  const mode =
    inc?.mode === 'pages' ||
    inc?.mode === 'lines' ||
    inc?.mode === 'ayahs' ||
    inc?.mode === 'topics' ||
    inc?.mode === 'balanced'
      ? inc.mode
      : 'balanced';
  const rawPages = Number(inc?.pagesPerSession ?? 0);
  const pagesPerSession =
    Number.isFinite(rawPages) && rawPages > 0
      ? Math.max(0.5, Math.min(30, Math.round(rawPages * 2) / 2))
      : 0;
  return {
    mode,
    pagesPerSession,
    linesPerSession: sanitizePositiveInt(inc?.linesPerSession, 0, 0, 150),
    ayahsPerSession: sanitizePositiveInt(inc?.ayahsPerSession, 0, 0, 100),
    topicsPerSession: sanitizePositiveInt(inc?.topicsPerSession, 0, 0, 10),
  };
}

function mergeSettings(
  incoming: Partial<PlanSettings> | undefined,
  fallbackMode: StorageMode
): PlanSettings {
  const mode: StorageMode =
    incoming?.storageMode === 'session' || incoming?.storageMode === 'local'
      ? incoming.storageMode
      : fallbackMode;

  const targets: RepetitionTargets = {
    yesterday: sanitizePositiveInt(incoming?.targets?.yesterday, DEFAULT_TARGETS.yesterday, 0, 30),
    listen: sanitizePositiveInt(incoming?.targets?.listen, DEFAULT_TARGETS.listen, 0, 10),
    tafsir: sanitizePositiveInt(incoming?.targets?.tafsir, DEFAULT_TARGETS.tafsir, 0, 10),
    record: sanitizePositiveInt(incoming?.targets?.record, DEFAULT_TARGETS.record, 0, 15),
    repeat: sanitizePositiveInt(incoming?.targets?.repeat, DEFAULT_TARGETS.repeat, 1, 100),
    far: sanitizePositiveInt(incoming?.targets?.far, DEFAULT_TARGETS.far, 0, 10),
    nearLink: sanitizePositiveInt(incoming?.targets?.nearLink, DEFAULT_TARGETS.nearLink, 0, 10),
  };

  const mergeSingleSession = (
    key: SessionKey,
    inc: Partial<SessionConfig> | undefined
  ): SessionConfig => {
    const def = DEFAULT_SETTINGS.sessions[key];
    return {
      title:
        typeof inc?.title === 'string' && inc.title.trim()
          ? inc.title
          : (def?.title ?? 'موعد إضافي'),
      subtitle:
        typeof inc?.subtitle === 'string' ? inc.subtitle : (def?.subtitle ?? ''),
      short:
        typeof inc?.short === 'string' && inc.short.trim()
          ? inc.short
          : (def?.short ?? 'إضافي'),
      enabled: typeof inc?.enabled === 'boolean' ? inc.enabled : true,
      khatmahPages: sanitizePositiveInt(inc?.khatmahPages, def?.khatmahPages ?? 0, 0, 604),
      time: normalizeSessionTime(inc?.time, key),
      days: normalizeSessionDays(inc?.days),
      repeatWeekly: typeof inc?.repeatWeekly === 'boolean' ? inc.repeatWeekly : false,
      onceDate: typeof inc?.onceDate === 'string' ? inc.onceDate : '',
      reminderEnabled:
        typeof inc?.reminderEnabled === 'boolean' ? inc.reminderEnabled : true,
    };
  };

  const incomingKeys =
    incoming?.sessions && typeof incoming.sessions === 'object'
      ? Object.keys(incoming.sessions)
      : [];
  const sessionKeys =
    incomingKeys.length > 0 ? incomingKeys : ['fajr', 'dhuhr', 'isha'];

  const sessions: Record<SessionKey, SessionConfig> = {};
  for (const key of sessionKeys) {
    sessions[key] = mergeSingleSession(key, incoming?.sessions?.[key]);
  }

  const hasEnabled = Object.values(sessions).some((s) => s.enabled);
  if (!hasEnabled) {
    const firstKey = Object.keys(sessions)[0];
    if (firstKey) sessions[firstKey].enabled = true;
  }

  return {
    ownerName: typeof incoming?.ownerName === 'string' ? incoming.ownerName : '',
    customPlanTitle:
      typeof incoming?.customPlanTitle === 'string' ? incoming.customPlanTitle : '',
    riwayah: isValidRiwayahId(incoming?.riwayah) ? incoming.riwayah : 'hafs',
    scope: mergeScope(incoming?.scope),
    targets,
    sessions,
    sessionSplit: mergeSessionSplit(incoming?.sessionSplit),
    storageMode: mode,
    reminderSoundEnabled:
      typeof incoming?.reminderSoundEnabled === 'boolean'
        ? incoming.reminderSoundEnabled
        : true,
    browserNotificationsEnabled:
      typeof incoming?.browserNotificationsEnabled === 'boolean'
        ? incoming.browserNotificationsEnabled
        : false,
  };
}

function createSavedPlan(
  params?: {
    id?: string;
    ownerName?: string;
    customPlanTitle?: string;
    riwayah?: RiwayahId;
    startDate?: string;
    scope?: PlanScopeConfig;
    storageMode?: StorageMode;
    targets?: RepetitionTargets;
    sessions?: Record<SessionKey, SessionConfig>;
    sessionSplit?: SessionSplitConfig;
  }
): SavedPlan {
  const scope = mergeScope(params?.scope);
  const targets = params?.targets ? { ...params.targets } : { ...DEFAULT_TARGETS };
  const summary = resolveScopeSummary(scope);
  const dayCount = scope.mode === 'default' ? PLAN_DAYS.length : summary.estimatedDays;

  return {
    id: params?.id ?? generatePlanId(),
    createdAt: new Date().toISOString(),
    startDate: params?.startDate ?? '',
    settings: {
      ownerName: params?.ownerName ?? '',
      customPlanTitle: params?.customPlanTitle ?? '',
      riwayah: isValidRiwayahId(params?.riwayah) ? params.riwayah : 'hafs',
      scope,
      targets,
      sessionSplit: mergeSessionSplit(params?.sessionSplit),
      sessions: (() => {
        const src = params?.sessions ?? DEFAULT_SETTINGS.sessions;
        const cloned: Record<SessionKey, SessionConfig> = {};
        for (const [k, v] of Object.entries(src)) {
          cloned[k] = {
            ...v,
            time: normalizeSessionTime(v.time, k),
            days: normalizeSessionDays(v.days),
            repeatWeekly: v.repeatWeekly === true,
            onceDate: v.onceDate ?? '',
            reminderEnabled: v.reminderEnabled !== false,
          };
        }
        return cloned;
      })(),
      storageMode: params?.storageMode ?? 'local',
      reminderSoundEnabled: true,
      browserNotificationsEnabled: false,
    },
    dayOverrides: {},
    days: createDefaultDays(dayCount, targets),
    mutashabihatMastered: {},
    customMutashabihat: [],
    khatmahDays: createDefaultKhatmahDays(),
    examHistory: [],
  };
}

function mergeSavedPlan(
  incoming: Partial<SavedPlan & AppState> | null | undefined,
  fallbackMode: StorageMode
): SavedPlan {
  if (!incoming || typeof incoming !== 'object') {
    return createSavedPlan({ storageMode: fallbackMode });
  }
  const settings = mergeSettings(incoming.settings, fallbackMode);
  const summary = resolveScopeSummary(settings.scope);
  const baseDayCount =
    settings.scope.mode === 'default' ? PLAN_DAYS.length : summary.estimatedDays;
  const maxDayIndex = Math.max(PLAN_DAYS.length, baseDayCount);

  const sessionKeys = Object.keys(settings.sessions);
  const days: Record<number, DayProgress> = {};
  for (let dayNum = 1; dayNum <= maxDayIndex; dayNum++) {
    const incDay = incoming.days?.[dayNum];
    const empty = createEmptyDayProgress(dayNum, settings.targets, sessionKeys);
    const completed: Record<SessionKey, boolean> = {};
    const steps: Record<SessionKey, SessionSteps> = {};
    const allKeys = new Set([
      ...sessionKeys,
      ...Object.keys(incDay?.completed ?? {}),
      ...Object.keys(incDay?.steps ?? {}),
    ]);
    for (const k of allKeys) {
      completed[k] = Boolean(incDay?.completed?.[k]);
      steps[k] = {
        ...createEmptySteps(k, dayNum, settings.targets),
        ...(empty.steps[k] ?? {}),
        ...(incDay?.steps?.[k] ?? {}),
      };
    }
    days[dayNum] = {
      completed,
      steps,
      note: typeof incDay?.note === 'string' ? incDay.note : '',
    };
  }

  const khatmahDays: Record<number, KhatmahDayProgress> = {};
  for (const k of KHATMAH_DAYS) {
    const incK = incoming.khatmahDays?.[k.day];
    khatmahDays[k.day] = {
      done: Boolean(incK?.done),
      slots: {
        fajr: Boolean(incK?.slots?.fajr),
        asr: Boolean(incK?.slots?.asr),
        isha: Boolean(incK?.slots?.isha),
      },
      note: typeof incK?.note === 'string' ? incK.note : '',
    };
  }

  return {
    id: typeof incoming.id === 'string' && incoming.id ? incoming.id : generatePlanId(),
    createdAt:
      typeof incoming.createdAt === 'string' ? incoming.createdAt : new Date().toISOString(),
    startDate: typeof incoming.startDate === 'string' ? incoming.startDate : '',
    settings,
    dayOverrides:
      incoming.dayOverrides && typeof incoming.dayOverrides === 'object'
        ? incoming.dayOverrides
        : {},
    days,
    mutashabihatMastered:
      incoming.mutashabihatMastered && typeof incoming.mutashabihatMastered === 'object'
        ? incoming.mutashabihatMastered
        : {},
    customMutashabihat: Array.isArray(incoming.customMutashabihat)
      ? incoming.customMutashabihat
      : [],
    khatmahDays,
    examHistory: Array.isArray(incoming.examHistory) ? incoming.examHistory : [],
  };
}

function createInitialStore(storageMode: StorageMode = 'local'): PlansStore {
  const firstPlan = createSavedPlan({
    id: 'plan_default_full_quran',
    customPlanTitle: 'خطة حفظ وتثبيت المصحف كاملاً',
    scope: { ...DEFAULT_SCOPE },
    storageMode,
  });
  return {
    version: 2,
    storageMode,
    activePlanId: firstPlan.id,
    plans: [firstPlan],
  };
}

function parseAnyStore(raw: string, fallbackMode: StorageMode): PlansStore | null {
  try {
    const parsed = JSON.parse(raw) as Partial<PlansStore & AppState>;
    if (!parsed || typeof parsed !== 'object') return null;

    // v2 multi-plan backup
    if (parsed.version === 2 && Array.isArray(parsed.plans) && parsed.plans.length > 0) {
      const mode: StorageMode =
        parsed.storageMode === 'session' || parsed.storageMode === 'local'
          ? parsed.storageMode
          : fallbackMode;
      const plans = parsed.plans.map((p) => mergeSavedPlan(p, mode));
      const activePlanId = plans.some((p) => p.id === parsed.activePlanId)
        ? (parsed.activePlanId as string)
        : plans[0].id;
      return {
        version: 2,
        storageMode: mode,
        activePlanId,
        plans,
      };
    }

    // Legacy v1 single-plan migration
    if (parsed.days || parsed.settings || parsed.khatmahDays) {
      const migratedPlan = mergeSavedPlan(parsed as Partial<AppState>, fallbackMode);
      return {
        version: 2,
        storageMode: migratedPlan.settings.storageMode,
        activePlanId: migratedPlan.id,
        plans: [migratedPlan],
      };
    }

    return null;
  } catch {
    return null;
  }
}

function getStorage(mode: StorageMode): Storage {
  return mode === 'session' ? window.sessionStorage : window.localStorage;
}

function readPreferredMode(): StorageMode {
  try {
    const mode = window.localStorage.getItem(MODE_PREF_KEY);
    if (mode === 'session') return 'session';
  } catch {
    // ignore
  }
  return 'local';
}

function loadStore(): PlansStore {
  try {
    const preferredMode = readPreferredMode();
    const otherMode: StorageMode = preferredMode === 'local' ? 'session' : 'local';

    const candidates = [
      getStorage(preferredMode).getItem(STORAGE_KEY_V2),
      getStorage(otherMode).getItem(STORAGE_KEY_V2),
      getStorage(preferredMode).getItem(LEGACY_STORAGE_KEY_V1),
      getStorage(otherMode).getItem(LEGACY_STORAGE_KEY_V1),
    ];

    for (const raw of candidates) {
      if (raw) {
        const parsed = parseAnyStore(raw, preferredMode);
        if (parsed) {
          // Gently upgrade an untouched legacy default Ghafir–Nas plan to the new full-Quran default
          if (
            parsed.plans.length === 1 &&
            parsed.plans[0].id === 'plan_default_ghafir_nas' &&
            parsed.plans[0].settings.scope.mode === 'default' &&
            !parsed.plans[0].settings.ownerName.trim() &&
            Object.values(parsed.plans[0].days).every(
              (d) =>
                !d.completed.fajr &&
                !d.completed.dhuhr &&
                !d.completed.isha &&
                !(d.note ?? '').trim()
            )
          ) {
            return createInitialStore(parsed.storageMode);
          }
          return parsed;
        }
      }
    }
    return createInitialStore(preferredMode);
  } catch {
    return createInitialStore('local');
  }
}

function computeActiveSessionKeys(settings: PlanSettings): SessionKey[] {
  const allKeys = Object.keys(settings.sessions);
  const enabled = allKeys.filter((k) => settings.sessions[k]?.enabled);
  if (enabled.length > 0) return enabled;
  return allKeys.length > 0 ? [allKeys[0]] : ['fajr'];
}

function computePlanSummaryQuick(plan: SavedPlan) {
  const scopeSummary = resolveScopeSummary(plan.settings.scope);
  const activeKeys = computeActiveSessionKeys(plan.settings);
  const totalDays =
    plan.settings.scope.mode === 'default' ? PLAN_DAYS.length : scopeSummary.estimatedDays;
  const totalSessions = totalDays * activeKeys.length;

  let completedDays = 0;
  let completedSessions = 0;
  for (let d = 1; d <= totalDays; d++) {
    const p = plan.days[d];
    const count = activeKeys.reduce((acc, k) => acc + (p?.completed[k] ? 1 : 0), 0);
    completedSessions += count;
    if (count === activeKeys.length) completedDays += 1;
  }

  return {
    id: plan.id,
    title: plan.settings.customPlanTitle.trim() || scopeSummary.label,
    ownerName: plan.settings.ownerName.trim(),
    riwayah: isValidRiwayahId(plan.settings.riwayah) ? plan.settings.riwayah : 'hafs',
    scopeLabel: scopeSummary.label,
    totalPages: scopeSummary.totalPages,
    totalDays,
    completedDays,
    percent: totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0,
    mode: plan.settings.scope.mode,
    createdAt: plan.createdAt,
  };
}

export function usePlanState() {
  const [store, setStore] = useState<PlansStore>(() => loadStore());
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [storageBytes, setStorageBytes] = useState<number>(0);

  const storeRef = useRef<PlansStore>(store);
  const persistTimerRef = useRef<number | null>(null);
  const hasPendingPersistRef = useRef(false);
  const undoStackRef = useRef<{ snapshot: PlansStore; label: string }[]>([]);
  const undoIdCounterRef = useRef(0);
  const [lastUndoAction, setLastUndoAction] = useState<{ id: number; label: string } | null>(null);

  const persistStore = useCallback((next: PlansStore) => {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(MODE_PREF_KEY, next.storageMode);
      const targetStorage = getStorage(next.storageMode);
      targetStorage.setItem(STORAGE_KEY_V2, serialized);
      // Clean inactive storage and legacy key
      const inactiveStorage = getStorage(
        next.storageMode === 'local' ? 'session' : 'local'
      );
      inactiveStorage.removeItem(STORAGE_KEY_V2);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY_V1);
      window.sessionStorage.removeItem(LEGACY_STORAGE_KEY_V1);

      hasPendingPersistRef.current = false;
      setStorageBytes(serialized.length);
      setLastSavedAt(new Date().toISOString());
    } catch {
      // Storage unavailable or full
    }
  }, []);

  // Debounce synchronous JSON serialization + localStorage writes to prevent UI jank on older phones
  useEffect(() => {
    storeRef.current = store;
    hasPendingPersistRef.current = true;
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      persistTimerRef.current = null;
      persistStore(storeRef.current);
    }, 350);

    return () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
    };
  }, [store, persistStore]);

  // Flush any pending save immediately when the user switches apps or closes the tab
  useEffect(() => {
    const flushPending = () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
      if (hasPendingPersistRef.current) {
        persistStore(storeRef.current);
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flushPending();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', flushPending);
    window.addEventListener('beforeunload', flushPending);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', flushPending);
      window.removeEventListener('beforeunload', flushPending);
      flushPending();
    };
  }, [persistStore]);

  const activePlan = useMemo(
    () => store.plans.find((p) => p.id === store.activePlanId) ?? store.plans[0],
    [store]
  );

  // Centralized store updater that records immutable O(1) snapshots for instant Undo
  const commitStore = useCallback(
    (updater: (prev: PlansStore) => PlansStore, undoLabel?: string) => {
      const prev = storeRef.current;
      const next = updater(prev);
      if (next === prev) return;
      if (undoLabel) {
        const stack = undoStackRef.current;
        stack.push({ snapshot: prev, label: undoLabel });
        if (stack.length > 15) stack.shift();
        setLastUndoAction({ id: ++undoIdCounterRef.current, label: undoLabel });
      }
      storeRef.current = next;
      setStore(next);
    },
    []
  );

  const undoLastAction = useCallback((): string | null => {
    const stack = undoStackRef.current;
    const entry = stack.pop();
    if (!entry) {
      setLastUndoAction(null);
      return null;
    }
    storeRef.current = entry.snapshot;
    setStore(entry.snapshot);
    const nextTop = stack[stack.length - 1];
    setLastUndoAction(nextTop ? { id: ++undoIdCounterRef.current, label: nextTop.label } : null);
    return entry.label;
  }, []);

  const clearUndo = useCallback(() => {
    undoStackRef.current = [];
    setLastUndoAction(null);
  }, []);

  // Helper to update ONLY the currently active plan
  const updateActivePlan = useCallback(
    (updater: (plan: SavedPlan) => SavedPlan, undoLabel?: string) => {
      commitStore((prev) => {
        let changed = false;
        const plans = prev.plans.map((p) => {
          if (p.id !== prev.activePlanId) return p;
          const updated = updater(p);
          if (updated !== p) changed = true;
          return updated;
        });
        return changed ? { ...prev, plans } : prev;
      }, undoLabel);
    },
    [commitStore]
  );

  // Multi-plan actions
  const selectPlan = useCallback(
    (planId: string) => {
      const current = storeRef.current;
      if (current.activePlanId === planId || !current.plans.some((p) => p.id === planId)) return;
      const target = current.plans.find((p) => p.id === planId);
      const title = target?.settings.customPlanTitle.trim() || 'الخطة';
      commitStore(
        (prev) => {
          if (!prev.plans.some((p) => p.id === planId)) return prev;
          return { ...prev, activePlanId: planId };
        },
        `تغيير الخطة إلى «${title}»`
      );
    },
    [commitStore]
  );

  const addPlan = useCallback(
    (payload: {
      customPlanTitle: string;
      ownerName: string;
      riwayah?: RiwayahId;
      scope: PlanScopeConfig;
      startDate?: string;
      inheritSettings?: boolean;
      targets?: RepetitionTargets;
      sessions?: Record<SessionKey, SessionConfig>;
      sessionSplit?: SessionSplitConfig;
    }): string => {
      const newId = generatePlanId();
      const label = payload.customPlanTitle.trim()
        ? `إنشاء خطة «${payload.customPlanTitle.trim()}»`
        : 'إنشاء خطة جديدة';
      commitStore((prev) => {
        const current = prev.plans.find((p) => p.id === prev.activePlanId) ?? prev.plans[0];
        const created = createSavedPlan({
          id: newId,
          customPlanTitle: payload.customPlanTitle.trim(),
          ownerName: payload.ownerName.trim(),
          riwayah:
            payload.riwayah ??
            (payload.inheritSettings ? current.settings.riwayah : 'hafs'),
          startDate: payload.startDate ?? '',
          scope: payload.scope,
          storageMode: prev.storageMode,
          targets:
            payload.targets ??
            (payload.inheritSettings ? current.settings.targets : DEFAULT_TARGETS),
          sessions:
            payload.sessions ??
            (payload.inheritSettings ? current.settings.sessions : DEFAULT_SETTINGS.sessions),
          sessionSplit:
            payload.sessionSplit ??
            (payload.inheritSettings ? current.settings.sessionSplit : DEFAULT_SESSION_SPLIT),
        });
        return {
          ...prev,
          activePlanId: created.id,
          plans: [created, ...prev.plans],
        };
      }, label);
      return newId;
    },
    [commitStore]
  );

  const duplicatePlan = useCallback(
    (planId: string) => {
      commitStore((prev) => {
        const source = prev.plans.find((p) => p.id === planId);
        if (!source) return prev;
        const summary = resolveScopeSummary(source.settings.scope);
        const baseTitle = source.settings.customPlanTitle.trim() || summary.label;
        const copy: SavedPlan = {
          ...JSON.parse(JSON.stringify(source)),
          id: generatePlanId(),
          createdAt: new Date().toISOString(),
          settings: {
            ...JSON.parse(JSON.stringify(source.settings)),
            customPlanTitle: `${baseTitle} (نسخة)`,
          },
          days: createDefaultDays(
            source.settings.scope.mode === 'default'
              ? PLAN_DAYS.length
              : summary.estimatedDays,
            source.settings.targets
          ),
          mutashabihatMastered: {},
          khatmahDays: createDefaultKhatmahDays(),
          examHistory: [],
        };
        return {
          ...prev,
          activePlanId: copy.id,
          plans: [copy, ...prev.plans],
        };
      }, 'تكرار الخطة');
    },
    [commitStore]
  );

  const updatePlan = useCallback(
    (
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
    ) => {
      commitStore((prev) => ({
        ...prev,
        plans: prev.plans.map((p) => {
          if (p.id !== planId) return p;
          const summary = resolveScopeSummary(payload.scope);
          const dayCount =
            payload.scope.mode === 'default' ? PLAN_DAYS.length : summary.estimatedDays;
          const scopeChanged =
            JSON.stringify(p.settings.scope) !== JSON.stringify(payload.scope);
          const nextSessions = payload.sessions
            ? (() => {
                const cloned: Record<SessionKey, SessionConfig> = {};
                for (const [k, v] of Object.entries(payload.sessions)) {
                  cloned[k] = {
                    ...v,
                    time: normalizeSessionTime(v.time, k),
                    days: normalizeSessionDays(v.days),
                    repeatWeekly: v.repeatWeekly === true,
                    onceDate: v.onceDate ?? '',
                    reminderEnabled: v.reminderEnabled !== false,
                  };
                }
                if (!Object.values(cloned).some((s) => s.enabled)) {
                  const firstKey = Object.keys(cloned)[0];
                  if (firstKey) cloned[firstKey].enabled = true;
                }
                return cloned;
              })()
            : p.settings.sessions;
          const nextDays = payload.resetProgress
            ? createDefaultDays(dayCount, p.settings.targets)
            : { ...p.days };
          if (!payload.resetProgress) {
            const sKeys = Object.keys(nextSessions);
            for (let d = 1; d <= dayCount; d++) {
              if (!nextDays[d]) nextDays[d] = createEmptyDayProgress(d, p.settings.targets, sKeys);
            }
          }
          return {
            ...p,
            startDate: payload.startDate,
            settings: {
              ...p.settings,
              customPlanTitle: payload.customPlanTitle.trim(),
              ownerName: payload.ownerName.trim(),
              riwayah: isValidRiwayahId(payload.riwayah)
                ? payload.riwayah
                : (p.settings.riwayah ?? 'hafs'),
              scope: mergeScope(payload.scope),
              sessions: nextSessions,
              sessionSplit: payload.sessionSplit
                ? mergeSessionSplit(payload.sessionSplit)
                : p.settings.sessionSplit,
            },
            dayOverrides: scopeChanged ? {} : p.dayOverrides,
            days: nextDays,
          };
        }),
      }), 'تعديل الخطة');
    },
    [commitStore]
  );

  const deletePlan = useCallback(
    (planId: string) => {
      const target = storeRef.current.plans.find((p) => p.id === planId);
      const label = target?.settings.customPlanTitle.trim()
        ? `حذف خطة «${target.settings.customPlanTitle.trim()}»`
        : 'حذف الخطة';
      commitStore((prev) => {
        if (prev.plans.length <= 1) return prev;
        const remaining = prev.plans.filter((p) => p.id !== planId);
        const nextActiveId =
          prev.activePlanId === planId ? remaining[0].id : prev.activePlanId;
        return {
          ...prev,
          activePlanId: nextActiveId,
          plans: remaining,
        };
      }, label);
    },
    [commitStore]
  );

  const manualSaveNow = useCallback(() => {
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    persistStore(storeRef.current);
  }, [persistStore]);

  const setStorageMode = useCallback((mode: StorageMode) => {
    setStore((prev) => ({
      ...prev,
      storageMode: mode,
      plans: prev.plans.map((p) => ({
        ...p,
        settings: { ...p.settings, storageMode: mode },
      })),
    }));
  }, []);

  const updateOwnerInfo = useCallback(
    (ownerName: string, customPlanTitle: string) => {
      updateActivePlan((p) => ({
        ...p,
        settings: { ...p.settings, ownerName, customPlanTitle },
      }));
    },
    [updateActivePlan]
  );

  const updatePlanRiwayah = useCallback(
    (riwayah: RiwayahId, planId?: string) => {
      if (!isValidRiwayahId(riwayah)) return;
      commitStore((prev) => {
        const targetId = planId ?? prev.activePlanId;
        let changed = false;
        const plans = prev.plans.map((p) => {
          if (p.id !== targetId) return p;
          if ((p.settings.riwayah ?? 'hafs') === riwayah) return p;
          changed = true;
          return {
            ...p,
            settings: { ...p.settings, riwayah },
          };
        });
        return changed ? { ...prev, plans } : prev;
      });
    },
    [commitStore]
  );

  const applyPlanScope = useCallback(
    (scope: PlanScopeConfig, resetProgress = false) => {
      updateActivePlan((p) => {
        const nextDays = resetProgress
          ? createDefaultDays(
              scope.mode === 'default'
                ? PLAN_DAYS.length
                : resolveScopeSummary(scope).estimatedDays,
              p.settings.targets
            )
          : { ...p.days };
        const summary = resolveScopeSummary(scope);
        const dayCount = scope.mode === 'default' ? PLAN_DAYS.length : summary.estimatedDays;
        for (let d = 1; d <= dayCount; d++) {
          if (!nextDays[d]) nextDays[d] = createEmptyDayProgress(d, p.settings.targets);
        }
        return {
          ...p,
          settings: { ...p.settings, scope },
          dayOverrides: {},
          days: nextDays,
        };
      }, 'تغيير نطاق الخطة');
    },
    [updateActivePlan]
  );

  const updateTargets = useCallback(
    (patch: Partial<RepetitionTargets>) => {
      updateActivePlan(
        (p) => ({
          ...p,
          settings: {
            ...p.settings,
            targets: { ...p.settings.targets, ...patch },
          },
        }),
        'تعديل أعداد التكرار'
      );
    },
    [updateActivePlan]
  );

  const resetTargetsToDefault = useCallback(() => {
    updateActivePlan(
      (p) => ({
        ...p,
        settings: { ...p.settings, targets: { ...DEFAULT_TARGETS } },
      }),
      'إعادة ضبط التكرارات'
    );
  }, [updateActivePlan]);

  const updateSessionConfig = useCallback(
    (key: SessionKey, patch: Partial<SessionConfig>) => {
      updateActivePlan((p) => {
        const existing = p.settings.sessions[key];
        if (!existing) return p;
        const nextSessions = {
          ...p.settings.sessions,
          [key]: { ...existing, ...patch },
        };
        const anyEnabled = Object.values(nextSessions).some((s) => s.enabled);
        if (!anyEnabled) {
          return p;
        }
        return {
          ...p,
          settings: { ...p.settings, sessions: nextSessions },
        };
      });
    },
    [updateActivePlan]
  );

  const addSession = useCallback(
    (custom?: Partial<SessionConfig>): SessionKey => {
      const newKey = generateSessionId();
      updateActivePlan((p) => {
        const meta = suggestNewSessionMeta(p.settings.sessions);
        const nextSession: SessionConfig = {
          title: custom?.title?.trim() || meta.title,
          subtitle: custom?.subtitle ?? '',
          short: custom?.short?.trim() || meta.short,
          enabled: custom?.enabled !== false,
          khatmahPages: custom?.khatmahPages ?? 0,
          time: normalizeSessionTime(custom?.time ?? meta.time),
          days: normalizeSessionDays(custom?.days),
          repeatWeekly: custom?.repeatWeekly === true,
          onceDate: custom?.onceDate ?? getTodayISO(),
          reminderEnabled: custom?.reminderEnabled !== false,
        };
        return {
          ...p,
          settings: {
            ...p.settings,
            sessions: {
              ...p.settings.sessions,
              [newKey]: nextSession,
            },
          },
        };
      }, 'إضافة موعد جديد');
      return newKey;
    },
    [updateActivePlan]
  );

  const removeSession = useCallback(
    (key: SessionKey) => {
      updateActivePlan((p) => {
        const allKeys = Object.keys(p.settings.sessions);
        if (allKeys.length <= 1) return p;
        const nextSessions = { ...p.settings.sessions };
        delete nextSessions[key];
        const anyEnabled = Object.values(nextSessions).some((s) => s.enabled);
        if (!anyEnabled) {
          const firstKey = Object.keys(nextSessions)[0];
          if (firstKey) nextSessions[firstKey] = { ...nextSessions[firstKey], enabled: true };
        }
        return {
          ...p,
          settings: { ...p.settings, sessions: nextSessions },
        };
      }, 'حذف موعد');
    },
    [updateActivePlan]
  );

  const updateSessionSplit = useCallback(
    (next: SessionSplitConfig) => {
      updateActivePlan((p) => ({
        ...p,
        settings: {
          ...p.settings,
          sessionSplit: mergeSessionSplit(next),
        },
      }));
    },
    [updateActivePlan]
  );

  const updateReminderSettings = useCallback(
    (patch: {
      reminderSoundEnabled?: boolean;
      browserNotificationsEnabled?: boolean;
    }) => {
      updateActivePlan((p) => ({
        ...p,
        settings: {
          ...p.settings,
          ...patch,
        },
      }));
    },
    [updateActivePlan]
  );

  const resetSessionsToDefault = useCallback(() => {
    updateActivePlan((p) => ({
      ...p,
      settings: {
        ...p.settings,
        sessions: {
          fajr: { ...DEFAULT_SETTINGS.sessions.fajr, days: [...ALL_DAYS] },
          dhuhr: { ...DEFAULT_SETTINGS.sessions.dhuhr, days: [...ALL_DAYS] },
          isha: { ...DEFAULT_SETTINGS.sessions.isha, days: [...ALL_DAYS] },
        },
      },
    }), 'إعادة ضبط المواعيد');
  }, [updateActivePlan]);

  const updateDayOverride = useCallback(
    (day: number, override: DayPlanOverride) => {
      updateActivePlan((p) => ({
        ...p,
        dayOverrides: { ...p.dayOverrides, [day]: override },
      }));
    },
    [updateActivePlan]
  );

  const resetDayOverride = useCallback(
    (day: number) => {
      updateActivePlan((p) => {
        const next = { ...p.dayOverrides };
        delete next[day];
        return { ...p, dayOverrides: next };
      });
    },
    [updateActivePlan]
  );

  const resetAllDayOverrides = useCallback(() => {
    updateActivePlan((p) => ({ ...p, dayOverrides: {} }), 'إعادة ضبط جدول الأيام');
  }, [updateActivePlan]);

  const toggleSession = useCallback(
    (day: number, session: SessionKey) => {
      const currentPlan =
        storeRef.current.plans.find((p) => p.id === storeRef.current.activePlanId) ??
        storeRef.current.plans[0];
      const sessionTitle = currentPlan?.settings.sessions[session]?.title ?? 'الموعد';
      const wasDone = Boolean(currentPlan?.days[day]?.completed[session]);
      const label = wasDone ? `إلغاء إتمام ${sessionTitle}` : `إتمام ${sessionTitle}`;

      updateActivePlan((p) => {
        const targets = p.settings.targets;
        const current =
          p.days[day] ??
          createEmptyDayProgress(day, targets, Object.keys(p.settings.sessions));
        const nextDone = !current.completed[session];
        const nextSteps: SessionSteps = {
          ...(current.steps[session] ?? createEmptySteps(session, day, targets)),
        };

        if (nextDone) {
          nextSteps.listen = Math.max(nextSteps.listen, targets.listen);
          nextSteps.tafsir = Math.max(nextSteps.tafsir, targets.tafsir);
          nextSteps.record = Math.max(nextSteps.record, targets.record);
          nextSteps.repeat = Math.max(nextSteps.repeat, targets.repeat);
          if (session === 'fajr' && day > 1) {
            nextSteps.yesterday = Math.max(nextSteps.yesterday ?? 0, targets.yesterday);
          }
          if (session === 'dhuhr') {
            nextSteps.far = Math.max(nextSteps.far ?? 0, targets.far);
          }
          if (session === 'isha') {
            nextSteps.nearLink = Math.max(nextSteps.nearLink ?? 0, targets.nearLink);
          }
        }

        return {
          ...p,
          days: {
            ...p.days,
            [day]: {
              ...current,
              completed: { ...current.completed, [session]: nextDone },
              steps: { ...current.steps, [session]: nextSteps },
            },
          },
        };
      }, label);
    },
    [updateActivePlan]
  );

  const updateStepCount = useCallback(
    (
      day: number,
      session: SessionKey,
      field: keyof SessionSteps,
      value: number,
      max: number
    ) => {
      const clamped = Math.max(0, Math.min(max, value));
      const fieldNames: Record<keyof SessionSteps, string> = {
        listen: 'الاستماع',
        tafsir: 'التفسير',
        record: 'التسجيل',
        repeat: 'التكرار',
        yesterday: 'الأمس القريب',
        far: 'المراجعة البعيدة',
        nearLink: 'الربط القريب',
      };
      updateActivePlan((p) => {
        const targets = p.settings.targets;
        const current =
          p.days[day] ??
          createEmptyDayProgress(day, targets, Object.keys(p.settings.sessions));
        const baseSteps = current.steps[session] ?? createEmptySteps(session, day, targets);
        if ((baseSteps[field] ?? 0) === clamped) return p;
        const nextSteps: SessionSteps = { ...baseSteps, [field]: clamped };

        const isNewDone =
          nextSteps.listen >= targets.listen &&
          nextSteps.tafsir >= targets.tafsir &&
          nextSteps.record >= targets.record &&
          nextSteps.repeat >= targets.repeat;
        const isExtraDone =
          session === 'fajr'
            ? day === 1 || (nextSteps.yesterday ?? 0) >= targets.yesterday
            : session === 'dhuhr'
              ? (nextSteps.far ?? 0) >= targets.far
              : session === 'isha'
                ? (nextSteps.nearLink ?? 0) >= targets.nearLink
                : true;

        return {
          ...p,
          days: {
            ...p.days,
            [day]: {
              ...current,
              completed: {
                ...current.completed,
                [session]: isNewDone && isExtraDone ? true : Boolean(current.completed[session]),
              },
              steps: { ...current.steps, [session]: nextSteps },
            },
          },
        };
      }, `تحديث عداد ${fieldNames[field]}`);
    },
    [updateActivePlan]
  );

  const resetSessionSteps = useCallback(
    (day: number, session: SessionKey) => {
      const currentPlan =
        storeRef.current.plans.find((p) => p.id === storeRef.current.activePlanId) ??
        storeRef.current.plans[0];
      const sessionTitle = currentPlan?.settings.sessions[session]?.title ?? 'الموعد';
      updateActivePlan((p) => {
        const current = p.days[day] ?? createEmptyDayProgress(day, p.settings.targets);
        return {
          ...p,
          days: {
            ...p.days,
            [day]: {
              ...current,
              completed: { ...current.completed, [session]: false },
              steps: {
                ...current.steps,
                [session]: createEmptySteps(session, day, p.settings.targets),
              },
            },
          },
        };
      }, `تصفير عدادات ${sessionTitle}`);
    },
    [updateActivePlan]
  );

  const updateDayNote = useCallback(
    (day: number, note: string) => {
      updateActivePlan((p) => {
        const current = p.days[day] ?? createEmptyDayProgress(day, p.settings.targets);
        return { ...p, days: { ...p.days, [day]: { ...current, note } } };
      });
    },
    [updateActivePlan]
  );

  const toggleMutashabih = useCallback(
    (id: string) => {
      updateActivePlan(
        (p) => ({
          ...p,
          mutashabihatMastered: {
            ...p.mutashabihatMastered,
            [id]: !p.mutashabihatMastered[id],
          },
        }),
        'تغيير حالة المتشابه'
      );
    },
    [updateActivePlan]
  );

  const addCustomMutashabih = useCallback(
    (item: Omit<MutashabihItem, 'id' | 'isCustom'>) => {
      const newItem: MutashabihItem = {
        ...item,
        id: `custom_${Date.now()}`,
        isCustom: true,
      };
      updateActivePlan(
        (p) => ({
          ...p,
          customMutashabihat: [newItem, ...p.customMutashabihat],
        }),
        'إضافة متشابه'
      );
    },
    [updateActivePlan]
  );

  const removeCustomMutashabih = useCallback(
    (id: string) => {
      updateActivePlan((p) => {
        const nextMastered = { ...p.mutashabihatMastered };
        delete nextMastered[id];
        return {
          ...p,
          customMutashabihat: p.customMutashabihat.filter((m) => m.id !== id),
          mutashabihatMastered: nextMastered,
        };
      }, 'حذف المتشابه');
    },
    [updateActivePlan]
  );

  const toggleKhatmahDay = useCallback(
    (day: number) => {
      updateActivePlan((p) => {
        const current = p.khatmahDays[day] ?? createEmptyKhatmahProgress();
        const nextDone = !current.done;
        return {
          ...p,
          khatmahDays: {
            ...p.khatmahDays,
            [day]: {
              ...current,
              done: nextDone,
              slots: nextDone
                ? { fajr: true, asr: true, isha: true }
                : { fajr: false, asr: false, isha: false },
            },
          },
        };
      });
    },
    [updateActivePlan]
  );

  const toggleKhatmahSlot = useCallback(
    (day: number, slot: 'fajr' | 'asr' | 'isha') => {
      updateActivePlan((p) => {
        const current = p.khatmahDays[day] ?? createEmptyKhatmahProgress();
        const nextSlots = { ...current.slots, [slot]: !current.slots[slot] };
        return {
          ...p,
          khatmahDays: {
            ...p.khatmahDays,
            [day]: {
              ...current,
              slots: nextSlots,
              done: nextSlots.fajr && nextSlots.asr && nextSlots.isha,
            },
          },
        };
      });
    },
    [updateActivePlan]
  );

  const updateKhatmahNote = useCallback(
    (day: number, note: string) => {
      updateActivePlan((p) => {
        const current = p.khatmahDays[day] ?? createEmptyKhatmahProgress();
        return { ...p, khatmahDays: { ...p.khatmahDays, [day]: { ...current, note } } };
      });
    },
    [updateActivePlan]
  );

  const addExamRecord = useCallback(
    (record: Omit<AppState['examHistory'][number], 'id' | 'timestamp'>) => {
      updateActivePlan((p) => ({
        ...p,
        examHistory: [
          {
            ...record,
            id: `exam_${Date.now()}`,
            timestamp: new Date().toISOString(),
          },
          ...p.examHistory.slice(0, 29),
        ],
      }));
    },
    [updateActivePlan]
  );

  const markExamResult = useCallback(
    (id: string, passed: boolean) => {
      updateActivePlan(
        (p) => ({
          ...p,
          examHistory: p.examHistory.map((item) =>
            item.id === id ? { ...item, passed } : item
          ),
        }),
        'تحديث نتيجة الاختبار'
      );
    },
    [updateActivePlan]
  );

  const clearExamHistory = useCallback(() => {
    updateActivePlan((p) => ({ ...p, examHistory: [] }), 'مسح سجل الاختبارات');
  }, [updateActivePlan]);

  const setStartDate = useCallback(
    (startDate: string) => {
      updateActivePlan((p) => ({ ...p, startDate }), 'تغيير تاريخ البداية');
    },
    [updateActivePlan]
  );

  const importState = useCallback(
    (rawJson: string): boolean => {
      const parsed = parseAnyStore(rawJson, readPreferredMode());
      if (!parsed) return false;
      commitStore(() => parsed, 'استيراد نسخة احتياطية');
      return true;
    },
    [commitStore]
  );

  const resetProgressOnly = useCallback(() => {
    updateActivePlan(
      (p) => ({
        ...p,
        days: createDefaultDays(
          p.settings.scope.mode === 'default'
            ? PLAN_DAYS.length
            : resolveScopeSummary(p.settings.scope).estimatedDays,
          p.settings.targets
        ),
        mutashabihatMastered: {},
        khatmahDays: createDefaultKhatmahDays(),
        examHistory: [],
      }),
      'تصفير التقدم'
    );
  }, [updateActivePlan]);

  const resetAll = useCallback(() => {
    commitStore(() => createInitialStore('local'), 'حذف جميع البيانات');
    setStorageBytes(0);
  }, [commitStore]);

  // Expose active plan shaped like AppState for compatibility
  const state: AppState = useMemo(
    () => ({
      startDate: activePlan.startDate,
      settings: {
        ...activePlan.settings,
        storageMode: store.storageMode,
      },
      dayOverrides: activePlan.dayOverrides,
      days: activePlan.days,
      mutashabihatMastered: activePlan.mutashabihatMastered,
      customMutashabihat: activePlan.customMutashabihat,
      khatmahDays: activePlan.khatmahDays,
      examHistory: activePlan.examHistory,
    }),
    [activePlan, store.storageMode]
  );

  const plansSummaries = useMemo(
    () => store.plans.map(computePlanSummaryQuick),
    [store.plans]
  );

  const scopeSummary = useMemo(
    () => resolveScopeSummary(activePlan.settings.scope),
    [activePlan.settings.scope]
  );

  const activeSessionKeys = useMemo(
    () => computeActiveSessionKeys(activePlan.settings),
    [activePlan.settings]
  );

  const effectivePlanDays: DayPlan[] = useMemo(() => {
    const splitOpts = {
      sessionKeys: activeSessionKeys,
      sessionSplit: activePlan.settings.sessionSplit,
    };
    const isDefaultThreeSessions =
      activePlan.settings.scope.mode === 'default' &&
      (!activePlan.settings.sessionSplit || activePlan.settings.sessionSplit.mode === 'balanced') &&
      activeSessionKeys.length === 3 &&
      activeSessionKeys[0] === 'fajr' &&
      activeSessionKeys[1] === 'dhuhr' &&
      activeSessionKeys[2] === 'isha';
    const baseList = isDefaultThreeSessions
      ? PLAN_DAYS
      : activePlan.settings.scope.mode === 'default'
        ? buildDefaultBalancedPlanDays(splitOpts)
        : buildCustomPlanDays(activePlan.settings.scope, splitOpts);
    return baseList.map((baseDay) => {
      const ov = activePlan.dayOverrides[baseDay.day];
      if (!ov) return baseDay;
      const mergedSessions: DayPlan['sessions'] = { ...baseDay.sessions };
      if (ov.sessions) {
        for (const [k, sOv] of Object.entries(ov.sessions)) {
          if (!sOv) continue;
          const baseSession = baseDay.sessions[k] ?? {
            newText: baseDay.pageRange
              ? `مراجعة وتثبيت صفحات اليوم (${baseDay.pageRange})`
              : '',
          };
          mergedSessions[k] = { ...baseSession, ...sOv };
        }
      }
      return {
        ...baseDay,
        pageRange: ov.pageRange ?? baseDay.pageRange,
        sessions: mergedSessions,
      };
    });
  }, [
    activePlan.settings.scope,
    activePlan.settings.sessionSplit,
    activeSessionKeys,
    activePlan.dayOverrides,
  ]);

  const allMutashabihat = useMemo(
    () => [...activePlan.customMutashabihat, ...MUTASHABIHAT_DATA],
    [activePlan.customMutashabihat]
  );

  const stats = useMemo(() => {
    let completedDays = 0;
    let completedSessions = 0;
    let firstIncompleteDay = 1;
    let foundIncomplete = false;
    const perDayTarget = activeSessionKeys.length;
    const totalSessions = effectivePlanDays.length * perDayTarget;

    for (const d of effectivePlanDays) {
      const p = activePlan.days[d.day];
      const count = activeSessionKeys.reduce(
        (acc, key) => acc + (p?.completed[key] ? 1 : 0),
        0
      );
      completedSessions += count;
      if (count === perDayTarget) {
        completedDays += 1;
      } else if (!foundIncomplete) {
        firstIncompleteDay = d.day;
        foundIncomplete = true;
      }
    }

    if (!foundIncomplete) firstIncompleteDay = effectivePlanDays.length;

    const masteredMutashabihat = allMutashabihat.filter((m) =>
      Boolean(activePlan.mutashabihatMastered[m.id])
    ).length;

    const completedKhatmahDays = KHATMAH_DAYS.filter((k) =>
      Boolean(activePlan.khatmahDays[k.day]?.done)
    ).length;

    const fp = activePlan.settings.sessions.fajr?.khatmahPages ?? 0;
    const ap = activePlan.settings.sessions.dhuhr?.khatmahPages ?? 0;
    const ip = activePlan.settings.sessions.isha?.khatmahPages ?? 0;
    const dailyKhatmahSum = fp + ap + ip || 46;

    const completedReadingPages = KHATMAH_DAYS.reduce((acc, k) => {
      if (k.kind !== 'reading') return acc;
      const p = activePlan.khatmahDays[k.day];
      if (!p) return acc;
      if (p.done) return acc + dailyKhatmahSum;
      return (
        acc +
        (p.slots.fajr ? fp : 0) +
        (p.slots.asr ? ap : 0) +
        (p.slots.isha ? ip : 0)
      );
    }, 0);

    const totalScopePages = scopeSummary.totalPages;
    const memorizedPages = Math.round(
      (completedSessions / Math.max(1, totalSessions)) * totalScopePages
    );
    const notesWithContent = effectivePlanDays
      .filter((d) => (activePlan.days[d.day]?.note ?? '').trim().length > 0)
      .map((d) => ({
        day: d.day,
        pageRange: d.pageRange,
        note: activePlan.days[d.day].note.trim(),
      }));

    return {
      completedDays,
      totalDays: effectivePlanDays.length,
      completedSessions,
      totalSessions,
      perDayTarget,
      memorizedPages,
      totalPages: totalScopePages,
      scopeLabel: scopeSummary.label,
      firstIncompleteDay,
      masteredMutashabihat,
      totalMutashabihat: allMutashabihat.length,
      completedKhatmahDays,
      totalKhatmahDays: KHATMAH_DAYS.length,
      completedReadingPages,
      dailyKhatmahSum,
      planPercent: totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0,
      notesWithContent,
    };
  }, [activePlan, effectivePlanDays, activeSessionKeys, allMutashabihat, scopeSummary]);

  return {
    store,
    activePlan,
    activePlanId: activePlan.id,
    plansSummaries,
    state,
    effectivePlanDays,
    scopeSummary,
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
    toggleKhatmahDay,
    toggleKhatmahSlot,
    updateKhatmahNote,
    addExamRecord,
    markExamResult,
    clearExamHistory,
    setStartDate,
    importState,
    resetProgressOnly,
    resetAll,
    canUndo: lastUndoAction !== null,
    lastUndoAction,
    undoLastAction,
    clearUndo,
  };
}
