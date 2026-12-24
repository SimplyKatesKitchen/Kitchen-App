import React from 'react';
import { ArrowRight, Calendar, ChefHat, Instagram, Star, Utensils } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { AUTHENTIC_MEDIA, EVENT_TYPE_LABELS } from '../lib/constants';
import { resolveServiceArea } from '../lib/delivery';
import { formatEventDate, formatPrice } from '../lib/validation';
import { SmartImage } from '../components/SmartImage';
import { PWAInstallButton } from '../components/PWAControls';
import { DropCountdownBanner } from '../components/DropCountdownBanner';
import type { RoutePath } from '../types';

interface HomePageProps {
  navigate: (route: RoutePath) => void;
}

const KITCHEN_GALLERY_PHOTOS = [
  {
    mediaKey: 'chicken-shrimp-bowls',
    src: AUTHENTIC_MEDIA.chickenShrimpBowls,
    alt: 'Overhead lineup of seasoned chicken broccoli bowls and sesame shrimp green bean meal prep bowls',
    caption: 'Weekly chicken & shrimp bowls',
    portrait: false,
  },
  {
    mediaKey: 'buffalo-chicken-trays',
    src: AUTHENTIC_MEDIA.buffaloChickenTrays,
    alt: 'Freshly portioned kraft meal prep trays of cheesy shredded chicken ready for bake and pickup',
    caption: 'Fresh kitchen batch prep',
    portrait: false,
  },
  {
    mediaKey: 'holiday-drink-pickup-bags',
    src: AUTHENTIC_MEDIA.holidayDrinkPickupBags,
    alt: "Simply Kate's specialty iced shake alongside branded kraft pickup bags",
    caption: 'Specialty drinks & pickup bags',
    portrait: false,
  },
  {
    mediaKey: 'kate-founder-portrait',
    src: AUTHENTIC_MEDIA.kateFounderPortrait,
    alt: "Kate smiling beside a wooden crate of Simply Kate's tasting boats at a live event",
    caption: 'Kate at a live event',
    portrait: true,
    positionClass: 'object-[50%_70%]',
  },
  {
    mediaKey: 'tasting-boats-crate',
    src: AUTHENTIC_MEDIA.tastingBoatsCrate,
    alt: 'Lemon chicken, roasted broccoli, and rice tasting boats styled on a wooden crate',
    caption: 'Lemon chicken tasting boats',
    portrait: false,
  },
  {
    mediaKey: 'kate-serving-guest',
    src: AUTHENTIC_MEDIA.kateServingGuest,
    alt: "Kate warmly handing a tasting boat to a guest at a Simply Kate's event",
    caption: 'Serving guests live',
    portrait: true,
  },
  {
    mediaKey: 'kate-chalkboard-table',
    src: AUTHENTIC_MEDIA.kateChalkboardTable,
    alt: "Kate arranging tasting boats beside the Simply Kate's services chalkboard",
    caption: 'Pop-up service table',
    portrait: true,
  },
  {
    mediaKey: 'kate-plating-station',
    src: AUTHENTIC_MEDIA.katePlatingStation,
    alt: 'Kate plating warm dishes beside the warming station and fresh lemon slices',
    caption: 'Plating fresh on site',
    portrait: true,
  },
] as const;

