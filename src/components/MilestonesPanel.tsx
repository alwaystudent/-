import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { DayPlan, DayProgress, SessionKey } from '../types/plan';
import { translateSurahName, useI18n, type LanguageCode } from '../i18n';
import { computeMilestones, StageBadgeId } from '../utils/milestones';

interface MilestonesPanelProps {
  planDays: DayPlan[];
  activeSessionKeys: SessionKey[];
  daysProgress: Record<number, DayProgress>;
  completedDays: number;
  bestStreak: number;
  planPercent: number;
}

type MilestoneCopy = {
  title: string;
  subtitle: string;
  tabStages: string;
  tabJuz: string;
  tabSurahs: string;
  juzWord: (n: number) => string;
  partialLabel: string;
  unlockedBadge: string;
  pagesCount: (done: number, total: number) => string;
  showAll: (n: number) => string;
  showLess: string;
  emptyUnit: string;
  stages: Record<StageBadgeId, string>;
};

const MILESTONE_COPY: Record<LanguageCode, MilestoneCopy> = {
  ar: {
    title: 'الشارات والمراحل',
    subtitle: 'تُفتح تلقائياً عند إتمام الأجزاء والسور ومراحل الخطة',
    tabStages: 'المراحل',
    tabJuz: 'الأجزاء',
    tabSurahs: 'السور',
    juzWord: (n) => `الجزء ${n}`,
    partialLabel: 'ضمن الخطة',
    unlockedBadge: 'مكتمل',
    pagesCount: (done, total) => `${done}/${total} ص`,
    showAll: (n) => `عرض الكل (${n})`,
    showLess: 'إخفاء البقية',
    emptyUnit: 'لا توجد عناصر ضمن نطاق هذه الخطة.',
    stages: {
      first_day: 'أول يوم مكتمل',
      streak_3: 'ثبات ٣ أيام',
      streak_7: 'ثبات أسبوع كامل',
      streak_14: 'ثبات أسبوعين',
      streak_30: 'ثبات ٣٠ يوماً',
      plan_25: 'ربع الخطة (٢٥٪)',
      plan_50: 'نصف الخطة (٥٠٪)',
      plan_75: 'ثلاثة أرباع (٧٥٪)',
      plan_100: 'إتمام الخطة كاملة',
    },
  },
  en: {
    title: 'Badges & Milestones',
    subtitle: 'Unlocked automatically as you complete Juzs, Surahs, and plan stages',
    tabStages: 'Stages',
    tabJuz: 'Juz',
    tabSurahs: 'Surahs',
    juzWord: (n) => `Juz ${n}`,
    partialLabel: 'In plan',
    unlockedBadge: 'Done',
    pagesCount: (done, total) => `${done}/${total} p.`,
    showAll: (n) => `Show all (${n})`,
    showLess: 'Show less',
    emptyUnit: 'No items within this plan scope.',
    stages: {
      first_day: 'First Day Done',
      streak_3: '3-Day Streak',
      streak_7: '7-Day Streak',
      streak_14: '14-Day Streak',
      streak_30: '30-Day Streak',
      plan_25: '25% Complete',
      plan_50: '50% Complete',
      plan_75: '75% Complete',
      plan_100: 'Plan Completed',
    },
  },
  fr: {
    title: 'Badges et étapes',
    subtitle: 'Débloqués automatiquement en terminant les Juz, sourates et étapes du plan',
    tabStages: 'Étapes',
    tabJuz: 'Juz',
    tabSurahs: 'Sourates',
    juzWord: (n) => `Juz ${n}`,
    partialLabel: 'Dans le plan',
    unlockedBadge: 'Terminé',
    pagesCount: (done, total) => `${done}/${total} p.`,
    showAll: (n) => `Voir tout (${n})`,
    showLess: 'Réduire',
    emptyUnit: 'Aucun élément dans ce plan.',
    stages: {
      first_day: 'Premier jour terminé',
      streak_3: 'Série de 3 jours',
      streak_7: 'Série de 7 jours',
      streak_14: 'Série de 14 jours',
      streak_30: 'Série de 30 jours',
      plan_25: '25 % accompli',
      plan_50: '50 % accompli',
      plan_75: '75 % accompli',
      plan_100: 'Plan terminé',
    },
  },
  ur: {
    title: 'اعزازات اور مراحل',
    subtitle: 'اجزاء، سورتوں اور منصوبے کے مراحل مکمل ہونے پر خودکار طور پر کھلتے ہیں',
    tabStages: 'مراحل',
    tabJuz: 'اجزاء',
    tabSurahs: 'سورتیں',
    juzWord: (n) => `پارہ ${n}`,
    partialLabel: 'منصوبے میں',
    unlockedBadge: 'مکمل',
    pagesCount: (done, total) => `${done}/${total} ص`,
    showAll: (n) => `سب دیکھیں (${n})`,
    showLess: 'کم دکھائیں',
    emptyUnit: 'اس منصوبے میں کوئی عنصر نہیں ہے۔',
    stages: {
      first_day: 'پہلا دن مکمل',
      streak_3: '۳ دن کا تسلسل',
      streak_7: '۷ دن کا تسلسل',
      streak_14: '۱۴ دن کا تسلسل',
      streak_30: '۳۰ دن کا تسلسل',
      plan_25: 'چوتھائی منصوبہ (۲۵٪)',
      plan_50: 'نصف منصوبہ (۵۰٪)',
      plan_75: 'تین چوتھائی (۷۵٪)',
      plan_100: 'مکمل منصوبہ',
    },
  },
  ml: {
    title: 'ബാഡ്ജുകളും ഘട്ടങ്ങളും',
    subtitle: 'ജുസ്ഉകൾ, സൂറത്തുകൾ, പദ്ധതി ഘട്ടങ്ങൾ എന്നിവ പൂർത്തിയാക്കുമ്പോൾ തുറക്കപ്പെടും',
    tabStages: 'ഘട്ടങ്ങൾ',
    tabJuz: 'ജുസ്അ്',
    tabSurahs: 'സൂറത്തുകൾ',
    juzWord: (n) => `ജുസ്അ് ${n}`,
    partialLabel: 'പദ്ധതിയിൽ',
    unlockedBadge: 'പൂർത്തിയായി',
    pagesCount: (done, total) => `${done}/${total} പേ`,
    showAll: (n) => `എല്ലാം കാണുക (${n})`,
    showLess: 'കുറച്ച് കാണുക',
    emptyUnit: 'ഈ പദ്ധതിയിൽ ഇനങ്ങൾ ഒന്നുമില്ല.',
    stages: {
      first_day: 'ആദ്യ ദിവസം പൂർത്തി',
      streak_3: '3 ദിവസത്തെ തുടർച്ച',
      streak_7: '7 ദിവസത്തെ തുടർച്ച',
      streak_14: '14 ദിവസത്തെ തുടർച്ച',
      streak_30: '30 ദിവസത്തെ തുടർച്ച',
      plan_25: '25% പൂർത്തിയായി',
      plan_50: '50% പൂർത്തിയായി',
      plan_75: '75% പൂർത്തിയായി',
      plan_100: 'പദ്ധതി പൂർത്തിയായി',
    },
  },
};

