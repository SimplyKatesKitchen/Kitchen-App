import React from 'react';
import { ArrowRight, Calendar, ChefHat, Instagram, Utensils } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { AUTHENTIC_MEDIA, EVENT_TYPE_LABELS } from '../lib/constants';
import { formatEventDate, formatPrice } from '../lib/validation';
import { SmartImage } from '../components/SmartImage';
import { PWAInstallButton } from '../components/PWAControls';
import type { RoutePath } from '../types';

interface HomePageProps {
  navigate: (route: RoutePath) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
  const { siteConfig, menuItems, events } = useAppData();

  const publishedMenu = menuItems.filter((item) => item.status === 'published');
  const featuredMeals = publishedMenu.filter((item) => item.featured).slice(0, 3);
  const displayFeatured =
    featuredMeals.length > 0 ? featuredMeals : publishedMenu.slice(0, 3);

  const upcomingEvents = events
    .filter((e) => e.status === 'published')
    .slice(0, 2);

  return (
    <div className="bg-[#FCF9F7]">
      {/* Hero Section — Balanced 2-column split on desktop, crisp stack on mobile */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 md:pt-14 md:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#4E632B] tracking-wide mb-4">
              Simply Kate&apos;s LLC
            </p>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-[4.25rem] font-semibold leading-[1.03] tracking-tight text-[#1F1D1E]">
              {siteConfig.tagline}
            </h1>
            <p className="mt-6 text-base text-[#625A5C] leading-relaxed max-w-lg">
              {siteConfig.aboutStory}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('menu')}
                className="min-h-[48px] px-7 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>Explore Weekly Menu</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('catering')}
                className="min-h-[48px] px-6 rounded-full border border-[#1F1D1E] text-[#1F1D1E] text-sm font-semibold hover:bg-[#1F1D1E] hover:text-white transition-colors whitespace-nowrap"
              >
                Request Catering
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#625A5C]">
              {siteConfig.instagramUrl && (
                <a
                  href={siteConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#C91852] transition-colors"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  <span>{siteConfig.instagramHandle || '@simplykates_'}</span>
                </a>
              )}
              <PWAInstallButton variant="subtle" />
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[360px] sm:min-h-[440px] lg:min-h-[520px] rounded-[28px] overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5]">
              <SmartImage
                src={siteConfig.heroImageUrl || AUTHENTIC_MEDIA.heroFruitCup}
                alt="Fresh fruit cup crafted by Simply Kate's"
                className="w-full h-full object-cover"
                fallbackLabel="Simply Kate's Fresh Fruit Cup"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Meals / Weekly Menu Highlight */}
      <section className="border-t border-[#E8DFE0] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-[#C91852] mb-2">
                Weekly Menu
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1D1E]">
                Fresh selections, updated by our kitchen
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('menu')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F1D1E] hover:text-[#C91852] transition-colors whitespace-nowrap shrink-0"
            >
              <span>View full menu</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {displayFeatured.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {displayFeatured.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate('menu')}
                  className="group text-left flex flex-col bg-[#FCF9F7] border border-[#E8DFE0] rounded-3xl overflow-hidden card-lift"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#FDF3F5]">
                    <SmartImage
                      src={item.imageUrl || siteConfig.featuredMealImageUrl || AUTHENTIC_MEDIA.loadedWaffleBowl}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      fallbackLabel={item.name}
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#625A5C] mb-1.5">
                        <span>{item.category}</span>
                        {item.availability === 'sold_out' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#C91852] font-medium">
                              Sold Out
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
                        {item.name}
                      </h3>
                      <p className="mt-2 text-sm text-[#625A5C] line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <p className="mt-4 text-sm font-semibold text-[#1F1D1E] tabular-nums">
                      {formatPrice(item.priceCents, item.priceLabel)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 rounded-3xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] aspect-[4/3]">
                <SmartImage
                  src={siteConfig.featuredMealImageUrl || AUTHENTIC_MEDIA.loadedWaffleBowl}
                  alt="Loaded waffle and fruit bowl by Simply Kate's"
                  className="w-full h-full object-cover"
                  fallbackLabel="Featured Menu Photo"
                />
              </div>
              <div className="lg:col-span-6 space-y-5">
                <h3 className="font-display text-3xl font-semibold text-[#1F1D1E]">
                  Crafted fresh each week
                </h3>
                <p className="text-base text-[#625A5C] leading-relaxed">
                  Our next weekly menu lineup is being prepared in the kitchen.
                  Browse our brand showcase flyer or check back here as new
                  items, ingredients, and availability are published.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('menu')}
                    className="min-h-[44px] px-6 rounded-full bg-[#1F1D1E] text-white text-sm font-medium hover:bg-[#3A3537] transition-colors inline-flex items-center gap-2"
                  >
                    <Utensils className="w-4 h-4" />
                    <span>See Menu Showcase</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Three Core Offerings — Editorial Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-[#4E632B] mb-2">
            What We Offer
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1D1E]">
            Balanced food made for real life
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Meal Prep */}
          <article className="flex flex-col bg-white border border-[#E8DFE0] rounded-3xl overflow-hidden card-lift">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#1F1D1E]">
              <video
                src={AUTHENTIC_MEDIA.mealPrepVideo}
                autoPlay
                muted
                loop
                playsInline
                poster={AUTHENTIC_MEDIA.loadedWaffleBowl}
                className="w-full h-full object-cover"
                aria-label="Simply Kate's prepared meal prep containers"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
                  Meal Preparation
                </h3>
                <p className="text-sm text-[#625A5C] leading-relaxed">
                  {siteConfig.mealPrepIntro}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('meal-prep')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#C91852] hover:text-[#A51141] transition-colors self-start"
              >
                <span>Learn about meal prep</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>

          {/* Pop-Up Events */}
          <article className="flex flex-col bg-white border border-[#E8DFE0] rounded-3xl overflow-hidden card-lift">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#FDF3F5]">
              <SmartImage
                src={siteConfig.popUpImageUrl || AUTHENTIC_MEDIA.popupSetup}
                alt="Simply Kate's outdoor pop-up booth"
                className="w-full h-full object-cover"
                fallbackLabel="Pop-Up Events"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
                  Pop-Up Events
                </h3>
                <p className="text-sm text-[#625A5C] leading-relaxed">
                  {siteConfig.popUpIntro}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('events')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#C91852] hover:text-[#A51141] transition-colors self-start"
              >
                <Calendar className="w-4 h-4" />
                <span>View event calendar</span>
              </button>
            </div>
          </article>

          {/* Catering */}
          <article className="flex flex-col bg-white border border-[#E8DFE0] rounded-3xl overflow-hidden card-lift">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#FDF3F5]">
              <SmartImage
                src={siteConfig.cateringImageUrl || AUTHENTIC_MEDIA.cateringBoard}
                alt="Artisanal grazing board prepared by Simply Kate's catering"
                className="w-full h-full object-cover"
                fallbackLabel="Catering Services"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
                  Catering
                </h3>
                <p className="text-sm text-[#625A5C] leading-relaxed">
                  {siteConfig.cateringIntro}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('catering')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#C91852] hover:text-[#A51141] transition-colors self-start"
              >
                <ChefHat className="w-4 h-4" />
                <span>Submit catering inquiry</span>
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Upcoming Pop-Ups strip (only rendered if real published events exist) */}
      {upcomingEvents.length > 0 && (
        <section className="border-t border-[#E8DFE0] bg-[#FDF3F5]/65">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold text-[#C91852] mb-1">
                  Upcoming Dates
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
                  Find us around the community
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('events')}
                className="text-sm font-semibold text-[#1F1D1E] hover:text-[#C91852] whitespace-nowrap"
              >
                All events
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {upcomingEvents.map((event) => (
                <div
                  key={event.id}
                  className="bg-white border border-[#E8DFE0] rounded-2xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs text-[#625A5C] flex flex-wrap items-center gap-2 mb-2">
                      <span className="tabular-nums font-medium text-[#1F1D1E]">
                        {formatEventDate(event.date)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{EVENT_TYPE_LABELS[event.eventType]}</span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
                      {event.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#625A5C]">
                      {event.locationName}
                      {event.startTime ? ` · ${event.startTime}` : ''}
                      {event.endTime ? ` – ${event.endTime}` : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Connect & Contact CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6">
        <div className="rounded-[28px] bg-[#FDF3F5] border border-[#EBC8D3] p-8 md:p-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 space-y-4">
            <p className="text-xs font-semibold text-[#C91852]">
              Stay Connected
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1D1E]">
              Follow along for weekly drops and pop-ups
            </h2>
            <p className="text-sm sm:text-base text-[#625A5C] max-w-xl leading-relaxed">
              Create a free customer account to save your contact preferences
              and prepare for future ordering, rewards, and meal prep
              subscriptions.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {siteConfig.instagramUrl && (
                <a
                  href={siteConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-6 rounded-full bg-[#1F1D1E] text-white text-sm font-semibold hover:bg-[#3A3537] transition-colors inline-flex items-center gap-2"
                >
                  <Instagram className="w-4 h-4" />
                  <span>{siteConfig.instagramHandle || '@simplykates_'}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => navigate('account')}
                className="min-h-[44px] px-6 rounded-full bg-white border border-[#EBC8D3] text-[#1F1D1E] text-sm font-semibold hover:bg-[#F9E5EB] transition-colors"
              >
                Create Customer Account
              </button>
            </div>
          </div>

          <div className="md:col-span-5 flex justify-center md:justify-end">
            <div className="w-56 sm:w-64 rounded-2xl overflow-hidden border border-[#EBC8D3] bg-white">
              <SmartImage
                src={siteConfig.qrCardImageUrl || AUTHENTIC_MEDIA.pinkQrCard}
                alt="Simply Kate's connect card with Instagram and website QR codes"
                className="w-full h-auto object-cover"
                fallbackLabel="Connect QR Card"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
