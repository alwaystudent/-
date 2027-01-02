import React from 'react';
import {
  BookOpenCheck,
  CalendarCheck,
  Info,
  Lock,
  MessageSquare,
  Mic,
  Settings,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { ActiveTab } from '../types/plan';
import { InstallAppButton } from './InstallAppButton';
import { getLegalLabels, type LegalTab } from './LegalModal';
import { ShareAppButton } from './ShareAppButton';

interface SidebarProps {
  activeTab: ActiveTab;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenFeedback?: () => void;
  onOpenLegal?: (tab: LegalTab) => void;
  ownerName: string;
  planPercent: number;
  completedDays: number;
  totalDays: number;
  currentDay: number;
  masteredMutashabihat: number;
  totalMutashabihat: number;
  hideProgress?: boolean;
}

interface NavEntry {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function Sidebar({
  activeTab,
  mobileOpen,
  onCloseMobile,
  onSelectTab,
  onOpenFeedback,
  onOpenLegal,
  ownerName,
  planPercent,
  completedDays,
  totalDays,
  hideProgress = false,
}: SidebarProps) {
  const { t, lang, isRTL } = useI18n();
  const legalLabels = getLegalLabels(lang);

  const mainItems: NavEntry[] = [
    { id: 'today', label: t('nav.today'), icon: CalendarCheck },
    { id: 'mutashabihat', label: t('nav.mutashabihat'), icon: BookOpenCheck },
    { id: 'test', label: t('nav.test'), icon: Mic },
  ];

  const handleSelect = (tab: ActiveTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#5b6b54] to-[#414e3c] text-[#faf8f1]">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-white/15 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleSelect('today')}
          className="flex items-center gap-3 min-w-0 text-start cursor-pointer rounded-lg"
        >
          <img
            src="/logo.png"
            alt={t('app.name')}
            className="w-10 h-10 rounded-lg border border-[#dccaa5]/60 object-cover shrink-0 bg-[#5b6b54]"
          />
          <div className="min-w-0">
            <p className="text-base font-bold text-[#faf8f1] truncate leading-tight">
              {t('app.name')}
            </p>
            {ownerName.trim() && (
              <p className="text-xs text-[#e3e0d4] truncate mt-0.5">
                {ownerName.trim()}
              </p>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t('common.closeMenu')}
          className="lg:hidden w-10 h-10 rounded-lg inline-flex items-center justify-center text-[#faf8f1] hover:bg-white/15 cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Clear Progress Card (hidden on simplified home screen) */}
      {!hideProgress && (
        <div className="px-4 pt-4">
          <button
            type="button"
            onClick={() => handleSelect('stats')}
            className="w-full text-start rounded-xl bg-white/10 hover:bg-white/15 border border-[#dccaa5]/35 p-3.5 space-y-2 transition-colors cursor-pointer"
          >
            <div className="flex items-baseline justify-between gap-2 text-base">
              <span className="font-semibold text-[#faf8f1]">{t('nav.stats')}</span>
              <span className="font-bold text-[#f0dfbd] tabular-nums">{planPercent}%</span>
            </div>
            <div className="h-2.5 w-full bg-white/20 rounded-full overflow-hidden">
              <div
                className={`h-full bg-[#e3cfa6] rounded-full transition-transform duration-300 ${
                  isRTL ? 'origin-right' : 'origin-left'
                }`}
                style={{ transform: `scaleX(${Math.max(0.01, planPercent / 100)})` }}
              />
            </div>
            <p className="text-sm text-[#e7e4d8] tabular-nums">
              {t('sidebar.completedOf', { done: completedDays, total: totalDays })}
            </p>
          </button>
        </div>
      )}

      {/* Simplified Navigation */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-5 space-y-2"
        aria-label={t('nav.sectionsAria')}
      >
        {mainItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-base transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#fffdf8] text-[#283324] font-bold shadow-xs'
                  : 'text-[#f2efe5] hover:bg-white/12 font-semibold'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="truncate flex-1 text-start">{item.label}</span>
              {item.id === 'mutashabihat' && (
                <Lock
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-[#7a6544]' : 'text-[#dccaa5]'
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}

        <div className="pt-3 mt-3 border-t border-white/15 space-y-2">
          <button
            type="button"
            onClick={() => handleSelect('settings')}
            className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-base transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#e3cfa6] text-[#23281f] font-bold'
                : 'text-[#f2efe5] hover:bg-white/12 font-semibold'
            }`}
          >
            <Settings className="w-5 h-5 shrink-0" />
            <span className="truncate">{t('nav.settings')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect('about')}
            className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-base transition-colors cursor-pointer ${
              activeTab === 'about'
                ? 'bg-[#fffdf8] text-[#283324] font-bold'
                : 'text-[#f2efe5] hover:bg-white/12 font-semibold'
            }`}
          >
            <Info className="w-5 h-5 shrink-0" />
            <span className="truncate">{t('nav.about')}</span>
          </button>

          {onOpenFeedback && (
            <button
              type="button"
              onClick={() => {
                onOpenFeedback();
                onCloseMobile();
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-base transition-colors cursor-pointer text-[#f2efe5] hover:bg-white/12 font-semibold"
            >
              <MessageSquare className="w-5 h-5 shrink-0 text-[#f0dfbd]" />
              <span className="truncate">{t('feedback.navBtn')}</span>
            </button>
          )}
        </div>
      </nav>

      {/* Share & Install CTAs + Quiet Legal Links */}
      <div className="px-4 py-3.5 border-t border-white/15 space-y-2">
        <ShareAppButton variant="sidebar" />
        <InstallAppButton variant="sidebar" showLabelAlways />
        {onOpenLegal && (
          <div className="pt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] text-[#e0ddd1]/85">
            <button
              type="button"
              onClick={() => {
                onOpenLegal('privacy');
                onCloseMobile();
              }}
              className="hover:text-white underline-offset-2 hover:underline cursor-pointer"
            >
              {legalLabels.privacyLabel}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                onOpenLegal('terms');
                onCloseMobile();
              }}
              className="hover:text-white underline-offset-2 hover:underline cursor-pointer"
            >
              {legalLabels.termsLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop / Tablet-Landscape / TV Persistent Sidebar */}
      <aside className="hidden lg:block lg:w-[260px] xl:w-[280px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-e border-[#9a7d52]/40 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile / Narrow Tablet Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label={t('nav.sectionsAria')}
        >
          <div
            className="fixed inset-0 bg-[#232920]/70"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[290px] max-w-[85vw] h-full shadow-xl border-e border-[#9a7d52]/45">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
