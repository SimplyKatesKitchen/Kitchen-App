import React, { useState } from 'react';
import { ArrowRight, Instagram } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { AUTHENTIC_MEDIA } from '../lib/constants';
import { SmartImage } from './SmartImage';

interface SplashScreenProps {
  onEnter: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onEnter }) => {
  const { siteConfig } = useAppData();
  const [exiting, setExiting] = useState(false);

  const instagramUrl =
    siteConfig.instagramUrl || 'https://www.instagram.com/simplykates_/';
  const instagramHandle = siteConfig.instagramHandle || '@simplykates_';

  const handleEnter = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onEnter();
    }, 320);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Welcome to ${siteConfig.businessName}`}
      className={`fixed inset-0 z-50 overflow-y-auto bg-charcoal-editorial text-[#FAF5F3] transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-bleed atmospheric background collage */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 grid grid-cols-1 md:grid-cols-2">
          <div className="relative h-full w-full overflow-hidden">
            <img
              src={AUTHENTIC_MEDIA.heroFruitCup}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-45 scale-105"
            />
          </div>
          <div className="relative hidden md:block h-full w-full overflow-hidden">
            <img
              src={AUTHENTIC_MEDIA.kateFounderPortrait}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top opacity-40 scale-105"
            />
          </div>
        </div>
        {/* Deep measured charcoal & blush scrim for crisp readability */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 70% at 50% 45%, rgba(27,23,24,0.68) 0%, rgba(27,23,24,0.92) 75%), linear-gradient(180deg, rgba(201,24,82,0.16) 0%, rgba(27,23,24,0.5) 100%)',
          }}
        />
      </div>

      {/* Centered boutique invitation card */}
      <div className="relative min-h-full flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-lg rounded-[36px] bg-[#FCF7F6]/96 backdrop-blur-md border border-[#EBC8D3]/80 p-8 sm:p-12 text-center shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]">
          {/* Authentic Pink Brush Logo */}
          <div className="flex justify-center mb-6">
            <div className="inline-flex items-center justify-center rounded-2xl bg-[#FCF7F6] px-3 py-1">
              <SmartImage
                src={siteConfig.logoUrl || AUTHENTIC_MEDIA.logoPinkBrush}
                alt={siteConfig.businessName}
                className="h-16 sm:h-20 w-auto object-contain logo-multiply"
                fallbackLabel={siteConfig.businessName}
              />
            </div>
          </div>

          <p className="rule-hairline text-xs font-semibold text-[#4E632B] tracking-wide mb-3">
            Simply Kate&apos;s LLC
          </p>

          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1B1718] leading-[1.04]">
            {siteConfig.tagline}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-[#5C5255] leading-relaxed max-w-sm mx-auto">
            Fresh weekly menus, thoughtful meal prep, community pop-ups, and
            custom catering made with care.
          </p>

          {/* Mini editorial photo peek */}
          <div className="mt-7 grid grid-cols-3 gap-2.5">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#EBC8D3]/70 bg-[#FDF3F5]">
              <SmartImage
                src={AUTHENTIC_MEDIA.loadedWaffleBowl}
                alt="Loaded waffle and fruit bowl"
                className="w-full h-full object-cover"
                eager
              />
            </div>
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#EBC8D3]/70 bg-[#FDF3F5]">
              <SmartImage
                src={AUTHENTIC_MEDIA.tastingBoatsCrate}
                alt="Lemon chicken tasting boats display"
                className="w-full h-full object-cover"
                eager
              />
            </div>
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#EBC8D3]/70 bg-[#FDF3F5]">
              <SmartImage
                src={AUTHENTIC_MEDIA.cateringBoard}
                alt="Charcuterie and fruit catering board"
                className="w-full h-full object-cover"
                eager
              />
            </div>
          </div>

          {/* Primary Enter Action */}
          <div className="mt-8 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleEnter}
              className="w-full min-h-[52px] px-8 rounded-full bg-[#C91852] text-white text-sm sm:text-base font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center justify-center gap-2 shadow-[0_14px_28px_-10px_rgba(201,24,82,0.75)]"
            >
              <span>Enter Simply Kate&apos;s</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-[#1B1718] hover:text-[#C91852] transition-colors"
            >
              <Instagram className="w-4 h-4 text-[#C91852]" />
              <span>Follow {instagramHandle} on Instagram</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
