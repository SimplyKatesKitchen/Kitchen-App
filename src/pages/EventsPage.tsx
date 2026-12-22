import React, { useMemo, useState } from 'react';
import { Calendar, Clock, Instagram, MapPin, ShoppingBag } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useCart } from '../context/CartContext';
import { AUTHENTIC_MEDIA, EVENT_TYPE_LABELS } from '../lib/constants';
import { formatEventDate } from '../lib/validation';
import { SmartImage } from '../components/SmartImage';
import type { EventType } from '../types';

export const EventsPage: React.FC = () => {
  const { siteConfig, events, loadingPublic } = useAppData();
  const { startEventPreorder } = useCart();
  const [filterType, setFilterType] = useState<'all' | EventType>('all');

  const publishedEvents = useMemo(
    () =>
      events
        .filter((e) => e.status === 'published')
        .sort((a, b) => a.date.localeCompare(b.date)),
    [events]
  );

  const filtered = useMemo(() => {
    if (filterType === 'all') return publishedEvents;
    return publishedEvents.filter((e) => e.eventType === filterType);
  }, [publishedEvents, filterType]);

  return (
    <div>
      <section className="bg-hero-blush border-b border-[#EED9DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="rule-hairline text-xs font-semibold text-[#C91852]">
                Pop-Up Events
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1B1718] leading-[1.05]">
                Catch Simply Kate&apos;s out in the community
              </h1>
              <p className="text-base text-[#5C5255] leading-relaxed">
                {siteConfig.popUpIntro}
              </p>
              {siteConfig.instagramUrl && (
                <a
                  href={siteConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-6 rounded-full bg-[#1B1718] text-white text-sm font-semibold hover:bg-[#342E30] transition-colors inline-flex items-center gap-2"
                >
                  <Instagram className="w-4 h-4" />
                  <span>Follow for live pop-up updates</span>
                </a>
              )}
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-12 gap-3.5 sm:gap-4 sm:h-[340px]">
              <div className="col-span-2 sm:col-span-7 rounded-[24px] sm:rounded-[28px] overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3] sm:aspect-auto sm:h-full">
                <SmartImage
                  src={AUTHENTIC_MEDIA.kateChalkboardTable}
                  alt="Kate setting up tasting boats beside Simply Kate's services chalkboard"
                  className="w-full h-full object-cover object-top"
                  fallbackLabel="Pop-Up Table"
                  eager
                />
              </div>
              <div className="col-span-2 sm:col-span-5 grid grid-cols-2 sm:grid-cols-1 sm:grid-rows-2 gap-3.5 sm:gap-4 sm:h-full">
                <div className="rounded-[20px] sm:rounded-[24px] overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3] sm:aspect-auto sm:h-full">
                  <SmartImage
                    src={AUTHENTIC_MEDIA.kateServingGuest}
                    alt="Kate serving guests at a live pop-up table"
                    className="w-full h-full object-cover object-top"
                    fallbackLabel="Live Service"
                    eager
                  />
                </div>
                <div className="rounded-[20px] sm:rounded-[24px] overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3] sm:aspect-auto sm:h-full">
                  <SmartImage
                    src={siteConfig.popUpImageUrl || AUTHENTIC_MEDIA.popupSetup}
                    alt="Simply Kate's outdoor pop-up booth setup"
                    className="w-full h-full object-cover"
                    fallbackLabel="Pop-Up Booth"
                    eager
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="bg-paper-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">

      {/* Filter Bar */}
      {publishedEvents.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-8 border-b border-[#E8DFE0]">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              filterType === 'all'
                ? 'bg-[#1F1D1E] text-white'
                : 'bg-[#FDF3F5] text-[#625A5C] hover:text-[#1F1D1E]'
            }`}
          >
            All Events
          </button>
          {(Object.keys(EVENT_TYPE_LABELS) as EventType[]).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filterType === type
                  ? 'bg-[#1F1D1E] text-white'
                  : 'bg-[#FDF3F5] text-[#625A5C] hover:text-[#1F1D1E]'
              }`}
            >
              {EVENT_TYPE_LABELS[type]}
            </button>
          ))}
        </div>
      )}

      {/* Event Directory */}
      {loadingPublic ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-36 rounded-3xl bg-[#FDF3F5] border border-[#E8DFE0] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {filtered.map((event) => (
            <article
              key={event.id}
              className="bg-white border border-[#E8DFE0] rounded-3xl overflow-hidden flex flex-col card-lift"
            >
              {event.imageUrl && (
                <div className="aspect-[16/9] w-full bg-[#FDF3F5] overflow-hidden">
                  <SmartImage
                    src={event.imageUrl}
                    alt={event.title}
                    className="w-full h-full object-cover"
                    fallbackLabel={event.title}
                  />
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#625A5C] mb-2">
                    <span>{EVENT_TYPE_LABELS[event.eventType]}</span>
                    {event.isDevelopmentSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Sample Test Event</span>
                      </>
                    )}
                    {event.preorderEnabled && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#4E632B] font-semibold">
                          Preorders open
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1D1E]">
                    {event.title}
                  </h2>
                  <p className="mt-3 text-sm text-[#625A5C] leading-relaxed">
                    {event.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E8DFE0] space-y-2 text-sm text-[#1F1D1E]">
                  <p className="flex items-center gap-2 tabular-nums">
                    <Calendar className="w-4 h-4 text-[#C91852] shrink-0" />
                    <span>{formatEventDate(event.date)}</span>
                  </p>
                  {(event.startTime || event.endTime) && (
                    <p className="flex items-center gap-2 tabular-nums">
                      <Clock className="w-4 h-4 text-[#C91852] shrink-0" />
                      <span>
                        {event.startTime}
                        {event.endTime ? ` – ${event.endTime}` : ''}
                      </span>
                    </p>
                  )}
                  <p className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#C91852] shrink-0 mt-0.5" />
                    <span>
                      {event.locationName}
                      {event.locationAddress ? `, ${event.locationAddress}` : ''}
                    </span>
                  </p>
                  {event.preorderEnabled && siteConfig.orderingEnabled && (
                    <div className="pt-3">
                      <button
                        type="button"
                        onClick={() => startEventPreorder(event.id, event.title)}
                        className="w-full sm:w-auto min-h-[42px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center justify-center gap-2"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Preorder for This Event</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-[#E8DFE0] p-10 text-center">
          <Calendar className="w-8 h-8 text-[#C91852] mx-auto mb-3 stroke-[1.5]" />
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E] mb-2">
            No upcoming pop-ups posted yet
          </h2>
          <p className="text-sm text-[#625A5C] max-w-md mx-auto leading-relaxed">
            New market appearances, gym pop-ups, and preorder dates will be
            posted here directly from our events calendar. Follow{' '}
            {siteConfig.instagramHandle || '@simplykates_'} for announcements.
          </p>
        </div>
      )}

      {/* Authentic Event Moments Strip */}
      <section className="mt-14 pt-10 border-t border-[#E8DFE0]">
        <div className="mb-6">
          <p className="rule-hairline text-xs font-semibold text-[#4E632B] mb-1">
            Event Highlights
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#1B1718]">
            Scenes from our pop-ups &amp; live tables
          </h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          <figure className="rounded-2xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.kateFounderPortrait}
              alt="Kate smiling at a live catering event"
              className="w-full h-full object-cover object-[50%_70%]"
              fallbackLabel="Kate at Event"
            />
          </figure>
          <figure className="rounded-2xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.kateChalkboardAlt}
              alt="Simply Kate's services chalkboard next to freshly prepared tasting boats"
              className="w-full h-full object-cover object-top"
              fallbackLabel="Pop-Up Menu Board"
            />
          </figure>
          <figure className="rounded-2xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.tastingBoatsCrate}
              alt="Lemon chicken, roasted broccoli, and rice tasting boats on wooden crate"
              className="w-full h-full object-cover"
              fallbackLabel="Tasting Boats"
            />
          </figure>
          <figure className="rounded-2xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.katePlatingStation}
              alt="Kate plating dishes beside the warming station and fresh lemons"
              className="w-full h-full object-cover object-top"
              fallbackLabel="Plating Live"
            />
          </figure>
        </div>
      </section>
        </div>
      </div>
    </div>
  );
};
