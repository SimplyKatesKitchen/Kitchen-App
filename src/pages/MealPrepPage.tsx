import {track} from '../lib/traffic'
import React, { useMemo, useState } from 'react';
import { ArrowRight, CalendarCheck, CheckCircle2, X } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { AUTHENTIC_MEDIA } from '../lib/constants';
import { formatPrice } from '../lib/validation';
import { SmartImage } from '../components/SmartImage';
import type { MealPrepPlan, RoutePath } from '../types';

interface MealPrepPageProps {
  navigate: (route: RoutePath) => void;
}

const CADENCE_LABELS: Record<MealPrepPlan['cadence'], string> = {
  weekly: 'Weekly',
  biweekly: 'Every 2 Weeks',
};

export const MealPrepPage: React.FC<MealPrepPageProps> = ({ navigate }) => {
  const { siteConfig, mealPrepPlans, loadingPublic, requestMealPrepSubscription } =
    useAppData();
  const { user, profile } = useAuth();

  const publishedPlans = useMemo(
    () =>
      mealPrepPlans
        .filter((p) => p.status === 'published')
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [mealPrepPlans]
  );

  const [selectedPlan, setSelectedPlan] = useState<MealPrepPlan | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [startDate, setStartDate] = useState('');
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedPlanName, setConfirmedPlanName] = useState<string | null>(null);

  const openPlanRequest = (plan: MealPrepPlan) => {
    setSelectedPlan(plan);
    setCustomerName(profile?.displayName || user?.displayName || '');
    setEmail(user?.email || '');
    setPhone(profile?.phone || '');
    setStartDate('');
    setDietaryNotes(profile?.dietaryNotes || '');
    setError(null);
    setConfirmedPlanName(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    setError(null);
    if (!user) {
      setError('Please sign in first to submit a meal prep plan request.');
      return;
    }
    if (!customerName.trim() || !email.trim() || phone.trim().length < 7) {
      setError('Please enter your name, email, and a valid phone number.');
      return;
    }
    setSubmitting(true);
    try {
      await requestMealPrepSubscription({
        planId: selectedPlan.id,
        planName: selectedPlan.name,
        cadence: selectedPlan.cadence,
        mealsPerWeek: selectedPlan.mealsPerWeek,
        customerName: customerName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        startDate: startDate || undefined,
        dietaryNotes: dietaryNotes.trim() || undefined,
      });
      track('plan'); setConfirmedPlanName(selectedPlan.name);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your request right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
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

              <div className="pt-4 border-t border-[#D9E0CD] space-y-4 text-sm text-[#5C5255]">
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
                    03. Flexible recurring plans
                  </h2>
                  <p className="mt-1 leading-relaxed">
                    Request a plan below. Kate confirms
                    pickup details. Pay at checkout with Square or Venmo. You can
                    pause or cancel anytime from your account.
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
                  {user ? 'My Plans & Account' : 'Create Account'}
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
                  poster={AUTHENTIC_MEDIA.mealPrepVideoPoster}
                  className="w-full h-full object-cover"
                  aria-label="Simply Kate's teriyaki chicken and roasted broccoli meal prep bowls showcase"
                />
              </div>
              <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-square">
                <SmartImage
                  src={AUTHENTIC_MEDIA.chickenShrimpBowls}
                  alt="Overhead lineup of seasoned chicken broccoli bowls and sesame shrimp green bean meal prep bowls"
                  className="w-full h-full object-cover"
                  fallbackLabel="Chicken & Shrimp Prep Bowls"
                />
              </div>
              <div className="rounded-2xl overflow-hidden border border-white/80 bg-[#FDF3F5] photo-frame aspect-square">
                <SmartImage
                  src={AUTHENTIC_MEDIA.buffaloChickenTrays}
                  alt="Rows of freshly portioned kraft trays of creamy shredded chicken topped with cheese"
                  className="w-full h-full object-cover"
                  fallbackLabel="Kitchen Batch Prep"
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

      {/* Meal Prep Plans Section */}
      <section className="bg-paper-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
          <div className="max-w-2xl mb-10">
            <p className="rule-hairline text-xs font-semibold text-[#C91852] mb-2">
              Recurring Plans
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1718]">
              Available meal prep plans
            </h2>
            <p className="mt-2 text-sm text-[#5C5255] leading-relaxed">
              Choose a plan published directly by our kitchen. Submit a request
              to request a plan. Payment is due at checkout.
            </p>
          </div>

          {loadingPublic ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 rounded-3xl bg-[#FDF3F5] border border-[#E8DFE0] animate-pulse"
                />
              ))}
            </div>
          ) : publishedPlans.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {publishedPlans.map((plan) => (
                <article
                  key={plan.id}
                  className="bg-white border border-[#E8DFE0] rounded-3xl p-7 flex flex-col justify-between card-lift"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#4E632B] mb-2">
                      <span>{CADENCE_LABELS[plan.cadence]}</span>
                      <span className="tabular-nums text-[#625A5C]">
                        {plan.mealsPerWeek} meals / cycle
                      </span>
                    </div>
                    <h3 className="font-display text-3xl font-semibold text-[#1B1718]">
                      {plan.name}
                    </h3>
                    <p className="mt-2 text-lg font-semibold text-[#C91852] tabular-nums">
                      {formatPrice(plan.priceCents, plan.priceLabel)}
                    </p>
                    <p className="mt-3 text-sm text-[#5C5255] leading-relaxed">
                      {plan.description}
                    </p>
                    {plan.highlights && (
                      <ul className="mt-4 pt-4 border-t border-[#E8DFE0] space-y-1.5 text-xs text-[#5C5255]">
                        {plan.highlights
                          .split('\n')
                          .map((line) => line.trim())
                          .filter(Boolean)
                          .map((line) => (
                            <li key={line} className="flex items-start gap-2">
                              <CalendarCheck className="w-3.5 h-3.5 text-[#4E632B] shrink-0 mt-0.5" />
                              <span>{line}</span>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openPlanRequest(plan)}
                    className="mt-6 w-full min-h-[44px] rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors"
                  >
                    Request This Plan
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl bg-white border border-[#E8DFE0] p-8 sm:p-10 text-center">
              <h3 className="font-display text-3xl font-semibold text-[#1B1718] mb-2">
                New meal prep plans posting soon
              </h3>
              <p className="text-sm text-[#5C5255] max-w-md mx-auto leading-relaxed">
                When Kate publishes recurring prep plans in the Admin Dashboard,
                they will appear right here to request. In the meantime, browse
                this week&apos;s menu or reach out via catering.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Subscription Request Modal */}
      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="plan-request-title"
        >
          <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-[#E8DFE0] max-h-[90vh] overflow-y-auto p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <p className="text-xs font-semibold text-[#4E632B] mb-1">
                  Meal Prep Request · {CADENCE_LABELS[selectedPlan.cadence]}
                </p>
                <h2
                  id="plan-request-title"
                  className="font-display text-3xl font-semibold text-[#1B1718]"
                >
                  {selectedPlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-[#FDF3F5] text-[#1B1718] hover:bg-[#F9E5EB]"
                aria-label="Close plan request form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {confirmedPlanName ? (
              <div className="py-6 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-[#4E632B] mx-auto" />
                <h3 className="font-display text-3xl font-semibold text-[#1B1718]">
                  Request received!
                </h3>
                <p className="text-sm text-[#5C5255] max-w-sm mx-auto leading-relaxed">
                  Your request for <strong>{confirmedPlanName}</strong> is saved
                  in your account. Kate will confirm the pickup timing and total before checkout.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlan(null);
                      navigate('account');
                    }}
                    className="min-h-[44px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141]"
                  >
                    View My Account
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(null)}
                    className="min-h-[44px] px-6 rounded-full border border-[#E8DFE0] text-xs font-semibold"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : !user ? (
              <div className="py-4 space-y-4 text-center">
                <p className="text-sm text-[#5C5255] leading-relaxed">
                  Sign in or create a free Simply Kate&apos;s account so you can
                  track, pause, or cancel your meal prep plan anytime.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlan(null);
                    navigate('account');
                  }}
                  className="min-h-[46px] px-7 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141]"
                >
                  Sign In / Create Account
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141]"
                  >
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="prep-name"
                      className="block text-xs font-semibold text-[#1B1718] mb-1.5"
                    >
                      Your Name
                    </label>
                    <input
                      id="prep-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prep-phone"
                      className="block text-xs font-semibold text-[#1B1718] mb-1.5"
                    >
                      Phone Number
                    </label>
                    <input
                      id="prep-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                      placeholder="(555) 123-4567"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="prep-email"
                      className="block text-xs font-semibold text-[#1B1718] mb-1.5"
                    >
                      Email
                    </label>
                    <input
                      id="prep-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prep-start-date"
                      className="block text-xs font-semibold text-[#1B1718] mb-1.5"
                    >
                      Preferred Start Date
                    </label>
                    <input
                      id="prep-start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="prep-notes"
                    className="block text-xs font-semibold text-[#1B1718] mb-1.5"
                  >
                    Dietary Notes or Preferences (Optional)
                  </label>
                  <textarea
                    id="prep-notes"
                    rows={3}
                    maxLength={500}
                    value={dietaryNotes}
                    onChange={(e) => setDietaryNotes(e.target.value)}
                    className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3.5 text-sm"
                    placeholder="Allergies, protein preferences, or pickup notes…"
                  />
                </div>

                <p className="text-xs text-[#625A5C] bg-[#FDF3F5] border border-[#EBC8D3] rounded-2xl px-4 py-3">
                  This is a plan inquiry. Payment is due at checkout by Square or Venmo.
                </p>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Submitting Request…' : 'Submit Plan Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
