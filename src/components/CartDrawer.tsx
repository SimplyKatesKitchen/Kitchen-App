import { incoming } from './Invites';
import { withClaims } from '../lib/growth';
import { BagNutrition } from '../components/Nutrition';
import { WeeklyPrepBox } from '../components/WeeklyPrepBox';
import { useCycle } from '../lib/operations';
import { track } from '../lib/traffic';
import { PaymentOptions } from '../components/PaymentOptions';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Home,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Truck,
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
import {
  buildOutsideRadiusContactMessage,
  calculateOrderPricing,
  crossCheckProfileDeliveryAddress,
  formatAddressSingleLine,
  getDeliveryLabelText,
  getUpcomingMondays,
  getWeeklyCutoffStatus,
  isCompleteSavedAddress,
  isMondayOrderOpen,
  MAX_DELIVERY_RADIUS_MILES,
  MIN_ORDER_CENTS,
  normalizeSavedAddress,
  ORDER_CUTOFF_DAY_LABEL,
  resolveServiceArea,
  saveInboxContactDraft,
  validateSavedAddress,
} from '../lib/delivery';
import {
  calculateGymDiscountCents,
  formatGymDiscountLabel,
} from '../lib/affiliates';
import type {
  DeliveryAddressLabel,
  FulfillmentMethod,
  OrderType,
  RoutePath,
  SavedAddress,
} from '../types';

interface CartDrawerProps {
  navigate: (route: RoutePath) => void;
}

