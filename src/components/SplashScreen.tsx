import React, { useCallback, useState } from 'react';
import { ArrowRight, Instagram } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { AUTHENTIC_MEDIA } from '../lib/constants';
import { SmartImage } from './SmartImage';

interface SplashScreenProps {
  onEnter: () => void;
}

const SplashBgTile: React.FC<{
  src: string;
  className: string;
  wrapperClassName?: string;
  highPriority?: boolean;
}> = ({ src, className, wrapperClassName = '', highPriority = false }) => {
  const [loaded, setLoaded] = useState(false);
  const handleImgRef = useCallback((node: HTMLImageElement | null) => {
    if (node?.complete && node.naturalWidth > 0) {
      setLoaded(true);
    }
  }, []);

  return (
    <div
      className={`relative h-full w-full min-h-0 min-w-0 overflow-hidden bg-[#F7C5D8] ${wrapperClassName}`}
    >
      <img
        ref={handleImgRef}
        src={src}
        alt=""
        loading="eager"
        decoding="async"
        fetchPriority={highPriority ? 'high' : 'auto'}
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`h-full w-full transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
      />
    </div>
  );
};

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

  const mobileBgPhotos = [
    {
      src: AUTHENTIC_MEDIA.kateFounderPortrait,
      className: 'object-cover object-[50%_70%]',
    },
    {
      src: AUTHENTIC_MEDIA.tastingBoatsCrate,
      className: 'object-cover',
    },
    {
      src: AUTHENTIC_MEDIA.kateServingGuest,
      className: 'object-cover object-top',
    },
    {
      src: AUTHENTIC_MEDIA.kateChalkboardTable,
      className: 'object-cover object-top',
    },
  ];

  const desktopExtraBgPhotos = [
    {
      src: AUTHENTIC_MEDIA.katePlatingStation,
      className: 'object-cover object-top',
    },
    {
      src: AUTHENTIC_MEDIA.lemonGarnishDetail,
      className: 'object-cover',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Welcome to ${siteConfig.businessName}`}
      className={`fixed inset-0 z-50 w-full h-full overflow-y-auto overscroll-contain bg-[#FCDCE8] text-[#1B1718] transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-bleed fixed photo background locked to entire mobile viewport (iOS & Android safe) */}
      <div
        className="fixed inset-0 w-full h-full overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 md:grid-cols-3 md:grid-rows-2 gap-0">
          {mobileBgPhotos.map((photo) => (
            <SplashBgTile
              key={photo.src}
              src={photo.src}
              className={photo.className}
              highPriority
            />
          ))}
          {desktopExtraBgPhotos.map((photo) => (
            <SplashBgTile
              key={photo.src}
              src={photo.src}
              className={photo.className}
              wrapperClassName="hidden md:block"
            />
          ))}
        </div>

        {/* Soft transparent pastel pink wash — lets background photos shine through clearly */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 88% 78% at 50% 50%, rgba(255,222,235,0.24) 0%, rgba(248,188,214,0.44) 100%), linear-gradient(180deg, rgba(255,226,238,0.2) 0%, rgba(244,178,207,0.34) 100%)',
          }}
        />
      </div>

      {/* Centered boutique invitation tab — compact on mobile so background photos frame it */}
      <div className="relative z-10 min-h-[100dvh] w-full flex items-center justify-center px-5 py-6 sm:p-8 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="w-full max-w-[308px] sm:max-w-md rounded-[26px] sm:rounded-[34px] bg-[#FFF8FA]/82 backdrop-blur-md border border-white/85 px-4 py-5 sm:px-10 sm:py-10 text-center shadow-[0_20px_56px_-18px_rgba(146,35,76,0.3)]">
          {/* Authentic Pink Brush Logo */}
          <div className="flex justify-center mb-2.5 sm:mb-5">
            <div className="inline-flex items-center justify-center rounded-xl sm:rounded-2xl bg-white/75 px-2.5 py-1 sm:px-3 sm:py-1.5">
              <SmartImage
                src={siteConfig.logoUrl || AUTHENTIC_MEDIA.logoPinkBrush}
                alt={siteConfig.businessName}
                className="h-11 sm:h-16 w-auto object-contain logo-multiply"
                fallbackLabel={siteConfig.businessName}
                eager
              />
            </div>
          </div>

          <p className="rule-hairline text-[10px] sm:text-xs font-semibold text-[#4E632B] tracking-wide mb-2 sm:mb-3">
            Simply Kate&apos;s LLC
          </p>

          <h1 className="font-display text-[1.7rem] sm:text-4xl font-semibold text-[#1B1718] leading-[1.06]">
            {siteConfig.tagline}
          </h1>

          <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-[#4D4246] leading-relaxed max-w-xs mx-auto">
            Fresh weekly menus, meal prep, pop-ups &amp; custom catering.
          </p>

          {/* Mini 3-photo preview shown on mobile, tablet, and desktop */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 mt-4 sm:mt-6">
            <div className="aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden border border-white/85 bg-[#FDF3F5] shadow-sm">
              <SmartImage
                src={AUTHENTIC_MEDIA.loadedWaffleBowl}
                alt="Loaded waffle and fruit bowl"
                className="w-full h-full object-cover"
                eager
              />
            </div>
            <div className="aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden border border-white/85 bg-[#FDF3F5] shadow-sm">
              <SmartImage
                src={AUTHENTIC_MEDIA.heroFruitCup}
                alt="Fresh fruit cup by Simply Kate's"
                className="w-full h-full object-cover"
                eager
              />
            </div>
            <div className="aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden border border-white/85 bg-[#FDF3F5] shadow-sm">
              <SmartImage
                src={AUTHENTIC_MEDIA.cateringBoard}
                alt="Charcuterie and fruit catering board"
                className="w-full h-full object-cover"
                eager
              />
            </div>
          </div>

          {/* Primary Enter Action */}
          <div className="mt-4 sm:mt-7 flex flex-col gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleEnter}
              className="w-full min-h-[44px] sm:min-h-[50px] px-6 sm:px-8 rounded-full bg-[#C91852] text-white text-xs sm:text-sm font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center justify-center gap-2 shadow-[0_12px_24px_-10px_rgba(201,24,82,0.75)]"
            >
              <span>Enter Simply Kate&apos;s</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] sm:min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-[#1B1718] hover:text-[#C91852] transition-colors"
            >
              <Instagram className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C91852]" />
              <span>Follow {instagramHandle}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
