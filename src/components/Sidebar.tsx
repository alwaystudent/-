import React from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  CalendarCheck,
  Info,
  Mic,
  SlidersHorizontal,
  TableProperties,
  X,
} from 'lucide-react';
import { APP_INFO } from '../config/appInfo';
import { ActiveTab } from '../types/plan';

interface SidebarProps {
  activeTab: ActiveTab;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  ownerName: string;
  planPercent: number;
  completedDays: number;
  totalDays: number;
  currentDay: number;
  masteredMutashabihat: number;
  totalMutashabihat: number;
  completedKhatmahDays: number;
  totalKhatmahDays: number;
}

interface NavEntry {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export function Sidebar({
  activeTab,
  mobileOpen,
  onCloseMobile,
  onSelectTab,
  ownerName,
  planPercent,
  completedDays,
  totalDays,
  currentDay,
  masteredMutashabihat,
  totalMutashabihat,
  completedKhatmahDays,
  totalKhatmahDays,
}: SidebarProps) {
  const mainItems: NavEntry[] = [
    {
      id: 'today',
      label: 'الرئيسية',
      icon: CalendarCheck,
      badge: `يوم ${currentDay}`,
    },
    {
      id: 'mushaf',
      label: 'المصحف الشريف',
      icon: BookOpen,
      badge: 'تلاوة',
    },
    {
      id: 'test',
      label: 'اختبار التسميع',
      icon: Mic,
      badge: 'ترتيل',
    },
    {
      id: 'stats',
      label: 'إحصائيات التقدم',
      icon: BarChart3,
      badge: `${planPercent}%`,
    },
    {
      id: 'schedule',
      label: 'جدول الخطة',
      icon: TableProperties,
      badge: `${totalDays} يوم`,
    },
    {
      id: 'mutashabihat',
      label: 'المتشابهات',
      icon: BookOpenCheck,
      badge: `${masteredMutashabihat}/${totalMutashabihat}`,
    },
    {
      id: 'khatmah',
      label: 'ختم الأسبوعين',
      icon: Award,
      badge: `${completedKhatmahDays}/${totalKhatmahDays}`,
    },
  ];

  const handleSelect = (tab: ActiveTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#66765f] via-[#576651] to-[#424f3e] text-[#faf8f1]">
      {/* Brand Block */}
      <div className="px-5 pt-5 pb-4 border-b border-white/10 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleSelect('today')}
          className="flex items-center gap-3 min-w-0 text-right cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dccaa5] rounded-lg"
        >
          <img
            src="/logo.png"
            alt={APP_INFO.name}
            className="w-9 h-9 rounded-lg border border-[#dccaa5]/55 object-cover shrink-0 shadow-sm bg-[#64745d]"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#faf8f1] truncate leading-tight">
              {APP_INFO.name}
            </p>
            <p className="text-[11px] text-[#d8d5c9] truncate mt-0.5">
              {ownerName.trim() ? `خطة ${ownerName.trim()}` : 'حفظ ومراجعة متقنة'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="إغلاق القائمة"
          className="lg:hidden w-7 h-7 rounded-lg inline-flex items-center justify-center text-[#e0ded6] hover:bg-white/10 cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Progress Card (opens Stats page) */}
      <div className="px-4 pt-4">
        <button
          type="button"
          onClick={() => handleSelect('stats')}
          className="w-full text-right rounded-xl bg-white/[0.07] hover:bg-white/[0.11] border border-[#dccaa5]/25 p-3.5 space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="text-[#e0ded6]">تقدّم الخطة الحالية</span>
            <span className="font-bold text-[#e7d9ba] tabular-nums">{planPercent}%</span>
          </div>
          <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-l from-[#dccaa5] to-[#a88c62] rounded-full transition-transform duration-300 origin-right"
              style={{ transform: `scaleX(${Math.max(0.01, planPercent / 100)})` }}
            />
          </div>
          <p className="text-[11px] text-[#cfccc0] tabular-nums">
            أنجزت {completedDays} من {totalDays} يوماً · عرض الإحصائيات
          </p>
        </button>
      </div>

      {/* Navigation Groups */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
        aria-label="أقسام التطبيق"
      >
        {/* Main Sections */}
        <div className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold text-[#c3bfb0] tracking-wide">
            الأقسام الرئيسية
          </p>
          <div className="space-y-1">
            {mainItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full h-9 px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs sm:text-[13px] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dccaa5] ${
                    isActive
                      ? 'bg-[#fffdf8]/15 text-[#ece1c8] font-bold border border-[#dccaa5]/40 shadow-xs'
                      : 'text-[#e5e5dc] hover:bg-white/[0.08] font-medium border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-[#dccaa5]' : 'text-[#c3bfb0]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`text-[10px] tabular-nums whitespace-nowrap shrink-0 px-1.5 py-0.5 rounded-md ${
                        isActive
                          ? 'bg-[#dccaa5]/20 text-[#ece1c8]'
                          : 'text-[#c9c5b6]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Management & Info */}
        <div className="space-y-1.5 pt-2 border-t border-white/10">
          <p className="px-3 text-[11px] font-semibold text-[#c3bfb0] tracking-wide">
            الإدارة والمعلومات
          </p>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => handleSelect('settings')}
              className={`w-full h-9 px-2.5 rounded-lg flex items-center gap-2 text-xs sm:text-[13px] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dccaa5] border ${
                activeTab === 'settings'
                  ? 'bg-[#a88c62] border-[#cbb589] text-[#2b2e26] font-bold shadow-sm'
                  : 'bg-[#f1ede1]/10 border-[#dccaa5]/40 text-[#f4dfba] hover:bg-[#f1ede1]/20 font-semibold'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">لوحة التحكم</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('about')}
              className={`w-full h-9 px-2.5 rounded-lg flex items-center gap-2 text-xs sm:text-[13px] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dccaa5] ${
                activeTab === 'about'
                  ? 'bg-[#fffdf8]/15 text-[#ece1c8] font-bold border border-[#dccaa5]/40'
                  : 'text-[#e5e5dc] hover:bg-white/[0.08] font-medium border border-transparent'
              }`}
            >
              <Info
                className={`w-3.5 h-3.5 shrink-0 ${
                  activeTab === 'about' ? 'text-[#dccaa5]' : 'text-[#c3bfb0]'
                }`}
              />
              <span className="truncate">حول التطبيق</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Bottom About / Version Strip (no creator details) */}
      <div className="p-2.5 border-t border-white/10">
        <button
          type="button"
          onClick={() => handleSelect('about')}
          className="w-full px-2.5 py-2 rounded-lg bg-black/20 hover:bg-black/30 transition-colors flex items-center justify-between gap-2 text-right cursor-pointer"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#e7d9ba] leading-tight">
              الإصدار {APP_INFO.version}
            </p>
            <p className="text-[10px] text-[#cfccc0] mt-0.5 truncate">
              يعمل محلياً وبدون إنترنت
            </p>
          </div>
          <Info className="w-3.5 h-3.5 text-[#dccaa5]/80 shrink-0" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block lg:w-[272px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-l border-[#a88c62]/45 shadow-sm z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="القائمة الجانبية"
        >
          <div
            className="fixed inset-0 bg-[#313a2d]/55 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[280px] max-w-[84vw] h-full shadow-2xl border-l border-[#a88c62]/45">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
