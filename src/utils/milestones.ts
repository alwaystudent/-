import { ALL_JUZ, ALL_SURAHS } from '../data/quranIndex';
import { DayPlan, DayProgress, SessionKey } from '../types/plan';

export type StageBadgeId =
  | 'first_day'
  | 'streak_3'
  | 'streak_7'
  | 'streak_14'
  | 'streak_30'
  | 'plan_25'
  | 'plan_50'
  | 'plan_75'
  | 'plan_100';

export interface StageBadge {
  id: StageBadgeId;
  unlocked: boolean;
  current: number;
  target: number;
  percent: number;
  kind: 'day' | 'streak' | 'plan';
}

export interface QuranUnitMilestone {
  number: number;
  arabicName: string;
  startPage: number;
  endPage: number;
  inPlanPages: number;
  completedPages: number;
  percent: number;
  unlocked: boolean;
  coversFullUnit: boolean;
}

export interface MilestonesSummary {
  stageBadges: StageBadge[];
  unlockedStageCount: number;
  juzMilestones: QuranUnitMilestone[];
  unlockedJuzCount: number;
  surahMilestones: QuranUnitMilestone[];
  unlockedSurahCount: number;
  totalUnlocked: number;
  totalPossible: number;
}

/**
 * Computes exact Surah end pages on the 604-page Madinah Mushaf.
 * If the next surah starts on the same page, the current surah ends on that same page.
 */
const SURAH_RANGES = ALL_SURAHS.map((surah, idx) => {
  const next = ALL_SURAHS[idx + 1];
  const endPage = !next
    ? 604
    : next.startPage === surah.startPage
      ? surah.startPage
      : Math.max(surah.startPage, next.startPage - 1);
  return {
    number: surah.number,
    name: surah.name,
    startPage: surah.startPage,
    endPage,
  };
});

export function computeMilestones(params: {
  planDays: DayPlan[];
  activeSessionKeys: SessionKey[];
  daysProgress: Record<number, DayProgress>;
  completedDays: number;
  bestStreak: number;
  planPercent: number;
}): MilestonesSummary {
  const { planDays, activeSessionKeys, daysProgress, completedDays, bestStreak, planPercent } =
    params;

  // Build page-level completion map from actual plan days.
  // A page is counted as completed only when every plan day containing it is fully completed.
  const pageTotalDays = new Map<number, number>();
  const pageDoneDays = new Map<number, number>();

  for (const d of planDays) {
    const start = Math.max(1, Math.min(604, Math.floor(d.startPage)));
    const end = Math.max(start, Math.min(604, Math.floor(d.endPage)));
    const p = daysProgress[d.day];
    const isDayDone =
      activeSessionKeys.length > 0 &&
      activeSessionKeys.every((key) => Boolean(p?.completed[key]));

    for (let page = start; page <= end; page++) {
      pageTotalDays.set(page, (pageTotalDays.get(page) ?? 0) + 1);
      if (isDayDone) {
        pageDoneDays.set(page, (pageDoneDays.get(page) ?? 0) + 1);
      }
    }
  }

  const isPageInPlan = (page: number) => (pageTotalDays.get(page) ?? 0) > 0;
  const isPageDone = (page: number) => {
    const total = pageTotalDays.get(page) ?? 0;
    return total > 0 && (pageDoneDays.get(page) ?? 0) >= total;
  };

  // 1. Stage Badges (First day, Streaks, Plan % milestones)
  const stageDefs: {
    id: StageBadgeId;
    current: number;
    target: number;
    kind: 'day' | 'streak' | 'plan';
  }[] = [
    { id: 'first_day', current: completedDays, target: 1, kind: 'day' },
    { id: 'streak_3', current: bestStreak, target: 3, kind: 'streak' },
    { id: 'streak_7', current: bestStreak, target: 7, kind: 'streak' },
    { id: 'streak_14', current: bestStreak, target: 14, kind: 'streak' },
    { id: 'streak_30', current: bestStreak, target: 30, kind: 'streak' },
    { id: 'plan_25', current: planPercent, target: 25, kind: 'plan' },
    { id: 'plan_50', current: planPercent, target: 50, kind: 'plan' },
    { id: 'plan_75', current: planPercent, target: 75, kind: 'plan' },
    { id: 'plan_100', current: planPercent, target: 100, kind: 'plan' },
  ];

  const stageBadges: StageBadge[] = stageDefs.map((s) => ({
    ...s,
    unlocked: s.current >= s.target,
    percent: Math.min(100, Math.round((s.current / s.target) * 100)),
  }));

  // 2. Juz Milestones (only Juzs overlapping the active plan)
  const juzMilestones: QuranUnitMilestone[] = [];
  for (const juz of ALL_JUZ) {
    const totalUnitPages = juz.endPage - juz.startPage + 1;
    let inPlanPages = 0;
    let completedPages = 0;
    for (let page = juz.startPage; page <= juz.endPage; page++) {
      if (isPageInPlan(page)) {
        inPlanPages++;
        if (isPageDone(page)) completedPages++;
      }
    }
    if (inPlanPages === 0) continue;
    const percent = Math.round((completedPages / inPlanPages) * 100);
    juzMilestones.push({
      number: juz.number,
      arabicName: juz.name,
      startPage: juz.startPage,
      endPage: juz.endPage,
      inPlanPages,
      completedPages,
      percent,
      unlocked: completedPages >= inPlanPages,
      coversFullUnit: inPlanPages >= totalUnitPages,
    });
  }

  // 3. Surah Milestones (only Surahs overlapping the active plan)
  const surahMilestones: QuranUnitMilestone[] = [];
  for (const surah of SURAH_RANGES) {
    const totalUnitPages = surah.endPage - surah.startPage + 1;
    let inPlanPages = 0;
    let completedPages = 0;
    for (let page = surah.startPage; page <= surah.endPage; page++) {
      if (isPageInPlan(page)) {
        inPlanPages++;
        if (isPageDone(page)) completedPages++;
      }
    }
    if (inPlanPages === 0) continue;
    const percent = Math.round((completedPages / inPlanPages) * 100);
    surahMilestones.push({
      number: surah.number,
      arabicName: surah.name,
      startPage: surah.startPage,
      endPage: surah.endPage,
      inPlanPages,
      completedPages,
      percent,
      unlocked: completedPages >= inPlanPages,
      coversFullUnit: inPlanPages >= totalUnitPages,
    });
  }

  const unlockedStageCount = stageBadges.filter((b) => b.unlocked).length;
  const unlockedJuzCount = juzMilestones.filter((j) => j.unlocked).length;
  const unlockedSurahCount = surahMilestones.filter((s) => s.unlocked).length;

  return {
    stageBadges,
    unlockedStageCount,
    juzMilestones,
    unlockedJuzCount,
    surahMilestones,
    unlockedSurahCount,
    totalUnlocked: unlockedStageCount + unlockedJuzCount + unlockedSurahCount,
    totalPossible: stageBadges.length + juzMilestones.length + surahMilestones.length,
  };
}
