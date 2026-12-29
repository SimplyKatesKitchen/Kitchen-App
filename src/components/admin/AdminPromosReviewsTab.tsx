import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Sparkles,
  Star,
  Tag,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatCurrencyCents, formatEventDate } from '../../lib/validation';
import type { PromoDiscountType, ReviewStatus } from '../../types';

export const AdminPromosReviewsTab: React.FC = () => {
  const {
    promoCodes,
    orders,
    reviews,
    createPromoCode,
    updatePromoCode,
    deletePromoCode,
    moderateReview,
    deleteReview,
  } = useAppData();

  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<PromoDiscountType>('percent');
  const [discountAmount, setDiscountAmount] = useState('10');
  const [minSubtotalDollars, setMinSubtotalDollars] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [reviewFilter, setReviewFilter] = useState<'all' | ReviewStatus>('all');
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});

  const promoUsageMap = useMemo(() => {
    const map = new Map<string, { count: number; savedCents: number }>();
    orders.forEach((o) => {
      if (!o.promoCode || o.status === 'cancelled') return;
      const key = o.promoCode.toUpperCase();
      const prev = map.get(key) || { count: 0, savedCents: 0 };
      prev.count += 1;
      prev.savedCents += o.discountCents ?? 0;
      map.set(key, prev);
    });
    return map;
  }, [orders]);

  const filteredReviews = useMemo(
    () =>
      reviews.filter((r) =>
        reviewFilter === 'all' ? true : r.status === reviewFilter
      ),
    [reviews, reviewFilter]
  );

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (normalized.length < 2 || normalized.length > 32) {
      setError('Promo code must be 2–32 letters, numbers, dashes, or underscores.');
      return;
    }
    if (promoCodes.some((p) => p.code.toUpperCase() === normalized)) {
      setError(`Promo code "${normalized}" already exists.`);
      return;
    }

    const numericVal = Number(discountAmount);
    if (!Number.isFinite(numericVal) || numericVal <= 0) {
      setError('Enter a valid positive discount amount.');
      return;
    }
    if (discountType === 'percent' && (numericVal < 1 || numericVal > 100)) {
      setError('Percentage discounts must be between 1% and 100%.');
      return;
    }
    if (discountType === 'fixed' && (numericVal < 1 || numericVal > 5000)) {
      setError('Fixed dollar discounts must be between $1 and $5,000.');
      return;
    }

    const parsedMin = minSubtotalDollars.trim()
      ? Math.round(Number(minSubtotalDollars) * 100)
      : null;
    if (parsedMin !== null && (!Number.isFinite(parsedMin) || parsedMin < 0)) {
      setError('Minimum subtotal must be a valid dollar amount.');
      return;
    }

    setBusy(true);
    try {
      await createPromoCode({
        code: normalized,
        description: description.trim(),
        discountType,
        discountValue:
          discountType === 'percent'
            ? Math.round(numericVal)
            : Math.round(numericVal * 100),
        minSubtotalCents: parsedMin,
        expiresAt: expiresAt.trim(),
        active: true,
      });
      setCode('');
      setDescription('');
      setDiscountAmount('10');
      setMinSubtotalDollars('');
      setExpiresAt('');
      setMessage(`Created active promo code ${normalized}.`);
    } catch {
      setError('Could not save promo code right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Promo Codes &amp; Customer Reviews
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Create checkout discount codes and moderate verified customer reviews
          before they appear on the home page.
        </p>
      </div>

      {message && (
        <div className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-xs text-[#3C4D20] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141]"
        >
          {error}
        </div>
      )}

      {/* Promo Codes Section */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Tag className="w-5 h-5 text-[#C91852]" />
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
              Checkout Promo Codes
            </h3>
          </div>
          <p className="text-xs text-[#625A5C]">
            Use this section for general sitewide promo codes. Private, account-attached
            gym partner codes and member approvals are managed in the{' '}
            <strong className="font-semibold text-[#1F1D1E]">Gym Partners</strong> tab.
          </p>
        </div>

        <form onSubmit={handleCreatePromo} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                Code *
              </label>
              <input
                type="text"
                maxLength={32}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g., WELCOME10"
                className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm font-mono uppercase"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                Discount Type
              </label>
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as PromoDiscountType)
                }
                className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-semibold"
              >
                <option value="percent">% Off</option>
                <option value="fixed">$ Off</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                {discountType === 'percent' ? 'Percent (1–100)' : 'Amount ($)'}
              </label>
              <input
                type="number"
                min={1}
                step={discountType === 'percent' ? '1' : '0.01'}
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm tabular-nums"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                Min Order ($)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={minSubtotalDollars}
                onChange={(e) => setMinSubtotalDollars(e.target.value)}
                placeholder="Optional"
                className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm tabular-nums"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                Expires On (Optional)
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                Internal Note / Description (Optional)
              </label>
              <input
                type="text"
                maxLength={200}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., First-time gym pop-up thank you discount"
                className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] inline-flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Promo</span>
            </button>
          </div>
        </form>

        {promoCodes.length === 0 ? (
          <p className="text-xs text-[#625A5C] pt-3 border-t border-[#E8DFE0]">
            No promo codes created yet. Once you create an active code, a promo
            box automatically appears in customer checkout.
          </p>
        ) : (
          <div className="pt-4 border-t border-[#E8DFE0] grid grid-cols-1 md:grid-cols-2 gap-3">
            {promoCodes.map((promo) => {
              const usage = promoUsageMap.get(promo.code.toUpperCase()) || {
                count: 0,
                savedCents: 0,
              };
              const valueLabel =
                promo.discountType === 'percent'
                  ? `${promo.discountValue}% off`
                  : `${formatCurrencyCents(promo.discountValue)} off`;
              return (
                <article
                  key={promo.id}
                  className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#1F1D1E]">
                          {promo.code}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#FDF3F5] text-[#C91852] text-[11px] font-semibold">
                          {valueLabel}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            promo.active
                              ? 'bg-[#EEF2E6] text-[#3C4D20]'
                              : 'bg-[#E8DFE0] text-[#5C5255]'
                          }`}
                        >
                          {promo.active ? 'Active' : 'Paused'}
                        </span>
                      </div>
                      {promo.description && (
                        <p className="text-xs text-[#5C5255] mt-1">
                          {promo.description}
                        </p>
                      )}
                      <p className="text-[11px] text-[#8F8588] mt-1 tabular-nums">
                        Used {usage.count}× ({formatCurrencyCents(usage.savedCents)} saved)
                        {promo.minSubtotalCents
                          ? ` · Min ${formatCurrencyCents(promo.minSubtotalCents)}`
                          : ''}
                        {promo.expiresAt
                          ? ` · Ends ${formatEventDate(promo.expiresAt)}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          updatePromoCode(promo.id, { active: !promo.active })
                        }
                        className="min-h-[32px] px-3 rounded-full border border-[#E8DFE0] bg-white text-[11px] font-semibold text-[#1F1D1E] hover:bg-[#FDF3F5]"
                      >
                        {promo.active ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deletePromoCode(promo.id);
                          setMessage(`Deleted promo code ${promo.code}.`);
                        }}
                        aria-label={`Delete promo ${promo.code}`}
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-full border border-[#EBC8D3] bg-white text-[#C91852] hover:bg-[#FDF3F5]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Customer Reviews Moderation */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Star className="w-5 h-5 text-[#C91852]" />
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
              Customer Reviews ({reviews.length})
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setReviewFilter(st)}
                className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold capitalize ${
                  reviewFilter === st
                    ? 'bg-[#1B1718] text-white'
                    : 'bg-[#FCF9F7] border border-[#E8DFE0] text-[#5C5255] hover:bg-[#FDF3F5]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredReviews.length === 0 ? (
          <p className="text-sm text-[#625A5C]">
            No customer reviews in this filter yet. Signed-in customers can
            submit reviews from their Account page.
          </p>
        ) : (
          <div className="space-y-4">
            {filteredReviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-0.5 text-[#C91852]">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="w-3.5 h-3.5 fill-[#C91852]"
                          />
                        ))}
                      </span>
                      <span className="text-sm font-semibold text-[#1F1D1E]">
                        {rev.customerName}
                      </span>
                      <span className="text-xs text-[#4E632B] font-medium">
                        · {rev.category}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                          rev.status === 'approved'
                            ? 'bg-[#EEF2E6] text-[#3C4D20]'
                            : rev.status === 'rejected'
                            ? 'bg-[#FDF3F5] text-[#A51141]'
                            : 'bg-white border border-[#E8DFE0] text-[#5C5255]'
                        }`}
                      >
                        {rev.status}
                      </span>
                      {rev.featured && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1B1718] text-white text-[10px] font-semibold">
                          <Sparkles className="w-2.5 h-2.5" />
                          Featured
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#4A4144] leading-relaxed">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {rev.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await moderateReview(rev.id, {
                            status: 'approved',
                            featured: rev.featured,
                            adminReply: replyDraft[rev.id] ?? rev.adminReply ?? '',
                          });
                          setMessage(`Approved review by ${rev.customerName}.`);
                        }}
                        className="min-h-[34px] px-3.5 rounded-full bg-[#4E632B] text-white text-[11px] font-semibold hover:bg-[#3C4D20]"
                      >
                        Approve
                      </button>
                    )}
                    {rev.status === 'approved' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await moderateReview(rev.id, {
                            status: 'approved',
                            featured: !rev.featured,
                            adminReply: replyDraft[rev.id] ?? rev.adminReply ?? '',
                          });
                          setMessage(
                            rev.featured
                              ? `Unfeatured review by ${rev.customerName}.`
                              : `Featured review by ${rev.customerName} on Home.`
                          );
                        }}
                        className="min-h-[34px] px-3.5 rounded-full border border-[#E8DFE0] bg-white text-[11px] font-semibold text-[#1F1D1E] hover:bg-[#FDF3F5]"
                      >
                        {rev.featured ? 'Unfeature' : 'Feature First'}
                      </button>
                    )}
                    {rev.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await moderateReview(rev.id, {
                            status: 'rejected',
                            featured: false,
                            adminReply: replyDraft[rev.id] ?? rev.adminReply ?? '',
                          });
                          setMessage(`Hidden review by ${rev.customerName}.`);
                        }}
                        className="min-h-[34px] px-3.5 rounded-full border border-[#E8DFE0] bg-white text-[11px] font-semibold text-[#5C5255] hover:bg-[#FDF3F5]"
                      >
                        Hide
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteReview(rev.id);
                        setMessage(`Deleted review by ${rev.customerName}.`);
                      }}
                      aria-label={`Delete review by ${rev.customerName}`}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full border border-[#EBC8D3] bg-white text-[#C91852] hover:bg-[#FDF3F5]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E8DFE0] flex gap-2">
                  <input
                    type="text"
                    maxLength={500}
                    value={replyDraft[rev.id] ?? rev.adminReply ?? ''}
                    onChange={(e) =>
                      setReplyDraft((prev) => ({
                        ...prev,
                        [rev.id]: e.target.value,
                      }))
                    }
                    placeholder="Add an optional public thank-you reply from Kate…"
                    className="flex-1 min-h-[36px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await moderateReview(rev.id, {
                        status: rev.status,
                        featured: rev.featured,
                        adminReply: replyDraft[rev.id] ?? rev.adminReply ?? '',
                      });
                      setMessage(`Saved reply to ${rev.customerName}.`);
                    }}
                    className="min-h-[36px] px-4 rounded-xl bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#3A3537]"
                  >
                    Save Reply
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
