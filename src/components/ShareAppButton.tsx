import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Image as ImageIcon,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { APP_INFO } from '../config/appInfo';
import { useI18n } from '../i18n';

interface ShareAppButtonProps {
  variant?: 'header' | 'sidebar' | 'hero' | 'secondary';
  className?: string;
}

function getCleanShareUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const u = new URL(window.location.href);
    u.searchParams.delete('install');
    u.hash = '';
    return u.toString();
  } catch {
    return window.location.origin || window.location.href;
  }
}

function drawRoundedRect(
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

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

export function ShareAppButton({
  variant = 'header',
  className = '',
}: ShareAppButtonProps) {
  const { t, isRTL } = useI18n();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [savingCard, setSavingCard] = useState(false);

  const shareUrl = open ? getCleanShareUrl() : '';
  const promoText = t('appShare.promoText');
  const fullMessage = shareUrl ? `${promoText}\n${shareUrl}` : promoText;
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const showTempNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3500);
  };

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(fullMessage);
      } else {
        const ta = document.createElement('textarea');
        ta.value = fullMessage;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      showTempNotice(t('appShare.copied'));
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      showTempNotice(t('appShare.copied'));
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: t('app.fullName'),
        text: promoText,
        url: shareUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  const handleSavePromoCard = async () => {
    setSavingCard(true);
    try {
      const width = 1080;
      const height = 1080;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no-ctx');

      // Calm olive-sage background gradient
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#4f5e48');
      bg.addColorStop(0.55, '#5b6b54');
      bg.addColorStop(1, '#364132');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Soft warm frame inside
      ctx.strokeStyle = 'rgba(220, 202, 165, 0.55)';
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 36);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(220, 202, 165, 0.22)';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 68, 68, width - 136, height - 136, 26);
      ctx.stroke();

      // Inner parchment panel
      ctx.fillStyle = '#fffdf8';
      drawRoundedRect(ctx, 96, 130, width - 192, height - 260, 32);
      ctx.fill();

      // Top gold accent strip on card
      ctx.fillStyle = '#a88c62';
      drawRoundedRect(ctx, 96, 130, width - 192, 16, 8);
      ctx.fill();

      // Optional logo centered
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('logo-load'));
          img.src = '/logo.png';
        });
        ctx.save();
        drawRoundedRect(ctx, width / 2 - 78, 200, 156, 156, 32);
        ctx.clip();
        ctx.drawImage(img, width / 2 - 78, 200, 156, 156);
        ctx.restore();
        ctx.strokeStyle = '#cbb589';
        ctx.lineWidth = 5;
        drawRoundedRect(ctx, width / 2 - 78, 200, 156, 156, 32);
        ctx.stroke();
      } catch {
        // Fallback badge if logo cannot load
        ctx.fillStyle = '#5b6b54';
        drawRoundedRect(ctx, width / 2 - 72, 204, 144, 144, 28);
        ctx.fill();
      }

      ctx.textAlign = 'center';
      ctx.direction = isRTL ? 'rtl' : 'ltr';

      // App Title
      ctx.fillStyle = '#283324';
      ctx.font = 'bold 54px "IBM Plex Sans Arabic", "Inter", system-ui, sans-serif';
      ctx.fillText(t('app.fullName'), width / 2, 438);

      // Divider
      ctx.fillStyle = '#cbb589';
      ctx.fillRect(width / 2 - 110, 470, 220, 4);

      // Tagline
      ctx.fillStyle = '#5b6b54';
      ctx.font = 'bold 30px "IBM Plex Sans Arabic", "Inter", system-ui, sans-serif';
      ctx.fillText(t('appShare.cardTagline'), width / 2, 535);

      // Body Promo Copy
      ctx.fillStyle = '#464b40';
      ctx.font = '26px "IBM Plex Sans Arabic", "Inter", system-ui, sans-serif';
      const bodyLines = wrapLines(ctx, promoText, width - 290, 4);
      let y = 610;
      for (const line of bodyLines) {
        ctx.fillText(line, width / 2, y);
        y += 44;
      }

      // Bottom CTA Pill
      ctx.fillStyle = '#5b6b54';
      drawRoundedRect(ctx, width / 2 - 220, 815, 440, 72, 18);
      ctx.fill();
      ctx.fillStyle = '#faf8f1';
      ctx.font = 'bold 28px "IBM Plex Sans Arabic", "Inter", system-ui, sans-serif';
      ctx.fillText(t('appShare.cardCta'), width / 2, 862);

      // Version footer on dark canvas
      ctx.fillStyle = '#e7dec9';
      ctx.font = '22px "IBM Plex Sans Arabic", "Inter", system-ui, sans-serif';
      ctx.fillText(
        `${t('app.name')} · v${APP_INFO.version}`,
        width / 2,
        1002
      );

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png')
      );
      if (!blob) throw new Error('blob-fail');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `quran-plan-promo-v${APP_INFO.version}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      showTempNotice(t('appShare.cardSaved'));
    } catch {
      showTempNotice(t('appShare.cardError'));
    } finally {
      setSavingCard(false);
    }
  };

  const encMsg = encodeURIComponent(fullMessage);
  const encText = encodeURIComponent(promoText);
  const encUrl = encodeURIComponent(shareUrl);

  const socialLinks = [
    {
      id: 'whatsapp',
      label: t('appShare.whatsapp'),
      href: `https://wa.me/?text=${encMsg}`,
      bg: 'bg-[#e6f3ea] border-[#9bc8aa] text-[#1f5c35] hover:bg-[#d7ebdd]',
      icon: MessageCircle,
    },
    {
      id: 'telegram',
      label: t('appShare.telegram'),
      href: `https://t.me/share/url?url=${encUrl}&text=${encText}`,
      bg: 'bg-[#e6f1f8] border-[#9cc2dc] text-[#1d5072] hover:bg-[#d8eaf5]',
      icon: Send,
    },
    {
      id: 'x',
      label: t('appShare.x'),
      href: `https://twitter.com/intent/tweet?text=${encText}&url=${encUrl}`,
      bg: 'bg-[#ecebe6] border-[#c2bfb4] text-[#262923] hover:bg-[#e1dfd8]',
      icon: Share2,
    },
    {
      id: 'facebook',
      label: t('appShare.facebook'),
      href: `https://www.facebook.com/sharer/sharer.php?u=${encUrl}&quote=${encText}`,
      bg: 'bg-[#eaeef8] border-[#a8b8dc] text-[#244078] hover:bg-[#dde4f3]',
      icon: Share2,
    },
  ];

  const buttonClass = (() => {
    if (variant === 'sidebar') {
      return 'w-full min-h-[42px] px-3.5 rounded-xl bg-white/12 hover:bg-white/20 border border-[#dccaa5]/40 text-[#faf8f1] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer';
    }
    if (variant === 'hero') {
      return 'h-10 px-4 rounded-lg bg-white/15 hover:bg-white/25 border border-[#dccaa5]/55 text-[#faf8f1] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap';
    }
    if (variant === 'secondary') {
      return 'h-9 px-3.5 rounded-lg bg-[#f1ede1] hover:bg-[#e6e0cd] border border-[#c9b996] text-[#3f3525] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap';
    }
    return 'h-10 px-2.5 sm:px-3 rounded-lg bg-[#f1ede1] hover:bg-[#e6e0cd] border border-[#c9b996] text-[#3f3525] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0';
  })();

  const btnText = variant === 'header' ? t('appShare.btn') : t('appShare.btnFull');

  const modal = open
    ? createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('appShare.title')}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-[#232920]/70 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-lg max-h-[92dvh] bg-[#fffdf8] rounded-2xl app-frame overflow-hidden flex flex-col my-auto">
            {/* Header */}
            <div className="bg-gradient-to-l from-[#5b6b54] to-[#414e3c] text-[#faf8f1] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 border-b-2 border-b-[#cbb589] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#dccaa5]/20 border border-[#dccaa5]/40 inline-flex items-center justify-center shrink-0">
                  <Share2 className="w-4 h-4 text-[#f0dfbd]" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold truncate">
                    {t('appShare.title')}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('common.close')}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
              <p className="text-xs sm:text-sm text-[#464b40] leading-relaxed">
                {t('appShare.sub')}
              </p>

              {/* Ready-to-post message preview */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-[#3f4238] block">
                  {t('appShare.messageLabel')}
                </span>
                <div className="rounded-xl bg-[#f5f3ec] border border-[#d6d1c3] p-3 text-xs sm:text-sm text-[#30332b] leading-relaxed whitespace-pre-line break-words">
                  {promoText}
                  {shareUrl && (
                    <span className="block mt-2 text-xs text-[#4f5e48] font-semibold break-all" dir="ltr">
                      {shareUrl}
                    </span>
                  )}
                </div>
              </div>

              {/* Primary actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {canNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="sm:col-span-2 h-11 px-4 rounded-xl bg-[#4f5e48] hover:bg-[#3f4d39] text-[#faf8f1] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 shrink-0" />
                    <span>{t('appShare.nativeShare')}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopy}
                  className="h-10 px-3.5 rounded-xl bg-[#e3cfa6] hover:bg-[#dac394] border border-[#bfa574] text-[#1f241c] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-4 h-4 shrink-0" />
                  ) : (
                    <Copy className="w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">{copied ? t('appShare.copied') : t('appShare.copyBtn')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSavePromoCard}
                  disabled={savingCard}
                  className="h-10 px-3.5 rounded-xl bg-[#fffdf8] hover:bg-[#f1ede1] border border-[#bdb7a2] text-[#2c3828] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <ImageIcon className="w-4 h-4 shrink-0 text-[#5b6b54]" />
                  <span className="truncate">{t('appShare.saveCard')}</span>
                </button>
              </div>

              {/* Direct Social Media Platform Links */}
              <div className="space-y-2 pt-2 border-t border-[#e5e2d6]">
                <span className="text-xs font-bold text-[#3f4238] block">
                  {t('appShare.platformsTitle')}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {socialLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`h-10 px-3 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${item.bg}`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </a>
                    );
                  })}
                </div>
              </div>

              {notice && (
                <div
                  role="status"
                  className="rounded-lg bg-[#e8eee3] border border-[#c1ceba] text-[#2c3828] px-3 py-2 text-xs font-semibold text-center"
                >
                  {notice}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('appShare.btnFull')}
        title={t('appShare.btnFull')}
        className={`${buttonClass} ${className}`}
      >
        <Share2 className="w-4 h-4 shrink-0" />
        <span>{btnText}</span>
      </button>
      {modal}
    </>
  );
}
