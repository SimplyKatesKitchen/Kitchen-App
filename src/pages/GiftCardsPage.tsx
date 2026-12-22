import React, { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, ExternalLink, Gift, Heart } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { AUTHENTIC_MEDIA } from '../lib/constants';
import { formatCurrencyCents, validateGiftCardInput } from '../lib/validation';
import { SmartImage } from '../components/SmartImage';
import type { RoutePath } from '../types';

interface GiftCardsPageProps {
  navigate: (route: RoutePath) => void;
}

const PRESET_AMOUNTS_CENTS = [2500, 5000, 7500, 10000];

export const GiftCardsPage: React.FC<GiftCardsPageProps> = ({ navigate }) => {
  const { siteConfig, submitGiftCardRequest } = useAppData();
  const { user, profile } = useAuth();

  const [amountCents, setAmountCents] = useState<number>(5000);
  const [customDollars, setCustomDollars] = useState<string>('');
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedAmount, setSubmittedAmount] = useState<number | null>(null);

  useEffect(() => {
    if (profile || user) {
      setSenderName((prev) => prev || profile?.displayName || user?.displayName || '');
      setSenderEmail((prev) => prev || user?.email || '');
    }
  }, [profile, user]);

  const effectiveAmountCents = customDollars.trim()
    ? Math.round(Number(customDollars) * 100)
    : amountCents;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const validationErr = validateGiftCardInput({
      senderName,
      senderEmail,
      recipientName,
      recipientEmail,
      amountCents: effectiveAmountCents,
      message,
    });
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      await submitGiftCardRequest({
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim(),
        recipientName: recipientName.trim(),
        recipientEmail: recipientEmail.trim(),
        amountCents: effectiveAmountCents,
        message: message.trim() || undefined,
      });
      setSubmittedAmount(effectiveAmountCents);
      setRecipientName('');
      setRecipientEmail('');
      setMessage('');
      setCustomDollars('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your gift card request right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="bg-hero-blush border-b border-[#EED9DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-18">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="rule-hairline text-xs font-semibold text-[#C91852]">
                Digital Gift Cards
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1B1718] leading-[1.05]">
                Share fresh, thoughtful meals with someone you love
              </h1>
              <p className="text-base text-[#5C5255] leading-relaxed max-w-xl">
                Request a Simply Kate&apos;s digital gift card for birthdays,
                new parents, teachers, or busy weeks. No online payment is
                charged here — once you submit, Kate sends confirmation and
                issues your unique gift card code after Venmo or in-person
                payment.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-3xl bg-charcoal-editorial text-[#FAF5F3] p-7 sm:p-9 border border-white/10 shadow-xl max-w-md mx-auto">
                <div className="flex items-center justify-between mb-8">
                  <div className="inline-flex items-center rounded-xl bg-[#FCF8F6] px-3 py-1.5">
                    <SmartImage
                      src={AUTHENTIC_MEDIA.logoPinkBrush}
                      alt="Simply Kate's"
                      className="h-7 w-auto object-contain logo-multiply"
                      fallbackLabel="Simply Kate's"
                    />
                  </div>
                  <Gift className="w-6 h-6 text-[#F7C7D6]" />
                </div>
                <p className="font-display italic text-xl text-[#F7C7D6]">
                  Digital Gift Card
                </p>
                <p className="mt-2 font-display text-5xl font-semibold text-white tabular-nums">
                  {Number.isFinite(effectiveAmountCents) && effectiveAmountCents >= 500
                    ? formatCurrencyCents(effectiveAmountCents)
                    : '$50.00'}
                </p>
                <div className="mt-8 pt-5 border-t border-white/15 flex items-center justify-between text-xs text-[#D6C9CD]">
                  <span>
                    For: {recipientName.trim() || 'Someone Special'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#F7C7D6]">
                    <Heart className="w-3.5 h-3.5" />
                    Redeemable on Menu &amp; Prep
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-paper-ivory">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
          {submittedAmount !== null ? (
            <div className="bg-white border border-[#E8DFE0] rounded-3xl p-8 sm:p-10 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#4E632B] mx-auto" />
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1718]">
                Gift card request submitted!
              </h2>
              <p className="text-sm text-[#5C5255] max-w-md mx-auto leading-relaxed">
                We received your request for a{' '}
                <strong>{formatCurrencyCents(submittedAmount)}</strong> digital
                gift card. Kate will confirm payment details and issue the
                active code shortly.
              </p>
              {(siteConfig.stripePaymentLinkUrl || siteConfig.venmoUrl) && (
                <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                  {siteConfig.stripePaymentLinkUrl && (
                    <a
                      href={siteConfig.stripePaymentLinkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#342E30]"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Pay by Card (Stripe)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {siteConfig.venmoUrl && (
                    <a
                      href={siteConfig.venmoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#EEF2E6] border border-[#CBD6B6] text-xs font-semibold text-[#3C4D20] hover:bg-[#E2EAD5]"
                    >
                      <span>Open Venmo</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmittedAmount(null)}
                  className="min-h-[44px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141]"
                >
                  Request Another Card
                </button>
                {user && (
                  <button
                    type="button"
                    onClick={() => navigate('account')}
                    className="min-h-[44px] px-6 rounded-full border border-[#1B1718] text-[#1B1718] text-xs font-semibold hover:bg-[#1B1718] hover:text-white"
                  >
                    Track in My Account
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-9 space-y-6"
            >
              <div>
                <h2 className="font-display text-3xl font-semibold text-[#1B1718]">
                  Request a Digital Gift Card
                </h2>
                <p className="mt-1 text-sm text-[#5C5255]">
                  Choose an amount between $5 and $1,000.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141]"
                >
                  {error}
                </div>
              )}

              <div>
                <span className="block text-xs font-semibold text-[#1B1718] mb-2">
                  Select Amount
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                  {PRESET_AMOUNTS_CENTS.map((cents) => {
                    const selected = !customDollars.trim() && amountCents === cents;
                    return (
                      <button
                        key={cents}
                        type="button"
                        onClick={() => {
                          setAmountCents(cents);
                          setCustomDollars('');
                        }}
                        className={`min-h-[46px] rounded-2xl border text-sm font-semibold tabular-nums transition-colors ${
                          selected
                            ? 'bg-[#1B1718] text-white border-[#1B1718]'
                            : 'bg-[#FCF9F7] text-[#1B1718] border-[#E8DFE0] hover:border-[#C91852]'
                        }`}
                      >
                        {formatCurrencyCents(cents)}
                      </button>
                    );
                  })}
                </div>
                <div className="relative max-w-xs">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#625A5C]">
                    $
                  </span>
                  <input
                    type="number"
                    min={5}
                    max={1000}
                    step="1"
                    value={customDollars}
                    onChange={(e) => setCustomDollars(e.target.value)}
                    placeholder="Or enter custom amount"
                    aria-label="Custom gift card amount in dollars"
                    className="w-full min-h-[44px] pl-8 pr-4 rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="gc-recipient-name"
                    className="block text-xs font-semibold text-[#1B1718] mb-1.5"
                  >
                    Recipient Name
                  </label>
                  <input
                    id="gc-recipient-name"
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                    placeholder="Who is this for?"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gc-recipient-email"
                    className="block text-xs font-semibold text-[#1B1718] mb-1.5"
                  >
                    Recipient Email
                  </label>
                  <input
                    id="gc-recipient-email"
                    type="email"
                    required
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                    placeholder="recipient@example.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="gc-sender-name"
                    className="block text-xs font-semibold text-[#1B1718] mb-1.5"
                  >
                    Your Name
                  </label>
                  <input
                    id="gc-sender-name"
                    type="text"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                    placeholder="From"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gc-sender-email"
                    className="block text-xs font-semibold text-[#1B1718] mb-1.5"
                  >
                    Your Email
                  </label>
                  <input
                    id="gc-sender-email"
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="gc-message"
                  className="block text-xs font-semibold text-[#1B1718] mb-1.5"
                >
                  Personal Message (Optional)
                </label>
                <textarea
                  id="gc-message"
                  rows={3}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3.5 text-sm"
                  placeholder="Write a warm note for the recipient…"
                />
              </div>

              <p className="text-xs text-[#625A5C] bg-[#FDF3F5] border border-[#EBC8D3] rounded-2xl px-4 py-3 leading-relaxed">
                Zero online charges: submitting this request reserves the card
                for confirmation. Once payment is received via Venmo or in
                person, Kate activates your gift card and sends the redeemable
                code.
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Submitting Request…' : 'Submit Gift Card Request'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};
