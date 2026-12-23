import React, { useMemo, useState } from 'react';
import { Check, Download, Share2 } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { computeWeeklyBoxSummary, type WeeklyBoxSummary } from '../lib/menuFun';
import type { OrderLineItem } from '../types';

interface WeeklyPrepBoxProps {
  lines: OrderLineItem[];
  instagramHandle?: string;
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

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

async function renderStoryCardBlob(
  summary: WeeklyBoxSummary,
  instagramHandle: string
): Promise<Blob> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Warm blush-ivory gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#FBF3F5');
  bg.addColorStop(0.5, '#FAF5F3');
  bg.addColorStop(1, '#F3F5EC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft decorative rose & sage washes
  const roseGlow = ctx.createRadialGradient(900, 260, 40, 900, 260, 520);
  roseGlow.addColorStop(0, 'rgba(201, 24, 82, 0.14)');
  roseGlow.addColorStop(1, 'rgba(201, 24, 82, 0)');
  ctx.fillStyle = roseGlow;
  ctx.fillRect(0, 0, width, height);

  const sageGlow = ctx.createRadialGradient(160, 1660, 40, 160, 1660, 500);
  sageGlow.addColorStop(0, 'rgba(78, 99, 43, 0.14)');
  sageGlow.addColorStop(1, 'rgba(78, 99, 43, 0)');
  ctx.fillStyle = sageGlow;
  ctx.fillRect(0, 0, width, height);

  // Editorial Charcoal Header Card
  drawRoundedRect(ctx, 76, 110, width - 152, 340, 44);
  ctx.fillStyle = '#1B1718';
  ctx.fill();

  ctx.fillStyle = '#F7C7D6';
  ctx.font = '600 28px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText("SIMPLY KATE'S KITCHEN", 136, 198);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 78px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('My Weekly Prep Box', 136, 294);

  ctx.fillStyle = '#D6C9CD';
  ctx.font = '500 30px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText(
    `${summary.totalUnits} ${summary.totalUnits === 1 ? 'fresh meal' : 'fresh meals'} queued · ${summary.targetDays}-day tray`,
    136,
    376
  );

  // Macro Totals Strip (if any verified nutrition exists)
  let nextY = 500;
  if (summary.totalCalories > 0 || summary.totalProtein > 0) {
    drawRoundedRect(ctx, 76, nextY, width - 152, 200, 36);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#EBC8D3';
    ctx.lineWidth = 3;
    ctx.stroke();

    const stats = [
      { label: 'TOTAL PROTEIN', value: `${summary.totalProtein}g`, color: '#C91852' },
      { label: 'TOTAL CALORIES', value: `${summary.totalCalories}`, color: '#1B1718' },
      { label: 'CARBS', value: `${summary.totalCarbs}g`, color: '#4E632B' },
      { label: 'FAT', value: `${summary.totalFat}g`, color: '#5C5255' },
    ];
    const colW = (width - 152) / stats.length;
    stats.forEach((st, idx) => {
      const cx = 76 + colW * idx + colW / 2;
      ctx.textAlign = 'center';
      ctx.fillStyle = st.color;
      ctx.font = '700 50px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillText(st.value, cx, nextY + 102);
      ctx.fillStyle = '#625A5C';
      ctx.font = '600 21px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillText(st.label, cx, nextY + 148);
    });
    ctx.textAlign = 'left';
    nextY += 248;
  }

  // Dishes List Card
  const listHeight = Math.min(820, 150 + summary.uniqueDishes.slice(0, 6).length * 108);
  drawRoundedRect(ctx, 76, nextY, width - 152, listHeight, 40);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E8DFE0';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#C91852';
  ctx.font = '600 26px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText('IN MY BOX THIS WEEK', 132, nextY + 76);

  let rowY = nextY + 146;
  summary.uniqueDishes.slice(0, 6).forEach((dish) => {
    drawRoundedRect(ctx, 128, rowY - 46, width - 256, 84, 22);
    ctx.fillStyle = '#FCF7F6';
    ctx.fill();

    ctx.fillStyle = '#C91852';
    ctx.font = '700 32px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(`${dish.quantity}×`, 160, rowY + 6);

    ctx.fillStyle = '#1B1718';
    ctx.font = '600 32px "Plus Jakarta Sans", -apple-system, sans-serif';
    const label = wrapCanvasText(ctx, dish.name, width - 380);
    ctx.fillText(label, 236, rowY + 6);

    rowY += 104;
  });

