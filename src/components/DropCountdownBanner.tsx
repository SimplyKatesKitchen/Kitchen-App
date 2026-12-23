import React, { useEffect, useState } from 'react';
import { ArrowRight, CalendarPlus, Check, Clock } from 'lucide-react';
import { useCycle } from '../lib/operations';
import { buildDropReminderIcs, formatCountdownParts } from '../lib/menuFun';

interface DropCountdownBannerProps {
  variant?: 'home' | 'menu';
  onExploreMenu?: () => void;
}

export const DropCountdownBanner: React.FC<DropCountdownBannerProps> = ({
  variant = 'menu',
  onExploreMenu,
}) => {
  const { data: cycle, upcoming, closed } = useCycle();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [savedIcs, setSavedIcs] = useState(false);

  const opensDate = cycle.opens?.toDate() ?? null;
  const closesDate = cycle.closes?.toDate() ?? null;

  const targetDate = upcoming
    ? opensDate
    : !closed && closesDate && closesDate.getTime() > nowMs
    ? closesDate
    : null;

  const hasCountdown = Boolean(targetDate && targetDate.getTime() > nowMs);

  useEffect(() => {
    if (!targetDate) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetDate]);

  // On HomePage, only render when there is an active countdown (drop opening soon or order cutoff ticking)
  if (variant === 'home' && !hasCountdown) {
    return null;
  }

  // On MenuPage, hide if nothing is scheduled and no instructions exist
  if (!upcoming && !closed && !cycle.closes && !cycle.instructions) {
    return null;
  }

  const parts = targetDate ? formatCountdownParts(targetDate.getTime(), nowMs) : null;
  const pad2 = (n: number) => String(n).padStart(2, '0');

  const handleDownloadReminder = () => {
    if (!targetDate) return;
    const isOpening = upcoming;
    const title = isOpening
      ? "Simply Kate's Weekly Menu Drop Opens"
      : "Simply Kate's Weekly Order Cutoff";
    const description = isOpening
      ? `Fresh weekly meals go live! Order early before favorites sell out.${
          cycle.instructions ? ` ${cycle.instructions}` : ''
        }`
      : `Last chance to place your Simply Kate's weekly meal order.${
          cycle.instructions ? ` ${cycle.instructions}` : ''
        }`;
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}#/menu`
        : 'https://simply-kates-kitchen.pages.dev/#/menu';

    const ics = buildDropReminderIcs({
      title,
      description,
      startDate: targetDate,
      durationMinutes: 30,
      url,
    });

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = isOpening
      ? 'simply-kates-menu-drop.ics'
      : 'simply-kates-order-cutoff.ics';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);

    setSavedIcs(true);
    window.setTimeout(() => setSavedIcs(false), 3000);
  };

  return (
    <section
      aria-label="Weekly drop schedule"
      className="bg-charcoal-editorial text-[#FAF5F3] border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-4.5 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F7B9CC] tracking-wide uppercase">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            {upcoming
              ? 'Next Menu Drop Opens In'
              : closed
              ? 'Weekly Ordering Closed'
              : hasCountdown
              ? 'Order Cutoff Countdown'
              : 'Weekly Drop Notice'}
          </span>

          {hasCountdown && parts && (
            <div
              aria-live="off"
              className="inline-flex items-center gap-1.5 font-mono text-sm sm:text-base font-bold text-white tabular-nums bg-white/10 border border-white/15 rounded-xl px-3 py-1"
            >
              {parts.days > 0 && (
                <span>
                  {parts.days}
                  <span className="text-[11px] font-normal text-[#F7B9CC] ml-0.5">d</span>
                </span>
              )}
              <span>
                {pad2(parts.hours)}
                <span className="text-[11px] font-normal text-[#F7B9CC] ml-0.5">h</span>
              </span>
              <span>
                {pad2(parts.minutes)}
                <span className="text-[11px] font-normal text-[#F7B9CC] ml-0.5">m</span>
              </span>
              <span>
                {pad2(parts.seconds)}
                <span className="text-[11px] font-normal text-[#F7B9CC] ml-0.5">s</span>
              </span>
            </div>
          )}

          {targetDate && (
            <span className="text-xs text-[#D6C9CD]">
              {upcoming ? 'Opens ' : 'Closes '}
              {targetDate.toLocaleString([], {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </span>
          )}

          {cycle.instructions && (
            <p className="text-xs text-[#E7DDE0] leading-snug w-full sm:w-auto">
              {cycle.instructions}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasCountdown && targetDate && (
            <button
              type="button"
              onClick={handleDownloadReminder}
              className="min-h-[38px] px-4 rounded-full bg-white/12 border border-white/25 text-white text-xs font-semibold hover:bg-white/20 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {savedIcs ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#C5DF9B]" />
                  <span>Calendar File Saved</span>
                </>
              ) : (
                <>
                  <CalendarPlus className="w-3.5 h-3.5 text-[#F7B9CC]" />
                  <span>Add Reminder</span>
                </>
              )}
            </button>
          )}

          {variant === 'home' && onExploreMenu && (
            <button
              type="button"
              onClick={onExploreMenu}
              className="min-h-[38px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Browse Menu</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
