import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileDown,
  FileText,
  Loader2,
  Mail,
  MessageCircle,
  RefreshCw,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { DayPlan, SavedPlan } from '../types/plan';
import {
  canSharePdfFile,
  formatPdfSize,
  generatePlanPdfFile,
  triggerBlobDownload,
} from '../utils/planPdf';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  activePlan: SavedPlan;
  ownerName: string;
  planTitle: string;
  currentDayPlan: DayPlan;
  stats: {
    completedDays: number;
    totalDays: number;
    completedSessions: number;
    totalSessions: number;
    memorizedPages: number;
    totalPages: number;
    planPercent: number;
    masteredMutashabihat: number;
    totalMutashabihat: number;
    scopeLabel?: string;
  };
}

type ShareScope = 'overall' | 'today' | 'invite';

interface CachedPdf {
  file: File;
  blob: Blob;
  fileName: string;
  pageCount: number;
  canNativeShareFile: boolean;
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function ShareModal({
  isOpen,
  onClose,
  activePlan,
  ownerName,
  planTitle,
  currentDayPlan,
  stats,
}: ShareModalProps) {
  const [scope, setScope] = useState<ShareScope>('overall');
  const [copied, setCopied] = useState(false);
  const [cardNotice, setCardNotice] = useState<{ text: string; tone?: 'ok' | 'err' } | null>(null);
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'generating' | 'ready' | 'error'>('idle');
  const [pdfProgress, setPdfProgress] = useState<string>('');
  const [cachedPdf, setCachedPdf] = useState<CachedPdf | null>(null);
  const [showTextPreview, setShowTextPreview] = useState(false);
  const [isSharingNative, setIsSharingNative] = useState(false);
  const noticeTimerRef = useRef<number | null>(null);
  const genTokenRef = useRef(0);

  const displayTitle = planTitle.trim() || 'خطة تثبيت وإتقان القرآن الكريم';
  const ownerLine = ownerName.trim() ? `باسم: ${ownerName.trim()}` : '';
  const appUrl = typeof window !== 'undefined' ? window.location.href : '';

  const showNotice = (text: string, tone: 'ok' | 'err' = 'ok', duration = 4500) => {
    setCardNotice({ text, tone });
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setCardNotice(null);
      noticeTimerRef.current = null;
    }, duration);
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const preparePdf = async () => {
    const token = ++genTokenRef.current;
    setPdfStatus('generating');
    setPdfProgress('جارٍ تجهيز الخطة...');
    try {
      const result = await generatePlanPdfFile(activePlan, (curr, total) => {
        if (genTokenRef.current === token) {
          setPdfProgress(`صفحة ${curr} من ${total}...`);
        }
      });
      if (genTokenRef.current !== token) return;
      const ready: CachedPdf = {
        ...result,
        canNativeShareFile: canSharePdfFile(result.file),
      };
      setCachedPdf(ready);
      setPdfStatus('ready');
      setPdfProgress('');
    } catch {
      if (genTokenRef.current !== token) return;
      setPdfStatus('error');
      setPdfProgress('');
      showNotice('تعذر إنشاء ملف PDF للخطة. اضغط إعادة المحاولة.', 'err');
    }
  };

