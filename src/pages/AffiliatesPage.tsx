import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Calendar,
  Clock,
  Dumbbell,
  ExternalLink,
  Flame,
  Globe,
  Instagram,
  KeyRound,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { ACCOUNT_FOCUS_GYM_STORAGE_KEY } from '../components/AccountMembershipsSection';
import { SmartImage } from '../components/SmartImage';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import {
  AFFILIATE_HERO_IMAGE,
  GYM_AFFILIATE_IMAGES,
} from '../lib/affiliateImages';
import {
  formatGymDiscountLabel,
  GYM_AFFILIATES,
  type GymAffiliateLink,
  type GymAffiliateProfile,
} from '../lib/affiliates';
import type { GymAffiliateId, RoutePath } from '../types';

interface AffiliatesPageProps {
  navigate: (route: RoutePath) => void;
}

type StudioFilter = 'all' | 'hiit' | 'yoga' | 'pilates' | 'private';

const STUDIO_FILTERS: Array<{
  key: StudioFilter;
  label: string;
  gymIds: GymAffiliateId[];
}> = [
  {
    key: 'all',
    label: 'All 4 Partners',
    gymIds: ['club-sweat', 'gfit-cherry-hill', 'laughing-buddha', 'the-firm'],
  },
  {
    key: 'pilates',
    label: 'Pilates & Sculpt',
    gymIds: ['club-sweat', 'laughing-buddha'],
  },
  {
    key: 'hiit',
    label: 'HIIT & Conditioning',
    gymIds: ['gfit-cherry-hill', 'club-sweat'],
  },
  {
    key: 'yoga',
    label: 'Hot Yoga & Flow',
    gymIds: ['laughing-buddha'],
  },
  {
    key: 'private',
    label: 'Private Training',
    gymIds: ['the-firm', 'club-sweat'],
  },
];

function LinkPlatformIcon({ platform }: { platform: GymAffiliateLink['platform'] }) {
  if (platform === 'instagram') {
    return <Instagram className="w-4 h-4 shrink-0" />;
  }
  if (platform === 'facebook') {
    return <ExternalLink className="w-4 h-4 shrink-0" />;
  }
  return <Globe className="w-4 h-4 shrink-0" />;
}

