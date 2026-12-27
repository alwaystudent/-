import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileDown, Loader2, Share2, X } from 'lucide-react';
import { DayPlan, SavedPlan } from '../types/plan';
import { exportOrSharePlanPdf } from '../utils/planPdf';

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
    completedKhatmahDays: number;
    scopeLabel?: string;
  };
}

type ShareScope = 'overall' | 'today' | 'invite';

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
  const [cardNotice, setCardNotice] = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState<'idle' | 'download' | 'share'>('idle');
  const [pdfProgress, setPdfProgress] = useState<string>('');

  const displayTitle = planTitle.trim() || 'خطة تثبيت وإتقان القرآن الكريم';
  const ownerLine = ownerName.trim() ? `باسم: ${ownerName.trim()}` : '';
  const appUrl = typeof window !== 'undefined' ? window.location.href : '';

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
        `إنجاز اليوم ${currentDayPlan.day} (ص ${currentDayPlan.pageRange}):`,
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
        `يشمل خططاً مرنة للمصحف كاملاً أو أي نطاق مخصص، عدادات التكرار، عرض المصحف مع التلاوة الصوتية، المتشابهات اللفظية، وجدول ختم الأسبوعين.`,
        appUrl ? `\nجرّب الخطة الآن: ${appUrl}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    return [
      `${displayTitle}${ownerName.trim() ? ` — ${ownerName.trim()}` : ''}`,
      `التقدم الحالي: ${stats.planPercent}%`,
      `• الأيام المكتملة: ${stats.completedDays} من ${stats.totalDays} يوماً`,
      `• الصفحات المُثبتة: ${stats.memorizedPages} من ${stats.totalPages} صفحة`,
      `• المتشابهات المتقنة: ${stats.masteredMutashabihat} من ${stats.totalMutashabihat}`,
      `• جدول ختم الأسبوعين: ${stats.completedKhatmahDays} من 14 يوماً`,
      appUrl ? `\nتابع خطتك: ${appUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [scope, displayTitle, ownerName, currentDayPlan, stats, appUrl]);

  if (!isOpen) return null;

  const encodedText = encodeURIComponent(shareText);
  const encodedUrl = encodeURIComponent(appUrl);

  const socialLinks = [
    {
      name: 'واتساب',
      href: `https://wa.me/?text=${encodedText}`,
      bg: 'bg-[#476341] hover:bg-[#3d5638] text-white',
    },
    {
      name: 'تيليجرام',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(
        shareText.replace(appUrl, '').trim()
      )}`,
      bg: 'bg-[#1f7db8] hover:bg-[#17689a] text-white',
    },
    {
      name: 'إكس (تويتر)',
      href: `https://twitter.com/intent/tweet?text=${encodedText}`,
      bg: 'bg-[#30332b] hover:bg-[#1f1510] text-white',
    },
    {
      name: 'فيسبوك',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
      bg: 'bg-[#2c5298] hover:bg-[#23437d] text-white',
    },
  ];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: displayTitle,
          text: shareText,
          url: appUrl || undefined,
        });
      } catch {
        // user cancelled share
      }
    } else {
      await handleCopy();
    }
  };

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1080);
    bgGrad.addColorStop(0, '#5b6b54');
    bgGrad.addColorStop(1, '#404c3b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1080);

    // Subtle geometric border frame
    ctx.strokeStyle = 'rgba(227, 195, 120, 0.55)';
    ctx.lineWidth = 3;
    drawRoundRect(ctx, 48, 48, 984, 984, 36);
    ctx.stroke();

    // Inner clean card
    ctx.fillStyle = '#fffdf8';
    drawRoundRect(ctx, 84, 84, 912, 912, 28);
    ctx.fill();

    // Text styling RTL
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';

    // Top kicker
    ctx.fillStyle = '#5b6b54';
    ctx.font = '600 28px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(stats.scopeLabel || 'المصحف كاملاً (الفاتحة ← الناس)', 540, 190);

    // Main title
    ctx.fillStyle = '#30332b';
    ctx.font = '700 48px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(displayTitle.slice(0, 36), 540, 275);

    // Owner name
    if (ownerLine) {
      ctx.fillStyle = '#8d7550';
      ctx.font = '600 34px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(ownerLine, 540, 345);
    }

    // Percentage focal metric
    ctx.fillStyle = '#5b6b54';
    ctx.font = '700 132px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`${stats.planPercent}%`, 540, 520);

    ctx.fillStyle = '#5a5a4e';
    ctx.font = '500 28px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('نسبة الإنجاز في خطة التثبيت والإتقان', 540, 575);

    // Progress bar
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

    // 3 Clean Stat Boxes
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

    // Footer date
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
    setCardNotice('تم تنزيل بطاقة الإنجاز كصورة PNG جاهزة للنشر.');
    window.setTimeout(() => setCardNotice(null), 3500);
  };

  const handlePlanPdf = async (mode: 'download' | 'share') => {
    if (pdfBusy !== 'idle') return;
    setPdfBusy(mode);
    setPdfProgress('جارٍ تجهيز الخطة...');
    try {
      const result = await exportOrSharePlanPdf(activePlan, mode, (curr, total) => {
        setPdfProgress(`جارٍ تجهيز صفحة ${curr} من ${total}...`);
      });
      setCardNotice(result.message);
      window.setTimeout(() => setCardNotice(null), 4500);
    } catch {
      setCardNotice('تعذر إنشاء ملف PDF للخطة. حاول مرة أخرى.');
      window.setTimeout(() => setCardNotice(null), 4000);
    } finally {
      setPdfBusy('idle');
      setPdfProgress('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#23150e]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-[#fffdf8] app-frame-gold rounded-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 flex items-center justify-between border-b border-[#e5e2d6] shrink-0">
          <div>
            <h2 id="share-modal-title" className="text-base font-bold text-[#30332b]">
              مشاركة الخطة والإنجاز
            </h2>
            <p className="text-xs text-[#5c5b4f] mt-0.5">
              انشر تقدمك أو نزّل بطاقة مصوّرة لمشاركتها على المنصات الاجتماعية.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#5a5a4e] hover:bg-[#ecddcb] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Scope Selector */}
          <div className="inline-flex w-full items-center p-1 bg-[#e3dfd3] rounded-lg">
            {(
              [
                { id: 'overall', label: 'التقدم الكلي' },
                { id: 'today', label: `إنجاز اليوم ${currentDayPlan.day}` },
                { id: 'invite', label: 'دعوة للخطة' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`flex-1 py-2 px-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  scope === opt.id
                    ? 'bg-[#fffdf8] text-[#5b6b54] shadow-sm'
                    : 'text-[#5a5a4e] hover:text-[#30332b]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Preview Box */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238]">معاينة نص المشاركة</span>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-6 text-[#373a30] bg-[#faf3e8] border border-[#cbc6b4] rounded-xl p-4">
              {shareText}
            </pre>
          </div>

          {/* Social Buttons */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-[#3f4238]">مشاركة مباشرة على</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`h-10 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center transition-colors whitespace-nowrap ${social.bg}`}
                >
                  {social.name}
                </a>
              ))}
            </div>
          </div>

          {/* PDF Plan Export & Share */}
          <div className="bg-[#ebe7dd] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#5b6b54]">
                مشاركة وتصدير الخطة بصيغة PDF
              </span>
              <span className="text-[11px] text-[#5c5b4f] tabular-nums">
                {stats.totalDays} يوماً · {stats.totalPages} ص
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={pdfBusy !== 'idle'}
                onClick={() => handlePlanPdf('share')}
                className="h-10 px-3 rounded-lg bg-[#5b6b54] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#4a5844] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {pdfBusy === 'share' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                <span>
                  {pdfBusy === 'share' ? pdfProgress || 'جارٍ الإعداد...' : 'مشاركة ملف PDF'}
                </span>
              </button>

              <button
                type="button"
                disabled={pdfBusy !== 'idle'}
                onClick={() => handlePlanPdf('download')}
                className="h-10 px-3 rounded-lg bg-[#fffdf8] text-[#5b6b54] border border-[#5b6b54]/25 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#e7e6dc] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {pdfBusy === 'download' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileDown className="w-4 h-4" />
                )}
                <span>
                  {pdfBusy === 'download' ? pdfProgress || 'جارٍ التصدير...' : 'تنزيل ملف PDF'}
                </span>
              </button>
            </div>
          </div>

          {/* Copy, Native Share, PNG Card Download */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#e5e2d6]">
            <button
              type="button"
              onClick={handleCopy}
              className="h-10 px-3 rounded-lg bg-[#edeae0] text-[#30332b] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#d1ccbc] transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#5b6b54]" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'تم النسخ' : 'نسخ النص'}</span>
            </button>

            <button
              type="button"
              onClick={handleNativeShare}
              className="h-10 px-3 rounded-lg bg-[#edeae0] text-[#30332b] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#d1ccbc] transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>مشاركة سريعة</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCard}
              className="h-10 px-3 rounded-lg bg-[#a88c62] text-[#2b2e26] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#9a6935] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>بطاقة صورة</span>
            </button>
          </div>

          {cardNotice && (
            <div className="rounded-lg px-3.5 py-2.5 text-xs font-medium bg-[#e7e6dc] text-[#5b6b54] flex items-center gap-2">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{cardNotice}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
