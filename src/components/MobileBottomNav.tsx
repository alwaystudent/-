import React from 'react';
import {
  BarChart3,
  CalendarCheck,
  Headphones,
  HelpCircle,
  MessageSquare,
  Settings,
  Star,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { ActiveTab } from '../types/plan';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenFeedback: () => void;
  onOpenGuide?: () => void;
  feedbackOpen?: boolean;
  guideOpen?: boolean;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenFeedback,
  onOpenGuide,
  feedbackOpen = false,
  guideOpen = false,
}: MobileBottomNavProps) {
  const { t, lang } = useI18n();
  const guideLabel =
    lang === 'ar'
      ? 'الدليل'
      : lang === 'fr'
        ? 'Guide'
        : lang === 'ur'
          ? 'رہنما'
          : lang === 'ml'
            ? 'ഗൈഡ്'
            : 'Guide';

  const leadingItems: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'today', label: t('nav.today'), icon: CalendarCheck },
    { id: 'mushaf', label: t('nav.mushaf'), icon: Headphones },
    { id: 'stats', label: t('nav.stats'), icon: BarChart3 },
  ];

  const renderTabButton = (item: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }) => {
    const Icon = item.icon;
    const isActive = !feedbackOpen && !guideOpen && activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        className={`flex flex-col items-center justify-center gap-1 text-[11px] sm:text-xs transition-colors cursor-pointer relative px-0.5 ${
          isActive
            ? 'text-[#354430] font-bold bg-[#f1ede1]/70'
            : 'text-[#4a4f44] font-semibold'
        }`}
      >
        {isActive && (
          <span className="absolute top-0 inset-x-2 h-[3px] rounded-b-full bg-[#9a7d52]" />
        )}
        <Icon className={`w-5 h-5 ${isActive ? 'text-[#4f5e48]' : 'text-[#555a4e]'}`} />
        <span className="truncate max-w-full leading-tight">{item.label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label={t('nav.mobileAria')}
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#fffdf8] border-t-2 border-[#d2cdbd] pb-[env(safe-area-inset-bottom)]"
    >
      <div className={`grid ${onOpenGuide ? 'grid-cols-6' : 'grid-cols-5'} h-16 w-full`}>
        {leadingItems.map(renderTabButton)}

        {onOpenGuide && (
          <button
            type="button"
            onClick={onOpenGuide}
            title={guideLabel}
            aria-label={guideLabel}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] sm:text-xs transition-colors cursor-pointer relative px-0.5 ${
              guideOpen
                ? 'text-[#354430] font-bold bg-[#f1ede1]/70'
                : 'text-[#4a4f44] font-semibold'
            }`}
          >
            {guideOpen && (
              <span className="absolute top-0 inset-x-2 h-[3px] rounded-b-full bg-[#9a7d52]" />
            )}
            <HelpCircle
              className={`w-5 h-5 ${guideOpen ? 'text-[#4f5e48]' : 'text-[#9e6d1c]'}`}
            />
            <span className="truncate max-w-full leading-tight">{guideLabel}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenFeedback}
          title={t('feedback.navBtn')}
          aria-label={t('feedback.navBtn')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] sm:text-xs transition-colors cursor-pointer relative px-0.5 ${
            feedbackOpen
              ? 'text-[#354430] font-bold bg-[#f1ede1]/70'
              : 'text-[#4a4f44] font-semibold'
          }`}
        >
          {feedbackOpen && (
            <span className="absolute top-0 inset-x-2 h-[3px] rounded-b-full bg-[#9a7d52]" />
          )}
          <span className="relative inline-flex items-center justify-center shrink-0" aria-hidden="true">
            <MessageSquare
              className={`w-5 h-5 ${feedbackOpen ? 'text-[#4f5e48]' : 'text-[#354630]'}`}
              strokeWidth={2}
            />
            <span
              className={`absolute -top-1 -end-1.5 w-3.5 h-3.5 rounded-full inline-flex items-center justify-center ${
                feedbackOpen ? 'bg-[#f1ede1]' : 'bg-[#fffdf8]'
              }`}
            >
              <Star className="w-2.5 h-2.5 text-[#9a6b12] fill-[#e6b94c]" strokeWidth={2} />
            </span>
          </span>
          <span className="truncate max-w-full leading-tight">{t('feedback.shortLabel')}</span>
        </button>

        {renderTabButton({
          id: 'settings',
          label: t('nav.settings'),
          icon: Settings,
        })}
      </div>
    </nav>
  );
}
