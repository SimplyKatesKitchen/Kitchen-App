import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import {
  formatCurrencyCents,
  formatEventDate,
  validateOrderInput,
} from '../lib/validation';
import type { OrderType, RoutePath } from '../types';

interface CartDrawerProps {
  navigate: (route: RoutePath) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ navigate }) => {
  const {
    items,
    orderType,
    eventId,
    eventTitle,
    itemCount,
    subtotalCents,
    hasUnpricedItems,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
    setOrderType,
    setPreorderEvent,
  } = useCart();
  const { siteConfig, events, promoCodes, submitOrder } = useAppData();
  const { user, profile } = useAuth();

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [pickupWindow, setPickupWindow] = useState('');
  const [notes, setNotes] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    orderNumber: string;
    totalCents: number;
    hasUnpriced: boolean;
    promoCode?: string;
    discountCents?: number;
    pickupWindow?: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCustomerName((prev) => prev || profile?.displayName || user?.displayName || '');
      setEmail((prev) => prev || user?.email || '');
      setPhone((prev) => prev || profile?.phone || '');
    }
  }, [isOpen, profile, user]);

  if (!isOpen) return null;

  const preorderEvents = events.filter(
    (e) => e.status === 'published' && e.preorderEnabled
  );

  const pickupWindowOptions = (siteConfig.pickupWindows || '')
    .split(/[\n,]+/)
    .map((slot) => slot.trim())
    .filter(Boolean)
    .slice(0, 12);

  const todayIso = new Date().toISOString().slice(0, 10);
  const activePromo = appliedPromoCode
    ? promoCodes.find(
        (p) =>
          p.active &&
          p.code.toUpperCase() === appliedPromoCode.toUpperCase() &&
          (!p.expiresAt || p.expiresAt >= todayIso) &&
          (!p.minSubtotalCents || subtotalCents >= p.minSubtotalCents)
      ) ?? null
    : null;

  const discountCents = activePromo
    ? activePromo.discountType === 'percent'
      ? Math.min(
          subtotalCents,
          Math.round((subtotalCents * activePromo.discountValue) / 100)
        )
      : Math.min(subtotalCents, activePromo.discountValue)
    : 0;

  const netTotalCents = Math.max(0, subtotalCents - discountCents);

  const handleApplyPromo = () => {
    setPromoError(null);
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError('Enter a promo code first.');
      return;
    }
    const match = promoCodes.find(
      (p) => p.active && p.code.toUpperCase() === code
    );
    if (!match) {
      setPromoError('Promo code not found or currently inactive.');
      return;
    }
    if (match.expiresAt && match.expiresAt < todayIso) {
      setPromoError('This promo code has expired.');
      return;
    }
    if (match.minSubtotalCents && subtotalCents < match.minSubtotalCents) {
      setPromoError(
        `Minimum order of ${formatCurrencyCents(match.minSubtotalCents)} required for ${match.code}.`
      );
      return;
    }
    setAppliedPromoCode(match.code);
    setPromoInput('');
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validationError = validateOrderInput({
      customerName,
      email,
      phone,
      orderType,
      eventId,
      preferredDate,
      notes,
      itemCount: items.length,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const selectedEvent = preorderEvents.find((ev) => ev.id === eventId);
      const orderNumber = await submitOrder({
        orderType,
        eventId: orderType === 'popup_preorder' ? eventId : '',
        eventTitle:
          orderType === 'popup_preorder'
            ? selectedEvent?.title || eventTitle
            : '',
        customerName,
        email,
        phone,
        preferredDate,
        pickupWindow:
          orderType !== 'popup_preorder' ? pickupWindow : '',
        notes,
        items,
        subtotalCents: netTotalCents,
        promoCode: activePromo?.code,
        discountCents: discountCents > 0 ? discountCents : undefined,
        hasUnpricedItems,
      });
      setConfirmation({
        orderNumber,
        totalCents: netTotalCents,
        hasUnpriced: hasUnpricedItems,
        promoCode: activePromo?.code,
        discountCents: discountCents > 0 ? discountCents : undefined,
        pickupWindow:
          orderType !== 'popup_preorder' && pickupWindow
            ? pickupWindow
            : undefined,
      });
      clearCart();
      setAppliedPromoCode(null);
      setPromoInput('');
      setPromoError(null);
      setPickupWindow('');
      setNotes('');
    } catch {
      setError('Unable to submit your order right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Your order bag"
    >
      <button
        type="button"
        onClick={closeCart}
        className="flex-1 bg-black/45 backdrop-blur-[2px]"
        aria-label="Close bag"
      />
      <aside className="w-full max-w-md bg-[#FCF7F6] border-l border-[#E8D5DA] h-full flex flex-col">
        <div className="px-6 py-5 border-b border-[#E8D5DA] flex items-center justify-between bg-white/80">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C91852]" />
            <h2 className="font-display text-2xl font-semibold text-[#1B1718]">
              Your Bag {itemCount > 0 ? `(${itemCount})` : ''}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#5C5255] hover:bg-[#FDF3F5]"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {confirmation ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#4E632B] mx-auto stroke-[1.5]" />
              <h3 className="font-display text-3xl font-semibold text-[#1B1718]">
                Order request received
              </h3>
              <p className="text-sm text-[#5C5255] leading-relaxed">
                Order <strong className="text-[#1B1718]">{confirmation.orderNumber}</strong>{' '}
                has been saved for Kate&apos;s kitchen to confirm. No card was charged
                online — payment is handled at pickup or via Venmo once confirmed.
              </p>
              <p className="text-base font-semibold text-[#1B1718] tabular-nums">
                Estimated total:{' '}
                {confirmation.hasUnpriced && confirmation.totalCents === 0
                  ? 'TBD upon confirmation'
                  : `${formatCurrencyCents(confirmation.totalCents)}${
                      confirmation.hasUnpriced ? ' + TBD items' : ''
                    }`}
              </p>
              {confirmation.promoCode && confirmation.discountCents ? (
                <p className="text-xs font-semibold text-[#4E632B]">
                  Promo {confirmation.promoCode} applied (saved{' '}
                  {formatCurrencyCents(confirmation.discountCents)})
                </p>
              ) : null}
              {confirmation.pickupWindow && (
                <p className="text-xs text-[#5C5255]">
                  Selected pickup window:{' '}
                  <strong className="text-[#1B1718]">
                    {confirmation.pickupWindow}
                  </strong>
                </p>
              )}
              {(siteConfig.stripePaymentLinkUrl || siteConfig.venmoUrl) && (
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  {siteConfig.stripePaymentLinkUrl && (
                    <a
                      href={siteConfig.stripePaymentLinkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141]"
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
              {siteConfig.paymentInstructions && (
                <p className="text-xs text-[#5C5255] bg-white border border-[#E8DFE0] rounded-2xl px-4 py-3 text-left leading-relaxed">
                  {siteConfig.paymentInstructions}
                </p>
              )}
              <div className="flex flex-col gap-2.5 pt-3">
                {user && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmation(null);
                      closeCart();
                      navigate('account');
                    }}
                    className="w-full min-h-[44px] rounded-full bg-[#1B1718] text-white text-sm font-semibold hover:bg-[#342E30]"
                  >
                    View Order in My Account
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setConfirmation(null);
                    closeCart();
                  }}
                  className="w-full min-h-[44px] rounded-full border border-[#E8D5DA] bg-white text-[#1B1718] text-sm font-semibold hover:bg-[#FDF3F5]"
                >
                  Done
                </button>
              </div>
            </div>
          ) : !siteConfig.orderingEnabled ? (
            <div className="rounded-3xl bg-white border border-[#E8DFE0] p-6 text-center space-y-3">
              <p className="font-display text-2xl font-semibold text-[#1B1718]">
                Ordering is currently paused
              </p>
              <p className="text-sm text-[#5C5255] leading-relaxed">
                Check back soon for the next weekly drop or follow{' '}
                {siteConfig.instagramHandle || '@simplykates_'} for opening announcements.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="py-14 text-center space-y-4">
              <ShoppingBag className="w-10 h-10 text-[#C91852]/55 mx-auto stroke-[1.5]" />
              <h3 className="font-display text-2xl font-semibold text-[#1B1718]">
                Your bag is empty
              </h3>
              <p className="text-sm text-[#5C5255] max-w-xs mx-auto leading-relaxed">
                Add items from the Weekly Menu to place a pickup request, meal prep
                order, or pop-up event preorder.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeCart();
                  navigate('menu');
                }}
                className="min-h-[44px] px-6 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141]"
              >
                Browse Weekly Menu
              </button>
            </div>
          ) : (
            <>
              {/* Line items */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.menuItemId}
                    className="rounded-2xl bg-white border border-[#E8DFE0] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#1B1718] truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#625A5C] mt-0.5 tabular-nums">
                        {typeof item.unitPriceCents === 'number'
                          ? `${formatCurrencyCents(item.unitPriceCents)} each`
                          : item.priceLabel || 'Price TBD'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.menuItemId, item.quantity - 1)
                        }
                        className="w-8 h-8 rounded-full border border-[#E8DFE0] flex items-center justify-center text-[#1B1718] hover:bg-[#FDF3F5]"
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.menuItemId, item.quantity + 1)
                        }
                        className="w-8 h-8 rounded-full border border-[#E8DFE0] flex items-center justify-center text-[#1B1718] hover:bg-[#FDF3F5]"
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.menuItemId)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[#8F8588] hover:text-[#C91852] hover:bg-[#FDF3F5]"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code Input */}
              {promoCodes.some((p) => p.active) && (
                <div className="rounded-2xl bg-white border border-[#E8DFE0] p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1B1718]">
                    <Tag className="w-3.5 h-3.5 text-[#C91852]" />
                    <span>Have a promo code?</span>
                  </div>
                  {activePromo ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-[#EEF2E6] border border-[#CBD6B6] px-3 py-2 text-xs text-[#3C4D20]">
                      <span>
                        <strong className="font-mono">{activePromo.code}</strong>{' '}
                        applied (−{formatCurrencyCents(discountCents)})
                      </span>
                      <button
                        type="button"
                        onClick={() => setAppliedPromoCode(null)}
                        className="font-semibold underline hover:text-[#1B1718]"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={32}
                        value={promoInput}
                        onChange={(e) => {
                          setPromoInput(e.target.value.toUpperCase());
                          setPromoError(null);
                        }}
                        placeholder="ENTER CODE"
                        aria-label="Promo code"
                        className="flex-1 min-h-[38px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-mono uppercase"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="min-h-[38px] px-4 rounded-xl bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#342E30]"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                  {promoError && (
                    <p className="text-[11px] text-[#A51141]">{promoError}</p>
                  )}
                </div>
              )}

              {/* Totals */}
              <div className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] p-4 space-y-1.5 text-sm">
                {discountCents > 0 && (
                  <>
                    <div className="flex items-center justify-between text-xs text-[#5C5255]">
                      <span>Subtotal</span>
                      <span className="tabular-nums">
                        {formatCurrencyCents(subtotalCents)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-semibold text-[#4E632B]">
                      <span>Promo ({activePromo?.code})</span>
                      <span className="tabular-nums">
                        −{formatCurrencyCents(discountCents)}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex items-center justify-between font-semibold text-[#1B1718]">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">
                    {hasUnpricedItems && netTotalCents === 0
                      ? 'TBD'
                      : `${formatCurrencyCents(netTotalCents)}${
                          hasUnpricedItems ? ' + TBD' : ''
                        }`}
                  </span>
                </div>
                <p className="text-[11px] text-[#5C5255] leading-snug">
                  No online card charge today. Pay at pickup, via Stripe Link, or
                  Venmo after Simply Kate&apos;s confirms your order.
                </p>
              </div>

              {/* Checkout Form */}
              <form id="sk-checkout-form" onSubmit={handleCheckout} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#FDF3F5] border border-[#EBC8D3] px-3.5 py-2.5 text-xs text-[#A51141]"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#1B1718] mb-1.5">
                    Order Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['menu_pickup', 'Pickup'],
                        ['popup_preorder', 'Pop-Up'],
                        ['meal_prep', 'Meal Prep'],
                      ] as Array<[OrderType, string]>
                    ).map(([type, label]) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setOrderType(type)}
                        className={`min-h-[38px] rounded-full text-xs font-semibold transition-colors ${
                          orderType === type
                            ? 'bg-[#1B1718] text-white'
                            : 'bg-white border border-[#E8DFE0] text-[#5C5255] hover:bg-[#FDF3F5]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {orderType === 'popup_preorder' && (
                  <div>
                    <label
                      htmlFor="cart-event"
                      className="block text-xs font-semibold text-[#1B1718] mb-1.5"
                    >
                      Select Pop-Up Event *
                    </label>
                    {preorderEvents.length > 0 ? (
                      <select
                        id="cart-event"
                        required
                        value={eventId}
                        onChange={(e) => {
                          const ev = preorderEvents.find(
                            (x) => x.id === e.target.value
                          );
                          setPreorderEvent(ev?.id || '', ev?.title || '');
                        }}
                        className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-xs text-[#1B1718]"
                      >
                        <option value="">Choose an event…</option>
                        {preorderEvents.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.title} — {formatEventDate(ev.date)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="text-xs text-[#625A5C] rounded-xl bg-white border border-[#E8DFE0] p-3">
                        No pop-up events currently have preorders open. Switch to
                        Pickup or Meal Prep to submit your request.
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label
                      htmlFor="cart-name"
                      className="block text-xs font-semibold text-[#1B1718] mb-1"
                    >
                      Full Name *
                    </label>
                    <input
                      id="cart-name"
                      type="text"
                      required
                      maxLength={120}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="cart-email"
                        className="block text-xs font-semibold text-[#1B1718] mb-1"
                      >
                        Email *
                      </label>
                      <input
                        id="cart-email"
                        type="email"
                        required
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cart-phone"
                        className="block text-xs font-semibold text-[#1B1718] mb-1"
                      >
                        Phone *
                      </label>
                      <input
                        id="cart-phone"
                        type="tel"
                        required
                        maxLength={40}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm"
                        placeholder="(555) 123-4567"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="cart-date"
                      className="block text-xs font-semibold text-[#1B1718] mb-1"
                    >
                      Preferred Pickup Date (Optional)
                    </label>
                    <input
                      id="cart-date"
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm tabular-nums"
                    />
                  </div>
                  {orderType !== 'popup_preorder' &&
                    pickupWindowOptions.length > 0 && (
                      <div>
                        <label
                          htmlFor="cart-pickup-window"
                          className="block text-xs font-semibold text-[#1B1718] mb-1"
                        >
                          Preferred Pickup Window (Optional)
                        </label>
                        <select
                          id="cart-pickup-window"
                          value={pickupWindow}
                          onChange={(e) => setPickupWindow(e.target.value)}
                          className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-xs text-[#1B1718]"
                        >
                          <option value="">Any available pickup window</option>
                          {pickupWindowOptions.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  <div>
                    <label
                      htmlFor="cart-notes"
                      className="block text-xs font-semibold text-[#1B1718] mb-1"
                    >
                      Allergies or Pickup Notes
                    </label>
                    <textarea
                      id="cart-notes"
                      rows={2}
                      maxLength={1000}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full rounded-xl border border-[#E8DFE0] bg-white p-3 text-sm"
                      placeholder="Optional dietary notes or timing requests…"
                    />
                  </div>
                </div>
              </form>
            </>
          )}
        </div>

        {!confirmation && siteConfig.orderingEnabled && items.length > 0 && (
          <div className="px-6 py-4 border-t border-[#E8D5DA] bg-white/95 space-y-2 pb-safe">
            <button
              type="submit"
              form="sk-checkout-form"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors disabled:opacity-60"
            >
              {submitting ? 'Submitting Order…' : 'Place Order Request'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
