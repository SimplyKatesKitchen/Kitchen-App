import {track} from '../lib/traffic'
import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { AUTHENTIC_MEDIA } from '../lib/constants';
import { validateCateringInput } from '../lib/validation';
import { SmartImage } from '../components/SmartImage';

const EVENT_TYPE_OPTIONS = [
  'Brunch Gathering',
  'Bridal / Baby Shower',
  'Corporate / Team Lunch',
  'Gym / Wellness Event',
  'Birthday / Celebration',
  'Private Grazing Table',
  'Other',
];

export const CateringPage: React.FC = () => {
  const { siteConfig, submitCateringInquiry } = useAppData();
  const { user, profile } = useAuth();

  const [customerName, setCustomerName] = useState(
    profile?.displayName || user?.displayName || ''
  );
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [eventType, setEventType] = useState(EVENT_TYPE_OPTIONS[0]);
  const [eventDate, setEventDate] = useState('');
  const [guestCount, setGuestCount] = useState('25');
  const [eventLocation, setEventLocation] = useState('');
  const [additionalRequests, setAdditionalRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedGuests = Number(guestCount);
    const validationErr = validateCateringInput({
      customerName,
      email,
      phone,
      eventType,
      eventDate,
      guestCount: parsedGuests,
      eventLocation,
      additionalRequests,
    });

    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      const refId = await submitCateringInquiry({
        customerName,
        email,
        phone,
        eventType,
        eventDate,
        guestCount: parsedGuests,
        eventLocation,
        additionalRequests,
      });
      track('catering'); setSubmittedRef(refId);
    } catch (err) {
      setError(
        err instanceof Error && err.message.includes('permission')
          ? 'Could not submit inquiry right now. Please check your details and try again.'
          : 'Unable to submit your inquiry right now. Please try again in a moment.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-hero-blush">
      {/* Top Auto-Playing Looping Catering Video Hero with Text Overlay */}
      <section className="relative w-full min-h-[380px] sm:min-h-[440px] lg:min-h-[500px] overflow-hidden bg-[#1B1718] border-b border-[#E8D5DA]">
        <video
          src={AUTHENTIC_MEDIA.cateringVideo}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster={AUTHENTIC_MEDIA.cateringBoard}
          className="absolute inset-0 w-full h-full object-cover"
          aria-label="Simply Kate's brunch catering spread reel"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(27,23,24,0.28) 0%, rgba(27,23,24,0.52) 48%, rgba(27,23,24,0.84) 100%), linear-gradient(90deg, rgba(27,23,24,0.68) 0%, rgba(27,23,24,0.24) 65%, rgba(27,23,24,0.12) 100%)',
          }}
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[380px] sm:min-h-[440px] lg:min-h-[500px] flex flex-col justify-end py-10 sm:py-14">
          <div className="max-w-2xl space-y-3 sm:space-y-4">
            <p className="rule-hairline text-xs font-semibold text-[#F7B9CC] tracking-wide">
              Simply Kate&apos;s Catering
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-semibold text-white leading-[1.04]">
              Custom spreads styled for memorable gatherings
            </h1>
            <p className="text-sm sm:text-base text-[#F2E6EA] leading-relaxed max-w-xl">
              {siteConfig.cateringIntro}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Editorial Photo Column showcasing authentic catering & live event photos */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3]">
              <SmartImage
                src={siteConfig.cateringImageUrl || AUTHENTIC_MEDIA.cateringBoard}
                alt="Artisanal grazing board catering spread"
                className="w-full h-full object-cover"
                fallbackLabel="Catering Board"
                eager
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
              <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3]">
                <SmartImage
                  src={AUTHENTIC_MEDIA.tastingBoatsCrate}
                  alt="Lemon chicken, roasted broccoli, and rice tasting boats on wooden crate"
                  className="w-full h-full object-cover"
                  fallbackLabel="Tasting Boats"
                  eager
                />
              </div>
              <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3]">
                <SmartImage
                  src={AUTHENTIC_MEDIA.kateServingGuest}
                  alt="Kate handing a tasting boat to a guest at a catered event"
                  className="w-full h-full object-cover object-top"
                  fallbackLabel="Event Service"
                  eager
                />
              </div>
              <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3]">
                <SmartImage
                  src={AUTHENTIC_MEDIA.katePlatingStation}
                  alt="Kate plating dishes beside the warming station and fresh lemons"
                  className="w-full h-full object-cover object-top"
                  fallbackLabel="Live Plating"
                />
              </div>
              <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3]">
                <SmartImage
                  src={AUTHENTIC_MEDIA.lemonGarnishDetail}
                  alt="Fresh lemon garnish being placed onto hot tasting boats"
                  className="w-full h-full object-cover"
                  fallbackLabel="Fresh Garnish"
                />
              </div>
              <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3]">
                <SmartImage
                  src={AUTHENTIC_MEDIA.katePlatingAlt}
                  alt="Kate smiling while plating tasting boats at the warming station"
                  className="w-full h-full object-cover object-top"
                  fallbackLabel="Warming Station"
                />
              </div>
              <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-[4/3]">
                <SmartImage
                  src={AUTHENTIC_MEDIA.kateChalkboardAlt}
                  alt="Simply Kate's services chalkboard beside freshly styled tasting boats"
                  className="w-full h-full object-cover object-top"
                  fallbackLabel="Event Table"
                />
              </div>
            </div>
          </div>

          {/* Right Functional Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="surface-stationery border border-[#E8DCE0] rounded-[32px] p-6 sm:p-10">
            {submittedRef ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-[#4E632B] mx-auto stroke-[1.5]" />
                <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
                  Inquiry received
                </h2>
                <p className="text-sm text-[#625A5C] max-w-md mx-auto leading-relaxed">
                  Thank you, <strong>{customerName}</strong>. Your catering
                  inquiry has been securely saved for Simply Kate&apos;s team to
                  review. We will follow up using your contact details.
                </p>
                <p className="text-xs text-[#8F8588] tabular-nums">
                  Reference ID: {submittedRef}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedRef(null);
                    setEventDate('');
                    setEventLocation('');
                    setAdditionalRequests('');
                  }}
                  className="mt-4 min-h-[44px] px-6 rounded-full border border-[#1F1D1E] text-[#1F1D1E] text-sm font-semibold hover:bg-[#1F1D1E] hover:text-white transition-colors"
                >
                  Submit Another Inquiry
                </button>
              </div>
            ) : (
              <>
                <div className="mb-8">
                  <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
                    Catering Inquiry Form
                  </h2>
                  <p className="mt-2 text-sm text-[#625A5C]">
                    Share the basics below. Quoting and online deposits will be
                    added in a future phase — this inquiry starts your custom
                    planning conversation.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mb-6 rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-sm text-[#A51141]"
                  >
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="catering-name"
                        className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="catering-name"
                        type="text"
                        required
                        maxLength={120}
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm text-[#1F1D1E]"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="catering-email"
                        className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                      >
                        Email Address *
                      </label>
                      <input
                        id="catering-email"
                        type="email"
                        required
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm text-[#1F1D1E]"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="catering-phone"
                        className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                      >
                        Phone Number *
                      </label>
                      <input
                        id="catering-phone"
                        type="tel"
                        required
                        maxLength={40}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm text-[#1F1D1E]"
                        placeholder="(555) 123-4567"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="catering-type"
                        className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                      >
                        Event Type *
                      </label>
                      <select
                        id="catering-type"
                        value={eventType}
                        onChange={(e) => setEventType(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm text-[#1F1D1E]"
                      >
                        {EVENT_TYPE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="catering-date"
                        className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                      >
                        Requested Event Date *
                      </label>
                      <input
                        id="catering-date"
                        type="date"
                        required
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm text-[#1F1D1E] tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="catering-guests"
                        className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                      >
                        Estimated Guest Count *
                      </label>
                      <input
                        id="catering-guests"
                        type="number"
                        required
                        min={1}
                        max={2000}
                        value={guestCount}
                        onChange={(e) => setGuestCount(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm text-[#1F1D1E] tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="catering-location"
                      className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                    >
                      Event Location *
                    </label>
                    <input
                      id="catering-location"
                      type="text"
                      required
                      maxLength={240}
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm text-[#1F1D1E]"
                      placeholder="Venue name, city, or address"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="catering-notes"
                      className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                    >
                      Additional Requests &amp; Dietary Notes
                    </label>
                    <textarea
                      id="catering-notes"
                      rows={4}
                      maxLength={2000}
                      value={additionalRequests}
                      onChange={(e) => setAdditionalRequests(e.target.value)}
                      className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3.5 text-sm text-[#1F1D1E]"
                      placeholder="Menu ideas, dietary needs, setup timing, or special touches…"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[48px] rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors disabled:opacity-60"
                  >
                    {submitting ? 'Submitting Inquiry…' : 'Send Catering Inquiry'}
                  </button>
                </form>
              </>
            )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
