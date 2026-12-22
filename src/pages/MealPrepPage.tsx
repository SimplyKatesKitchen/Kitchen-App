import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { AUTHENTIC_MEDIA } from '../lib/constants';
import { SmartImage } from '../components/SmartImage';
import type { RoutePath } from '../types';

interface MealPrepPageProps {
  navigate: (route: RoutePath) => void;
}

export const MealPrepPage: React.FC<MealPrepPageProps> = ({ navigate }) => {
  const { siteConfig } = useAppData();

  return (
    <section className="bg-sage-mist border-b border-[#E1E6D6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="rule-hairline text-xs font-semibold text-[#4E632B]">
              Meal Prep
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1B1718] leading-[1.05]">
              Thoughtful weekly prep, ready when your week gets busy
            </h1>
            <p className="text-base text-[#5C5255] leading-relaxed">
              {siteConfig.mealPrepIntro}
            </p>

          <div className="pt-4 border-t border-[#E8DFE0] space-y-4 text-sm text-[#625A5C]">
            <div>
              <h2 className="font-sans text-sm font-semibold text-[#1F1D1E]">
                01. Fresh weekly rotation
              </h2>
              <p className="mt-1 leading-relaxed">
                Menus are published directly by our kitchen as new weekly
                lineups open, keeping ingredients and availability transparent.
              </p>
            </div>
            <div>
              <h2 className="font-sans text-sm font-semibold text-[#1F1D1E]">
                02. Built for convenience and balance
              </h2>
              <p className="mt-1 leading-relaxed">
                Portioned fresh in grab-and-go containers so nourishing meals
                fit comfortably into training schedules, workdays, and family
                routines.
              </p>
            </div>
            <div>
              <h2 className="font-sans text-sm font-semibold text-[#1F1D1E]">
                03. Subscriptions coming in a future phase
              </h2>
              <p className="mt-1 leading-relaxed">
                Customer accounts are already prepared to support recurring meal
                prep plans, rewards, and order history as the platform expands.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('menu')}
              className="min-h-[46px] px-6 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2"
            >
              <span>Browse Weekly Menu</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('account')}
              className="min-h-[46px] px-6 rounded-full border border-[#1F1D1E] text-[#1F1D1E] text-sm font-semibold hover:bg-[#1F1D1E] hover:text-white transition-colors"
            >
              Create Account
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-4">
          <div className="col-span-2 rounded-3xl overflow-hidden border border-white/80 bg-[#1B1718] photo-frame aspect-[16/10]">
            <video
              src={AUTHENTIC_MEDIA.mealPrepVideo}
              autoPlay
              loop
              controls
              playsInline
              muted
              poster={AUTHENTIC_MEDIA.loadedWaffleBowl}
              className="w-full h-full object-cover"
              aria-label="Simply Kate's meal prep containers video showcase"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-square">
            <SmartImage
              src={AUTHENTIC_MEDIA.tastingBoatsCrate}
              alt="Lemon chicken, roasted broccoli, and rice tasting boats"
              className="w-full h-full object-cover"
              fallbackLabel="Fresh Meal Prep"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-square">
            <SmartImage
              src={AUTHENTIC_MEDIA.lemonGarnishDetail}
              alt="Fresh lemon garnish added to prepared meals"
              className="w-full h-full object-cover"
              fallbackLabel="Fresh Garnish"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.katePlatingStation}
              alt="Kate plating freshly prepared meals beside the warming station"
              className="w-full h-full object-cover object-top"
              fallbackLabel="Plating Fresh"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.katePlatingAlt}
              alt="Kate smiling while preparing meal boats at the station"
              className="w-full h-full object-cover object-top"
              fallbackLabel="Prep Station"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.heroFruitCup}
              alt="Fresh fruit cup"
              className="w-full h-full object-cover"
              fallbackLabel="Fresh Fruit Cup"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.loadedWaffleBowl}
              alt="Loaded waffle and fruit bowl"
              className="w-full h-full object-cover"
              fallbackLabel="Loaded Waffle Bowl"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
  );
};
