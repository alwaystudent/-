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
      ? 'h-9 px-3 bg-[#c29124] text-[#11241d] hover:bg-[#d6a536] border border-[#a87c1a]/40 shadow-xs text-xs font-bold'
      : variant === 'primary'
        ? 'h-10 px-4 bg-gradient-to-l from-[#0d4234] to-[#155d49] text-white hover:from-[#093026] hover:to-[#0d4234] shadow-sm text-sm font-semibold'
        : variant === 'subtle'
          ? 'h-10 px-4 bg-[#fbf3df] border border-[#dec17b] text-[#78510d] hover:bg-[#f4e4bd] text-sm font-semibold'
          : 'h-10 px-4 bg-[#fffdf8] border border-[#d6c9a9] text-[#0d4234] hover:bg-[#f2ebd9] text-sm font-semibold';

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={`rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e3c378] ${buttonClasses} ${className}`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081d17]/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="direct-install-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-sm bg-[#fffdf8] app-frame-gold rounded-2xl overflow-hidden">
            {/* Clean Modal Top */}
            <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src="/pwa-192x192.png"
                  alt="أيقونة خطة الإتقان"
                  className="w-14 h-14 rounded-2xl border border-[#e3dac4] shrink-0 object-cover"
                />
                <div className="min-w-0 space-y-0.5">
                  <h2
                    id="direct-install-title"
                    className="text-base font-bold text-[#1c2420] truncate"
                  >
                    خطة تثبيت وإتقان القرآن
                  </h2>
                  <p className="text-xs text-[#5b665e]">
                    يعمل بدون إنترنت · شاشة كاملة
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#5b665e] hover:bg-[#efe8d8] shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {step === 'confirm' && (
              <div className="px-5 pb-5 pt-2 space-y-5">
                <p className="text-sm text-[#34423a] leading-relaxed">
                  هل تريد تثبيت التطبيق مباشرة على الشاشة الرئيسية لجهازك للوصول السريع في أي وقت؟
                </p>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDirectInstall}
                    className="flex-1 h-11 rounded-xl bg-gradient-to-l from-[#0d4234] to-[#155d49] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:from-[#093026] hover:to-[#0d4234] disabled:opacity-60 transition-all cursor-pointer shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>{busy ? 'جاري التثبيت...' : 'تثبيت'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="h-11 px-5 rounded-xl bg-[#efe8d8] text-[#38463e] text-sm font-semibold hover:bg-[#e2dac6] transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}

            {step === 'done' && (
              <div className="px-5 pb-6 pt-3 text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-[#e3ede6] text-[#0d4234] mx-auto flex items-center justify-center">
                  <Check className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-[#0d4234]">تم التثبيت بنجاح</p>
                <p className="text-xs text-[#5b665e]">ستجد التطبيق الآن على الشاشة الرئيسية.</p>
              </div>
            )}

            {step === 'fallback' && (
              <div className="px-5 pb-5 pt-1 space-y-4">
                {isInIframe && !isIOS && (
                  <div className="bg-[#fbf3df] border border-[#e1c78e] rounded-xl p-3 space-y-2.5">
                    <p className="text-xs text-[#78500c] leading-relaxed">
                      أنت تشاهد التطبيق داخل نافذة معاينة. افتحه في صفحة مستقلة لتظهر نافذة التثبيت المباشرة بضغطة واحدة.
                    </p>
                    <a
                      href={currentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-9 rounded-lg bg-[#996c14] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#7d540d]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>فتح في صفحة مستقلة للتثبيت</span>
                    </a>
                  </div>
                )}

                <div className="inline-flex w-full items-center p-1 bg-[#e9e0cc] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPlatformTab('android')}
                    className={`flex-1 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                      platformTab === 'android'
                        ? 'bg-[#fffdf8] text-[#0d4234] shadow-sm'
                        : 'text-[#58635b]'
                    }`}
                  >
                    جالاكسي / أندرويد
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlatformTab('ios')}
                    className={`flex-1 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                      platformTab === 'ios'
                        ? 'bg-[#fffdf8] text-[#0d4234] shadow-sm'
                        : 'text-[#58635b]'
                    }`}
                  >
                    آيفون / آيباد
                  </button>
                </div>

                {platformTab === 'android' ? (
                  <div className="space-y-2.5 text-xs text-[#26332c]">
                    <div className="flex items-start gap-2.5 p-3 bg-[#f9f5eb] rounded-xl">
                      <span className="w-6 h-6 rounded-full bg-[#0d4234] text-white font-bold inline-flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p className="leading-relaxed">
                        من متصفح Chrome أو Samsung Internet، اضغط زر القائمة{' '}
                        <MoreVertical className="w-3.5 h-3.5 inline text-[#0d4234]" /> بالأعلى.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 p-3 bg-[#f9f5eb] rounded-xl">
                      <span className="w-6 h-6 rounded-full bg-[#0d4234] text-white font-bold inline-flex items-center justify-center shrink-0">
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
                  <div className="space-y-2.5 text-xs text-[#26332c]">
                    <p className="text-[11px] text-[#78500c] bg-[#fbf3df] rounded-lg px-3 py-2 leading-relaxed">
                      في آيفون (Safari) يشترط نظام Apple إتمام التثبيت عبر خطوتي Safari التاليتين:
                    </p>
                    <div className="flex items-start gap-2.5 p-3 bg-[#f9f5eb] rounded-xl">
                      <span className="w-6 h-6 rounded-full bg-[#0d4234] text-white font-bold inline-flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p className="leading-relaxed">
                        اضغط زر المشاركة <Share className="w-3.5 h-3.5 inline text-[#0d4234]" />{' '}
                        في شريط Safari السفلي.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 p-3 bg-[#f9f5eb] rounded-xl">
                      <span className="w-6 h-6 rounded-full bg-[#0d4234] text-white font-bold inline-flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p className="leading-relaxed">
                        اختر <strong>«إضافة إلى الصفحة الرئيسية»</strong>{' '}
                        <PlusSquare className="w-3.5 h-3.5 inline text-[#0d4234]" /> ثم اضغط{' '}
                        <strong>«إضافة»</strong>.
                      </p>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full h-10 rounded-xl bg-[#0d4234] text-white text-xs font-bold hover:bg-[#093026] cursor-pointer"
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
