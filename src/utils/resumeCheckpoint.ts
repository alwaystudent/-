import type { HomeStep } from '../components/homeFlowLabels';
import type { PortionToolMode } from '../components/PortionToolsModal';
import type { LanguageCode } from '../i18n';
import type { ActiveTab, SessionKey } from '../types/plan';

export interface ResumeCheckpoint {
  planId: string;
  tab: ActiveTab;
  homeStep: HomeStep;
  day: number;
  sessionKey: SessionKey | null;
  toolMode: PortionToolMode | null;
  savedAt: number;
}

const CHECKPOINT_STORAGE_KEY = 'quran_app_resume_checkpoint_v1';
const LAST_STAGE_STORAGE_KEY = 'quran_app_last_stage_v1';

const VALID_TABS: ActiveTab[] = [
  'today',
  'mushaf',
  'test',
  'stats',
  'schedule',
  'mutashabihat',
  'settings',
  'about',
];

const VALID_HOME_STEPS: HomeStep[] = ['plans', 'overview', 'sessions', 'session', 'notes'];
const VALID_TOOL_MODES: PortionToolMode[] = ['listen', 'tafsir', 'record'];

function parseCheckpoint(raw: string | null): ResumeCheckpoint | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw) as Partial<ResumeCheckpoint>;
    if (!obj || typeof obj !== 'object') return null;
    if (typeof obj.planId !== 'string' || !obj.planId) return null;
    if (!obj.tab || !VALID_TABS.includes(obj.tab)) return null;
    if (!obj.homeStep || !VALID_HOME_STEPS.includes(obj.homeStep)) return null;
    const day =
      typeof obj.day === 'number' && Number.isFinite(obj.day) && obj.day >= 1
        ? Math.floor(obj.day)
        : 1;
    const sessionKey =
      typeof obj.sessionKey === 'string' && obj.sessionKey.trim()
        ? (obj.sessionKey as SessionKey)
        : null;
    const toolMode =
      obj.toolMode && VALID_TOOL_MODES.includes(obj.toolMode) ? obj.toolMode : null;
    const savedAt =
      typeof obj.savedAt === 'number' && Number.isFinite(obj.savedAt) ? obj.savedAt : Date.now();
    return {
      planId: obj.planId,
      tab: obj.tab,
      homeStep: obj.homeStep,
      day,
      sessionKey,
      toolMode,
      savedAt,
    };
  } catch {
    return null;
  }
}

export function loadResumeCheckpoint(): ResumeCheckpoint | null {
  try {
    return parseCheckpoint(window.localStorage.getItem(CHECKPOINT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveResumeCheckpoint(cp: ResumeCheckpoint): void {
  try {
    window.localStorage.setItem(CHECKPOINT_STORAGE_KEY, JSON.stringify(cp));
  } catch {
    // ignore quota / private mode errors
  }
}

export function loadLastActiveStage(): ResumeCheckpoint | null {
  try {
    return parseCheckpoint(window.localStorage.getItem(LAST_STAGE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveLastActiveStage(cp: ResumeCheckpoint): void {
  try {
    window.localStorage.setItem(LAST_STAGE_STORAGE_KEY, JSON.stringify(cp));
  } catch {
    // ignore quota / private mode errors
  }
}

export function clearLastActiveStage(): void {
  try {
    window.localStorage.removeItem(LAST_STAGE_STORAGE_KEY);
  } catch {
    // ignore errors
  }
}

export interface ResumeCopy {
  pausedAtLabel: string;
  resumeBtn: string;
  dismissAria: string;
  dayWord: (day: number) => string;
  toolNames: Record<PortionToolMode, string>;
  stepNames: Record<HomeStep, string>;
}

export const RESUME_COPY: Record<LanguageCode, ResumeCopy> = {
  ar: {
    pausedAtLabel: 'توقفت عند',
    resumeBtn: 'استئناف',
    dismissAria: 'إخفاء شريط الاستئناف',
    dayWord: (d) => `اليوم ${d}`,
    toolNames: {
      listen: 'الاستماع',
      tafsir: 'التفسير',
      record: 'التسجيل',
    },
    stepNames: {
      plans: 'الخطط',
      overview: 'ملخص اليوم',
      sessions: 'الجلسات',
      session: 'جلسة الحفظ',
      notes: 'الملاحظات',
    },
  },
  en: {
    pausedAtLabel: 'Paused at',
    resumeBtn: 'Resume',
    dismissAria: 'Dismiss resume bar',
    dayWord: (d) => `Day ${d}`,
    toolNames: {
      listen: 'Listening',
      tafsir: 'Tafsir',
      record: 'Recording',
    },
    stepNames: {
      plans: 'Plans',
      overview: 'Day overview',
      sessions: 'Sessions',
      session: 'Memorization session',
      notes: 'Notes',
    },
  },
  fr: {
    pausedAtLabel: 'En pause à',
    resumeBtn: 'Reprendre',
    dismissAria: 'Masquer la barre de reprise',
    dayWord: (d) => `Jour ${d}`,
    toolNames: {
      listen: 'Écoute',
      tafsir: 'Tafsir',
      record: 'Enregistrement',
    },
    stepNames: {
      plans: 'Plans',
      overview: 'Aperçu du jour',
      sessions: 'Séances',
      session: 'Séance de mémorisation',
      notes: 'Notes',
    },
  },
  ur: {
    pausedAtLabel: 'آپ یہاں رکے تھے',
    resumeBtn: 'جاری رکھیں',
    dismissAria: 'بحالی کی پٹی چھپائیں',
    dayWord: (d) => `دن ${d}`,
    toolNames: {
      listen: 'سماعت',
      tafsir: 'تفسیر',
      record: 'ریکارڈنگ',
    },
    stepNames: {
      plans: 'منصوبے',
      overview: 'آج کا خلاصہ',
      sessions: 'نشستیں',
      session: 'حفظ کی نشست',
      notes: 'نوٹس',
    },
  },
  ml: {
    pausedAtLabel: 'നിർത്തിയ സ്ഥലം',
    resumeBtn: 'തുടരുക',
    dismissAria: 'പുനരാരംഭ ബാർ മറയ്ക്കുക',
    dayWord: (d) => `ദിവസം ${d}`,
    toolNames: {
      listen: 'കേൾക്കൽ',
      tafsir: 'തഫ്സീർ',
      record: 'റെക്കോർഡിംഗ്',
    },
    stepNames: {
      plans: 'പദ്ധതികൾ',
      overview: 'ഇന്നത്തെ സംഗ്രഹം',
      sessions: 'സെഷനുകൾ',
      session: 'മനഃപാഠ സെഷൻ',
      notes: 'കുറിപ്പുകൾ',
    },
  },
};
