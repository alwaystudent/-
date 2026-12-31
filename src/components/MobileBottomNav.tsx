import React from 'react';
import {
  BarChart3,
  CalendarCheck,
  Headphones,
  MessageSquare,
  Settings,
  Star,
  TableProperties,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { ActiveTab } from '../types/plan';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenFeedback: () => void;
  feedbackOpen?: boolean;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenFeedback,
  feedbackOpen = false,
}: MobileBottomNavProps) {
  const { t } = useI18n();

  const leadingItems: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'today', label: t('nav.today'), icon: CalendarCheck },
    { id: 'mushaf', label: t('nav.mushaf'), icon: Headphones },
    { id: 'schedule', label: t('nav.schedule'), icon: TableProperties },
    { id: 'stats', label: t('nav.stats'), icon: BarChart3 },
  ];

  const renderTabButton = (item: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }) => {
    const Icon = item.icon;
    const isActive = !feedbackOpen && activeTab === item.id;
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
          <span className="absolute top-0 inset-x-2.5 h-[3px] rounded-b-full bg-[#9a7d52]" />
        )}
        <Icon className={`w-5 h-5 ${isActive ? 'text-[#4f5e48]' : 'text-[#555a4e]'}`} />
        <span className="truncate max-w-full leading-none">{item.label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label={t('nav.mobileAria')}
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#fffdf8] border-t-2 border-[#d2cdbd] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-6 h-15 w-full">
        {leadingItems.map(renderTabButton)}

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
            <span className="absolute top-0 inset-x-2.5 h-[3px] rounded-b-full bg-[#9a7d52]" />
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
          <span className="truncate max-w-full leading-none">{t('feedback.shortLabel')}</span>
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
