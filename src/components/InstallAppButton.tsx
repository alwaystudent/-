import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Download,
  ExternalLink,
  Loader2,
  Monitor,
  MoreVertical,
  PlusSquare,
  Share,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useI18n } from '../i18n';

interface InstallAppButtonProps {
  variant?: 'primary' | 'secondary' | 'subtle' | 'header' | 'sidebar';
  label?: string;
  className?: string;
  showLabelAlways?: boolean;
  autoPromptOnUrl?: boolean;
}

type ModalMode = 'ready' | 'waiting' | 'iframe' | 'fallback' | 'done';
type PlatformTab = 'android' | 'ios' | 'desktop';

export function InstallAppButton({
  variant = 'secondary',
  label,
  className = '',
  showLabelAlways = false,
  autoPromptOnUrl = false,
}: InstallAppButtonProps) {
  const { t } = useI18n();
  const displayLabel = label ?? t('common.install');
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isInIframe,
    installRequestedFromUrl,
    clearInstallRequest,
    install,
  } = usePWAInstall();

  const detectPlatform = (): PlatformTab => {
    if (isIOS) return 'ios';
    if (isAndroid) return 'android';
    return 'desktop';
  };

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ModalMode>('ready');
  const [platformTab, setPlatformTab] = useState<PlatformTab>(() => detectPlatform());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!autoPromptOnUrl || !installRequestedFromUrl || isInstalled) return;
    setPlatformTab(isIOS ? 'ios' : isAndroid ? 'android' : 'desktop');
    if (isInstallable) {
      setMode('ready');
      setOpen(true);
    } else if (isIOS) {
      setMode('fallback');
      setOpen(true);
    } else {
      setMode('waiting');
      setOpen(true);
    }
  }, [autoPromptOnUrl, installRequestedFromUrl, isInstallable, isInstalled, isIOS, isAndroid]);

  useEffect(() => {
    if (!open || mode !== 'waiting') return;
    if (isInstallable) {
      setMode('ready');
      return;
    }
    const timer = window.setTimeout(() => {
      setMode('fallback');
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [open, mode, isInstallable]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        clearInstallRequest();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, clearInstallRequest]);

  if (isInstalled) return null;

  const closeModal = () => {
    setOpen(false);
    clearInstallRequest();
  };

  const triggerNativeInstall = async () => {
    setBusy(true);
    const outcome = await install();
    setBusy(false);
    if (outcome === 'accepted') {
      setMode('done');
      setOpen(true);
      clearInstallRequest();
      window.setTimeout(() => setOpen(false), 1800);
      return;
    }
    if (outcome === 'dismissed') {
      setOpen(false);
      clearInstallRequest();
      return;
    }
    setPlatformTab(detectPlatform());
    setMode(isInIframe && !isIOS ? 'iframe' : 'fallback');
    setOpen(true);
  };

  const handleButtonClick = async () => {
    if (isInstallable) {
      await triggerNativeInstall();
      return;
    }
    setPlatformTab(detectPlatform());
    if (isInIframe && !isIOS) {
      setMode('iframe');
      setOpen(true);
      return;
    }
    if (isIOS) {
      setMode('fallback');
      setOpen(true);
      return;
    }
    setMode('waiting');
    setOpen(true);
  };

  const buttonClasses =
    variant === 'header'
      ? 'h-10 px-2.5 bg-[#a88c62] text-[#2b2e26] hover:bg-[#b89b6e] border border-[#8e744c]/40 shadow-xs text-xs font-bold'
      : variant === 'sidebar'
        ? 'w-full min-h-[44px] px-3.5 bg-[#a88c62] text-[#23281f] hover:bg-[#b89b6e] border border-[#dccaa5]/45 shadow-xs text-sm font-bold'
        : variant === 'primary'
          ? 'h-9 px-3.5 bg-gradient-to-l from-[#5b6b54] to-[#6a7a63] text-white hover:from-[#4a5844] hover:to-[#5b6b54] shadow-sm text-xs font-semibold'
          : variant === 'subtle'
            ? 'h-9 px-3.5 bg-[#f1ede1] border border-[#dec296] text-[#5f4e35] hover:bg-[#e8e1ce] text-xs font-semibold'
            : 'h-9 px-3.5 bg-[#fffdf8] border border-[#c1bc9e] text-[#5b6b54] hover:bg-[#e8e4d8] text-xs font-semibold';

  const installUrl = (() => {
    if (typeof window === 'undefined') return '/?install=1';
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('install', '1');
      return url.toString();
    } catch {
      return '/?install=1';
    }
  })();

  const modalNode =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#313a2d]/65"
            role="dialog"
            aria-modal="true"
            aria-labelledby="direct-install-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div className="w-full max-w-sm max-h-[calc(100vh-32px)] overflow-y-auto bg-[#fffdf8] app-frame-gold rounded-2xl">
              {/* Modal Header */}
              <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src="/pwa-192x192.png"
                    alt={t('app.name')}
                    className="w-12 h-12 rounded-2xl border border-[#d2cdbd] shrink-0 object-cover"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <h2
                      id="direct-install-title"
                      className="text-base font-bold text-[#30332b] truncate"
                    >
                      {t('app.name')}
                    </h2>
                    <p className="text-xs text-[#5c5b4f]">{t('install.subtitle')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label={t('common.close')}
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#5c5b4f] hover:bg-[#e5e2d6] shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {mode === 'ready' && (
                <div className="px-5 pb-5 pt-2 space-y-4">
                  <p className="text-sm text-[#43453b] leading-relaxed">
                    {t('install.readyDesc')}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={triggerNativeInstall}
                      className="flex-1 h-11 rounded-xl bg-gradient-to-l from-[#5b6b54] to-[#6a7a63] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:from-[#4a5844] hover:to-[#5b6b54] disabled:opacity-60 transition-all cursor-pointer shadow-sm"
                    >
                      {busy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>{busy ? t('install.opening') : t('install.installNow')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="h-11 px-4 rounded-xl bg-[#e5e2d6] text-[#4a372a] text-sm font-semibold hover:bg-[#d1ccbc] transition-colors cursor-pointer"
                    >
                      {t('common.cancel')}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'waiting' && (
                <div className="px-5 pb-6 pt-3 flex flex-col items-center gap-2.5 text-center">
                  <Loader2 className="w-6 h-6 text-[#5b6b54] animate-spin" />
                  <p className="text-xs font-semibold text-[#43453b]">
                    {t('install.preparing')}
                  </p>
                </div>
              )}

              {mode === 'iframe' && (
                <div className="px-5 pb-5 pt-2 space-y-4">
                  <p className="text-sm text-[#43453b] leading-relaxed">
                    {t('install.iframeDesc')}
                  </p>
                  <a
                    href={installUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={closeModal}
                    className="w-full h-11 rounded-xl bg-gradient-to-l from-[#5b6b54] to-[#6a7a63] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:from-[#4a5844] hover:to-[#5b6b54] shadow-sm transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{t('install.openStandalone')}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setMode('fallback')}
                    className="w-full text-[11px] font-semibold text-[#7a6544] hover:underline cursor-pointer"
                  >
                    {t('install.showManual')}
                  </button>
                </div>
              )}

              {mode === 'done' && (
                <div className="px-5 pb-6 pt-3 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-[#e8eee3] text-[#5b6b54] mx-auto flex items-center justify-center">
                    <Check className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-[#5b6b54]">{t('install.doneTitle')}</p>
                  <p className="text-xs text-[#5c5b4f]">{t('install.doneDesc')}</p>
                </div>
              )}

              {mode === 'fallback' && (
                <div className="px-5 pb-5 pt-1 space-y-3.5">
                  {platformTab !== 'ios' && (
                    <p className="text-[11px] text-[#5f4e35] bg-[#f1ede1] rounded-lg px-3 py-2 leading-relaxed">
                      {t('install.fallbackNotice')}
                    </p>
                  )}

                  <div className="inline-flex w-full items-center p-1 bg-[#dcd9cc] rounded-lg gap-0.5">
                    {(['android', 'ios', 'desktop'] as const).map((tab) => {
                      const labelKey =
                        tab === 'android'
                          ? 'install.tabAndroid'
                          : tab === 'ios'
                            ? 'install.tabIos'
                            : 'install.tabDesktop';
                      const active = platformTab === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setPlatformTab(tab)}
                          className={`flex-1 py-1.5 px-1 rounded-md text-xs font-bold cursor-pointer truncate ${
                            active
                              ? 'bg-[#fffdf8] text-[#5b6b54] shadow-sm'
                              : 'text-[#5a5a4e] hover:text-[#30332b]'
                          }`}
                        >
                          {t(labelKey)}
                        </button>
                      );
                    })}
                  </div>

                  {platformTab === 'android' && (
                    <div className="space-y-2 text-xs text-[#383b31]">
                      <div className="flex items-start gap-2.5 p-2.5 bg-[#f3f0e8] rounded-xl">
                        <span className="w-5 h-5 rounded-full bg-[#5b6b54] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                          1
                        </span>
                        <p className="leading-relaxed">
                          {t('install.androidStep1')}{' '}
                          <MoreVertical className="w-3.5 h-3.5 inline text-[#5b6b54]" />
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5 p-2.5 bg-[#f3f0e8] rounded-xl">
                        <span className="w-5 h-5 rounded-full bg-[#5b6b54] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                          2
                        </span>
                        <p className="leading-relaxed">{t('install.androidStep2')}</p>
                      </div>
                    </div>
                  )}

                  {platformTab === 'ios' && (
                    <div className="space-y-2 text-xs text-[#383b31]">
                      <p className="text-[11px] text-[#5f4e35] bg-[#f1ede1] rounded-lg px-3 py-2 leading-relaxed">
                        {t('install.iosNotice')}
                      </p>
                      <div className="flex items-start gap-2.5 p-2.5 bg-[#f3f0e8] rounded-xl">
                        <span className="w-5 h-5 rounded-full bg-[#5b6b54] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                          1
                        </span>
                        <p className="leading-relaxed">
                          {t('install.iosStep1')}{' '}
                          <Share className="w-3.5 h-3.5 inline text-[#5b6b54]" />
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5 p-2.5 bg-[#f3f0e8] rounded-xl">
                        <span className="w-5 h-5 rounded-full bg-[#5b6b54] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                          2
                        </span>
                        <p className="leading-relaxed">
                          {t('install.iosStep2')}{' '}
                          <PlusSquare className="w-3.5 h-3.5 inline text-[#5b6b54]" />
                        </p>
                      </div>
                    </div>
                  )}

                  {platformTab === 'desktop' && (
                    <div className="space-y-2 text-xs text-[#383b31]">
                      <div className="flex items-start gap-2.5 p-2.5 bg-[#f3f0e8] rounded-xl">
                        <span className="w-5 h-5 rounded-full bg-[#5b6b54] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                          1
                        </span>
                        <p className="leading-relaxed">
                          {t('install.desktopStep1')}{' '}
                          <Monitor className="w-3.5 h-3.5 inline text-[#5b6b54]" />
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5 p-2.5 bg-[#f3f0e8] rounded-xl">
                        <span className="w-5 h-5 rounded-full bg-[#5b6b54] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                          2
                        </span>
                        <p className="leading-relaxed">{t('install.desktopStep2')}</p>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={closeModal}
                    className="w-full h-10 rounded-xl bg-[#5b6b54] text-white text-xs font-bold hover:bg-[#4a5844] cursor-pointer"
                  >
                    {t('common.ok')}
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={handleButtonClick}
        aria-label={displayLabel}
        title={displayLabel}
        className={`rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dccaa5] ${buttonClasses} ${className}`}
      >
        {busy ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
        ) : (
          <Download className="w-4 h-4 shrink-0" />
        )}
        <span className={showLabelAlways ? '' : 'hidden sm:inline'}>{displayLabel}</span>
      </button>

      {modalNode}
    </>
  );
}
