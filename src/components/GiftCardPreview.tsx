import React, { useState } from 'react';
import { Check, Download, Gift, Heart, RotateCw, Share2 } from 'lucide-react';
import { AUTHENTIC_MEDIA } from '../lib/constants';
import { formatCurrencyCents } from '../lib/validation';
import { SmartImage } from './SmartImage';

export type GiftCardThemeId =
  | 'birthday'
  | 'gym_fuel'
  | 'thank_you'
  | 'just_because';

export interface GiftCardTheme {
  id: GiftCardThemeId;
  label: string;
  headline: string;
  subline: string;
  cardClass: string;
  isLight?: boolean;
  accentTextClass: string;
  dividerClass: string;
  mutedTextClass: string;
  canvasBgStart: string;
  canvasBgEnd: string;
  canvasText: string;
  canvasAccent: string;
  canvasMuted: string;
}

export const GIFT_CARD_THEMES: GiftCardTheme[] = [
  {
    id: 'birthday',
    label: 'Birthday',
    headline: 'Happy Birthday',
    subline: 'Fresh meals, zero kitchen stress',
    cardClass:
      'bg-gradient-to-br from-[#1B1718] via-[#2B1B22] to-[#3B1726] text-[#FAF5F3] border-white/15',
    accentTextClass: 'text-[#F7C7D6]',
    dividerClass: 'border-white/15',
    mutedTextClass: 'text-[#D6C9CD]',
    canvasBgStart: '#1B1718',
    canvasBgEnd: '#3B1726',
    canvasText: '#FAF5F3',
    canvasAccent: '#F7C7D6',
    canvasMuted: '#D6C9CD',
  },
  {
    id: 'gym_fuel',
    label: 'Gym Fuel',
    headline: 'High-Protein Fuel',
    subline: 'Balanced prep built for your week',
    cardClass:
      'bg-gradient-to-br from-[#1E2516] via-[#2D381F] to-[#435427] text-[#F7FAF2] border-white/15',
    accentTextClass: 'text-[#D8E9B8]',
    dividerClass: 'border-white/15',
    mutedTextClass: 'text-[#C8D4B7]',
    canvasBgStart: '#1E2516',
    canvasBgEnd: '#435427',
    canvasText: '#F7FAF2',
    canvasAccent: '#D8E9B8',
    canvasMuted: '#C8D4B7',
  },
  {
    id: 'thank_you',
    label: 'Thank You',
    headline: 'With Warm Thanks',
    subline: 'A heartfelt treat from our kitchen',
    cardClass:
      'bg-gradient-to-br from-[#5B1230] via-[#881441] to-[#B71B55] text-white border-white/20',
    accentTextClass: 'text-[#FDE4EC]',
    dividerClass: 'border-white/20',
    mutedTextClass: 'text-[#FAD5E2]',
    canvasBgStart: '#5B1230',
    canvasBgEnd: '#B71B55',
    canvasText: '#FFFFFF',
    canvasAccent: '#FDE4EC',
    canvasMuted: '#FAD5E2',
  },
  {
    id: 'just_because',
    label: 'Just Because',
    headline: 'A Little Something Fresh',
    subline: 'Crafted by hand at Simply Kate’s',
    cardClass:
      'bg-gradient-to-br from-[#FCF8F6] via-[#FDF1F5] to-[#F7DCE6] text-[#1B1718] border-[#EBC8D3]',
    isLight: true,
    accentTextClass: 'text-[#C91852]',
    dividerClass: 'border-[#E6C5D0]',
    mutedTextClass: 'text-[#5C5255]',
    canvasBgStart: '#FCF8F6',
    canvasBgEnd: '#F7DCE6',
    canvasText: '#1B1718',
    canvasAccent: '#C91852',
    canvasMuted: '#5C5255',
  },
];