export const AffiliatesPage: React.FC<AffiliatesPageProps> = ({ navigate }) => {
  const { user } = useAuth();
  const { myGymMemberships, events } = useAppData();
  const [activeFilter, setActiveFilter] = useState<StudioFilter>('all');

  const membershipByGym = useMemo(() => {
    const map = new Map<GymAffiliateId, (typeof myGymMemberships)[number]>();
    for (const m of myGymMemberships) {
      map.set(m.gymId, m);
    }
    return map;
  }, [myGymMemberships]);

  const approvedCount = useMemo(
    () => myGymMemberships.filter((m) => m.status === 'approved').length,
    [myGymMemberships]
  );

  const visibleGyms = useMemo(() => {
    const active = STUDIO_FILTERS.find((f) => f.key === activeFilter);
    if (!active || activeFilter === 'all') return GYM_AFFILIATES;
    return GYM_AFFILIATES.filter((g) => active.gymIds.includes(g.id));
  }, [activeFilter]);

  const upcomingGymPopUps = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return events
      .filter(
        (ev) =>
          ev.status === 'published' &&
          ev.eventType === 'gym_pop_up' &&
          (!ev.date || ev.date >= today)
      )
      .slice(0, 3);
  }, [events]);

  const handleAttachGymCode = (gymId?: GymAffiliateId) => {
    try {
      if (gymId) {
        sessionStorage.setItem(ACCOUNT_FOCUS_GYM_STORAGE_KEY, gymId);
      } else {
        sessionStorage.setItem(ACCOUNT_FOCUS_GYM_STORAGE_KEY, 'club-sweat');
      }
    } catch {
      // ignore storage errors
    }
    navigate('account');
  };

  const scrollToStudio = (gymId: GymAffiliateId) => {
    setActiveFilter('all');
    window.requestAnimationFrame(() => {
      const el = document.getElementById(`partner-${gymId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  return (
    <div className="bg-brand-canvas">
      {/* Editorial Hero Split */}
      <section className="bg-hero-blush border-b border-[#E8D5DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C91852]">
                South Jersey Fitness Community · Official Gym Partners
              </p>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-semibold text-[#1B1718] leading-[1.04] tracking-tight">
                Move local.{' '}
                <span className="italic text-[#C91852]">Fuel intentional.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#554B4E] leading-relaxed max-w-xl">
                We team up with four standout South Jersey studios —{' '}
                <strong className="font-semibold text-[#1B1718]">Club Sweat</strong>,{' '}
                <strong className="font-semibold text-[#1B1718]">GFiT Cherry Hill</strong>,{' '}
                <strong className="font-semibold text-[#1B1718]">Laughing Buddha</strong>, and{' '}
                <strong className="font-semibold text-[#1B1718]">The Firm</strong> — so their
                members can pair great workouts with scratch-made meals, private member perks,
                and pop-up recovery drops.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleAttachGymCode()}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors shadow-sm whitespace-nowrap"
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>
                    {approvedCount > 0 ? 'Manage My Gym Perks' : 'Attach Your Gym Code'}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('menu')}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full border border-[#1B1718] text-[#1B1718] text-sm font-semibold hover:bg-[#1B1718] hover:text-white transition-colors whitespace-nowrap"
                >
                  <UtensilsCrossed className="w-4 h-4 shrink-0" />
                  <span>Browse Weekly Menu</span>
                </button>
              </div>

              {/* Clean typographic studio quick-jump row (no pill soup) */}
              <div className="pt-4 border-t border-[#E8D5DA]/90 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#625A5C]">
                <span className="font-semibold uppercase tracking-wider text-[#1B1718]">
                  Jump to studio:
                </span>
                {GYM_AFFILIATES.map((gym, index) => (
                  <React.Fragment key={gym.id}>
                    <button
                      type="button"
                      onClick={() => scrollToStudio(gym.id)}
                      className="font-medium text-[#5C5255] hover:text-[#C91852] underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                    >
                      {gym.shortName}
                    </button>
                    {index < GYM_AFFILIATES.length - 1 && (
                      <span aria-hidden="true" className="text-[#C7B6BC]">
                        ·
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-[2rem] overflow-hidden border border-[#E8D5DA] shadow-[0_24px_60px_-24px_rgba(27,23,24,0.28)] bg-[#1B1718]">
                <SmartImage
                  src={AFFILIATE_HERO_IMAGE}
                  alt="Simply Kate's Kitchen partnering with South Jersey fitness studios"
                  className="w-full aspect-[16/10] object-cover"
                  fallbackLabel="South Jersey Gym Partners"
                  eager
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1B1718]/90 via-[#1B1718]/45 to-transparent p-5 sm:p-6 text-[#FAF5F3]">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F7C7D6]">
                    Online Orders &amp; Studio Pop-Ups
                  </p>
                  <p className="mt-1 font-display text-xl sm:text-2xl leading-snug">
                    4 Official Studios · 6 South Jersey Locations · Verified Member Savings
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Signed-in Member Status Callout (only shown if user already has memberships attached) */}
      {user && myGymMemberships.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          <div className="rounded-3xl bg-white border border-[#E8D5DA] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-[#EEF2E6] text-[#4E632B] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1B1718]">
                  {approvedCount > 0
                    ? `You have ${approvedCount} verified gym ${approvedCount === 1 ? 'membership' : 'memberships'} active on your account.`
                    : 'Your gym membership verification is in review.'}
                </p>
                <p className="text-xs text-[#625A5C] mt-0.5">
                  Approved member savings apply automatically in your order bag for both Monday
                  online orders and studio pop-up preorders.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('account')}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full border border-[#1B1718] text-xs font-semibold text-[#1B1718] hover:bg-[#1B1718] hover:text-white transition-colors whitespace-nowrap"
              >
                <span>Open My Memberships</span>
              </button>
              {approvedCount > 0 && (
                <button
                  type="button"
                  onClick={() => navigate('menu')}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors whitespace-nowrap"
                >
                  <span>Order with Perk</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Interactive Studio Filter Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E8D5DA]">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C91852]">
              Explore Our Partner Lineup
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1718]">
              Four communities we love fueling.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter partner studios by training style"
            className="flex flex-wrap items-center gap-2"
          >
            {STUDIO_FILTERS.map((filter) => {
              const active = activeFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(filter.key)}
                  className={`min-h-[40px] px-4 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#1B1718] text-white shadow-sm'
                      : 'bg-white border border-[#E8DFE0] text-[#5C5255] hover:border-[#C91852] hover:text-[#C91852]'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Editorial Showcase Cards */}
        <div className="py-10 sm:py-14 space-y-10 sm:space-y-14">
          {visibleGyms.map((gym, index) => (
            <StudioShowcaseCard
              key={gym.id}
              gym={gym}
              imageRight={index % 2 === 1}
              membership={membershipByGym.get(gym.id)}
              onAttachCode={() => handleAttachGymCode(gym.id)}
              onOrderMenu={() => navigate('menu')}
              onOpenAccount={() => navigate('account')}
            />
          ))}
        </div>
      </section>

      {/* Dark Charcoal Editorial Band: How Private Gym Member Perks Work */}
      <section className="bg-charcoal-editorial text-[#FAF5F3] border-y border-white/10 mt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F7C7D6]">
                Private Member Access
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white leading-tight">
                How your gym member perk works.
              </h2>
              <p className="text-sm sm:text-base text-[#D6C9CD] leading-relaxed">
                Partner codes are exclusive to active members of each studio and are never
                published publicly on our site. Once verified by our team, your discount stays
                tied directly to your Simply Kate&apos;s account.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleAttachGymCode()}
                  className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#E02463] transition-colors whitespace-nowrap"
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>Go to Account → Memberships</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="rounded-3xl bg-white/[0.06] border border-white/12 p-6 space-y-3">
                <p className="font-display text-3xl italic text-[#F7C7D6]">01</p>
                <h3 className="font-display text-xl font-semibold text-white">
                  Get your studio code
                </h3>
                <p className="text-xs sm:text-sm text-[#D6C9CD] leading-relaxed">
                  Grab your private partner code directly from the front desk, coach, or member
                  portal at Club Sweat, GFiT Cherry Hill, Laughing Buddha, or The Firm.
                </p>
              </div>

              <div className="rounded-3xl bg-white/[0.06] border border-white/12 p-6 space-y-3">
                <p className="font-display text-3xl italic text-[#F7C7D6]">02</p>
                <h3 className="font-display text-xl font-semibold text-white">
                  Attach &amp; verify
                </h3>
                <p className="text-xs sm:text-sm text-[#D6C9CD] leading-relaxed">
                  Sign in, head to <strong className="text-white">Account → Memberships</strong>,
                  pick your gym, and submit your code. Our admins confirm active membership on
                  our end before approving.
                </p>
              </div>

              <div className="rounded-3xl bg-white/[0.06] border border-white/12 p-6 space-y-3">
                <p className="font-display text-3xl italic text-[#F7C7D6]">03</p>
                <h3 className="font-display text-xl font-semibold text-white">
                  Save online &amp; at pop-ups
                </h3>
                <p className="text-xs sm:text-sm text-[#D6C9CD] leading-relaxed">
                  Once approved, apply your perk in one tap at online checkout or flash your
                  Verified Member Pass at our gym pop-up tables.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Gym Pop-Ups (only if published gym pop-ups exist) + Partner Inquiry CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-10">
        {upcomingGymPopUps.length > 0 && (
          <div className="rounded-3xl bg-white border border-[#E8D5DA] p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C91852]">
                  Catch Us In Studio
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B1718] mt-1">
                  Upcoming Gym Pop-Ups
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('events')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C91852] hover:text-[#A51141] whitespace-nowrap"
              >
                <span>View full pop-up schedule</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {upcomingGymPopUps.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-4 space-y-2"
                >
                  <p className="text-xs font-semibold text-[#C91852] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {ev.date}
                      {ev.startTime
                        ? ` · ${ev.startTime}${ev.endTime ? `–${ev.endTime}` : ''}`
                        : ''}
                    </span>
                  </p>
                  <h3 className="font-display text-lg font-semibold text-[#1B1718]">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-[#625A5C] flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8F8588]" />
                    <span>
                      {ev.locationName}
                      {ev.locationAddress ? ` · ${ev.locationAddress}` : ''}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-[2rem] bg-[#FDF3F5] border border-[#EBC8D3] p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C91852]">
              South Jersey &amp; Philadelphia Community
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B1718]">
              Host a Simply Kate&apos;s pop-up or member fuel drop at your studio.
            </h2>
            <p className="text-sm text-[#5C5255] leading-relaxed">
              We love bringing protein waffles, fruit cups, and weekly meal prep directly to local
              gyms, wellness retreats, and member appreciation mornings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('catering')}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-full bg-[#1B1718] text-white text-sm font-semibold hover:bg-[#332B2E] transition-colors whitespace-nowrap"
            >
              <span>Inquire About a Pop-Up</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

interface StudioShowcaseCardProps {
  gym: GymAffiliateProfile;
  imageRight: boolean;
  membership?: {
    status: 'pending' | 'approved' | 'denied';
    discountType?: 'percent' | 'fixed' | null;
    discountValue?: number | null;
  };
  onAttachCode: () => void;
  onOrderMenu: () => void;
  onOpenAccount: () => void;
}

const StudioShowcaseCard: React.FC<StudioShowcaseCardProps> = ({
  gym,
  imageRight,
  membership,
  onAttachCode,
  onOrderMenu,
  onOpenAccount,
}) => {
  const imageSrc = GYM_AFFILIATE_IMAGES[gym.id];
  const discountLabel =
    membership?.status === 'approved'
      ? formatGymDiscountLabel(membership.discountType, membership.discountValue)
      : null;

  return (
    <article
      id={`partner-${gym.id}`}
      className="scroll-mt-24 rounded-[2rem] bg-white border border-[#E8D5DA] overflow-hidden shadow-[0_18px_50px_-28px_rgba(27,23,24,0.22)]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Visual Column */}
        <div
          className={`lg:col-span-5 relative min-h-[260px] sm:min-h-[320px] bg-[#1B1718] ${
            imageRight ? 'lg:order-2' : 'lg:order-1'
          }`}
        >
          <SmartImage
            src={imageSrc}
            alt={`${gym.name} — ${gym.cityRegion}`}
            className="w-full h-full object-cover aspect-[4/3] lg:aspect-auto"
            fallbackLabel={gym.name}
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1B1718]/85 via-[#1B1718]/30 to-transparent p-5 text-[#FAF5F3]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#F7C7D6]">
              {gym.cityRegion}
            </p>
            <p className="text-xs text-[#E7DDE0] mt-1">
              {gym.vibeTags.join(' · ')}
            </p>
          </div>
        </div>

        {/* Content Column */}
        <div
          className={`lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 ${
            imageRight ? 'lg:order-1' : 'lg:order-2'
          }`}
        >
          <div className="space-y-5">
            {/* Eyebrow & Name */}
            <div className="space-y-2">
              <p className={`text-xs font-semibold uppercase tracking-[0.16em] ${gym.accentText}`}>
                {gym.eyebrow}
              </p>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1718]">
                  {gym.name}
                </h3>
                {gym.established && (
                  <span className="text-xs font-semibold text-[#7A6F73]">
                    {gym.established}
                  </span>
                )}
              </div>
              <p className="font-display italic text-lg sm:text-xl text-[#5C5255]">
                {gym.headline}
              </p>
            </div>

            {/* Bio */}
            <p className="text-sm sm:text-[15px] text-[#4A4244] leading-relaxed">
              {gym.bio}
            </p>

            {/* Locations + What They Offer side by side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#F0E6E9]">
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A6F73] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#C91852]" />
                  <span>
                    {gym.locations.length > 1
                      ? `${gym.locations.length} NJ Locations`
                      : 'Studio Location'}
                  </span>
                </p>
                <ul className="space-y-2 text-xs text-[#4A4244]">
                  {gym.locations.map((loc) => (
                    <li key={loc.name} className="leading-snug">
                      <span className="font-semibold text-[#1B1718]">{loc.name}</span>
                      <span className="block text-[#625A5C]">{loc.address}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A6F73] flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-[#C91852]" />
                  <span>Inside the Studio</span>
                </p>
                <ul className="space-y-1.5 text-xs text-[#4A4244]">
                  {gym.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2 leading-snug">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#C91852] shrink-0"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Post-Workout Simply Kate's Pairing Line */}
            <div className={`rounded-2xl ${gym.accentBg} border ${gym.accentBorder} px-4 py-3`}>
              <p className="text-xs text-[#3B3336] leading-relaxed">
                <span className={`font-semibold ${gym.accentText} inline-flex items-center gap-1 mr-1.5`}>
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  Kate&apos;s Post-Workout Pairing:
                </span>
                {gym.recommendedPairings.join(' · ')}
              </p>
            </div>

            {/* Direct Linked Studio Accounts */}
            <div className="flex flex-wrap items-center gap-2.5">
              {gym.links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full bg-[#FCF8F7] border border-[#E4D5DA] text-xs font-semibold text-[#1B1718] hover:border-[#C91852] hover:text-[#C91852] transition-colors whitespace-nowrap"
                >
                  <LinkPlatformIcon platform={link.platform} />
                  <span>{link.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#8F8588]" />
                </a>
              ))}
            </div>
          </div>

          {/* Contextual Member Perk Footer */}
          <div className="pt-5 border-t border-[#E8DFE0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {membership?.status === 'approved' ? (
              <>
                <div className="flex items-center gap-2.5 text-xs">
                  <BadgeCheck className="w-5 h-5 text-[#4E632B] shrink-0" />
                  <div>
                    <p className="font-semibold text-[#2F4017]">
                      Verified {gym.shortName} Member · {discountLabel}
                    </p>
                    <p className="text-[#5C5255]">
                      Ready to apply online &amp; at pop-up preorders.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOrderMenu}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#4E632B] text-white text-xs font-semibold hover:bg-[#3D4F21] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Order with Member Perk</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : membership?.status === 'pending' ? (
              <>
                <div className="flex items-center gap-2.5 text-xs">
                  <Clock className="w-5 h-5 text-[#C91852] shrink-0" />
                  <div>
                    <p className="font-semibold text-[#1B1718]">
                      Membership Pending Admin Confirmation
                    </p>
                    <p className="text-[#5C5255]">
                      We&apos;ll unlock your private perk as soon as we confirm with {gym.shortName}.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 rounded-full border border-[#1B1718] text-[#1B1718] text-xs font-semibold hover:bg-[#1B1718] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>View in My Account</span>
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2.5 text-xs text-[#5C5255]">
                  <Lock className="w-4 h-4 text-[#C91852] shrink-0" />
                  <span>
                    <strong className="font-semibold text-[#1B1718]">
                      Private member perk:
                    </strong>{' '}
                    Got your code from {gym.shortName}? Attach it under Account → Memberships.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onAttachCode}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors whitespace-nowrap shrink-0"
                >
                  <Dumbbell className="w-3.5 h-3.5 shrink-0" />
                  <span>Attach {gym.shortName} Code</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
