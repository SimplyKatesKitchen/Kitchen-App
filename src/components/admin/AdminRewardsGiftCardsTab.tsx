import React, { useState } from 'react';
import { Award, CheckCircle2, Gift, Sparkles, Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  formatCurrencyCents,
  generateGiftCardCode,
  getRewardsTier,
} from '../../lib/validation';
import type { GiftCard, GiftCardPaymentStatus, GiftCardStatus } from '../../types';

const GC_STATUSES: GiftCardStatus[] = ['requested', 'active', 'redeemed', 'cancelled'];
const GC_PAYMENT: Array<{ value: GiftCardPaymentStatus; label: string }> = [
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'paid_stripe', label: 'Paid (Stripe)' },
  { value: 'paid_venmo', label: 'Paid (Venmo)' },
  { value: 'paid_cash', label: 'Paid (Cash)' },
  { value: 'paid_other', label: 'Paid (Other)' },
];

export const AdminRewardsGiftCardsTab: React.FC = () => {
  const {
    customers,
    rewardsAccounts,
    giftCards,
    adjustRewardsPoints,
    updateGiftCardAdmin,
    deleteGiftCard,
  } = useAppData();

  const [selectedUserId, setSelectedUserId] = useState('');
  const [deltaPoints, setDeltaPoints] = useState('25');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [codeDraft, setCodeDraft] = useState<Record<string, string>>({});
  const [balanceDraft, setBalanceDraft] = useState<Record<string, string>>({});

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const customer = customers.find((c) => c.uid === selectedUserId);
    if (!customer) {
      setError('Select a registered customer first.');
      return;
    }
    const pts = Math.round(Number(deltaPoints));
    if (!Number.isFinite(pts) || pts === 0) {
      setError('Enter a positive or negative non-zero points amount.');
      return;
    }
    setBusy(true);
    try {
      await adjustRewardsPoints({
        userId: customer.uid,
        customerName: customer.displayName || customer.email,
        email: customer.email,
        deltaPoints: pts,
        note: note.trim() || (pts > 0 ? 'Admin reward bonus' : 'Reward redemption'),
      });
      setMessage(
        `Adjusted ${customer.displayName || customer.email} by ${pts > 0 ? `+${pts}` : pts} pts.`
      );
      setNote('');
    } catch {
      setError('Unable to adjust points right now.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateGiftCard = async (
    gc: GiftCard,
    nextStatus: GiftCardStatus,
    nextPayment: GiftCardPaymentStatus,
    explicitCode?: string
  ) => {
    setError(null);
    setMessage(null);
    const rawBal = balanceDraft[gc.id];
    const nextBalanceCents =
      rawBal !== undefined && rawBal.trim() !== ''
        ? Math.max(0, Math.round(Number(rawBal) * 100))
        : gc.balanceCents;
    try {
      await updateGiftCardAdmin(gc.id, {
        status: nextStatus,
        paymentStatus: nextPayment,
        balanceCents: nextBalanceCents,
        code: (explicitCode ?? codeDraft[gc.id] ?? gc.code ?? '').trim() || undefined,
        adminNotes: gc.adminNotes ?? undefined,
      });
      setMessage(`Updated gift card for ${gc.recipientName}.`);
    } catch {
      setError('Unable to update gift card right now.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Rewards &amp; Digital Gift Cards
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Manage customer loyalty balances and issue/redeem digital gift card
          codes.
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

      {/* Rewards Adjustment Form */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#C91852]" />
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Adjust Customer Rewards Points
          </h3>
        </div>

        <form onSubmit={handleAdjustPoints} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Customer
            </label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            >
              <option value="">Select customer…</option>
              {customers.map((c) => (
                <option key={c.uid} value={c.uid}>
                  {c.displayName || c.email} ({c.email})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Points (+/-)
            </label>
            <input
              type="number"
              value={deltaPoints}
              onChange={(e) => setDeltaPoints(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm tabular-nums"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Note
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Pop-up loyalty bonus"
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[42px] rounded-xl bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] disabled:opacity-50"
            >
              Apply
            </button>
          </div>
        </form>

        {rewardsAccounts.length > 0 && (
          <div className="pt-4 border-t border-[#E8DFE0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rewardsAccounts.map((acc) => (
              <div
                key={acc.userId}
                className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-4 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1F1D1E] truncate">
                    {acc.customerName}
                  </p>
                  <p className="text-[11px] text-[#625A5C] truncate">{acc.email}</p>
                  <p className="text-[11px] text-[#4E632B] font-medium mt-0.5">
                    {getRewardsTier(acc.lifetimePoints)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-display text-2xl font-semibold text-[#C91852] tabular-nums">
                    {acc.pointsBalance}
                  </p>
                  <p className="text-[10px] text-[#8F8588]">pts</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Gift Cards Management */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Gift className="w-5 h-5 text-[#C91852]" />
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Gift Card Requests ({giftCards.length})
          </h3>
        </div>

        {giftCards.length === 0 ? (
          <div className="bg-white border border-[#E8DFE0] rounded-3xl p-8 text-center text-sm text-[#625A5C]">
            No digital gift card requests submitted yet.
          </div>
        ) : (
          <div className="space-y-3">
            {giftCards.map((gc) => (
              <article
                key={gc.id}
                className="bg-white border border-[#E8DFE0] rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-2xl font-semibold text-[#1F1D1E] tabular-nums">
                      {formatCurrencyCents(gc.amountCents)}
                      <span className="ml-2 font-sans text-xs font-normal text-[#625A5C]">
                        For {gc.recipientName} ({gc.recipientEmail})
                      </span>
                    </p>
                    <p className="text-xs text-[#625A5C]">
                      From: {gc.senderName} ({gc.senderEmail})
                    </p>
                    {gc.message && (
                      <p className="text-xs text-[#5C5255] italic mt-1">
                        &ldquo;{gc.message}&rdquo;
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={gc.status}
                      onChange={(e) =>
                        handleUpdateGiftCard(
                          gc,
                          e.target.value as GiftCardStatus,
                          gc.paymentStatus
                        )
                      }
                      className="min-h-[36px] rounded-full border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-semibold capitalize"
                    >
                      {GC_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <select
                      value={gc.paymentStatus}
                      onChange={(e) =>
                        handleUpdateGiftCard(
                          gc,
                          gc.status,
                          e.target.value as GiftCardPaymentStatus
                        )
                      }
                      className="min-h-[36px] rounded-full border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-semibold capitalize"
                    >
                      {GC_PAYMENT.map((pt) => (
                        <option key={pt.value} value={pt.value}>
                          {pt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteGiftCard(gc.id);
                        setMessage(`Deleted gift card for ${gc.recipientName}.`);
                      }}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border border-[#EBC8D3] text-[#C91852] hover:bg-[#FDF3F5]"
                      aria-label={`Delete gift card for ${gc.recipientName}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-3 border-t border-[#E8DFE0] items-end">
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold text-[#625A5C] mb-1">
                      Issued Code
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={codeDraft[gc.id] ?? gc.code ?? ''}
                        onChange={(e) =>
                          setCodeDraft((prev) => ({
                            ...prev,
                            [gc.id]: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="SK-XXXX-XXXX"
                        className="flex-1 min-h-[36px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const generated = generateGiftCardCode();
                          setCodeDraft((prev) => ({ ...prev, [gc.id]: generated }));
                          handleUpdateGiftCard(gc, 'active', 'paid_venmo', generated);
                        }}
                        className="min-h-[36px] px-3 rounded-xl bg-[#FDF3F5] border border-[#EBC8D3] text-[#C91852] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap hover:bg-[#F9E5EB]"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Generate &amp; Activate</span>
                      </button>
                    </div>
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-[#625A5C] mb-1">
                      Remaining Balance ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={
                        balanceDraft[gc.id] ?? (gc.balanceCents / 100).toFixed(2)
                      }
                      onChange={(e) =>
                        setBalanceDraft((prev) => ({
                          ...prev,
                          [gc.id]: e.target.value,
                        }))
                      }
                      className="w-full min-h-[36px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateGiftCard(gc, gc.status, gc.paymentStatus)
                      }
                      className="w-full min-h-[36px] rounded-xl bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#3A3537]"
                    >
                      Save Balance
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