const EMPTY_ADDRESS: SavedAddress = {
  street: '',
  unit: '',
  city: '',
  state: 'PA',
  zip: '',
  instructions: '',
};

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
  const { siteConfig, events, promoCodes, myGymMemberships, submitOrder } =
    useAppData();
  const { user, profile, saveUserAddresses } = useAuth();

  const cutoffStatus = useMemo(() => getWeeklyCutoffStatus(), [isOpen]);
  const mondayOptions = useMemo(() => getUpcomingMondays(6), [isOpen]);
  const defaultMondayIso = mondayOptions[0]?.iso ?? '';

  const sending = React.useRef(false);
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [fulfillmentMethod, setFulfillmentMethod] =
    useState<FulfillmentMethod>('pickup');
  const [addressLabel, setAddressLabel] =
    useState<DeliveryAddressLabel>('home');
  const [deliveryAddress, setDeliveryAddress] = useState<SavedAddress>({
    ...EMPTY_ADDRESS,
  });
  const [saveToProfileSlot, setSaveToProfileSlot] = useState<
    'none' | 'home' | 'work'
  >('none');
  const [preferredDate, setPreferredDate] = useState(defaultMondayIso);
  const [pickupWindow, setPickupWindow] = useState('');
  const [notes, setNotes] = useState('');
  const [promoInput, setPromoInput] = useState(
    () => new URLSearchParams(location.search).get('offer')?.slice(0, 32) || ''
  );
  const [invite, setInvite] = useState(incoming);
  const [birthday, setBirthday] = useState(false);
  const started = React.useRef(false);
  function begin() {
    if (!started.current) {
      track('checkout', 'opened');
      started.current = true;
    }
  }
  useEffect(() => {
    if (!items.length) started.current = false;
  }, [items.length]);
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [appliedGymMembershipId, setAppliedGymMembershipId] = useState<
    string | null
  >(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    orderNumber: string;
    totalCents: number;
    deliveryFeeCents: number;
    fulfillmentMethod: FulfillmentMethod;
    deliveryAddressLine?: string;
    preferredDate?: string;
    hasUnpriced: boolean;
    promoCode?: string;
    gymPartnerName?: string;
    discountCents?: number;
    pickupWindow?: string;
  } | null>(null);

  useEffect(() => {
    setCustomerName('');
    setEmail('');
    setPhone('');
    setNotes('');
    setConfirmation(null);
    setBirthday(false);
    setAppliedGymMembershipId(null);
    setAppliedPromoCode(null);
    setInvite(incoming());
  }, [user?.uid]);

  useEffect(() => {
    if (isOpen) {
      setCustomerName(
        (prev) => prev || profile?.displayName || user?.displayName || ''
      );
      setEmail((prev) => prev || user?.email || '');
      setPhone((prev) => prev || profile?.phone || '');
      if (
        (!preferredDate || !isMondayOrderOpen(preferredDate)) &&
        defaultMondayIso
      ) {
        setPreferredDate(defaultMondayIso);
      }
    }
  }, [isOpen, profile, user, preferredDate, defaultMondayIso]);

  // Auto-fill delivery address from saved profile Home or Work when switching to delivery
  useEffect(() => {
    if (fulfillmentMethod !== 'delivery') return;
    if (isCompleteSavedAddress(deliveryAddress)) return;
    if (isCompleteSavedAddress(profile?.homeAddress)) {
      setAddressLabel('home');
      setDeliveryAddress({
        street: profile.homeAddress.street,
        unit: profile.homeAddress.unit || '',
        city: profile.homeAddress.city,
        state: profile.homeAddress.state,
        zip: profile.homeAddress.zip,
        instructions: profile.homeAddress.instructions || '',
      });
      setSaveToProfileSlot('none');
    } else if (isCompleteSavedAddress(profile?.workAddress)) {
      setAddressLabel('work');
      setDeliveryAddress({
        street: profile.workAddress.street,
        unit: profile.workAddress.unit || '',
        city: profile.workAddress.city,
        state: profile.workAddress.state,
        zip: profile.workAddress.zip,
        instructions: profile.workAddress.instructions || '',
      });
      setSaveToProfileSlot('none');
    } else if (user) {
      setAddressLabel('home');
      setSaveToProfileSlot('home');
    }
  }, [fulfillmentMethod, profile?.homeAddress, profile?.workAddress, user, deliveryAddress]);

  // Pop-up preorders are always picked up at the pop-up event
  useEffect(() => {
    if (orderType === 'popup_preorder' && fulfillmentMethod === 'delivery') {
      setFulfillmentMethod('pickup');
    }
  }, [orderType, fulfillmentMethod]);

  const { data: cycle } = useCycle();
  useEffect(() => {
    if (items.length > 0) setConfirmation(null);
  }, [items.length]);

  if (!isOpen) return null;

  const preorderEvents = events.filter(
    (e) => e.status === 'published' && e.preorderEnabled
  );

  const limited = Object.keys(cycle.slots).length > 0;
  const pickupWindowOptions = limited
    ? Object.keys(cycle.slots)
    : (siteConfig.pickupWindows || '')
        .split(/[\n,]+/)
        .map((slot) => slot.trim())
        .filter(Boolean)
        .slice(0, 12);

  const todayIso = new Date().toISOString().slice(0, 10);
  const approvedGymMemberships = myGymMemberships.filter(
    (m) =>
      m.status === 'approved' &&
      Boolean(m.approvedCode) &&
      typeof m.discountValue === 'number' &&
      m.discountValue > 0
  );

  const activeGymMembership = appliedGymMembershipId
    ? approvedGymMemberships.find(
        (m) =>
          m.id === appliedGymMembershipId &&
          (!m.minSubtotalCents || subtotalCents >= m.minSubtotalCents)
      ) ?? null
    : null;

  const activePromo =
    !activeGymMembership && appliedPromoCode
      ? promoCodes.find(
          (p) =>
            p.active &&
            p.code.toUpperCase() === appliedPromoCode.toUpperCase() &&
            (!p.expiresAt || p.expiresAt >= todayIso) &&
            (!p.minSubtotalCents || subtotalCents >= p.minSubtotalCents)
        ) ?? null
      : null;

  const discountCents = activeGymMembership
    ? calculateGymDiscountCents(activeGymMembership, subtotalCents)
    : activePromo
    ? activePromo.discountType === 'percent'
      ? Math.min(
          subtotalCents,
          Math.round((subtotalCents * activePromo.discountValue) / 100)
        )
      : Math.min(subtotalCents, activePromo.discountValue)
    : 0;

  const effectiveFulfillment: FulfillmentMethod =
    orderType === 'popup_preorder' ? 'pickup' : fulfillmentMethod;

  const pricing = calculateOrderPricing({
    foodSubtotalCents: subtotalCents,
    discountCents,
    fulfillmentMethod: effectiveFulfillment,
    deliveryZip:
      effectiveFulfillment === 'delivery' ? deliveryAddress.zip : null,
  });

  const normalizedDraftAddress = normalizeSavedAddress(deliveryAddress);
  const profileCrossCheck = crossCheckProfileDeliveryAddress(
    profile,
    normalizedDraftAddress
  );

  const hasSavedHome = isCompleteSavedAddress(profile?.homeAddress);
  const hasSavedWork = isCompleteSavedAddress(profile?.workAddress);
  const minProgressPct = Math.min(
    100,
    Math.round((subtotalCents / MIN_ORDER_CENTS) * 100)
  );
  const serviceAreaDisplay = resolveServiceArea(siteConfig.serviceArea);

  const handleSelectProfileAddress = (slot: 'home' | 'work' | 'custom') => {
    setAddressLabel(slot);
    if (slot === 'home' && isCompleteSavedAddress(profile?.homeAddress)) {
      setDeliveryAddress({
        street: profile.homeAddress.street,
        unit: profile.homeAddress.unit || '',
        city: profile.homeAddress.city,
        state: profile.homeAddress.state,
        zip: profile.homeAddress.zip,
        instructions: profile.homeAddress.instructions || '',
      });
      setSaveToProfileSlot('none');
    } else if (slot === 'work' && isCompleteSavedAddress(profile?.workAddress)) {
      setDeliveryAddress({
        street: profile.workAddress.street,
        unit: profile.workAddress.unit || '',
        city: profile.workAddress.city,
        state: profile.workAddress.state,
        zip: profile.workAddress.zip,
        instructions: profile.workAddress.instructions || '',
      });
      setSaveToProfileSlot('none');
    } else {
      setDeliveryAddress({ ...EMPTY_ADDRESS });
      setSaveToProfileSlot(
        user && !hasSavedHome ? 'home' : user && !hasSavedWork ? 'work' : 'none'
      );
    }
  };

  const handleApplyPromo = () => {
    setPromoError(null);
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError('Enter a promo or approved gym partner code first.');
      return;
    }

    // Check customer's approved account-attached gym memberships first
    const matchedApprovedGym = approvedGymMemberships.find(
      (m) => m.approvedCode?.toUpperCase() === code
    );
    if (matchedApprovedGym) {
      if (
        matchedApprovedGym.minSubtotalCents &&
        subtotalCents < matchedApprovedGym.minSubtotalCents
      ) {
        setPromoError(
          `Minimum order of ${formatCurrencyCents(
            matchedApprovedGym.minSubtotalCents
          )} required for your ${matchedApprovedGym.gymName} perk.`
        );
        return;
      }
      setAppliedGymMembershipId(matchedApprovedGym.id);
      setAppliedPromoCode(null);
      setPromoInput('');
      return;
    }

    // Helpful message if customer typed a gym code they submitted that is still pending
    const matchedPendingGym = myGymMemberships.find(
      (m) =>
        m.status === 'pending' && m.submittedCode.toUpperCase() === code
    );
    if (matchedPendingGym) {
      setPromoError(
        `Your ${matchedPendingGym.gymName} membership code is still pending admin approval under Account → Memberships.`
      );
      return;
    }

    const match = promoCodes.find(
      (p) => p.active && p.code.toUpperCase() === code
    );
    if (!match) {
      setPromoError(
        'Code not active. Gym partner codes must be attached under Account → Memberships and approved by an admin first.'
      );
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
    setAppliedGymMembershipId(null);
    setAppliedPromoCode(match.code);
    setPromoInput('');
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    if (!navigator.onLine) {
      setError('You’re offline. Reconnect before placing your order.');
      return;
    }
    setError(null);

    if (!pricing.meetsMinimum) {
      setError(
        `All orders require a $50.00 minimum. Please add ${formatCurrencyCents(
          pricing.minimumShortfallCents
        )} more to your bag.`
      );
      return;
    }

    if (items.length > 4 || hasUnpricedItems) {
      setError(
        'Choose up to four priced items per order. You can increase quantities.'
      );
      return;
    }

    if (
      orderType !== 'popup_preorder' &&
      limited &&
      !cycle.slots[pickupWindow]
    ) {
      setError('Select an available Monday window.');
      return;
    }
    if (items.some((i) => cycle.stock[i.menuItemId] < i.quantity)) {
      setError(
        'Some quantities exceed remaining stock. Reduce quantities and try again.'
      );
      return;
    }

    let validatedAddress: SavedAddress | null = null;
    if (effectiveFulfillment === 'delivery') {
      const addrErr = validateSavedAddress(deliveryAddress, 'Delivery address');
      validatedAddress = normalizeSavedAddress(deliveryAddress);
      if (addrErr || !isCompleteSavedAddress(validatedAddress)) {
        setError(
          addrErr ||
            'Please enter your complete street, city, state, and 5-digit ZIP code for Monday delivery.'
        );
        return;
      }
      if (pricing.deliveryBlocked) {
        setError(
          `This address is outside our ${MAX_DELIVERY_RADIUS_MILES}-mile max delivery radius. Tap Contact Kitchen below to message us in your Inbox about other options, or switch to Monday Pickup.`
        );
        return;
      }
    }

    if (
      orderType !== 'popup_preorder' &&
      !isMondayOrderOpen(preferredDate || defaultMondayIso)
    ) {
      setError(
        `Orders for that Monday closed Friday at 11:59 PM. Please select ${cutoffStatus.nextOpenMondayLabel} or a later Monday.`
      );
      if (defaultMondayIso) setPreferredDate(defaultMondayIso);
      return;
    }

    let orderNotes = notes;
    if (
      effectiveFulfillment === 'delivery' &&
      validatedAddress?.instructions &&
      !notes.includes(validatedAddress.instructions)
    ) {
      orderNotes = [notes.trim(), `Drop-off: ${validatedAddress.instructions}`]
        .filter(Boolean)
        .join(' · ')
        .slice(0, 1000);
    }

    try {
      if (user) orderNotes = withClaims(orderNotes, invite, birthday);
    } catch (err) {
      setError((err as Error).message);
      return;
    }

    const chosenDate =
      orderType === 'popup_preorder'
        ? preferredDate
        : preferredDate || defaultMondayIso;

    const validationError = validateOrderInput({
      customerName,
      email,
      phone,
      orderType,
      eventId,
      preferredDate: chosenDate,
      notes: orderNotes,
      itemCount: items.length,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    sending.current = true;
    setSubmitting(true);
    try {
      begin();
      track('checkout');
      const selectedEvent = preorderEvents.find((ev) => ev.id === eventId);

      // Save address back to customer profile if requested
      let verifiedFromProfile = profileCrossCheck.verifiedFromProfile;
      let resolvedAddressLabel: DeliveryAddressLabel =
        profileCrossCheck.matchedLabel || addressLabel || 'custom';
      if (
        effectiveFulfillment === 'delivery' &&
        user &&
        validatedAddress &&
        (saveToProfileSlot === 'home' || saveToProfileSlot === 'work')
      ) {
        try {
          await saveUserAddresses(
            saveToProfileSlot === 'home'
              ? { homeAddress: validatedAddress }
              : { workAddress: validatedAddress }
          );
          verifiedFromProfile = true;
          resolvedAddressLabel = saveToProfileSlot;
        } catch {
          // Non-blocking: still submit the order even if profile save fails
        }
      }

      const orderNumber = await submitOrder({
        orderType,
        fulfillmentMethod: effectiveFulfillment,
        deliveryFeeCents:
          effectiveFulfillment === 'delivery' ? pricing.deliveryFeeCents : 0,
        deliveryAddressLabel:
          effectiveFulfillment === 'delivery' ? resolvedAddressLabel : null,
        deliveryAddress: validatedAddress,
        deliveryDistanceMiles:
          effectiveFulfillment === 'delivery'
            ? pricing.radius?.miles ?? null
            : null,
        deliveryOutsideRadius:
          effectiveFulfillment === 'delivery'
            ? Boolean(pricing.radius?.outsideRadius)
            : false,
        deliveryRadiusVerifiedFromProfile:
          effectiveFulfillment === 'delivery' ? verifiedFromProfile : false,
        eventId: orderType === 'popup_preorder' ? eventId : '',
        eventTitle:
          orderType === 'popup_preorder'
            ? selectedEvent?.title || eventTitle
            : '',
        customerName,
        email,
        phone,
        preferredDate: chosenDate,
        pickupWindow: orderType !== 'popup_preorder' ? pickupWindow : '',
        notes: orderNotes,
        items,
        subtotalCents: pricing.totalCents,
        promoCode: activeGymMembership?.approvedCode || activePromo?.code,
        gymMembershipId: activeGymMembership?.id,
        discountCents: discountCents > 0 ? discountCents : undefined,
        hasUnpricedItems,
      });
      setConfirmation({
        orderNumber,
        totalCents: pricing.totalCents,
        deliveryFeeCents:
          effectiveFulfillment === 'delivery' ? pricing.deliveryFeeCents : 0,
        fulfillmentMethod: effectiveFulfillment,
        deliveryAddressLine: validatedAddress
          ? `${getDeliveryLabelText(resolvedAddressLabel)} · ${formatAddressSingleLine(
              validatedAddress
            )}`
          : undefined,
        preferredDate: chosenDate || undefined,
        hasUnpriced: hasUnpricedItems,
        promoCode: activeGymMembership?.approvedCode || activePromo?.code,
        gymPartnerName: activeGymMembership?.gymName,
        discountCents: discountCents > 0 ? discountCents : undefined,
        pickupWindow:
          orderType !== 'popup_preorder' && pickupWindow
            ? pickupWindow
            : undefined,
      });
      clearCart();
      setInvite('');
      setBirthday(false);
      setAppliedPromoCode(null);
      setAppliedGymMembershipId(null);
      setPromoInput('');
      setPromoError(null);
      setPickupWindow('');
      setNotes('');
    } catch (err) {
      setError(
        err instanceof Error && err.message && err.message.length < 180
          ? err.message
          : 'Unable to reserve your order. Check stock, Monday slots, and ordering deadlines, then refresh.'
      );
    } finally {
      sending.current = false;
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
        <div className="px-6 py-4 border-b border-[#E8D5DA] flex items-center justify-between bg-white/85">
          <div>
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#C91852]" />
              <h2 className="font-display text-2xl font-semibold text-[#1B1718]">
                Your Bag {itemCount > 0 ? `(${itemCount})` : ''}
              </h2>
            </div>
            <p className="text-[11px] text-[#625A5C] mt-0.5">
              Pick-up &amp; Delivery: Mondays · Orders due {ORDER_CUTOFF_DAY_LABEL} · {serviceAreaDisplay}
            </p>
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

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {confirmation ? (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#4E632B] mx-auto stroke-[1.5]" />
              <h3 className="font-display text-3xl font-semibold text-[#1B1718]">
                {confirmation.totalCents > 0
                  ? 'Complete your payment'
                  : 'Request received'}
              </h3>
              <p className="text-sm text-[#5C5255] leading-relaxed">
                Order{' '}
                <strong className="text-[#1B1718]">
                  {confirmation.orderNumber}
                </strong>{' '}
                ({confirmation.fulfillmentMethod === 'delivery'
                  ? 'Monday Delivery'
                  : 'Monday Pickup'}
                ) is pending. {cycle.instructions} Kate verifies payment before
                preparing your order.
              </p>
              <div className="rounded-2xl bg-white border border-[#E8DFE0] p-4 text-left text-xs space-y-1.5">
                {confirmation.preferredDate && (
                  <p className="text-[#5C5255]">
                    Scheduled Monday:{' '}
                    <strong className="text-[#1B1718]">
                      {formatEventDate(confirmation.preferredDate)}
                    </strong>
                  </p>
                )}
                {confirmation.deliveryAddressLine && (
                  <p className="text-[#5C5255]">
                    Deliver to:{' '}
                    <strong className="text-[#1B1718]">
                      {confirmation.deliveryAddressLine}
                    </strong>
                  </p>
                )}
                {confirmation.fulfillmentMethod === 'delivery' && (
                  <p className="text-[#5C5255]">
                    Delivery fee:{' '}
                    <strong className="text-[#1B1718]">
                      {confirmation.deliveryFeeCents === 0
                        ? 'FREE'
                        : formatCurrencyCents(confirmation.deliveryFeeCents)}
                    </strong>
                  </p>
                )}
                {confirmation.pickupWindow && (
                  <p className="text-[#5C5255]">
                    Window:{' '}
                    <strong className="text-[#1B1718]">
                      {confirmation.pickupWindow}
                    </strong>
                  </p>
                )}
                <p className="text-sm font-semibold text-[#1B1718] pt-1 border-t border-[#E8DFE0] tabular-nums">
                  Total Due:{' '}
                  {confirmation.hasUnpriced && confirmation.totalCents === 0
                    ? 'TBD upon confirmation'
                    : `${formatCurrencyCents(confirmation.totalCents)}${
                        confirmation.hasUnpriced ? ' + TBD items' : ''
                      }`}
                </p>
              </div>
              {confirmation.promoCode && confirmation.discountCents ? (
                <p className="text-xs font-semibold text-[#4E632B]">
                  {confirmation.gymPartnerName
                    ? `${confirmation.gymPartnerName} Member Perk (${confirmation.promoCode})`
                    : `Promo ${confirmation.promoCode}`}{' '}
                  applied (saved {formatCurrencyCents(confirmation.discountCents)})
                </p>
              ) : null}
              {confirmation.totalCents > 0 ? (
                <PaymentOptions />
              ) : (
                <p>No payment due.</p>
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
                {siteConfig.instagramHandle || '@simplykates_'} for opening
                announcements.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center space-y-4">
              <ShoppingBag className="w-10 h-10 text-[#C91852]/55 mx-auto stroke-[1.5]" />
              <h3 className="font-display text-2xl font-semibold text-[#1B1718]">
                Your bag is empty
              </h3>
              <p className="text-sm text-[#5C5255] max-w-xs mx-auto leading-relaxed">
                Pick-up and delivery are Mondays ({serviceAreaDisplay}). All
                orders are due Fridays by 11:59 PM with a $50 minimum. Delivery
                is $10 within 15 miles (free over $100), +$10 for 15–25 miles
                (25-mile max radius).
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
              {/* $50 Minimum Order Requirement Progress Bar */}
              <div
                className={`rounded-2xl border p-3.5 space-y-2 text-xs ${
                  pricing.meetsMinimum
                    ? 'bg-[#EEF2E6] border-[#CBD6B6] text-[#3C4D20]'
                    : 'bg-[#FDF3F5] border-[#EBC8D3] text-[#A51141]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span>
                    {pricing.meetsMinimum
                      ? '$50.00 order minimum met'
                      : `Add ${formatCurrencyCents(
                          pricing.minimumShortfallCents
                        )} more ($50.00 minimum)`}
                  </span>
                  <span className="tabular-nums">
                    {formatCurrencyCents(subtotalCents)} / $50.00
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/80 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      pricing.meetsMinimum ? 'bg-[#4E632B]' : 'bg-[#C91852]'
                    }`}
                    style={{ width: `${minProgressPct}%` }}
                  />
                </div>
                {effectiveFulfillment === 'delivery' && pricing.meetsMinimum && (
                  <p className="text-[11px] font-medium">
                    {pricing.deliveryBlocked
                      ? `This address is outside our ${MAX_DELIVERY_RADIUS_MILES}-mile max delivery radius. Switch to Monday Pickup or tap Contact Kitchen below to ask about another option.`
                      : pricing.radius?.valid && pricing.radius.outsideRadius
                      ? pricing.qualifiesForFreeLocalDelivery
                        ? 'Over $100 unlocked free local delivery — only the +$10 extended-distance fee (15–25 mi) applies.'
                        : 'Extended radius (15–25 mi): $10 base + $10 distance fee ($20). Spend over $100 to waive the $10 base fee.'
                      : pricing.qualifiesForFreeLocalDelivery
                      ? 'FREE local delivery unlocked (order over $100 within 15 miles)!'
                      : `Add ${formatCurrencyCents(
                          pricing.freeDeliveryShortfallCents
                        )} more for FREE delivery (orders over $100 within 15 miles).`}
                  </p>
                )}
              </div>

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

              {/* Approved Gym Member Perks & Promo Code Input */}
              {(promoCodes.some((p) => p.active) ||
                approvedGymMemberships.length > 0 ||
                Boolean(user)) && (
                <div className="rounded-2xl bg-white border border-[#E8DFE0] p-4 space-y-3">
                  {approvedGymMemberships.length > 0 && (
                    <div className="space-y-2 pb-2.5 border-b border-[#E8DFE0]">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#4E632B]">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Your Approved Gym Member Perks</span>
                        </span>
                        <span className="text-[11px] font-medium text-[#625A5C]">
                          Online &amp; Pop-Ups
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {approvedGymMemberships.map((m) => {
                          const selected = activeGymMembership?.id === m.id;
                          const label = formatGymDiscountLabel(
                            m.discountType,
                            m.discountValue
                          );
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setPromoError(null);
                                if (selected) {
                                  setAppliedGymMembershipId(null);
                                  return;
                                }
                                if (
                                  m.minSubtotalCents &&
                                  subtotalCents < m.minSubtotalCents
                                ) {
                                  setPromoError(
                                    `Add ${formatCurrencyCents(
                                      m.minSubtotalCents - subtotalCents
                                    )} more to use your ${m.gymName} perk.`
                                  );
                                  return;
                                }
                                setAppliedPromoCode(null);
                                setAppliedGymMembershipId(m.id);
                              }}
                              className={`min-h-[34px] px-3 rounded-full text-xs font-semibold transition-colors ${
                                selected
                                  ? 'bg-[#4E632B] text-white'
                                  : 'bg-[#EEF2E6] border border-[#CBD6B6] text-[#3C4D20] hover:bg-[#E1EAD1]'
                              }`}
                            >
                              {selected
                                ? `✓ ${m.gymName} (${label})`
                                : `Apply ${m.gymName} · ${label}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1B1718]">
                    <span className="inline-flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#C91852]" />
                      <span>
                        {!activePromo &&
                        !activeGymMembership &&
                        promoInput &&
                        promoInput ===
                          new URLSearchParams(location.search).get('offer')
                          ? 'Offer from your link · tap Apply to check eligibility'
                          : 'Have a promo or gym partner code?'}
                      </span>
                    </span>
                  </div>

                  {activeGymMembership ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-[#EEF2E6] border border-[#CBD6B6] px-3 py-2 text-xs text-[#3C4D20]">
                      <span>
                        <strong>{activeGymMembership.gymName}</strong> (
                        <span className="font-mono">
                          {activeGymMembership.approvedCode}
                        </span>
                        ) applied (−{formatCurrencyCents(discountCents)})
                      </span>
                      <button
                        type="button"
                        onClick={() => setAppliedGymMembershipId(null)}
                        className="font-semibold underline hover:text-[#1B1718]"
                      >
                        Remove
                      </button>
                    </div>
                  ) : activePromo ? (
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
                        aria-label="Promo or gym partner code"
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
                  {approvedGymMemberships.length === 0 && (
                    <p className="text-[11px] text-[#625A5C]">
                      Partner gym member?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          closeCart();
                          navigate('account');
                        }}
                        className="font-semibold text-[#C91852] underline"
                      >
                        Attach your gym code under Account → Memberships
                      </button>{' '}
                      for admin approval.
                    </p>
                  )}
                </div>
              )}

              {/* Totals */}
              <div className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] p-4 space-y-1.5 text-sm">
                <div className="flex items-center justify-between text-xs text-[#5C5255]">
                  <span>Food Subtotal</span>
                  <span className="tabular-nums font-medium">
                    {formatCurrencyCents(subtotalCents)}
                  </span>
                </div>
                {discountCents > 0 && (
                  <div className="flex items-center justify-between text-xs font-semibold text-[#4E632B]">
                    <span>
                      {activeGymMembership
                        ? `${activeGymMembership.gymName} Perk (${activeGymMembership.approvedCode})`
                        : `Promo (${activePromo?.code})`}
                    </span>
                    <span className="tabular-nums">
                      −{formatCurrencyCents(discountCents)}
                    </span>
                  </div>
                )}
                {effectiveFulfillment === 'delivery' ? (
                  pricing.deliveryBlocked ? (
                    <div className="flex items-center justify-between text-xs text-[#9E1442] font-semibold">
                      <span>Delivery Status</span>
                      <span>Outside {MAX_DELIVERY_RADIUS_MILES}-mi max radius</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-xs text-[#5C5255]">
                        <span>Local Delivery (within 15 mi)</span>
                        <span className="tabular-nums font-medium">
                          {pricing.baseDeliveryCents === 0
                            ? 'FREE (over $100)'
                            : formatCurrencyCents(pricing.baseDeliveryCents)}
                        </span>
                      </div>
                      {pricing.extendedRadiusSurchargeCents > 0 && (
                        <div className="flex items-center justify-between text-xs text-[#A51141] font-medium">
                          <span>Extended Radius Fee (15–25 mi)</span>
                          <span className="tabular-nums">
                            +{formatCurrencyCents(
                              pricing.extendedRadiusSurchargeCents
                            )}
                          </span>
                        </div>
                      )}
                    </>
                  )
                ) : (
                  <div className="flex items-center justify-between text-xs text-[#5C5255]">
                    <span>Monday Pickup</span>
                    <span className="font-medium text-[#4E632B]">FREE</span>
                  </div>
                )}
                <div className="flex items-center justify-between font-semibold text-[#1B1718] pt-1.5 border-t border-[#EBC8D3]/70">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">
                    {pricing.deliveryBlocked
                      ? 'Contact Kitchen'
                      : hasUnpricedItems && pricing.totalCents === 0
                      ? 'TBD'
                      : `${formatCurrencyCents(pricing.totalCents)}${
                          hasUnpricedItems ? ' + TBD' : ''
                        }`}
                  </span>
                </div>
                <p className="text-[11px] text-[#5C5255] leading-snug">
                  {cycle.instructions} Payment is due at checkout via Square or
                  Venmo. All orders are due Fridays by 11:59 PM for coming
                  Monday pick-up &amp; delivery.
                </p>
              </div>

              {/* Interactive Weekly Prep Box & Shareable Story Card */}
              <WeeklyPrepBox
                lines={items}
                instagramHandle={siteConfig.instagramHandle || '@simplykates_'}
              />

              {/* Checkout Form */}
              <BagNutrition lines={items} />
              <form
                onChange={begin}
                id="sk-checkout-form"
                onSubmit={handleCheckout}
                className="space-y-4"
              >
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#FDF3F5] border border-[#EBC8D3] px-3.5 py-2.5 text-xs text-[#A51141]"
                  >
                    {error}
                  </div>
                )}

                {/* Pickup vs Delivery Choice */}
                {orderType !== 'popup_preorder' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#1B1718] mb-1.5">
                      Monday Fulfillment Method *
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFulfillmentMethod('pickup')}
                        className={`min-h-[54px] rounded-2xl border px-3 py-2 text-left transition-colors flex items-center gap-2.5 ${
                          fulfillmentMethod === 'pickup'
                            ? 'bg-[#1B1718] border-[#1B1718] text-white'
                            : 'bg-white border-[#E8DFE0] text-[#1B1718] hover:bg-[#FDF3F5]'
                        }`}
                      >
                        <Store
                          className={`w-4 h-4 shrink-0 ${
                            fulfillmentMethod === 'pickup'
                              ? 'text-[#F6B3C7]'
                              : 'text-[#C91852]'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold leading-tight">
                            Pickup
                          </p>
                          <p
                            className={`text-[10px] ${
                              fulfillmentMethod === 'pickup'
                                ? 'text-[#D6C5CB]'
                                : 'text-[#625A5C]'
                            }`}
                          >
                            Mondays · Free
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFulfillmentMethod('delivery')}
                        className={`min-h-[54px] rounded-2xl border px-3 py-2 text-left transition-colors flex items-center gap-2.5 ${
                          fulfillmentMethod === 'delivery'
                            ? 'bg-[#C91852] border-[#C91852] text-white'
                            : 'bg-white border-[#E8DFE0] text-[#1B1718] hover:bg-[#FDF3F5]'
                        }`}
                      >
                        <Truck
                          className={`w-4 h-4 shrink-0 ${
                            fulfillmentMethod === 'delivery'
                              ? 'text-[#FDE4EC]'
                              : 'text-[#C91852]'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold leading-tight">
                            Delivery
                          </p>
                          <p
                            className={`text-[10px] ${
                              fulfillmentMethod === 'delivery'
                                ? 'text-[#FDE4EC]'
                                : 'text-[#625A5C]'
                            }`}
                          >
                            Mondays · $10 / Free $100+
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* Order Category */}
                <div>
                  <label className="block text-xs font-semibold text-[#1B1718] mb-1.5">
                    Order Category
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['menu_pickup', 'Weekly Menu'],
                        ['meal_prep', 'Meal Prep'],
                        ['popup_preorder', 'Pop-Up'],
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

                {/* Delivery Address & Profile 15-Mile Radius Cross-Check */}
                {effectiveFulfillment === 'delivery' && (
                  <div className="rounded-2xl bg-white border border-[#EBC8D3] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#1B1718] inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#C91852]" />
                        <span>Monday Delivery Address</span>
                      </p>
                      <span className="text-[10px] font-semibold text-[#4E632B]">
                        Philly &amp; South Jersey
                      </span>
                    </div>

                    {/* Profile Quick-Pick Chips (Home / Work / Custom) */}
                    {user && (
                      <div className="flex flex-wrap gap-1.5">
                        {hasSavedHome && (
                          <button
                            type="button"
                            onClick={() => handleSelectProfileAddress('home')}
                            className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                              addressLabel === 'home' &&
                              profileCrossCheck.matchedLabel === 'home'
                                ? 'bg-[#1B1718] text-white'
                                : 'bg-[#FDF3F5] border border-[#EBC8D3] text-[#1B1718]'
                            }`}
                          >
                            <Home className="w-3 h-3" />
                            <span>Saved Home</span>
                          </button>
                        )}
                        {hasSavedWork && (
                          <button
                            type="button"
                            onClick={() => handleSelectProfileAddress('work')}
                            className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                              addressLabel === 'work' &&
                              profileCrossCheck.matchedLabel === 'work'
                                ? 'bg-[#1B1718] text-white'
                                : 'bg-[#FDF3F5] border border-[#EBC8D3] text-[#1B1718]'
                            }`}
                          >
                            <Briefcase className="w-3 h-3" />
                            <span>Saved Work</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSelectProfileAddress('custom')}
                          className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold transition-colors ${
                            !profileCrossCheck.matchedLabel
                              ? 'bg-[#1B1718] text-white'
                              : 'bg-white border border-[#E8DFE0] text-[#5C5255]'
                          }`}
                        >
                          {hasSavedHome || hasSavedWork
                            ? 'Other Address'
                            : 'Enter Address'}
                        </button>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      <input
                        type="text"
                        required
                        maxLength={140}
                        aria-label="Delivery street address"
                        value={deliveryAddress.street}
                        onChange={(e) =>
                          setDeliveryAddress((prev) => ({
                            ...prev,
                            street: e.target.value,
                          }))
                        }
                        placeholder="Street address (e.g., 123 Market St)"
                        className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          maxLength={40}
                          aria-label="Apartment or suite"
                          value={deliveryAddress.unit || ''}
                          onChange={(e) =>
                            setDeliveryAddress((prev) => ({
                              ...prev,
                              unit: e.target.value,
                            }))
                          }
                          placeholder="Apt / Suite (opt.)"
                          className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                        />
                        <input
                          type="text"
                          required
                          maxLength={80}
                          aria-label="Delivery city"
                          value={deliveryAddress.city}
                          onChange={(e) =>
                            setDeliveryAddress((prev) => ({
                              ...prev,
                              city: e.target.value,
                            }))
                          }
                          placeholder="City"
                          className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          aria-label="Delivery state"
                          value={deliveryAddress.state || 'PA'}
                          onChange={(e) =>
                            setDeliveryAddress((prev) => ({
                              ...prev,
                              state: e.target.value,
                            }))
                          }
                          className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                        >
                          <option value="PA">PA</option>
                          <option value="NJ">NJ</option>
                          <option value="DE">DE</option>
                        </select>
                        <input
                          type="text"
                          inputMode="numeric"
                          required
                          maxLength={5}
                          aria-label="Delivery ZIP code"
                          value={deliveryAddress.zip}
                          onChange={(e) =>
                            setDeliveryAddress((prev) => ({
                              ...prev,
                              zip: e.target.value
                                .replace(/\D/g, '')
                                .slice(0, 5),
                            }))
                          }
                          placeholder="5-digit ZIP"
                          className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm tabular-nums"
                        />
                      </div>
                    </div>

                    {/* Live 15-Mile / 25-Mile Max Radius + Profile Cross-Check Banner */}
                    {pricing.radius && (
                      <div
                        className={`rounded-xl border px-3 py-2.5 text-[11px] space-y-1.5 ${
                          !pricing.radius.valid
                            ? 'bg-[#FCF9F7] border-[#E8DFE0] text-[#5C5255]'
                            : pricing.radius.beyondMaxRadius
                            ? 'bg-[#FFF1F4] border-[#C91852] text-[#8E103A]'
                            : pricing.radius.withinRadius
                            ? 'bg-[#EEF2E6] border-[#CBD6B6] text-[#3C4D20]'
                            : 'bg-[#FDF3F5] border-[#EBC8D3] text-[#A51141]'
                        }`}
                      >
                        <p className="font-semibold flex items-center gap-1.5">
                          {pricing.radius.beyondMaxRadius ? (
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#C91852]" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{pricing.radius.zoneLabel}</span>
                        </p>
                        {pricing.radius.beyondMaxRadius ? (
                          <div className="space-y-2 pt-0.5">
                            <p className="leading-relaxed">
                              Online delivery is limited to a{' '}
                              <strong>
                                {MAX_DELIVERY_RADIUS_MILES}-mile max radius
                              </strong>
                              , so this order cannot be placed for delivery
                              online. Tap <strong>Contact Kitchen</strong> below
                              to message our team directly in your Inbox to see
                              if there&apos;s another option or solution — or
                              switch to Monday Pickup.
                            </p>
                            <button
                              type="button"
                              onClick={() => setFulfillmentMethod('pickup')}
                              className="min-h-[32px] px-3 rounded-full bg-white border border-[#EBC8D3] text-[#1B1718] font-semibold hover:bg-[#FDF3F5] transition-colors"
                            >
                              Switch to Monday Pickup (Free)
                            </button>
                          </div>
                        ) : (
                          user && (
                            <p className="opacity-90">
                              {profileCrossCheck.summary}
                            </p>
                          )
                        )}
                      </div>
                    )}

                    {/* Save new/updated delivery address to user profile */}
                    {user && !profileCrossCheck.verifiedFromProfile && (
                      <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#5C5255]">
                        <span className="font-semibold text-[#1B1718]">
                          Save to profile:
                        </span>
                        {(
                          [
                            ['home', 'Save as Home'],
                            ['work', 'Save as Work'],
                            ['none', 'Don’t save'],
                          ] as const
                        ).map(([slot, label]) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setSaveToProfileSlot(slot)}
                            className={`px-2.5 py-1 rounded-full font-semibold border transition-colors ${
                              saveToProfileSlot === slot
                                ? 'bg-[#1B1718] border-[#1B1718] text-white'
                                : 'bg-[#FCF9F7] border-[#E8DFE0] text-[#5C5255]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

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
                        No pop-up events currently have preorders open. Switch
                        to Weekly Menu or Meal Prep for Monday pickup or
                        delivery.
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

                  {/* Monday Date Selector */}
                  {orderType !== 'popup_preorder' && (
                    <div>
                      <label
                        htmlFor="cart-date"
                        className="flex items-center gap-1.5 text-xs font-semibold text-[#1B1718] mb-1"
                      >
                        <Calendar className="w-3.5 h-3.5 text-[#C91852]" />
                        <span>
                          Monday{' '}
                          {effectiveFulfillment === 'delivery'
                            ? 'Delivery'
                            : 'Pickup'}{' '}
                          Date *
                        </span>
                      </label>
                      <select
                        id="cart-date"
                        required
                        value={preferredDate || defaultMondayIso}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm text-[#1B1718]"
                      >
                        {mondayOptions.map((opt) => (
                          <option key={opt.iso} value={opt.iso}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <div className="mt-1.5 rounded-xl bg-[#FDF3F5] border border-[#EBC8D3]/80 px-3 py-2 text-[11px] text-[#5C5255] space-y-1">
                        <p className="font-semibold text-[#1B1718] flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#C91852] shrink-0" />
                          <span>
                            {mondayOptions.find(
                              (opt) =>
                                opt.iso === (preferredDate || defaultMondayIso)
                            )?.cutoffLabel ||
                              `All orders due ${ORDER_CUTOFF_DAY_LABEL}`}
                          </span>
                        </p>
                        {cutoffStatus.cutoffPassedForComingMonday &&
                        cutoffStatus.closedMondayLabel ? (
                          <p className="text-[#A51141] leading-snug">
                            Orders for {cutoffStatus.closedMondayLabel} closed
                            Friday at 11:59 PM. Next open date is{' '}
                            <strong>{cutoffStatus.nextOpenMondayLabel}</strong>.
                          </p>
                        ) : (
                          <p className="leading-snug">
                            All weekly orders are due every Friday by 11:59 PM
                            for that coming Monday&apos;s pick-up &amp;
                            delivery.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {orderType !== 'popup_preorder' &&
                    pickupWindowOptions.length > 0 && (
                      <div>
                        <label
                          htmlFor="cart-pickup-window"
                          className="block text-xs font-semibold text-[#1B1718] mb-1"
                        >
                          {limited
                            ? `Monday ${
                                effectiveFulfillment === 'delivery'
                                  ? 'delivery'
                                  : 'pickup'
                              } window (required)`
                            : `Preferred Monday ${
                                effectiveFulfillment === 'delivery'
                                  ? 'delivery'
                                  : 'pickup'
                              } window (optional)`}
                        </label>
                        <select
                          id="cart-pickup-window"
                          value={pickupWindow}
                          onChange={(e) => setPickupWindow(e.target.value)}
                          className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-xs text-[#1B1718]"
                        >
                          <option value="">
                            {limited
                              ? 'Choose a window'
                              : 'Any available Monday window'}
                          </option>
                          {pickupWindowOptions.map((slot) => (
                            <option
                              key={slot}
                              value={slot}
                              disabled={cycle.slots[slot] === 0}
                            >
                              {slot} {limited ? ' · ' + cycle.slots[slot] + ' left' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                  {user && (
                    <div className="space-y-2 text-sm">
                      <label className="block text-xs font-semibold text-[#1B1718]">
                        Friend’s referral code (optional)
                        <input
                          className="mt-1 w-full rounded-xl border border-[#E8DFE0] bg-white p-2.5 text-sm"
                          value={invite}
                          maxLength={14}
                          onChange={(e) =>
                            setInvite(e.target.value.trim().toUpperCase())
                          }
                        />
                      </label>
                      <label className="flex items-center gap-2 text-xs text-[#1B1718]">
                        <input
                          type="checkbox"
                          checked={birthday}
                          onChange={(e) => setBirthday(e.target.checked)}
                          className="accent-[#C91852]"
                        />
                        <span>
                          It’s my birthday month. Request reward review.
                        </span>
                      </label>
                      <p className="text-[11px] text-[#625A5C]">
                        Requests appear in order notes. Kate verifies
                        eligibility after payment. No instant discount.
                      </p>
                    </div>
                  )}

                  {/* Notes Section */}
                  <div>
                    <label
                      htmlFor="cart-notes"
                      className="block text-xs font-semibold text-[#1B1718] mb-1"
                    >
                      {effectiveFulfillment === 'delivery'
                        ? 'Delivery Instructions, Allergies & Order Notes'
                        : 'Pickup Notes, Allergies & Special Requests'}
                    </label>
                    <textarea
                      id="cart-notes"
                      rows={3}
                      maxLength={1000}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full rounded-xl border border-[#E8DFE0] bg-white p-3 text-sm"
                      placeholder={
                        effectiveFulfillment === 'delivery'
                          ? 'Gate/buzzer code, porch or lobby drop-off instructions, allergies, or timing notes…'
                          : 'Dietary allergies, preferred Monday pickup timing, or order requests…'
                      }
                    />
                  </div>
                </div>
              </form>
            </>
          )}
        </div>

        {!confirmation && siteConfig.orderingEnabled && items.length > 0 && (
          <div className="px-6 py-4 border-t border-[#E8D5DA] bg-white/95 space-y-2 pb-safe">
            {pricing.deliveryBlocked ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    saveInboxContactDraft({
                      text: buildOutsideRadiusContactMessage({
                        zip: deliveryAddress.zip,
                        miles: pricing.radius?.miles ?? null,
                        addressLine: formatAddressSingleLine(
                          normalizedDraftAddress
                        ),
                        subtotalCents,
                      }),
                      reason: 'outside_delivery_radius',
                      zip: deliveryAddress.zip,
                      miles: pricing.radius?.miles ?? null,
                      createdAt: Date.now(),
                    });
                    window.dispatchEvent(new Event('sk-inbox-contact-draft'));
                    closeCart();
                    navigate('notifications');
                  }}
                  className="w-full min-h-[48px] rounded-full bg-[#1B1718] text-white text-sm font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Contact Kitchen</span>
                </button>
                <p className="text-[11px] text-center text-[#A51141]">
                  Address is outside our {MAX_DELIVERY_RADIUS_MILES}-mile max
                  delivery radius · Message our team in your Inbox for options.
                </p>
              </>
            ) : (
              <button
                type="submit"
                form="sk-checkout-form"
                disabled={submitting || !pricing.meetsMinimum}
                className="w-full min-h-[48px] rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors disabled:opacity-55"
              >
                {submitting
                  ? 'Submitting Order…'
                  : !pricing.meetsMinimum
                  ? `Add ${formatCurrencyCents(
                      pricing.minimumShortfallCents
                    )} more ($50.00 min)`
                  : pricing.totalCents > 0
                  ? `Continue to payment · ${formatCurrencyCents(
                      pricing.totalCents
                    )}`
                  : 'Submit request'}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
