import React, { useMemo, useState } from 'react';
import { Award, Check, Sparkles } from 'lucide-react';
import { computeKitchenPassport } from '../lib/menuFun';
import type { CustomerOrder, RewardsAccount, UserProfile } from '../types';

interface KitchenPassportProps {
  orders: CustomerOrder[];
  rewards: RewardsAccount | null;
  profile: UserProfile | null;
  rsvpCount: number;
  reviewCount: number;
}

const PETAL_OFFSETS = [
  { x: '-64px', y: '-54px', color: '#F7C7D6', delay: '0ms' },
  { x: '-32px', y: '-72px', color: '#C91852', delay: '40ms' },
  { x: '0px', y: '-80px', color: '#BFD29D', delay: '20ms' },
  { x: '34px', y: '-70px', color: '#F7C7D6', delay: '60ms' },
  { x: '66px', y: '-50px', color: '#C91852', delay: '30ms' },
  { x: '-48px', y: '-26px', color: '#BFD29D', delay: '80ms' },
  { x: '52px', y: '-24px', color: '#F7C7D6', delay: '70ms' },
  { x: '16px', y: '-56px', color: '#FFFFFF', delay: '50ms' },
];

export const KitchenPassport: React.FC<KitchenPassportProps> = ({
  orders,
  rewards,
  profile,
  rsvpCount,
  reviewCount,
}) => {
  const passport = useMemo(
    () =>
      computeKitchenPassport({
        orders,
        rewards,
        profile,
        rsvpCount,
        reviewCount,
      }),
    [orders, rewards, profile, rsvpCount, reviewCount]
  );

  const [burstKey, setBurstKey] = useState(0);

  const triggerCelebrate = () => {
    setBurstKey((prev) => prev + 1);
  };

  const stamps = Array.from({ length: passport.stampsPerCard }, (_, idx) => ({
    index: idx + 1,
    filled: idx < passport.stampsOnCurrentCard,
  }));

  const hasMilestone =
    passport.completedCardsCount > 0 ||
    passport.unlockedCount > 0 ||
    passport.lifetimePoints >= 150;

  return (
    <div className="mt-6 pt-6 border-t border-white/15 space-y-6">
      {/* Tier Progress Strip */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#F7C7D6]">
            Kitchen Passport · {passport.unlockedCount} of {passport.badges.length} badges unlocked
          </span>
          <span className="text-[#D6C9CD] tabular-nums">
            {passport.nextTierName
              ? `${passport.pointsToNextTier} pts to ${passport.nextTierName}`
              : 'Top tier unlocked — Gold Kitchen VIP'}
          </span>
        </div>
        <div
          className="h-2 w-full rounded-full bg-white/10 overflow-hidden"
          role="progressbar"
          aria-valuenow={passport.tierProgressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progress toward next rewards tier"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#C91852] via-[#E85D88] to-[#F7C7D6] transition-transform duration-500 origin-left"
            style={{ transform: `scaleX(${Math.max(0.03, passport.tierProgressPct / 100)})` }}
          />
        </div>
      </div>

      {/* Animated 8-Stamp Punch Card */}
      <div className="relative rounded-2xl bg-white/[0.06] border border-white/12 p-4 sm:p-5 space-y-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-white">
              Fresh Order Stamp Card
            </p>
            <p className="text-[11px] text-[#D6C9CD] tabular-nums mt-0.5">
              {passport.stampsOnCurrentCard} / {passport.stampsPerCard} stamps on current card
              {passport.completedCardsCount > 0
                ? ` · ${passport.completedCardsCount} full ${passport.completedCardsCount === 1 ? 'card' : 'cards'} completed`
                : ' · 1 stamp per verified order'}
            </p>
          </div>
          {hasMilestone && (
            <button
              type="button"
              onClick={triggerCelebrate}
              className="relative min-h-[34px] px-3.5 rounded-full bg-white/10 hover:bg-[#C91852] text-white text-[11px] font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#F7C7D6]" />
              <span>Celebrate Milestone</span>
              {burstKey > 0 && (
                <span
                  key={burstKey}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2"
                >
                  {PETAL_OFFSETS.map((petal, idx) => (
                    <span
                      key={idx}
                      className="passport-petal"
                      style={
                        {
                          backgroundColor: petal.color,
                          animationDelay: petal.delay,
                          '--petal-x': petal.x,
                          '--petal-y': petal.y,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </span>
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {stamps.map((stamp) => (
            <div
              key={stamp.index}
              className={`aspect-square rounded-full flex flex-col items-center justify-center border transition-colors ${
                stamp.filled
                  ? 'bg-[#C91852]/25 border-[#F7C7D6]/70 text-[#F7C7D6] passport-stamp-in'
                  : 'bg-white/[0.03] border-dashed border-white/20 text-[#9B8E92]'
              }`}
              style={
                stamp.filled
                  ? { animationDelay: `${(stamp.index - 1) * 55}ms` }
                  : undefined
              }
              title={
                stamp.filled
                  ? `Stamp #${stamp.index} earned`
                  : `Stamp #${stamp.index} — place a verified order to earn`
              }
            >
              {stamp.filled ? (
                <Check className="w-4 h-4 stroke-[2.5]" />
              ) : (
                <span className="text-[11px] font-semibold tabular-nums">
                  {stamp.index}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Unlockable Kitchen Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {passport.badges.map((badge) => (
          <div
            key={badge.id}
            className={`rounded-2xl p-3.5 border transition-colors ${
              badge.unlocked
                ? 'bg-white/[0.09] border-[#F7C7D6]/35'
                : 'bg-white/[0.025] border-white/10 opacity-75'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    badge.unlocked
                      ? 'bg-[#C91852] text-white'
                      : 'bg-white/10 text-[#9B8E92]'
                  }`}
                >
                  {badge.unlocked ? (
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  ) : (
                    <Award className="w-3.5 h-3.5" />
                  )}
                </span>
                <p className="text-xs font-semibold text-white truncate">
                  {badge.title}
                </p>
              </div>
              <span
                className={`text-[10px] font-semibold tabular-nums whitespace-nowrap ${
                  badge.unlocked ? 'text-[#BFD29D]' : 'text-[#A99CA0]'
                }`}
              >
                {badge.progressLabel}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#D6C9CD] leading-snug">
              {badge.subtitle}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
