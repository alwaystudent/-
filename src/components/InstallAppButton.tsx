import React, { useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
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

export function InstallAppButton({
  variant = 'secondary',
  label = 'تثبيت',
  className = '',
}: InstallAppButtonProps) {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'confirm' | 'fallback' | 'done'>('confirm');
  const [platformTab, setPlatformTab] = useState<'android' | 'ios'>(() =>
    isIOS ? 'ios' : 'android'
  );
  const [busy, setBusy] = useState(false);

  // Already running as a standalone installed app
  if (isInstalled) return null;

  const handleOpen = () => {
    setStep('confirm');
    setPlatformTab(isIOS ? 'ios' : 'android');
    setOpen(true);
  };

  const handleDirectInstall = async () => {
    if (isInstallable) {
      setBusy(true);
      const outcome = await install();
      setBusy(false);
      if (outcome === 'accepted') {
        setStep('done');
        window.setTimeout(() => setOpen(false), 1800);
        return;
      }
      if (outcome === 'dismissed') {
        return;
      }
    }
    // If no native browser prompt is available (iOS Safari, iframe preview, or already dismissed)
    setPlatformTab(isIOS ? 'ios' : 'android');
    setStep('fallback');
  };

  const buttonClasses =
    variant === 'header'
      ? 'h-9 px-3 bg-[#b8844c] text-[#2b1c12] hover:bg-[#ca9c60] border border-[#946431]/40 shadow-xs text-xs font-bold'
      : variant === 'primary'
        ? 'h-10 px-4 bg-gradient-to-l from-[#5a3825] to-[#6d452c] text-white hover:from-[#432819] hover:to-[#5a3825] shadow-sm text-sm font-semibold'
        : variant === 'subtle'
          ? 'h-10 px-4 bg-[#f8efdf] border border-[#dec296] text-[#6b441f] hover:bg-[#eedab8] text-sm font-semibold'
          : 'h-10 px-4 bg-[#fffbf4] border border-[#ceb695] text-[#5a3825] hover:bg-[#efe1ce] text-sm font-semibold';

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={`rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4c493] ${buttonClasses} ${className}`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#24150d]/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="direct-install-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-sm bg-[#fffbf4] app-frame-gold rounded-2xl overflow-hidden">
            {/* Clean Modal Top */}
            <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src="/pwa-192x192.png"
                  alt="أيقونة خطة الإتقان"
                  className="w-14 h-14 rounded-2xl border border-[#ddcab1] shrink-0 object-cover"
                />
                <div className="min-w-0 space-y-0.5">
                  <h2
                    id="direct-install-title"
                    className="text-base font-bold text-[#2b1e16] truncate"
                  >
                    خطة تثبيت وإتقان القرآن
                  </h2>
                  <p className="text-xs text-[#634f40]">
                    يعمل بدون إنترنت · شاشة كاملة
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#634f40] hover:bg-[#ece0ce] shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {step === 'confirm' && (
              <div className="px-5 pb-5 pt-2 space-y-5">
                <p className="text-sm text-[#453327] leading-relaxed">
                  هل تريد تثبيت التطبيق مباشرة على الشاشة الرئيسية لجهازك للوصول السريع في أي وقت؟
                </p>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDirectInstall}
                    className="flex-1 h-11 rounded-xl bg-gradient-to-l from-[#5a3825] to-[#6d452c] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:from-[#432819] hover:to-[#5a3825] disabled:opacity-60 transition-all cursor-pointer shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>{busy ? 'جاري التثبيت...' : 'تثبيت'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="h-11 px-5 rounded-xl bg-[#ece0ce] text-[#4a372a] text-sm font-semibold hover:bg-[#dcc9b0] transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}

            {step === 'done' && (
              <div className="px-5 pb-6 pt-3 text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-[#e7eadd] text-[#5a3825] mx-auto flex items-center justify-center">
                  <Check className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-[#5a3825]">تم التثبيت بنجاح</p>
                <p className="text-xs text-[#634f40]">ستجد التطبيق الآن على الشاشة الرئيسية.</p>
              </div>
            )}

            {step === 'fallback' && (
              <div className="px-5 pb-5 pt-1 space-y-4">
                {isInIframe && !isIOS && (
                  <div className="bg-[#f8efdf] border border-[#dec194] rounded-xl p-3 space-y-2.5">
                    <p className="text-xs text-[#6b441f] leading-relaxed">
                      أنت تشاهد التطبيق داخل نافذة معاينة. افتحه في صفحة مستقلة لتظهر نافذة التثبيت المباشرة بضغطة واحدة.
                    </p>
                    <a
                      href={currentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-9 rounded-lg bg-[#8a5e2c] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#704820]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>فتح في صفحة مستقلة للتثبيت</span>
                    </a>
                  </div>
                )}

                <div className="inline-flex w-full items-center p-1 bg-[#e5d5bf] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPlatformTab('android')}
                    className={`flex-1 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                      platformTab === 'android'
                        ? 'bg-[#fffbf4] text-[#5a3825] shadow-sm'
                        : 'text-[#624e3f]'
                    }`}
                  >
                    جالاكسي / أندرويد
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlatformTab('ios')}
                    className={`flex-1 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                      platformTab === 'ios'
                        ? 'bg-[#fffbf4] text-[#5a3825] shadow-sm'
                        : 'text-[#624e3f]'
                    }`}
                  >
                    آيفون / آيباد
                  </button>
                </div>

                {platformTab === 'android' ? (
                  <div className="space-y-2.5 text-xs text-[#3a2a20]">
                    <div className="flex items-start gap-2.5 p-3 bg-[#f8f0e4] rounded-xl">
                      <span className="w-6 h-6 rounded-full bg-[#5a3825] text-white font-bold inline-flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p className="leading-relaxed">
                        من متصفح Chrome أو Samsung Internet، اضغط زر القائمة{' '}
                        <MoreVertical className="w-3.5 h-3.5 inline text-[#5a3825]" /> بالأعلى.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 p-3 bg-[#f8f0e4] rounded-xl">
                      <span className="w-6 h-6 rounded-full bg-[#5a3825] text-white font-bold inline-flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p className="leading-relaxed">
                        اختر <strong>«تثبيت التطبيق»</strong> أو{' '}
                        <strong>«إضافة إلى الشاشة الرئيسية»</strong> ثم اضغط{' '}
                        <strong>«تثبيت»</strong>.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5 text-xs text-[#3a2a20]">
                    <p className="text-[11px] text-[#6b441f] bg-[#f8efdf] rounded-lg px-3 py-2 leading-relaxed">
                      في آيفون (Safari) يشترط نظام Apple إتمام التثبيت عبر خطوتي Safari التاليتين:
                    </p>
                    <div className="flex items-start gap-2.5 p-3 bg-[#f8f0e4] rounded-xl">
                      <span className="w-6 h-6 rounded-full bg-[#5a3825] text-white font-bold inline-flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p className="leading-relaxed">
                        اضغط زر المشاركة <Share className="w-3.5 h-3.5 inline text-[#5a3825]" />{' '}
                        في شريط Safari السفلي.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 p-3 bg-[#f8f0e4] rounded-xl">
                      <span className="w-6 h-6 rounded-full bg-[#5a3825] text-white font-bold inline-flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p className="leading-relaxed">
                        اختر <strong>«إضافة إلى الصفحة الرئيسية»</strong>{' '}
                        <PlusSquare className="w-3.5 h-3.5 inline text-[#5a3825]" /> ثم اضغط{' '}
                        <strong>«إضافة»</strong>.
                      </p>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full h-10 rounded-xl bg-[#5a3825] text-white text-xs font-bold hover:bg-[#432819] cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