interface GiftCardPreviewProps {
  themeId: GiftCardThemeId;
  onSelectTheme?: (id: GiftCardThemeId) => void;
  amountCents: number;
  recipientName: string;
  senderName: string;
  message: string;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

async function renderGiftCardPng(input: {
  theme: GiftCardTheme;
  amountText: string;
  recipient: string;
  sender: string;
  note: string;
}): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 750;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const { theme, amountText, recipient, sender, note } = input;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, theme.canvasBgStart);
  grad.addColorStop(1, theme.canvasBgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle decorative editorial frame
  ctx.strokeStyle = theme.isLight ? 'rgba(201,24,82,0.22)' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  // Brand header
  ctx.fillStyle = theme.canvasAccent;
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("SIMPLY KATE'S KITCHEN · DIGITAL GIFT CARD", 84, 114);

  // Occasion headline
  ctx.fillStyle = theme.canvasText;
  ctx.font = 'italic 600 58px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(theme.headline, 84, 196);

  // Amount readout
  ctx.fillStyle = theme.canvasText;
  ctx.font = '700 124px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(amountText, 84, 344);

  // Subline
  ctx.fillStyle = theme.canvasMuted;
  ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(theme.subline, 84, 400);

  // Personal note block if provided
  if (note.trim()) {
    ctx.fillStyle = theme.isLight ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(84, 434, canvas.width - 168, 140);
    ctx.fillStyle = theme.canvasText;
    ctx.font = 'italic 500 28px "Cormorant Garamond", Georgia, serif';
    const wrapped = wrapCanvasText(ctx, `“${note.trim()}”`, canvas.width - 220, 3);
    wrapped.forEach((line, idx) => {
      ctx.fillText(line, 110, 480 + idx * 38);
    });
  }

  // Footer divider & recipient/sender info
  ctx.strokeStyle = theme.isLight ? 'rgba(201,24,82,0.22)' : 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(84, 616);
  ctx.lineTo(canvas.width - 84, 616);
  ctx.stroke();

  ctx.fillStyle = theme.canvasText;
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`For: ${recipient || 'Someone Special'}`, 84, 666);

  ctx.fillStyle = theme.canvasAccent;
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  const fromLabel = sender ? `From: ${sender}` : 'Redeemable on Weekly Menu & Meal Prep';
  const fromWidth = ctx.measureText(fromLabel).width;
  ctx.fillText(fromLabel, canvas.width - 84 - fromWidth, 666);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export const GiftCardPreview: React.FC<GiftCardPreviewProps> = ({
  themeId,
  onSelectTheme,
  amountCents,
  recipientName,
  senderName,
  message,
}) => {
  const [flipped, setFlipped] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const theme =
    GIFT_CARD_THEMES.find((t) => t.id === themeId) ?? GIFT_CARD_THEMES[0];
  const amountText =
    Number.isFinite(amountCents) && amountCents >= 500
      ? formatCurrencyCents(amountCents)
      : '$50.00';

  const handleSaveOrShare = async () => {
    setSaving(true);
    try {
      const blob = await renderGiftCardPng({
        theme,
        amountText,
        recipient: recipientName.trim() || 'Someone Special',
        sender: senderName.trim(),
        note: message.trim(),
      });
      if (!blob) return;

      const file = new File([blob], 'simply-kates-gift-card.png', {
        type: 'image/png',
      });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] }) &&
        typeof navigator.share === 'function'
      ) {
        try {
          await navigator.share({
            title: `Simply Kate's ${amountText} Gift Card`,
            text: `A ${amountText} Simply Kate's gift card for ${
              recipientName.trim() || 'you'
            }!`,
            files: [file],
          });
          setSavedNotice(true);
          window.setTimeout(() => setSavedNotice(false), 2500);
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'simply-kates-gift-card.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);

      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 max-w-md mx-auto">
      {/* Theme Selector Row */}
      {onSelectTheme && (
        <div
          role="radiogroup"
          aria-label="Choose gift card design theme"
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {GIFT_CARD_THEMES.map((item) => {
            const active = item.id === theme.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSelectTheme(item.id)}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1B1718] text-white shadow-sm'
                    : 'bg-white border border-[#E8D5DA] text-[#5C5255] hover:border-[#C91852]/50 hover:text-[#1B1718]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive Flip Card */}
      <div className="[perspective:1100px]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setFlipped((f) => !f)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setFlipped((f) => !f);
            }
          }}
          aria-label={
            flipped
              ? 'Showing back of gift card. Click to flip to front.'
              : 'Showing front of gift card. Click to flip to personal note.'
          }
          className={`relative w-full min-h-[270px] sm:min-h-[290px] cursor-pointer transition-transform duration-500 motion-reduce:transition-none [transform-style:preserve-3d] ${
            flipped ? '[transform:rotateY(180deg)]' : ''
          }`}
        >
          {/* Front Face */}
          <div
            className={`absolute inset-0 rounded-3xl p-6 sm:p-8 border shadow-xl flex flex-col justify-between [backface-visibility:hidden] ${theme.cardClass}`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center rounded-xl bg-[#FCF8F6] px-3 py-1.5 border border-[#EBC8D3]/40">
                <SmartImage
                  src={AUTHENTIC_MEDIA.logoPinkBrush}
                  alt="Simply Kate's"
                  className="h-6 sm:h-7 w-auto object-contain logo-multiply"
                  fallbackLabel="Simply Kate's"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`text-[11px] font-semibold ${theme.accentTextClass}`}>
                  {theme.label}
                </span>
                <Gift className={`w-5 h-5 ${theme.accentTextClass}`} />
              </div>
            </div>

            <div className="my-3">
              <p className={`font-display italic text-xl ${theme.accentTextClass}`}>
                {theme.headline}
              </p>
              <p className="mt-1 font-display text-5xl font-semibold tabular-nums leading-none">
                {amountText}
              </p>
              <p className={`mt-1.5 text-xs ${theme.mutedTextClass}`}>
                {theme.subline}
              </p>
            </div>

            <div
              className={`pt-4 border-t flex items-center justify-between gap-2 text-xs ${theme.dividerClass} ${theme.mutedTextClass}`}
            >
              <span className="truncate font-medium">
                For: {recipientName.trim() || 'Someone Special'}
              </span>
              <span
                className={`inline-flex items-center gap-1 shrink-0 whitespace-nowrap ${theme.accentTextClass}`}
              >
                <Heart className="w-3.5 h-3.5" />
                Menu &amp; Prep
              </span>
            </div>
          </div>

          {/* Back Face */}
          <div
            className={`absolute inset-0 rounded-3xl p-6 sm:p-8 border shadow-xl flex flex-col justify-between [backface-visibility:hidden] [transform:rotateY(180deg)] ${theme.cardClass}`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className={`font-semibold uppercase tracking-wider ${theme.accentTextClass}`}>
                Personal Note
              </span>
              <span className={theme.mutedTextClass}>Digital E-Card</span>
            </div>

            <div className="my-3 flex-1 flex items-center">
              <p className="font-display italic text-xl sm:text-2xl leading-snug line-clamp-4">
                {message.trim()
                  ? `“${message.trim()}”`
                  : '“Enjoy fresh, balanced meals made with love from Simply Kate’s Kitchen!”'}
              </p>
            </div>

            <div
              className={`pt-4 border-t flex items-center justify-between gap-2 text-xs ${theme.dividerClass} ${theme.mutedTextClass}`}
            >
              <span className="truncate font-medium">
                From: {senderName.trim() || 'Your Name'}
              </span>
              <span className={`tabular-nums font-semibold shrink-0 ${theme.accentTextClass}`}>
                {amountText}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Flip + Save/Share E-Card Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="min-h-[38px] px-4 rounded-full bg-white border border-[#E8D5DA] text-[#1B1718] text-xs font-semibold hover:bg-[#FDF3F5] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <RotateCw className="w-3.5 h-3.5 text-[#C91852]" />
          <span>{flipped ? 'Show Front' : 'Flip to Note'}</span>
        </button>

        <button
          type="button"
          onClick={handleSaveOrShare}
          disabled={saving}
          className="min-h-[38px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
        >
          {savedNotice ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>E-Card Ready!</span>
            </>
          ) : typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? (
            <>
              <Share2 className="w-3.5 h-3.5" />
              <span>{saving ? 'Creating…' : 'Share E-Card Preview'}</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>{saving ? 'Creating…' : 'Save E-Card PNG'}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
