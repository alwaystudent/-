import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  Settings,
  TableProperties,
} from 'lucide-react';
import { ActiveTab } from '../types/plan';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
}: MobileBottomNavProps) {
  const items: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'today', label: 'الرئيسية', icon: CalendarCheck },
    { id: 'mushaf', label: 'المصحف', icon: BookOpen },
    { id: 'schedule', label: 'الخطة', icon: TableProperties },
    { id: 'stats', label: 'الإحصائيات', icon: BarChart3 },
    { id: 'settings', label: 'الإعدادات', icon: Settings },
  ];

  return (
    <nav
      aria-label="التنقل السريع على الجوال"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#fffdf8]/98 backdrop-blur-md border-t border-[#d2cdbd] shadow-[0_-2px_12px_rgba(78,92,72,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-13 w-full max-w-full">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] transition-colors cursor-pointer relative ${
                isActive ? 'text-[#5b6b54] font-bold' : 'text-[#5c5b4f] font-medium'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 inset-x-5 h-[2px] rounded-b-full bg-[#a88c62]" />
              )}
              <Icon className={`w-4 h-4 ${isActive ? 'text-[#5b6b54]' : 'text-[#69665a]'}`} />
              <span className="whitespace-nowrap leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