type PanelTab = 'stages' | 'juz' | 'surahs';

const INITIAL_SURAH_LIMIT = 12;
const INITIAL_JUZ_LIMIT = 12;

export function MilestonesPanel({
  planDays,
  activeSessionKeys,
  daysProgress,
  completedDays,
  bestStreak,
  planPercent,
}: MilestonesPanelProps) {
  const { lang, isRTL } = useI18n();
  const copy = MILESTONE_COPY[lang];
  const [activeTab, setActiveTab] = useState<PanelTab>('stages');
  const [showAllSurahs, setShowAllSurahs] = useState(false);
  const [showAllJuz, setShowAllJuz] = useState(false);

  const summary = useMemo(
    () =>
      computeMilestones({
        planDays,
        activeSessionKeys,
        daysProgress,
        completedDays,
        bestStreak,
        planPercent,
      }),
    [planDays, activeSessionKeys, daysProgress, completedDays, bestStreak, planPercent]
  );

  // Order completed units first, then highest progress, then Quran order
  const orderedJuz = useMemo(() => {
    return [...summary.juzMilestones].sort((a, b) => {
      if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
      if (a.percent !== b.percent) return b.percent - a.percent;
      return a.number - b.number;
    });
  }, [summary.juzMilestones]);

  const orderedSurahs = useMemo(() => {
    return [...summary.surahMilestones].sort((a, b) => {
      if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
      if (a.percent !== b.percent) return b.percent - a.percent;
      return a.number - b.number;
    });
  }, [summary.surahMilestones]);

  const visibleJuz = showAllJuz ? orderedJuz : orderedJuz.slice(0, INITIAL_JUZ_LIMIT);
  const visibleSurahs = showAllSurahs
    ? orderedSurahs
    : orderedSurahs.slice(0, INITIAL_SURAH_LIMIT);

  return (
    <section className="bg-[#fffdf8] app-frame-gold rounded-xl p-5 space-y-4 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e5e2d6]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#f3ead9] border border-[#dec8a0] inline-flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4 text-[#7a6139]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#30332b]">{copy.title}</h2>
            <p className="text-[11px] text-[#5c5b4f] truncate">{copy.subtitle}</p>
          </div>
        </div>
        <span className="text-xs font-bold text-[#5b6b54] bg-[#eef2ea] border border-[#c8d4bf] px-2.5 py-1 rounded-lg tabular-nums shrink-0">
          {summary.totalUnlocked} / {summary.totalPossible}
        </span>
      </div>

      {/* Category Switcher */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#e9e6dc] border border-[#d7d2c4]">
        {(
          [
            {
              id: 'stages' as PanelTab,
              label: copy.tabStages,
              count: `${summary.unlockedStageCount}/${summary.stageBadges.length}`,
              icon: Award,
            },
            {
              id: 'juz' as PanelTab,
              label: copy.tabJuz,
              count: `${summary.unlockedJuzCount}/${summary.juzMilestones.length}`,
              icon: Compass,
            },
            {
              id: 'surahs' as PanelTab,
              label: copy.tabSurahs,
              count: `${summary.unlockedSurahCount}/${summary.surahMilestones.length}`,
              icon: BookOpen,
            },
          ]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`h-9 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#fffdf8] text-[#44543e] font-bold shadow-xs'
                  : 'text-[#5c5a4e] hover:text-[#30332b]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
              <span className="text-[10px] opacity-80 tabular-nums hidden sm:inline">
                ({tab.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Stages Tab */}
      {activeTab === 'stages' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {summary.stageBadges.map((badge) => {
            const Icon =
              badge.kind === 'streak'
                ? Flame
                : badge.kind === 'plan'
                  ? Trophy
                  : Sparkles;
            return (
              <div
                key={badge.id}
                className={`rounded-xl p-3 border transition-colors flex flex-col gap-2 ${
                  badge.unlocked
                    ? 'bg-gradient-to-br from-[#f8f3e6] to-[#eef2e9] border-[#cbb286]'
                    : 'bg-[#f6f4ee] border-[#e2dfd3]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 ${
                      badge.unlocked
                        ? 'bg-[#5b6b54] text-[#f0dfb8]'
                        : 'bg-[#e6e3d8] text-[#8a8677]'
                    }`}
                  >
                    {badge.unlocked ? (
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-bold truncate ${
                        badge.unlocked ? 'text-[#2f3b2b]' : 'text-[#5b594f]'
                      }`}
                    >
                      {copy.stages[badge.id]}
                    </p>
                    <p className="text-[10px] text-[#6a685b] tabular-nums">
                      {badge.unlocked
                        ? copy.unlockedBadge
                        : `${Math.min(badge.current, badge.target)} / ${badge.target}${
                            badge.kind === 'plan' ? '%' : ''
                          }`}
                    </p>
                  </div>
                  {badge.unlocked && (
                    <Check className="w-4 h-4 text-[#5b6b54] shrink-0" aria-hidden="true" />
                  )}
                </div>
                {!badge.unlocked && (
                  <div className="h-1.5 w-full bg-[#e4e1d5] rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-[#a88c62] rounded-full ${isRTL ? 'origin-right' : 'origin-left'}`}
                      style={{ width: `${Math.max(0, badge.percent)}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Juz Tab */}
      {activeTab === 'juz' && (
        <div className="space-y-3">
          {orderedJuz.length === 0 ? (
            <p className="text-xs text-[#6a685b] text-center py-4">{copy.emptyUnit}</p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {visibleJuz.map((j) => (
                  <div
                    key={j.number}
                    className={`rounded-xl p-2.5 border space-y-1.5 ${
                      j.unlocked
                        ? 'bg-[#eef2e9] border-[#b7c8ad]'
                        : 'bg-[#f8f6f0] border-[#e2dfd3]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`text-xs font-bold truncate ${
                          j.unlocked ? 'text-[#2f3b2b]' : 'text-[#4c4d43]'
                        }`}
                      >
                        {copy.juzWord(j.number)}
                      </span>
                      {j.unlocked ? (
                        <span className="w-5 h-5 rounded-md bg-[#5b6b54] text-[#f0dfb8] inline-flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-[#7a6544] tabular-nums shrink-0">
                          {j.percent}%
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 w-full bg-[#e4e1d5] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          j.unlocked ? 'bg-[#5b6b54]' : 'bg-[#a88c62]'
                        } ${isRTL ? 'origin-right' : 'origin-left'}`}
                        style={{ width: `${Math.max(0, j.percent)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 text-[10px] text-[#6a685b] tabular-nums">
                      <span>{copy.pagesCount(j.completedPages, j.inPlanPages)}</span>
                      {!j.coversFullUnit && (
                        <span className="truncate">{copy.partialLabel}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {orderedJuz.length > INITIAL_JUZ_LIMIT && (
                <button
                  type="button"
                  onClick={() => setShowAllJuz((v) => !v)}
                  className="w-full h-8 rounded-lg bg-[#ece8de] hover:bg-[#e1ddd1] text-[#4a5844] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  {showAllJuz ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.showLess}</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.showAll(orderedJuz.length)}</span>
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* Surahs Tab */}
      {activeTab === 'surahs' && (
        <div className="space-y-3">
          {orderedSurahs.length === 0 ? (
            <p className="text-xs text-[#6a685b] text-center py-4">{copy.emptyUnit}</p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {visibleSurahs.map((s) => (
                  <div
                    key={s.number}
                    className={`rounded-xl p-2.5 border space-y-1.5 ${
                      s.unlocked
                        ? 'bg-[#eef2e9] border-[#b7c8ad]'
                        : 'bg-[#f8f6f0] border-[#e2dfd3]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`text-xs font-bold truncate ${
                          s.unlocked ? 'text-[#2f3b2b]' : 'text-[#4c4d43]'
                        }`}
                      >
                        {translateSurahName(lang, s.number)}
                      </span>
                      {s.unlocked ? (
                        <span className="w-5 h-5 rounded-md bg-[#5b6b54] text-[#f0dfb8] inline-flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-[#7a6544] tabular-nums shrink-0">
                          {s.percent}%
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 w-full bg-[#e4e1d5] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          s.unlocked ? 'bg-[#5b6b54]' : 'bg-[#a88c62]'
                        } ${isRTL ? 'origin-right' : 'origin-left'}`}
                        style={{ width: `${Math.max(0, s.percent)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 text-[10px] text-[#6a685b] tabular-nums">
                      <span>{copy.pagesCount(s.completedPages, s.inPlanPages)}</span>
                      {!s.coversFullUnit && (
                        <span className="truncate">{copy.partialLabel}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {orderedSurahs.length > INITIAL_SURAH_LIMIT && (
                <button
                  type="button"
                  onClick={() => setShowAllSurahs((v) => !v)}
                  className="w-full h-8 rounded-lg bg-[#ece8de] hover:bg-[#e1ddd1] text-[#4a5844] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  {showAllSurahs ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.showLess}</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.showAll(orderedSurahs.length)}</span>
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
