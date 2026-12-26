import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  Menu,
  TableProperties,
} from 'lucide-react';
import { ActiveTab } from '../types/plan';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenMenu: () => void;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenMenu,
}: MobileBottomNavProps) {
  const items: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'today', label: 'الرئيسية', icon: CalendarCheck },
    { id: 'mushaf', label: 'المصحف', icon: BookOpen },
    { id: 'stats', label: 'الإحصائيات', icon: BarChart3 },
    { id: 'schedule', label: 'الجدول', icon: TableProperties },
  ];

  return (
    <nav
      aria-label="التنقل السريع على الجوال"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#fffdf8]/98 backdrop-blur-md border-t border-[#e3dac4] shadow-[0_-2px_12px_rgba(13,66,52,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-15 w-full max-w-full">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors cursor-pointer relative ${
                isActive ? 'text-[#0d4234] font-bold' : 'text-[#5b665e] font-medium'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 inset-x-3 h-[2.5px] rounded-b-full bg-[#c29124]" />
              )}
              <Icon className={`w-5 h-5 ${isActive ? 'text-[#0d4234]' : 'text-[#6d776f]'}`} />
              <span className="whitespace-nowrap leading-none">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#5b665e] hover:text-[#0d4234] transition-colors cursor-pointer"
        >
          <Menu className="w-5 h-5 text-[#6d776f]" />
          <span className="whitespace-nowrap leading-none">المزيد</span>
        </button>
      </div>
    </nav>
  );
}