export const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
  const { siteConfig, menuItems, events, reviews } = useAppData();

  const publishedMenu = menuItems.filter((item) => item.status === 'published');
  const featuredMeals = publishedMenu.filter((item) => item.featured).slice(0, 3);
  const displayFeatured =
    featuredMeals.length > 0 ? featuredMeals : publishedMenu.slice(0, 3);

  const upcomingEvents = events
    .filter((e) => e.status === 'published')
    .slice(0, 2);

  const approvedReviews = reviews
    .filter((r) => r.status === 'approved')
    .slice(0, 3);

  const hiddenMediaSet = new Set(siteConfig.hiddenMediaKeys ?? []);
  const visibleKitchenPhotos = KITCHEN_GALLERY_PHOTOS.filter(
    (photo) => !hiddenMediaSet.has(photo.mediaKey)
  );

  return (
    <div>
      {/* Hero Section — Layered blush-paper editorial backdrop with multi-photo collage */}
      <section className="relative bg-hero-blush border-b border-[#EED9DF] overflow-hidden">
        {/* Subtle decorative botanical sprig echoing Simply Kate's olive-leaf brand logo */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 260"
          className="pointer-events-none select-none hidden lg:block absolute -left-8 bottom-0 w-48 h-60 text-[#4E632B]/[0.09]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path d="M18 258 C 46 188, 92 128, 152 38" strokeLinecap="round" />
          <path d="M56 186 C 34 166, 28 140, 46 124 C 66 138, 70 162, 56 186 Z" />
          <path d="M84 148 C 110 144, 134 128, 140 104 C 116 108, 94 124, 84 148 Z" />
          <path d="M110 106 C 90 88, 86 64, 102 48 C 122 62, 126 84, 110 106 Z" />
          <path d="M134 68 C 158 64, 178 48, 184 28 C 162 32, 144 48, 134 68 Z" />
        </svg>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 md:pt-16 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="rule-hairline text-xs font-semibold text-[#4E632B] tracking-wide mb-5">
                Simply Kate&apos;s LLC · {resolveServiceArea(siteConfig.serviceArea)}
              </p>
              <h1 className="font-display text-5xl sm:text-6xl lg:text-[4.5rem] font-semibold leading-[1.02] tracking-tight text-[#1B1718]">
                {siteConfig.tagline}
              </h1>
              <p className="mt-6 text-base text-[#5C5255] leading-relaxed max-w-lg">
                {siteConfig.aboutStory}
              </p>
              <p className="mt-3 text-xs font-medium text-[#4E632B]">
                Order Pick-up &amp; Delivery: Mondays (due Fridays by 11:59 PM) · $50 min · $10 delivery within 15 mi (free $100+, 25-mi max)
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('menu')}
                  className="min-h-[48px] px-7 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2 whitespace-nowrap shadow-[0_10px_24px_-10px_rgba(201,24,82,0.65)]"
                >
                  <span>Explore Weekly Menu</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('catering')}
                  className="min-h-[48px] px-6 rounded-full bg-white/85 border border-[#1B1718] text-[#1B1718] text-sm font-semibold hover:bg-[#1B1718] hover:text-white transition-colors whitespace-nowrap"
                >
                  Request Catering
                </button>
              </div>

              <div className="mt-7 pt-5 pb-1 border-t border-[#E6D2D8]/80 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs text-[#5C5255]">
                {siteConfig.instagramUrl && (
                  <a
                    href={siteConfig.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[36px] hover:text-[#C91852] transition-colors font-medium whitespace-nowrap"
                  >
                    <Instagram className="w-3.5 h-3.5 text-[#C91852] shrink-0" />
                    <span>{siteConfig.instagramHandle || '@simplykates_'}</span>
                  </a>
                )}
                <PWAInstallButton variant="subtle" />
              </div>
            </div>

            {/* Editorial Multi-Photo Collage — non-overlapping matched grids on mobile & desktop */}
            <div className="lg:col-span-7 relative w-full min-w-0">
              <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 sm:gap-4 lg:gap-5 sm:h-[440px] lg:h-[480px]">
                {/* Dominant signature photo */}
                <div className="col-span-2 sm:col-span-7 relative w-full min-h-0 min-w-0 aspect-[4/5] sm:aspect-auto sm:h-full rounded-[24px] sm:rounded-[28px] overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame">
                  <SmartImage
                    src={AUTHENTIC_MEDIA.kateFounderPortrait}
                    alt="Kate smiling at a Simply Kate's live catering event"
                    className="w-full h-full object-cover object-[50%_68%]"
                    fallbackLabel="Kate — Simply Kate's LLC"
                    eager
                  />
                </div>

                {/* Evenly split side tiles — zero flex height overflow */}
                <div className="col-span-2 sm:col-span-5 grid grid-cols-2 sm:grid-cols-1 sm:grid-rows-2 gap-3 sm:gap-4 lg:gap-5 min-h-0 min-w-0 sm:h-full">
                  <div className="relative w-full min-h-0 min-w-0 aspect-[4/3] sm:aspect-auto sm:h-full rounded-[20px] sm:rounded-[24px] overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame">
                    <SmartImage
                      src={siteConfig.heroImageUrl || AUTHENTIC_MEDIA.heroFruitCup}
                      alt="Fresh fruit cup crafted by Simply Kate's"
                      className="w-full h-full object-cover"
                      fallbackLabel="Simply Kate's Fresh Fruit Cup"
                      eager
                    />
                  </div>
                  <div className="relative w-full min-h-0 min-w-0 aspect-[4/3] sm:aspect-auto sm:h-full rounded-[20px] sm:rounded-[24px] overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame">
                    <SmartImage
                      src={AUTHENTIC_MEDIA.tastingBoatsCrate}
                      alt="Lemon chicken, roasted broccoli, and rice tasting boats styled on a wooden crate"
                      className="w-full h-full object-cover"
                      fallbackLabel="Tasting Boats"
                      eager
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Weekly Drop Countdown + 1-Tap Calendar Reminder (only renders when a drop window is active) */}
      <DropCountdownBanner variant="home" onExploreMenu={() => navigate('menu')} />

      {/* Weekly Menu Highlight — Warm ivory paper lattice band */}
      <section className="bg-paper-ivory border-b border-[#EBDDE0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="rule-hairline text-xs font-semibold text-[#C91852] mb-2">
                Weekly Menu
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1718]">
                Fresh selections, updated by our kitchen
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('menu')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B1718] hover:text-[#C91852] transition-colors whitespace-nowrap shrink-0"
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
                  className="group text-left flex flex-col bg-white border border-[#E8DCE0] rounded-3xl overflow-hidden card-lift"
                >
                  {item.imageUrl?.trim() && (
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#FDF3F5]">
                      <SmartImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        fallbackLabel={item.name}
                      />
                    </div>
                  )}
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
                      <h3 className="font-display text-2xl font-semibold text-[#1B1718]">
                        {item.name}
                      </h3>
                      <p className="mt-2 text-sm text-[#625A5C] line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <p className="mt-4 text-sm font-semibold text-[#1B1718] tabular-nums">
                      {formatPrice(item.priceCents, item.priceLabel)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-3xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] photo-frame aspect-[4/3]">
                  <SmartImage
                    src={
                      siteConfig.featuredMealImageUrl ||
                      AUTHENTIC_MEDIA.loadedWaffleBowl
                    }
                    alt="Loaded waffle and fruit bowl by Simply Kate's"
                    className="w-full h-full object-cover"
                    fallbackLabel="Featured Menu Photo"
                  />
                </div>
                <div className="rounded-3xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] photo-frame aspect-[4/3]">
                  <SmartImage
                    src={AUTHENTIC_MEDIA.lemonGarnishDetail}
                    alt="Close-up of fresh lemon garnish being added to prepared tasting boats"
                    className="w-full h-full object-cover"
                    fallbackLabel="Fresh Garnish"
                  />
                </div>
              </div>
              <div className="lg:col-span-5 space-y-5">
                <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1718]">
                  Crafted fresh each week
                </h3>
                <p className="text-base text-[#5C5255] leading-relaxed">
                  Our next weekly menu lineup is being prepared in the kitchen.
                  Browse our official menu showcase flyer or check back here as
                  new items, ingredients, and availability are published.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('menu')}
                    className="min-h-[46px] px-6 rounded-full bg-[#1B1718] text-white text-sm font-medium hover:bg-[#342E30] transition-colors inline-flex items-center gap-2"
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

      {/* Three Core Offerings — Soft botanical sage-mist wash */}
      <section className="bg-sage-mist border-b border-[#E1E6D6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="max-w-2xl mb-12">
            <p className="rule-hairline text-xs font-semibold text-[#4E632B] mb-2">
              What We Offer
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1718]">
              Balanced food made for real life
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
            {/* Meal Prep */}
            <article className="flex flex-col surface-stationery border border-[#E2E6DA] rounded-3xl overflow-hidden card-lift">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#1B1718]">
                <video
                  src={AUTHENTIC_MEDIA.mealPrepVideo}
                  autoPlay
                  muted
                  loop
                  playsInline
                  poster={AUTHENTIC_MEDIA.mealPrepVideoPoster}
                  className="w-full h-full object-cover"
                  aria-label="Simply Kate's sesame teriyaki chicken and roasted broccoli meal prep bowls"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#1B1718] mb-2">
                    Meal Preparation
                  </h3>
                  <p className="text-sm text-[#5C5255] leading-relaxed">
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
            <article className="flex flex-col surface-stationery border border-[#E2E6DA] rounded-3xl overflow-hidden card-lift">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#FDF3F5]">
                <SmartImage
                  src={AUTHENTIC_MEDIA.kateChalkboardTable}
                  alt="Kate setting up tasting boats beside Simply Kate's services chalkboard"
                  className="w-full h-full object-cover object-top"
                  fallbackLabel="Pop-Up Events"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#1B1718] mb-2">
                    Pop-Up Events
                  </h3>
                  <p className="text-sm text-[#5C5255] leading-relaxed">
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
            <article className="flex flex-col surface-stationery border border-[#E2E6DA] rounded-3xl overflow-hidden card-lift">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#FDF3F5]">
                <SmartImage
                  src={AUTHENTIC_MEDIA.kateServingGuest}
                  alt="Kate warmly serving tasting boats to a guest at a Simply Kate's event"
                  className="w-full h-full object-cover object-top"
                  fallbackLabel="Catering Services"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#1B1718] mb-2">
                    Catering
                  </h3>
                  <p className="text-sm text-[#5C5255] leading-relaxed">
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
        </div>
      </section>

      {/* Signature Dark Charcoal Feature Band — Full 8-Photo Showcase */}
      <section className="bg-charcoal-editorial text-[#FAF5F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="space-y-4 max-w-2xl">
              <p className="rule-hairline text-xs font-semibold text-[#F7B9CC] tracking-wide">
                Behind the Kitchen
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.05] text-white">
                Made by hand, served with heart
              </h2>
              <p className="text-sm sm:text-base text-[#D7CACF] leading-relaxed">
                From live tasting tables and local pop-ups to weekly meal prep
                and private catering spreads, every plate reflects Simply
                Kate&apos;s commitment to fresh ingredients and welcoming
                hospitality.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate('gallery')}
                className="min-h-[46px] px-6 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>View Full Gallery</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('about')}
                className="min-h-[46px] px-6 rounded-full border border-white/30 text-white text-sm font-semibold hover:bg-white hover:text-[#1B1718] transition-colors whitespace-nowrap"
              >
                Meet Kate &amp; Our Story
              </button>
            </div>
          </div>

          {visibleKitchenPhotos.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {visibleKitchenPhotos.map((photo) => (
                <button
                  key={photo.src}
                  type="button"
                  onClick={() => navigate('gallery')}
                  className="group relative text-left rounded-2xl sm:rounded-3xl overflow-hidden border border-white/12 bg-[#262122] photo-frame-dark aspect-[4/3]"
                >
                  <SmartImage
                    src={photo.src}
                    alt={photo.alt}
                    className={`w-full h-full object-cover ${
                      'positionClass' in photo && photo.positionClass
                        ? photo.positionClass
                        : photo.portrait
                        ? 'object-top'
                        : 'object-center'
                    } group-hover:scale-[1.03] transition-transform duration-300`}
                    fallbackLabel={photo.caption}
                    eager
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1B1718]/88 via-[#1B1718]/40 to-transparent px-3.5 sm:px-4 pt-8 pb-2.5 sm:pb-3.5 text-[11px] sm:text-xs font-medium text-[#FAF5F3]">
                    {photo.caption}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Upcoming Pop-Ups strip (only rendered if real published events exist) */}
      {upcomingEvents.length > 0 && (
        <section className="bg-blush-wash border-b border-[#EED9DF]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-16">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="rule-hairline text-xs font-semibold text-[#C91852] mb-1">
                  Upcoming Dates
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#1B1718]">
                  Find us around the community
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('events')}
                className="text-sm font-semibold text-[#1B1718] hover:text-[#C91852] whitespace-nowrap"
              >
                All events
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {upcomingEvents.map((event) => (
                <div
                  key={event.id}
                  className="surface-stationery border border-[#EBC8D3] rounded-3xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs text-[#625A5C] flex flex-wrap items-center gap-2 mb-2">
                      <span className="tabular-nums font-medium text-[#1B1718]">
                        {formatEventDate(event.date)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{EVENT_TYPE_LABELS[event.eventType]}</span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#1B1718]">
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

      {/* Verified Customer Reviews (only rendered when admin-approved reviews exist) */}
      {approvedReviews.length > 0 && (
        <section className="bg-paper-ivory border-b border-[#EBDDE0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
              <div>
                <p className="rule-hairline text-xs font-semibold text-[#C91852] mb-1.5">
                  Community Love
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1718]">
                  Kind words from our kitchen table
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('account')}
                className="text-sm font-semibold text-[#1B1718] hover:text-[#C91852] transition-colors whitespace-nowrap self-start sm:self-auto"
              >
                Leave a review
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {approvedReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-white border border-[#E8DCE0] rounded-3xl p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5 text-[#C91852]">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="w-4 h-4 fill-[#C91852] text-[#C91852]"
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-semibold text-[#4E632B]">
                        {rev.category}
                      </span>
                    </div>
                    <p className="text-sm text-[#4A4144] leading-relaxed">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                    {rev.adminReply && (
                      <p className="text-xs text-[#3C4D20] bg-[#EEF2E6] border border-[#CBD6B6] rounded-xl px-3 py-2">
                        <strong>Kate:</strong> {rev.adminReply}
                      </p>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[#1B1718] pt-3 border-t border-[#E8DFE0]">
                    — {rev.customerName}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Connect & Contact CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
        <div className="rounded-[32px] bg-blush-wash border border-[#EBC8D3] p-8 md:p-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center photo-frame">
          <div className="md:col-span-7 space-y-4">
            <p className="rule-hairline text-xs font-semibold text-[#C91852]">
              Stay Connected
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1718]">
              Follow along for weekly drops and pop-ups
            </h2>
            <p className="text-sm sm:text-base text-[#5C5255] max-w-xl leading-relaxed">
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
                  className="min-h-[46px] px-6 rounded-full bg-[#1B1718] text-white text-sm font-semibold hover:bg-[#342E30] transition-colors inline-flex items-center gap-2"
                >
                  <Instagram className="w-4 h-4" />
                  <span>{siteConfig.instagramHandle || '@simplykates_'}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => navigate('account')}
                className="min-h-[46px] px-6 rounded-full bg-white border border-[#EBC8D3] text-[#1B1718] text-sm font-semibold hover:bg-[#F9E5EB] transition-colors"
              >
                Create Customer Account
              </button>
            </div>
          </div>

          <div className="md:col-span-5 flex justify-center md:justify-end">
            <div className="w-56 sm:w-64 rounded-2xl overflow-hidden border border-[#EBC8D3] bg-white shadow-md">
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
