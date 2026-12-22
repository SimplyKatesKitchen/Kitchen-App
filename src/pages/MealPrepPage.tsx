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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs font-semibold text-[#4E632B]">Meal Prep</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1F1D1E] leading-[1.06]">
            Thoughtful weekly prep, ready when your week gets busy
          </h1>
          <p className="text-base text-[#625A5C] leading-relaxed">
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
          <div className="col-span-2 rounded-3xl overflow-hidden border border-[#E8DFE0] bg-[#1F1D1E] aspect-[16/10]">
            <video
              src={AUTHENTIC_MEDIA.mealPrepVideo}
              controls
              playsInline
              muted
              poster={AUTHENTIC_MEDIA.loadedWaffleBowl}
              className="w-full h-full object-cover"
              aria-label="Simply Kate's meal prep containers video showcase"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] aspect-square">
            <SmartImage
              src={AUTHENTIC_MEDIA.heroFruitCup}
              alt="Fresh fruit cup"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] aspect-square">
            <SmartImage
              src={AUTHENTIC_MEDIA.loadedWaffleBowl}
              alt="Loaded waffle and fruit bowl"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
