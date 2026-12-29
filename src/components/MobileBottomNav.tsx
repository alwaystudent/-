import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  Settings,
  TableProperties,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { ActiveTab } from '../types/plan';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
}: MobileBottomNavProps) {
  const { t } = useI18n();

  const items: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'today', label: t('nav.today'), icon: CalendarCheck },
    { id: 'mushaf', label: t('nav.mushaf'), icon: BookOpen },
    { id: 'schedule', label: t('nav.schedule'), icon: TableProperties },
    { id: 'stats', label: t('nav.stats'), icon: BarChart3 },
    { id: 'settings', label: t('nav.settings'), icon: Settings },
  ];

  return (
    <nav
      aria-label={t('nav.mobileAria')}
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#fffdf8] border-t-2 border-[#d2cdbd] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-15 w-full">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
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
                <span className="absolute top-0 inset-x-3 h-[3px] rounded-b-full bg-[#9a7d52]" />
              )}
              <Icon className={`w-5 h-5 ${isActive ? 'text-[#4f5e48]' : 'text-[#555a4e]'}`} />
              <span className="truncate max-w-full leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