  // Footer Brand Callout
  const handle = instagramHandle.startsWith('@')
    ? instagramHandle
    : `@${instagramHandle}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1B1718';
  ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Where flavor meets intention.', width / 2, 1720);

  ctx.fillStyle = '#C91852';
  ctx.font = '700 30px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText(
    `${handle}  ·  simply-kates-kitchen.pages.dev`,
    width / 2,
    1785
  );
  ctx.textAlign = 'left';

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Export failed'))),
      'image/png'
    );
  });
}

export const WeeklyPrepBox: React.FC<WeeklyPrepBoxProps> = ({
  lines,
  instagramHandle = '@simplykates_',
}) => {
  const { menuItems } = useAppData();
  const [trayDays, setTrayDays] = useState<5 | 7>(5);
  const [sharing, setSharing] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const summary = useMemo(
    () => computeWeeklyBoxSummary(lines, menuItems, trayDays),
    [lines, menuItems, trayDays]
  );

  if (summary.totalUnits === 0) return null;

  const filledCount = summary.slots.filter((s) => s.filled).length;

  const handleShareStory = async () => {
    setSharing(true);
    setShareNote(null);
    try {
      const blob = await renderStoryCardBlob(summary, instagramHandle);
      const file = new File([blob], 'simply-kates-weekly-box.png', {
        type: 'image/png',
      });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: "My Simply Kate's Weekly Prep Box",
          text: `My weekly lineup from ${instagramHandle}!`,
          files: [file],
        });
        setShareNote('Ready to share!');
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'simply-kates-weekly-box.png';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        setShareNote(`Saved Story card PNG — tag ${instagramHandle}!`);
      }
      window.setTimeout(() => setShareNote(null), 3500);
    } catch {
      setShareNote('Could not generate card right now.');
      window.setTimeout(() => setShareNote(null), 3000);
    } finally {
      setSharing(false);
    }
  };

  return (
    <section className="rounded-2xl bg-white border border-[#EBC8D3] p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold text-[#C91852]">
            My Weekly Prep Box
          </p>
          <p className="text-xs text-[#5C5255] tabular-nums">
            {filledCount} of {summary.targetDays} days filled
            {summary.extraMeals > 0 ? ` · +${summary.extraMeals} extra` : ''}
          </p>
        </div>

        <div
          className="inline-flex items-center p-0.5 rounded-full bg-[#FDF3F5] border border-[#EBC8D3]"
          role="group"
          aria-label="Meal prep tray length"
        >
          {([5, 7] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setTrayDays(days)}
              className={`min-h-[28px] px-2.5 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                trayDays === days
                  ? 'bg-[#1B1718] text-white'
                  : 'text-[#625A5C] hover:text-[#1B1718]'
              }`}
            >
              {days}-Day
            </button>
          ))}
        </div>
      </div>

      {/* Visual Day-by-Day Tray */}
      <div
        className={`grid gap-1.5 ${
          summary.targetDays === 7 ? 'grid-cols-7' : 'grid-cols-5'
        }`}
      >
        {summary.slots.map((slot) => (
          <div
            key={slot.dayLabel}
            title={
              slot.filled
                ? `${slot.dayLabel}: ${slot.dishName}`
                : `${slot.dayLabel}: Open meal slot`
            }
            className={`rounded-xl p-2 text-center border transition-colors ${
              slot.filled
                ? 'bg-[#FDF3F5] border-[#EBC8D3] text-[#1B1718]'
                : 'bg-[#FCF9F7] border-dashed border-[#E8DFE0] text-[#8F8588]'
            }`}
          >
            <p className="text-[10px] font-semibold">{slot.dayLabel}</p>
            <p className="mt-1 text-[10px] leading-tight line-clamp-2 font-medium">
              {slot.filled ? slot.dishName : 'Open'}
            </p>
          </div>
        ))}
      </div>

      {/* Live Weekly Macro Bar */}
      {(summary.totalProtein > 0 || summary.totalCalories > 0) && (
        <div className="pt-2 border-t border-[#F2E6E9] flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-[#C91852]">
              {summary.totalProtein}g protein
            </span>
            <span className="text-[#8F8588]" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-[#1B1718]">
              {summary.totalCalories} cal
            </span>
            {summary.totalCarbs > 0 && (
              <>
                <span className="text-[#8F8588]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#5C5255]">{summary.totalCarbs}g C</span>
              </>
            )}
            {summary.totalFat > 0 && (
              <>
                <span className="text-[#8F8588]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#5C5255]">{summary.totalFat}g F</span>
              </>
            )}
          </div>
          {!summary.allVerified && (
            <span className="text-[10px] text-[#8F8588]">
              Partial ({summary.verifiedUnits}/{summary.totalUnits} verified)
            </span>
          )}
        </div>
      )}

      {/* 1-Tap Shareable Story Card */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          disabled={sharing}
          onClick={handleShareStory}
          className="w-full min-h-[38px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {shareNote ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span className="truncate">{shareNote}</span>
            </>
          ) : (
            <>
              {typeof navigator !== 'undefined' &&
              typeof navigator.share === 'function' ? (
                <Share2 className="w-3.5 h-3.5" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                {sharing
                  ? 'Building Story Card…'
                  : 'Save / Share My Weekly Box Card'}
              </span>
            </>
          )}
        </button>
      </div>
    </section>
  );
};