  // Pre-generate PDF when modal opens so clicking Share preserves the browser's user gesture
  useEffect(() => {
    if (!isOpen) return;
    setCachedPdf(null);
    setCardNotice(null);
    setShowTextPreview(false);
    void preparePdf();
    return () => {
      genTokenRef.current += 1;
    };
  }, [isOpen, activePlan.id]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const shareText = useMemo(() => {
    if (scope === 'today') {
      const sessionLines = Object.entries(activePlan.settings.sessions)
        .filter(([, cfg]) => cfg.enabled)
        .map(([key, cfg]) => {
          const text =
            currentDayPlan.sessions[key]?.newText ||
            (currentDayPlan.pageRange ? `صفحات اليوم (${currentDayPlan.pageRange})` : 'مراجعة وتثبيت');
          return `• ${cfg.title}: ${text}`;
        });
      return [
        `${displayTitle}${ownerName.trim() ? ` — ${ownerName.trim()}` : ''}`,
        `مرفق ملف الخطة بصيغة PDF · إنجاز اليوم ${currentDayPlan.day} (ص ${currentDayPlan.pageRange}):`,
        ...sessionLines,
        `نسبة التقدم الكلية: ${stats.planPercent}% (${stats.completedDays}/${stats.totalDays} يوماً).`,
        appUrl ? `\nرابط التطبيق: ${appUrl}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    if (scope === 'invite') {
      return [
        `تطبيق تفاعلي مميز لـ ${displayTitle}${stats.scopeLabel ? ` (${stats.scopeLabel})` : ''}.`,
        `مرفق جدول الخطة كاملاً بصيغة PDF للمتابعة اليومية والتكرار.`,
        appUrl ? `\nافتح الخطة التفاعلية: ${appUrl}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    return [
      `${displayTitle}${ownerName.trim() ? ` — ${ownerName.trim()}` : ''}`,
      `مرفق ملف الخطة كاملاً بصيغة PDF (${stats.totalDays} يوماً · ${stats.totalPages} صفحة).`,
      `التقدم الحالي: ${stats.planPercent}%`,
      `• الأيام المكتملة: ${stats.completedDays} من ${stats.totalDays} يوماً`,
      `• الصفحات المُثبتة: ${stats.memorizedPages} من ${stats.totalPages} صفحة`,
      `• المتشابهات المتقنة: ${stats.masteredMutashabihat} من ${stats.totalMutashabihat}`,
      appUrl ? `\nرابط التطبيق: ${appUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [scope, displayTitle, ownerName, activePlan.settings.sessions, currentDayPlan, stats, appUrl]);

  if (!isOpen) return null;

  const encodedText = encodeURIComponent(shareText);
  const encodedUrl = encodeURIComponent(appUrl);
  const encodedTitle = encodeURIComponent(displayTitle);
  const textWithoutUrl = appUrl ? shareText.replace(appUrl, '').trim() : shareText;

  const socialPlatforms = [
    {
      id: 'whatsapp',
      name: 'واتساب',
      href: `https://wa.me/?text=${encodedText}`,
      bg: 'bg-[#256b45] hover:bg-[#1e5738] text-white',
      icon: MessageCircle,
    },
    {
      id: 'telegram',
      name: 'تيليجرام',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(textWithoutUrl)}`,
      bg: 'bg-[#1b75a8] hover:bg-[#155f88] text-white',
      icon: Send,
    },
    {
      id: 'x',
      name: 'إكس (تويتر)',
      href: `https://twitter.com/intent/tweet?text=${encodedText}`,
      bg: 'bg-[#252822] hover:bg-[#151714] text-white',
      icon: Share2,
    },
    {
      id: 'facebook',
      name: 'فيسبوك',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
      bg: 'bg-[#294f94] hover:bg-[#203f77] text-white',
      icon: Share2,
    },
    {
      id: 'linkedin',
      name: 'لينكدإن',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      bg: 'bg-[#1f5c87] hover:bg-[#184a6d] text-white',
      icon: Share2,
    },
    {
      id: 'email',
      name: 'البريد',
      href: `mailto:?subject=${encodedTitle}&body=${encodedText}`,
      bg: 'bg-[#6b5a42] hover:bg-[#574935] text-white',
      icon: Mail,
    },
  ];

  // Must remain synchronous up to navigator.share() so the browser keeps user activation alive
  const triggerNativePdfShare = (platformLabel?: string): boolean => {
    if (!cachedPdf || !cachedPdf.canNativeShareFile) return false;
    setIsSharingNative(true);
    navigator
      .share({
        title: displayTitle,
        text: shareText,
        files: [cachedPdf.file],
      })
      .then(() => {
        showNotice(
          platformLabel
            ? `تمت مشاركة ملف PDF عبر نافذة المشاركة — اختر ${platformLabel}.`
            : `تمت مشاركة ملف PDF لخطة «${displayTitle}» بنجاح.`
        );
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          showNotice('تم إلغاء نافذة المشاركة.');
          return;
        }
        // Fallback: download PDF immediately if native share fails at runtime
        triggerBlobDownload(cachedPdf.blob, cachedPdf.fileName);
        showNotice('تم تنزيل ملف PDF — يمكنك إرفاقه مباشرة في التطبيق المطلوب.');
      })
      .finally(() => {
        setIsSharingNative(false);
      });
    return true;
  };

  const handlePrimaryPdfShare = () => {
    if (pdfStatus === 'generating') return;
    if (pdfStatus !== 'ready' || !cachedPdf) {
      void preparePdf();
      return;
    }
    if (cachedPdf.canNativeShareFile) {
      triggerNativePdfShare();
      return;
    }
    triggerBlobDownload(cachedPdf.blob, cachedPdf.fileName);
    showNotice(
      `تم تنزيل ملف PDF (${cachedPdf.pageCount} صفحات). اختر موقع التواصل أدناه ثم أرفق الملف المُنزّل.`
    );
  };

  const handleDownloadPdf = () => {
    if (!cachedPdf) {
      if (pdfStatus !== 'generating') void preparePdf();
      return;
    }
    triggerBlobDownload(cachedPdf.blob, cachedPdf.fileName);
    showNotice(`تم تنزيل ملف PDF للخطة بنجاح (${cachedPdf.pageCount} صفحات).`);
  };

  const handleSocialClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    platformName: string
  ) => {
    if (!cachedPdf) {
      // Allow web link to proceed while preparing PDF, or prompt politely
      if (pdfStatus === 'generating') {
        showNotice(`تم فتح ${platformName} — سيكتمل تجهيز ملف PDF بعد لحظات للتنزيل.`);
      }
      return;
    }

    // On devices supporting native PDF file sharing (iOS/Android/supported browsers),
    // open the OS share sheet synchronously WITH the real PDF file attached.
    if (cachedPdf.canNativeShareFile) {
      e.preventDefault();
      triggerNativePdfShare(platformName);
      return;
    }

    // On desktop browsers where URL schemes cannot attach local PDFs,
    // immediately download the ready PDF AND let the anchor open the social platform naturally.
    triggerBlobDownload(cachedPdf.blob, cachedPdf.fileName);
    showNotice(
      `تم تنزيل ملف PDF وفتح ${platformName} — أرفق الملف المُنزّل داخل المنشور أو المحادثة.`,
      'ok',
      6000
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    showNotice('تم نسخ نص المشاركة بنجاح.');
    window.setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1080);
    bgGrad.addColorStop(0, '#5b6b54');
    bgGrad.addColorStop(1, '#404c3b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.strokeStyle = 'rgba(227, 195, 120, 0.55)';
    ctx.lineWidth = 3;
    drawRoundRect(ctx, 48, 48, 984, 984, 36);
    ctx.stroke();

    ctx.fillStyle = '#fffdf8';
    drawRoundRect(ctx, 84, 84, 912, 912, 28);
    ctx.fill();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';

    ctx.fillStyle = '#5b6b54';
    ctx.font = '600 28px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(stats.scopeLabel || 'المصحف كاملاً (الفاتحة ← الناس)', 540, 190);

    ctx.fillStyle = '#30332b';
    ctx.font = '700 48px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(displayTitle.slice(0, 36), 540, 275);

    if (ownerLine) {
      ctx.fillStyle = '#8d7550';
      ctx.font = '600 34px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(ownerLine, 540, 345);
    }

    ctx.fillStyle = '#5b6b54';
    ctx.font = '700 132px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`${stats.planPercent}%`, 540, 520);

    ctx.fillStyle = '#5a5a4e';
    ctx.font = '500 28px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('نسبة الإنجاز في خطة التثبيت والإتقان', 540, 575);

    const barX = 160;
    const barY = 615;
    const barW = 760;
    const barH = 26;
    ctx.fillStyle = '#e9dcc8';
    drawRoundRect(ctx, barX, barY, barW, barH, 13);
    ctx.fill();

    const fillW = Math.max(26, Math.round((stats.planPercent / 100) * barW));
    ctx.fillStyle = '#5b6b54';
    drawRoundRect(ctx, barX + (barW - fillW), barY, fillW, barH, 13);
    ctx.fill();

    const boxY = 700;
    const boxes = [
      { label: 'الأيام المكتملة', value: `${stats.completedDays} / ${stats.totalDays}` },
      { label: 'الصفحات المُثبتة', value: `${stats.memorizedPages} / ${stats.totalPages}` },
      {
        label: 'المتشابهات المتقنة',
        value: `${stats.masteredMutashabihat} / ${stats.totalMutashabihat}`,
      },
    ];
    boxes.forEach((b, idx) => {
      const boxW = 240;
      const gap = 20;
      const totalW = boxW * 3 + gap * 2;
      const startX = (1080 - totalW) / 2;
      const x = startX + (2 - idx) * (boxW + gap);

      ctx.fillStyle = '#ebe7dd';
      drawRoundRect(ctx, x, boxY, boxW, 150, 18);
      ctx.fill();

      ctx.fillStyle = '#30332b';
      ctx.font = '700 40px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(b.value, x + boxW / 2, boxY + 72);

      ctx.fillStyle = '#5c5b4f';
      ctx.font = '500 22px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(b.label, x + boxW / 2, boxY + 118);
    });

    const today = new Intl.DateTimeFormat('ar-SA-u-nu-latn', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date());
    ctx.fillStyle = '#756252';
    ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(today, 540, 935);

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `quran-progress-card-${stats.completedDays}-of-${stats.totalDays}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showNotice('تم تنزيل بطاقة الإنجاز كصورة PNG جاهزة للنشر.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1f241c]/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-[#fffdf8] border-2 border-[#bdb39c] border-t-[4px] border-t-[#4f5e48] rounded-2xl overflow-hidden max-h-[92vh] flex flex-col shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 flex items-start justify-between gap-3 border-b border-[#e5e2d6] bg-[#f9f5ec] shrink-0">
          <div className="min-w-0">
            <h2 id="share-modal-title" className="text-base sm:text-lg font-bold text-[#1f241c] truncate">
              مشاركة الخطة بصيغة PDF
            </h2>
            <p className="text-xs sm:text-sm text-[#464b40] mt-0.5 truncate">
              {displayTitle} · {stats.totalDays} يوماً · {stats.totalPages} صفحة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المشاركة"
            className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-[#3f4238] hover:bg-[#e7e1d1] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Primary PDF File Ready & Share Card */}
          <div className="bg-[#f4efe2] border border-[#cfc4ab] rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-[#4f5e48] text-[#faf8f1] inline-flex items-center justify-center shrink-0">
                {pdfStatus === 'generating' ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <FileText className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-[#1f241c] truncate">
                  {pdfStatus === 'generating'
                    ? 'جارٍ تجهيز ملف PDF للخطة...'
                    : pdfStatus === 'ready' && cachedPdf
                      ? 'ملف PDF جاهز للمشاركة'
                      : pdfStatus === 'error'
                        ? 'تعذر تجهيز ملف PDF'
                        : 'تجهيز ملف PDF'}
                </div>
                <div className="text-xs text-[#464b40] tabular-nums truncate mt-0.5">
                  {pdfStatus === 'generating'
                    ? pdfProgress || 'يرجى الانتظار لحظات...'
                    : pdfStatus === 'ready' && cachedPdf
                      ? `${cachedPdf.pageCount} صفحات · ${formatPdfSize(cachedPdf.blob.size)}`
                      : 'اضغط إعادة المحاولة لتجهيز الملف.'}
                </div>
              </div>
              {pdfStatus === 'error' && (
                <button
                  type="button"
                  onClick={() => void preparePdf()}
                  className="h-9 px-3 rounded-lg bg-[#fffdf8] border border-[#b9a276] text-[#1f241c] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#f2e8d2] cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>إعادة</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={pdfStatus === 'generating' || isSharingNative}
                onClick={handlePrimaryPdfShare}
                className="min-h-[46px] px-4 rounded-lg bg-[#4f5e48] hover:bg-[#3f4d39] text-[#faf8f1] text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {pdfStatus === 'generating' || isSharingNative ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                <span>
                  {pdfStatus === 'generating'
                    ? 'جارٍ التجهيز...'
                    : cachedPdf?.canNativeShareFile
                      ? 'مشاركة PDF الآن'
                      : 'تنزيل ومشاركة PDF'}
                </span>
              </button>

              <button
                type="button"
                disabled={pdfStatus === 'generating' || !cachedPdf}
                onClick={handleDownloadPdf}
                className="min-h-[46px] px-4 rounded-lg bg-[#fffdf8] border border-[#b9a276] text-[#1f241c] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#f2e8d2] disabled:opacity-55 transition-colors cursor-pointer"
              >
                <FileDown className="w-4 h-4 text-[#4f5e48]" />
                <span>تنزيل ملف PDF</span>
              </button>
            </div>
          </div>

          {/* Social Platforms Grid */}
          <div className="space-y-2.5">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-bold text-[#1f241c]">
                المشاركة على مواقع التواصل
              </span>
              <span className="text-xs text-[#464b40] leading-relaxed">
                {cachedPdf?.canNativeShareFile
                  ? 'اضغط أي منصة لإرسال ملف PDF مرفقاً مباشرة عبر نافذة المشاركة في جهازك.'
                  : 'عند الضغط على أي منصة يتم تنزيل ملف PDF تلقائياً وفتح المنصة لإرفاقه مباشرة.'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {socialPlatforms.map((platform) => {
                const Icon = platform.icon;
                return (
                  <a
                    key={platform.id}
                    href={platform.href}
                    target={platform.id === 'email' ? undefined : '_blank'}
                    rel={platform.id === 'email' ? undefined : 'noopener noreferrer'}
                    onClick={(e) => handleSocialClick(e, platform.name)}
                    className={`min-h-[44px] px-3 rounded-lg text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${platform.bg}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{platform.name}</span>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Accompaniment Text Scope & Optional Preview */}
          <div className="space-y-2.5 pt-2 border-t border-[#e5e2d6]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#3f4238]">الرسالة المرفقة مع الملف</span>
              <button
                type="button"
                onClick={() => setShowTextPreview((v) => !v)}
                className="text-xs font-semibold text-[#4f5e48] hover:underline cursor-pointer"
              >
                {showTextPreview ? 'إخفاء النص' : 'معاينة النص'}
              </button>
            </div>

            <div className="inline-flex w-full items-center p-1 bg-[#e8e3d6] rounded-lg gap-1">
              {(
                [
                  { id: 'overall', label: 'التقدم الكلي' },
                  { id: 'today', label: `اليوم ${currentDayPlan.day}` },
                  { id: 'invite', label: 'دعوة للخطة' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScope(opt.id)}
                  className={`flex-1 min-h-[38px] px-2 rounded-md text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    scope === opt.id
                      ? 'bg-[#fffdf8] text-[#1f241c] shadow-xs'
                      : 'text-[#464b40] hover:text-[#1f241c]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {showTextPreview && (
              <pre className="whitespace-pre-wrap font-sans text-xs leading-6 text-[#1f241c] bg-[#faf3e8] border border-[#cbc6b4] rounded-xl p-3.5">
                {shareText}
              </pre>
            )}
          </div>

          {/* Secondary Utilities */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] px-3 rounded-lg bg-[#edeae0] text-[#1f241c] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#ddd7c6] transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#4f5e48]" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'تم النسخ' : 'نسخ النص'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCard}
              className="min-h-[44px] px-3 rounded-lg bg-[#dfd2b6] text-[#1f241c] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#d3c29d] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>بطاقة صورة</span>
            </button>
          </div>

          {cardNotice && (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-lg px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border ${
                cardNotice.tone === 'err'
                  ? 'bg-[#fbf1f1] border-[#e7c5c5] text-[#8f2424]'
                  : 'bg-[#e8eee3] border-[#c2cebb] text-[#2f402a]'
              }`}
            >
              {cardNotice.tone !== 'err' && <Check className="w-4 h-4 shrink-0" />}
              <span>{cardNotice.text}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
