import type { PlanScopeConfig, SessionSplitConfig } from '../data/quranIndex';
import type { RiwayahId } from '../data/riwayat';

export type SessionKey = string;
export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // Matches Date.getDay(): 0=Sun ... 6=Sat

export interface SessionDetail {
  newText: string;
  yesterdayText?: string; // fajr only
  farText?: string; // dhuhr only
  farPages?: string; // dhuhr only
  nearLinkText?: string; // isha only
  isFinalPlan?: boolean;
}

export interface DayPlan {
  day: number;
  pageRange: string;
  startPage: number;
  endPage: number;
  surahTags: string[];
  sessions: Record<SessionKey, SessionDetail>;
}

export interface VerseSegment {
  text: string;
  highlight?: boolean;
}

export interface MutashabihVerse {
  reference: string;
  segments: VerseSegment[];
}

export interface MutashabihItem {
  id: string;
  title: string;
  scope: string;
  surahs: string[];
  verses: MutashabihVerse[];
  mnemonic: string;
  isCustom?: boolean;
}

export interface KhatmahDay {
  day: number;
  groupLabel: string;
  pageRange: string;
  pagesCount?: number;
  description: string;
  actionLabel: string;
  kind: 'reading' | 'review' | 'exam';
}

export interface SessionSteps {
  listen: number; // max 1
  tafsir: number; // max 1
  record: number; // max 3
  repeat: number; // max 20
  yesterday?: number; // max 5 (fajr)
  far?: number; // max 1 (dhuhr)
  nearLink?: number; // max 1 (isha)
}

export interface DayProgress {
  completed: Record<SessionKey, boolean>;
  steps: Record<SessionKey, SessionSteps>;
  note: string;
}

export interface KhatmahDayProgress {
  done: boolean;
  slots: {
    fajr: boolean;
    asr: boolean;
    isha: boolean;
  };
  note?: string;
}

export interface SurahInfo {
  number: number;
  name: string;
  ayahs: number;
  startPage: number;
}

export type StorageMode = 'local' | 'session';

export interface RepetitionTargets {
  yesterday: number; // default 5
  listen: number; // default 1
  tafsir: number; // default 1
  record: number; // default 3
  repeat: number; // default 20
  far: number; // default 1
  nearLink: number; // default 1
}

export interface SessionConfig {
  title: string;
  subtitle: string;
  short: string;
  enabled: boolean;
  khatmahPages: number;
  time?: string; // "HH:mm" local 24h time
  days?: WeekdayIndex[]; // active weekdays (0=Sun .. 6=Sat)
  repeatWeekly?: boolean; // true = repeat every week, false = single date reminder
  onceDate?: string; // "YYYY-MM-DD" when repeatWeekly is false
  reminderEnabled?: boolean; // trigger reminder banner/chime at scheduled time
}

export interface PlanSettings {
  ownerName: string;
  customPlanTitle: string;
  riwayah?: RiwayahId;
  scope: PlanScopeConfig;
  targets: RepetitionTargets;
  sessions: Record<SessionKey, SessionConfig>;
  sessionSplit?: SessionSplitConfig;
  storageMode: StorageMode;
  reminderSoundEnabled?: boolean;
  browserNotificationsEnabled?: boolean;
}

export interface DayPlanOverride {
  pageRange?: string;
  sessions?: Partial<
    Record<
      SessionKey,
      {
        newText?: string;
        yesterdayText?: string;
        farText?: string;
        farPages?: string;
        nearLinkText?: string;
      }
    >
  >;
}

export interface AppState {
  startDate: string; // YYYY-MM-DD or ''
  settings: PlanSettings;
  dayOverrides: Record<number, DayPlanOverride>;
  days: Record<number, DayProgress>;
  mutashabihatMastered: Record<string, boolean>;
  customMutashabihat: MutashabihItem[];
  khatmahDays: Record<number, KhatmahDayProgress>;
  examHistory: {
    id: string;
    surahName: string;
    ayahFrom: number;
    ayahTo: number;
    startPage: number;
    passed: boolean | null;
    timestamp: string;
  }[];
}

export interface SavedPlan {
  id: string;
  createdAt: string;
  startDate: string; // YYYY-MM-DD or ''
  settings: PlanSettings;
  dayOverrides: Record<number, DayPlanOverride>;
  days: Record<number, DayProgress>;
  mutashabihatMastered: Record<string, boolean>;
  customMutashabihat: MutashabihItem[];
  khatmahDays: Record<number, KhatmahDayProgress>;
  examHistory: AppState['examHistory'];
}

export interface PlansStore {
  version: 2;
  storageMode: StorageMode;
  activePlanId: string;
  plans: SavedPlan[];
}

export type ActiveTab =
  | 'today'
  | 'mushaf'
  | 'test'
  | 'stats'
  | 'schedule'
  | 'mutashabihat'
  | 'settings'
  | 'about';
