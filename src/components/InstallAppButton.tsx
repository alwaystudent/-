import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Loader2,
  MoreVertical,
  PlusSquare,
  Share,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallAppButtonProps {
  variant?: 'primary' | 'secondary' | 'subtle' | 'header';
  label?: string;
  className?: string;
}

type ModalMode = 'ready' | 'waiting' | 'iframe' | 'fallback' | 'done';

export function InstallAppButton({
  variant = 'secondary',
  label = 'تثبيت',
  className = '',
}: InstallAppButtonProps) {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isInIframe,
    installRequestedFromUrl,
    clearInstallRequest,
    install,
  } = usePWAInstall();

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ModalMode>('ready');
  const [platformTab, setPlatformTab] = useState<'android' | 'ios'>(() =>
    isIOS ? 'ios' : 'android'
  );
  const [busy, setBusy] = useState(false);

  // If user arrived via ?install=1 from preview iframe, surface a focused one-tap install window
  useEffect(() => {
    if (!installRequestedFromUrl || isInstalled) return;
    setPlatformTab(isIOS ? 'ios' : 'android');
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
  }, [installRequestedFromUrl, isInstallable, isInstalled, isIOS]);

  // If modal is open in waiting mode and the browser delivers the prompt event, switch to direct install button
  useEffect(() => {
    if (!open || mode !== 'waiting') return;
    if (isInstallable) {
      setMode('ready');
      return;
    }
    const timer = window.setTimeout(() => {
      setMode('fallback');
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [open, mode, isInstallable]);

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
    // Prompt was unavailable — open concise modal
    setPlatformTab(isIOS ? 'ios' : 'android');
    setMode(isInIframe && !isIOS ? 'iframe' : 'fallback');
    setOpen(true);
  };

  const handleButtonClick = async () => {
    // Direct one-click native browser install window when supported
    if (isInstallable) {
      await triggerNativeInstall();
      return;
    }

    setPlatformTab(isIOS ? 'ios' : 'android');

    // Inside preview iframe, browsers block beforeinstallprompt — let user open standalone tab directly
    if (isInIframe && !isIOS) {
      setMode('iframe');
      setOpen(true);
      return;
    }

    // iOS Safari never fires beforeinstallprompt
    if (isIOS) {
      setMode('fallback');
      setOpen(true);
      return;
    }

    // Wait briefly in case browser prompt event is still initializing
    setMode('waiting');
    setOpen(true);
  };

  const buttonClasses =
    variant === 'header'
      ? 'h-8 px-2.5 bg-[#a88c62] text-[#2b2e26] hover:bg-[#b89b6e] border border-[#8e744c]/40 shadow-xs text-[11px] font-bold'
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

  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={handleButtonClick}
        className={`rounded-lg inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dccaa5] ${buttonClasses} ${className}`}
      >
        {busy ? (
          <Loader2 className="w-3 h-3 animate-spin shrink-0" />
        ) : (
          <Download className="w-3 h-3 shrink-0" />
        )}
        <span>{label}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#313a2d]/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="direct-install-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="w-full max-w-sm bg-[#fffdf8] app-frame-gold rounded-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src="/pwa-192x192.png"
                  alt="أيقونة خطة الإتقان"
                  className="w-13 h-13 rounded-2xl border border-[#d2cdbd] shrink-0 object-cover"
                />
                <div className="min-w-0 space-y-0.5">
                  <h2
                    id="direct-install-title"
                    className="text-base font-bold text-[#30332b] truncate"
                  >
                    خطة تثبيت وإتقان القرآن
                  </h2>
                  <p className="text-xs text-[#5c5b4f]">
                    يعمل بدون إنترنت · شاشة كاملة
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#5c5b4f] hover:bg-[#e5e2d6] shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {mode === 'ready' && (
              <div className="px-5 pb-5 pt-2 space-y-4">
                <p className="text-sm text-[#43453b] leading-relaxed">
                  اضغط الزر أدناه لتظهر لك نافذة التثبيت المباشرة على جهازك فوراً.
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
                    <span>{busy ? 'جاري فتح النافذة...' : 'تثبيت الآن'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="h-11 px-4 rounded-xl bg-[#e5e2d6] text-[#4a372a] text-sm font-semibold hover:bg-[#d1ccbc] transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}

            {mode === 'waiting' && (
              <div className="px-5 pb-6 pt-3 flex flex-col items-center gap-2.5 text-center">
                <Loader2 className="w-6 h-6 text-[#5b6b54] animate-spin" />
                <p className="text-xs font-semibold text-[#43453b]">
                  جاري تجهيز نافذة التثبيت المباشرة...
                </p>
              </div>
            )}

            {mode === 'iframe' && (
              <div className="px-5 pb-5 pt-2 space-y-4">
                <p className="text-sm text-[#43453b] leading-relaxed">
                  افتح التطبيق في نافذة مستقلة لتظهر لك نافذة التثبيت المباشرة بضغطة واحدة دون الحاجة لفتح إعدادات المتصفح.
                </p>
                <a
                  href={installUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeModal}
                  className="w-full h-11 rounded-xl bg-gradient-to-l from-[#5b6b54] to-[#6a7a63] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:from-[#4a5844] hover:to-[#5b6b54] shadow-sm transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>فتح للتثبيت المباشر</span>
                </a>
                <button
                  type="button"
                  onClick={() => setMode('fallback')}
                  className="w-full text-[11px] font-semibold text-[#7a6544] hover:underline cursor-pointer"
                >
                  عرض خطوات التثبيت اليدوي
                </button>
              </div>
            )}

            {mode === 'done' && (
              <div className="px-5 pb-6 pt-3 text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-[#e8eee3] text-[#5b6b54] mx-auto flex items-center justify-center">
                  <Check className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-[#5b6b54]">تم التثبيت بنجاح</p>
                <p className="text-xs text-[#5c5b4f]">ستجد التطبيق الآن على الشاشة الرئيسية.</p>
              </div>
            )}

            {mode === 'fallback' && (
              <div className="px-5 pb-5 pt-1 space-y-3.5">
                {!isIOS && (
                  <p className="text-[11px] text-[#5f4e35] bg-[#f1ede1] rounded-lg px-3 py-2 leading-relaxed">
                    لم يسمح المتصفح بعرض نافذة التثبيت التلقائية حالياً (قد تكون أُغلقت سابقاً). يمكنك التثبيت بخطوتين:
                  </p>
                )}

                <div className="inline-flex w-full items-center p-1 bg-[#dcd9cc] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPlatformTab('android')}
                    className={`flex-1 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                      platformTab === 'android'
                        ? 'bg-[#fffdf8] text-[#5b6b54] shadow-sm'
                        : 'text-[#5a5a4e]'
                    }`}
                  >
                    أندرويد / متصفح
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlatformTab('ios')}
                    className={`flex-1 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                      platformTab === 'ios'
                        ? 'bg-[#fffdf8] text-[#5b6b54] shadow-sm'
                        : 'text-[#5a5a4e]'
                    }`}
                  >
                    آيفون / آيباد
                  </button>
                </div>

                {platformTab === 'android' ? (
                  <div className="space-y-2 text-xs text-[#383b31]">
                    <div className="flex items-start gap-2.5 p-2.5 bg-[#f3f0e8] rounded-xl">
                      <span className="w-5 h-5 rounded-full bg-[#5b6b54] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p className="leading-relaxed">
                        اضغط زر القائمة{' '}
                        <MoreVertical className="w-3.5 h-3.5 inline text-[#5b6b54]" /> أعلى المتصفح.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 bg-[#f3f0e8] rounded-xl">
                      <span className="w-5 h-5 rounded-full bg-[#5b6b54] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p className="leading-relaxed">
                        اختر <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة للشاشة الرئيسية»</strong>.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-xs text-[#383b31]">
                    <p className="text-[11px] text-[#5f4e35] bg-[#f1ede1] rounded-lg px-3 py-2 leading-relaxed">
                      في آيفون (Safari) يشترط النظام إتمام التثبيت عبر زر المشاركة:
                    </p>
                    <div className="flex items-start gap-2.5 p-2.5 bg-[#f3f0e8] rounded-xl">
                      <span className="w-5 h-5 rounded-full bg-[#5b6b54] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p className="leading-relaxed">
                        اضغط زر المشاركة <Share className="w-3.5 h-3.5 inline text-[#5b6b54]" /> في Safari.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 bg-[#f3f0e8] rounded-xl">
                      <span className="w-5 h-5 rounded-full bg-[#5b6b54] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p className="leading-relaxed">
                        اختر <strong>«إضافة إلى الصفحة الرئيسية»</strong>{' '}
                        <PlusSquare className="w-3.5 h-3.5 inline text-[#5b6b54]" />.
                      </p>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={closeModal}
                  className="w-full h-10 rounded-xl bg-[#5b6b54] text-white text-xs font-bold hover:bg-[#4a5844] cursor-pointer"
                >
                  حسناً
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
