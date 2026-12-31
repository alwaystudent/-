import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CalendarCheck,
  Languages,
  Layers,
  Settings,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { APP_INFO } from '../config/appInfo';
import { useI18n, type TranslationKey } from '../i18n';
import { ActiveTab } from '../types/plan';
import { InstallAppButton } from './InstallAppButton';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ShareAppButton } from './ShareAppButton';
import { getLegalLabels, type LegalTab } from './LegalModal';
import { RatingFeedbackSection } from './RatingFeedbackSection';

interface AboutViewProps {
  totalPlans: number;
  storageMode: 'local' | 'session';
  onOpenSettings: () => void;
  onSelectTab?: (tab: ActiveTab) => void;
  onOpenLegal?: (tab: LegalTab) => void;
}

const FEATURES: {
  icon: React.ComponentType<{ className?: string }>;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  tab: ActiveTab;
}[] = [
  {
    icon: CalendarCheck,
    titleKey: 'about.feat1.title',
    descKey: 'about.feat1.desc',
    tab: 'today',
  },
  {
    icon: Layers,
    titleKey: 'about.feat2.title',
    descKey: 'about.feat2.desc',
    tab: 'mushaf',
  },
  {
    icon: BookOpenCheck,
    titleKey: 'about.feat3.title',
    descKey: 'about.feat3.desc',
    tab: 'mutashabihat',
  },
  {
    icon: Settings,
    titleKey: 'about.feat4.title',
    descKey: 'about.feat4.desc',
    tab: 'settings',
  },
  {
    icon: WifiOff,
    titleKey: 'about.feat5.title',
    descKey: 'about.feat5.desc',
    tab: 'stats',
  },
];

export function AboutView({
  totalPlans,
  storageMode,
  onOpenSettings,
  onSelectTab,
  onOpenLegal,
}: AboutViewProps) {
  const { t, lang, isRTL } = useI18n();
  const legalLabels = getLegalLabels(lang);
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  const details = [
    { label: t('about.detail.name'), value: t('app.fullName') },
    { label: t('about.detail.version'), value: APP_INFO.version, mono: true },
    { label: t('about.detail.type'), value: t('app.typeLabel') },
    { label: t('about.detail.offline'), value: t('app.offlineLabel') },
    { label: t('about.detail.lang'), value: t('app.languageLabel') },
    { label: t('about.detail.plans'), value: `${totalPlans}`, mono: true },
    {
      label: t('about.detail.storage'),
      value:
        storageMode === 'session'
          ? t('about.storage.session')
          : t('about.storage.local'),
    },
  ];

  return (
    <div className="space-y-7">
      {/* Hero Card */}
      <section className="bg-gradient-to-l from-[#5b6b54] via-[#66765e] to-[#44503e] app-frame-hero rounded-2xl p-6 sm:p-8 text-[#faf8f1]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <img
            src="/logo.png"
            alt={t('app.name')}
            className="w-20 h-20 rounded-2xl border-2 border-[#dccaa5]/60 shadow-md shrink-0"
          />
          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#faf8f1]">
                {t('app.fullName')}
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#a88c62] text-[#2b2e26] text-xs font-bold tabular-nums">
                {t('app.version', { version: APP_INFO.version })}
              </span>
            </div>
            <p className="text-base text-[#e0ddd1] leading-relaxed max-w-2xl">
              {t('about.heroDesc')}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <InstallAppButton
                variant="header"
                showLabelAlways
                className="px-4 text-sm sm:text-base"
              />
              <ShareAppButton variant="hero" />
            </div>
          </div>
        </div>
      </section>

      {/* Inline Language Picker Card */}
      <section className="bg-[#fffdf8] app-frame-gold rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#2c3828]">
          <Languages className="w-5 h-5 text-[#7a6544] shrink-0" />
          <h2 className="text-base font-bold">{t('lang.choose')}</h2>
        </div>
        <LanguageSwitcher variant="inline" />
      </section>

      {/* Key Features */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#30332b]">{t('about.featuresHeading')}</h2>
          <span className="h-[1px] flex-1 bg-[#d2cdbd]" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <button
                key={feat.titleKey}
                type="button"
                onClick={() => (onSelectTab ? onSelectTab(feat.tab) : onOpenSettings())}
                className="bg-[#fffdf8] app-frame app-frame-interactive rounded-xl p-4 space-y-2 text-start flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54]"
              >
                <div className="space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-[#e8eee3] text-[#5b6b54] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold text-[#30332b]">{t(feat.titleKey)}</h3>
                  <p className="text-sm text-[#5a5a4e] leading-relaxed">{t(feat.descKey)}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#5b6b54] pt-1">
                  <span>{t('about.openSection')}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Privacy & Storage + Version Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 bg-[#fffdf8] app-frame rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e5e2d6]">
            <h2 className="text-base font-bold text-[#30332b]">{t('about.detailsHeading')}</h2>
          </div>
          <dl className="divide-y divide-[#e5e2d6] text-sm">
            {details.map((item) => (
              <div
                key={item.label}
                className="px-5 py-3 flex items-center justify-between gap-4"
              >
                <dt className="text-[#5a5a4e]">{item.label}</dt>
                <dd
                  className={`font-semibold text-[#30332b] text-end ${
                    item.mono ? 'tabular-nums' : ''
                  }`}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lg:col-span-5 bg-[#f1ede1] app-frame-gold rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#5f4e35]">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <h2 className="text-base font-bold">{t('about.privacyTitle')}</h2>
          </div>
          <p className="text-sm text-[#505246] leading-relaxed">{t('about.privacy1')}</p>
          <p className="text-sm text-[#505246] leading-relaxed">{t('about.privacy2')}</p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {onOpenLegal && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="h-9 px-3.5 rounded-lg bg-[#fffdf8] border border-[#c8bea5] text-[#3c4a36] text-xs sm:text-sm font-bold hover:bg-[#faf5e8] transition-colors cursor-pointer"
                >
                  {legalLabels.privacyLabel}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="h-9 px-3.5 rounded-lg bg-[#fffdf8] border border-[#c8bea5] text-[#3c4a36] text-xs sm:text-sm font-bold hover:bg-[#faf5e8] transition-colors cursor-pointer"
                >
                  {legalLabels.termsLabel}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onOpenSettings}
              className="h-9 px-4 rounded-lg bg-[#5b6b54] text-white text-xs sm:text-sm font-bold hover:bg-[#4a5844] transition-colors cursor-pointer"
            >
              {t('about.goSettings')}
            </button>
          </div>
        </section>
      </div>

      {/* Zero-Database App Rating & Feedback */}
      <RatingFeedbackSection />
    </div>
  );
}
