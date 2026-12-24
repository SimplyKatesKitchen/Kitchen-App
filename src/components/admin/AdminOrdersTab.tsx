import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Briefcase,
  CheckCircle2,
  Home,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Printer,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatCurrencyCents, formatEventDate } from '../../lib/validation';
import {
  countWeeklyDeliveries,
  formatAddressSingleLine,
  getDeliveryLabelText,
  isCompleteSavedAddress,
} from '../../lib/delivery';
import { sendAdminPushNotification } from '../../lib/webPush';
import type {
  CustomerOrder,
  FulfillmentMethod,
  OrderStatus,
  OrderType,
  PaymentStatus,
} from '../../types';
import { PipelineTracker } from './AdminTelemetryKit';

const STATUS_OPTIONS: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'completed',
  'cancelled',
];

const PAYMENT_OPTIONS: Array<{ value: PaymentStatus; label: string }> = [
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'paid_square', label: 'Paid (Square)' },
  { value: 'paid_venmo', label: 'Paid (Venmo)' },
  { value: 'refunded', label: 'Refunded' },
];

interface AdminOrdersTabProps {
  initialFulfillmentFilter?: 'all' | FulfillmentMethod;
}

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({
  initialFulfillmentFilter = 'all',
}) => {
  const {
    siteConfig,
    orders,
    customers,
    rewardAwards,
    adminHealth,
    loadingMoreOrders,
    loadMoreOrders,
    getStaffNote,
    saveStaffNote,
    updateOrderAdmin,
    awardOrderPointsAtomic,
  } = useAppData();
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | OrderType>('all');
  const [fulfillmentFilter, setFulfillmentFilter] = useState<
    'all' | FulfillmentMethod
  >(initialFulfillmentFilter);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [pointsDraft, setPointsDraft] = useState<Record<string, string>>({});
  const [packingSlipOrder, setPackingSlipOrder] = useState<CustomerOrder | null>(
    null
  );

  useEffect(() => {
    setFulfillmentFilter(initialFulfillmentFilter);
  }, [initialFulfillmentFilter]);

  const weeklyDeliveries = useMemo(
    () => countWeeklyDeliveries(orders),
    [orders]
  );

  const customerByUid = useMemo(() => {
    const map = new Map(customers.map((c) => [c.uid, c]));
    return map;
  }, [customers]);

  const awardsByOrderId = useMemo(() => {
    const map = new Map<string, number>();
    rewardAwards.forEach((a) => {
      map.set(a.orderId, a.points);
    });
    return map;
  }, [rewardAwards]);

  const filtered = useMemo(
    () =>
      orders.filter((o) => {
        if (statusFilter !== 'all' && o.status !== statusFilter) return false;
        if (typeFilter !== 'all' && o.orderType !== typeFilter) return false;
        const method: FulfillmentMethod =
          o.fulfillmentMethod === 'delivery' ? 'delivery' : 'pickup';
        if (fulfillmentFilter !== 'all' && method !== fulfillmentFilter)
          return false;
        return true;
      }),
    [orders, statusFilter, typeFilter, fulfillmentFilter]
  );

  const handleSaveOrderStatus = async (
    order: CustomerOrder,
    nextStatus: OrderStatus,
    nextPayment: PaymentStatus
  ) => {
    setBusyId(order.id);
    setError(null);
    setMessage(null);
    if (!['pending','cancelled'].includes(nextStatus) && !nextPayment.startsWith('paid_') && nextPayment !== 'refunded' && order.subtotalCents !== 0) {
      setBusyId(null); setError('Verify payment before sending this order to the kitchen.'); return;
    }
    if (nextPayment !== order.paymentStatus && nextPayment.startsWith('paid_') &&
        !window.confirm('Have you verified receipt of ' + formatCurrencyCents(order.subtotalCents) + ' for ' + order.orderNumber + ' in ' + nextPayment.slice(5) + '?')) {
      setBusyId(null); return;
    }
    let reference:string|undefined
    if(nextPayment!==order.paymentStatus && nextPayment.startsWith('paid_')){
      reference=window.prompt('Enter the unique Square or Venmo transaction ID. Never enter card numbers.')?.trim().toUpperCase()
      if(!reference||!/^[A-Z0-9_-]{4,80}$/.test(reference)){setError('Use a transaction ID with 4–80 letters, numbers, underscores or hyphens.');setBusyId(null);return}
    }
    try {
      await updateOrderAdmin(order.id, {
        reference, expected: order.status+'|'+order.paymentStatus,
        status: nextStatus,
        paymentStatus: nextPayment,

      });
      setMessage(`Updated order ${order.orderNumber}.`);

      // Best-effort background push when order progresses for signed-in customers
      if (
        order.userId &&
        nextStatus !== order.status &&
        (nextStatus === 'confirmed' ||
          nextStatus === 'preparing' ||
          nextStatus === 'ready' ||
          nextStatus === 'completed')
      ) {
        const statusCopy: Record<
          'confirmed' | 'preparing' | 'ready' | 'completed',
          { title: string; body: string }
        > = {
          confirmed: {
            title: `Order ${order.orderNumber} Confirmed`,
            body: `Your Simply Kate's order is confirmed${order.pickupWindow ? ` for ${order.pickupWindow}` : ''}.`,
          },
          preparing: {
            title: `Preparing Order ${order.orderNumber}`,
            body: `Kate's kitchen is preparing your fresh order now!`,
          },
          ready: {
            title: `Order ${order.orderNumber} Is Ready for Pickup!`,
            body: `Your fresh order is ready${order.pickupWindow ? ` (${order.pickupWindow})` : ''}. Tap to view pickup details.`,
          },
          completed: {
            title: `Thanks for Picking Up ${order.orderNumber}!`,
            body: `Enjoy your meals from Simply Kate's! Tap to view rewards & reorder anytime.`,
          },
        };
        const copy = statusCopy[nextStatus];
        void sendAdminPushNotification({
          title: copy.title,
          body: copy.body,
          route: 'account',
          topic: 'orders',
          targetUids: [order.userId],
          tag: `order-${order.id.slice(0, 32)}`,
          urgency: nextStatus === 'ready' ? 'high' : 'normal',
        });
      }
    } catch {
      setError(`Could not update order ${order.orderNumber}. Check for a duplicate receipt or refresh.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePrivateNote = async (order: CustomerOrder) => {
    setBusyId(order.id);
    setError(null);
    setMessage(null);
    const currentNote =
      notesDraft[order.id] ?? getStaffNote('orders', order.id, order.adminNotes);
    try {
      await saveStaffNote('orders', order.id, currentNote);
      setMessage(`Saved private staff note for ${order.orderNumber}.`);
    } catch {
      setError(`Could not save staff note for ${order.orderNumber}.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleAwardPoints = async (order: CustomerOrder) => {
    if (!['paid_square','paid_venmo'].includes(order.paymentStatus) || order.status === 'cancelled') {
      setError('Verify payment on an active order first.'); return;
    }
    if (!order.userId) {
      setError('This order was placed as a guest without a linked account.');
      return;
    }
    if (
      awardsByOrderId.has(order.id) ||
      (typeof order.pointsAwarded === 'number' && order.pointsAwarded > 0)
    ) {
      setError('Loyalty points have already been awarded for this order.');
      return;
    }
    const pts = Math.round(Number(pointsDraft[order.id] ?? '10'));
    if (!Number.isFinite(pts) || pts <= 0 || pts > 5000) {
      setError('Enter a points value between 1 and 5,000.');
      return;
    }
    setBusyId(order.id);
    setError(null);
    setMessage(null);
    try {
      await awardOrderPointsAtomic({
        orderId: order.id,
        orderNumber: order.orderNumber,
        userId: order.userId,
        customerName: order.customerName,
        email: order.email,
        points: pts,
      });
      setMessage(
        `Atomically awarded +${pts} pts to ${order.customerName} for ${order.orderNumber} (recorded in rewards ledger).`
      );
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to award loyalty points right now.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const buildSmsHref = (order: CustomerOrder): string => {
    const digits = (order.phone || '').replace(/[^+\d]/g, '');
    const pickupParts = [
      order.eventTitle ? `at ${order.eventTitle}` : '',
      order.preferredDate ? `on ${formatEventDate(order.preferredDate)}` : '',
      order.pickupWindow ? `(${order.pickupWindow})` : '',
    ]
      .filter(Boolean)
      .join(' ');
    const statusText =
      order.status === 'ready'
        ? `is ready for pickup${pickupParts ? ` ${pickupParts}` : ''}!`
        : `has been confirmed by ${siteConfig.businessName}${
            pickupParts ? ` for ${pickupParts}` : ''
          }.`;
    const body = `Hi ${order.customerName}! Your ${siteConfig.businessName} order ${order.orderNumber} ${statusText}`;
    return `sms:${digits}?body=${encodeURIComponent(body)}`;
  };

  const buildEmailHref = (order: CustomerOrder): string => {
    const subject = `${siteConfig.businessName} — Order ${order.orderNumber} Update`;
    const lines: string[] = [
      `Hi ${order.customerName},`,
      '',
      `Here is your update for ${siteConfig.businessName} order ${order.orderNumber} (Status: ${order.status.toUpperCase()}):`,
      '',
      ...order.items.map((item) => {
        const linePrice =
          typeof item.unitPriceCents === 'number'
            ? formatCurrencyCents(item.unitPriceCents * item.quantity)
            : item.priceLabel || 'TBD';
        return `• ${item.quantity}× ${item.name} — ${linePrice}`;
      }),
      '',
      `Estimated Total: ${formatCurrencyCents(order.subtotalCents)}${
        order.hasUnpricedItems ? ' (+ TBD items)' : ''
      }`,
    ];
    if (order.eventTitle) lines.push(`Event: ${order.eventTitle}`);
    lines.push(
      `Fulfillment: ${
        order.fulfillmentMethod === 'delivery'
          ? 'Monday Delivery'
          : 'Monday Pickup'
      }`
    );
    if (order.fulfillmentMethod === 'delivery' && order.deliveryAddress) {
      lines.push(
        `Delivery Address (${getDeliveryLabelText(order.deliveryAddressLabel)}): ${formatAddressSingleLine(order.deliveryAddress)}`
      );
    }
    if (order.preferredDate)
      lines.push(
        `${order.fulfillmentMethod === 'delivery' ? 'Delivery' : 'Pickup'} Date: ${formatEventDate(order.preferredDate)}`
      );
    if (order.pickupWindow) lines.push(`Window: ${order.pickupWindow}`);
    if (siteConfig.stripePaymentLinkUrl) {
      lines.push('', `Pay by Card (Square): ${siteConfig.stripePaymentLinkUrl}`);
    }
    if (siteConfig.venmoUrl) {
      lines.push(`Pay via Venmo: ${siteConfig.venmoUrl}`);
    }
    if (siteConfig.paymentInstructions) {
      lines.push('', siteConfig.paymentInstructions);
    }
    lines.push('', `Thank you!`, `— ${siteConfig.businessName}`);
    return `mailto:${encodeURIComponent(order.email)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(lines.join('\n'))}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Orders &amp; Pop-Up Preorders
          </h2>
          <p className="mt-1 text-sm text-[#625A5C]">
            Verify order estimates, confirm Square/Venmo payments, save
            admin-only staff notes, and award loyalty points once per order.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={fulfillmentFilter}
            onChange={(e) =>
              setFulfillmentFilter(e.target.value as 'all' | FulfillmentMethod)
            }
            aria-label="Filter orders by fulfillment method"
            className="min-h-[40px] rounded-full border border-[#EBC8D3] bg-[#FDF3F5] px-4 text-xs font-semibold text-[#1F1D1E]"
          >
            <option value="all">Pickup &amp; Delivery</option>
            <option value="delivery">Monday Delivery Only</option>
            <option value="pickup">Pickup Only</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | OrderType)}
            aria-label="Filter orders by type"
            className="min-h-[40px] rounded-full border border-[#EBC8D3] bg-white px-4 text-xs font-semibold text-[#1F1D1E]"
          >
            <option value="all">All Types</option>
            <option value="menu_pickup">Weekly Menu</option>
            <option value="popup_preorder">Pop-Up Preorder</option>
            <option value="meal_prep">Meal Prep</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
            aria-label="Filter orders by status"
            className="min-h-[40px] rounded-full border border-[#E8DFE0] bg-white px-4 text-xs font-semibold text-[#1F1D1E]"
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st} className="capitalize">
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Weekly Monday Deliveries Counter Strip */}
      <div className="rounded-3xl bg-[#1B1718] text-white border border-[#EBC8D3]/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#C91852]/20 border border-[#F6B3C7]/35 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5 text-[#F6B3C7]" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#F6B3C7]">
              Monday Deliveries Required · {weeklyDeliveries.targetMondayLabel}
            </p>
            <p className="mt-0.5 text-sm text-[#E8D7DC]">
              <strong className="admin-digital-digits text-xl text-white mr-1.5">
                {weeklyDeliveries.thisWeekDeliveries}
              </strong>
              deliveries this week ({weeklyDeliveries.thisWeekWithinRadius}{' '}
              within 15 mi · {weeklyDeliveries.thisWeekExtendedRadius} over 15
              mi) · {weeklyDeliveries.thisWeekPickupCount} pickups
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              setFulfillmentFilter(
                fulfillmentFilter === 'delivery' ? 'all' : 'delivery'
              )
            }
            className={`min-h-[38px] px-4 rounded-full text-xs font-semibold transition-colors ${
              fulfillmentFilter === 'delivery'
                ? 'bg-[#C91852] text-white'
                : 'bg-white/10 border border-white/20 text-white hover:bg-white/20'
            }`}
          >
            {fulfillmentFilter === 'delivery'
              ? 'Showing Deliveries (Show All)'
              : 'Filter to Deliveries'}
          </button>
        </div>
      </div>

      {adminHealth.orders.error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141] flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Orders query issue: {adminHealth.orders.error}</span>
        </div>
      )}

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

      <PipelineTracker
        title="Order Stage Tracker"
        subtitle="Live breakdown across active orders from new requests through pickup completion."
        stages={[
          {
            label: 'Pending',
            count: orders.filter((o) => o.status === 'pending').length,
            tone: 'rose',
          },
          {
            label: 'Confirmed',
            count: orders.filter((o) => o.status === 'confirmed').length,
            tone: 'berry',
          },
          {
            label: 'Preparing',
            count: orders.filter((o) => o.status === 'preparing').length,
            tone: 'berry',
          },
          {
            label: 'Ready',
            count: orders.filter((o) => o.status === 'ready').length,
            tone: 'sage',
          },
          {
            label: 'Completed',
            count: orders.filter((o) => o.status === 'completed').length,
            tone: 'charcoal',
          },
        ]}
      />

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl p-10 text-center space-y-2">
          <ShoppingBag className="w-8 h-8 text-[#C91852] mx-auto stroke-[1.5]" />
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            No matching orders yet
          </h3>
          <p className="text-sm text-[#625A5C]">
            Customer pickup orders and pop-up preorders will appear here as soon
            as they are submitted.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const ledgerPts = awardsByOrderId.get(order.id);
            const awardedPoints =
              ledgerPts ??
              (typeof order.pointsAwarded === 'number' && order.pointsAwarded > 0
                ? order.pointsAwarded
                : 0);
            const isAlreadyAwarded = awardedPoints > 0;
            const currentStaffNote =
              notesDraft[order.id] ??
              getStaffNote('orders', order.id, order.adminNotes);
            const hasLegacyNote =
              typeof order.adminNotes === 'string' &&
              order.adminNotes.trim().length > 0;

            const linkedProfile = order.userId
              ? customerByUid.get(order.userId)
              : undefined;
            const isDeliveryOrder = order.fulfillmentMethod === 'delivery';

            return (
              <article
                key={order.id}
                className="bg-white border border-[#E8DFE0] rounded-3xl p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-sans text-base font-semibold text-[#1F1D1E] tabular-nums">
                        {order.orderNumber}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                          isDeliveryOrder
                            ? 'bg-[#C91852] text-white'
                            : 'bg-[#1B1718] text-white'
                        }`}
                      >
                        {isDeliveryOrder ? (
                          <Truck className="w-3 h-3" />
                        ) : (
                          <Store className="w-3 h-3" />
                        )}
                        <span>
                          {isDeliveryOrder ? 'Monday Delivery' : 'Pickup'}
                        </span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FDF3F5] text-[#C91852] text-[11px] font-semibold capitalize">
                        {order.orderType.replace('_', ' ')}
                      </span>
                      {order.eventTitle && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2E6] text-[#3C4D20] text-[11px] font-semibold">
                          {order.eventTitle}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#1F1D1E]">
                      {order.customerName}{' '}
                      <span className="text-[#625A5C]">
                        · {order.email} · {order.phone}
                      </span>
                    </p>
                    {(order.preferredDate || order.pickupWindow) && (
                      <p className="text-xs text-[#625A5C]">
                        {order.preferredDate
                          ? `${isDeliveryOrder ? 'Delivery' : 'Pickup'} date: ${formatEventDate(order.preferredDate)}`
                          : ''}
                        {order.preferredDate && order.pickupWindow ? ' · ' : ''}
                        {order.pickupWindow ? `Window: ${order.pickupWindow}` : ''}
                      </p>
                    )}

                    {/* Delivery Address & Radius Verification */}
                    {isDeliveryOrder && order.deliveryAddress && (
                      <div className="mt-2 rounded-xl bg-[#FDF3F5] border border-[#EBC8D3] px-3 py-2 text-xs space-y-1">
                        <p className="font-semibold text-[#1F1D1E] flex flex-wrap items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#C91852] shrink-0" />
                          <span>
                            {getDeliveryLabelText(order.deliveryAddressLabel)}:{' '}
                            {formatAddressSingleLine(order.deliveryAddress)}
                          </span>
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          {typeof order.deliveryDistanceMiles === 'number' && (
                            <span
                              className={`px-2 py-0.5 rounded-full font-semibold ${
                                order.deliveryOutsideRadius
                                  ? 'bg-white text-[#A51141] border border-[#EBC8D3]'
                                  : 'bg-[#EEF2E6] text-[#3C4D20]'
                              }`}
                            >
                              ~{order.deliveryDistanceMiles.toFixed(1)} mi ·{' '}
                              {order.deliveryOutsideRadius
                                ? 'Over 15 mi (+$10 fee)'
                                : 'Within 15 mi'}
                            </span>
                          )}
                          <span className="text-[#5C5255] font-medium">
                            {order.deliveryRadiusVerifiedFromProfile
                              ? '✓ Matched customer profile address'
                              : 'Entered at checkout'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Linked Customer Saved Profile Addresses (Home / Work) */}
                    {linkedProfile &&
                      (isCompleteSavedAddress(linkedProfile.homeAddress) ||
                        isCompleteSavedAddress(linkedProfile.workAddress)) && (
                        <div className="mt-1.5 text-[11px] text-[#5C5255] flex flex-wrap items-center gap-x-3 gap-y-1">
                          {isCompleteSavedAddress(linkedProfile.homeAddress) && (
                            <span className="inline-flex items-center gap-1">
                              <Home className="w-3 h-3 text-[#C91852]" />
                              <strong>Profile Home:</strong>{' '}
                              {formatAddressSingleLine(linkedProfile.homeAddress)}
                            </span>
                          )}
                          {isCompleteSavedAddress(linkedProfile.workAddress) && (
                            <span className="inline-flex items-center gap-1">
                              <Briefcase className="w-3 h-3 text-[#4E632B]" />
                              <strong>Profile Work:</strong>{' '}
                              {formatAddressSingleLine(linkedProfile.workAddress)}
                            </span>
                          )}
                        </div>
                      )}

                    {order.notes && (
                      <p className="text-xs text-[#5C5255] bg-[#FCF9F7] border border-[#E8DFE0] rounded-xl px-3 py-2 mt-2">
                        Customer note: {order.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={order.status}
                      disabled={busyId === order.id}
                      onChange={(e) =>
                        handleSaveOrderStatus(
                          order,
                          e.target.value as OrderStatus,
                          order.paymentStatus
                        )
                      }
                      aria-label={`Order status for ${order.orderNumber}`}
                      className="min-h-[38px] rounded-full border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-xs font-semibold capitalize"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <select
                      value={order.paymentStatus}
                      disabled={busyId === order.id}
                      onChange={(e) =>
                        handleSaveOrderStatus(
                          order,
                          order.status,
                          e.target.value as PaymentStatus
                        )
                      }
                      aria-label={`Payment status for ${order.orderNumber}`}
                      className="min-h-[38px] rounded-full border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-xs font-semibold capitalize"
                    >
                      {PAYMENT_OPTIONS.map((pt) => (
                        <option key={pt.value} value={pt.value}>
                          {pt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {order.paymentStatus === 'unpaid' && order.status !== 'cancelled' && (
                  <div className="rounded-xl bg-[#FCF9F7] border border-[#E8DFE0] px-3.5 py-2 text-[11px] text-[#5C5255] flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#C91852] shrink-0" />
                    <span>
                      Verify the amount and order number in Square or Venmo before marking paid. Unpaid orders stay out of prep.
                    </span>
                  </div>
                )}

                <div className="border-t border-[#E8DFE0] pt-4">
                  <ul className="space-y-1 text-xs text-[#5C5255]">
                    {order.items.map((item) => (
                      <li
                        key={`${order.id}-${item.menuItemId}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <span>
                          {item.quantity}× {item.name}
                        </span>
                        <span className="tabular-nums font-medium">
                          {typeof item.unitPriceCents === 'number'
                            ? formatCurrencyCents(item.unitPriceCents * item.quantity)
                            : item.priceLabel || 'TBD'}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 pt-2 border-t border-[#E8DFE0] text-sm font-semibold text-[#1F1D1E] tabular-nums flex flex-wrap items-center gap-2">
                    <span>
                      {order.paymentStatus === 'unpaid' ? 'Estimated Total: ' : 'Total: '}
                      {formatCurrencyCents(order.subtotalCents)}
                      {order.hasUnpricedItems ? ' (+ TBD items)' : ''}
                    </span>
                    {isDeliveryOrder && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FDF3F5] border border-[#EBC8D3] text-[#982043] text-[11px] font-semibold">
                        Delivery:{' '}
                        {!order.deliveryFeeCents
                          ? 'FREE'
                          : formatCurrencyCents(order.deliveryFeeCents)}
                      </span>
                    )}
                    {order.promoCode && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2E6] text-[#3C4D20] text-[11px] font-semibold font-mono">
                        Promo {order.promoCode}
                        {typeof order.discountCents === 'number' && order.discountCents > 0
                          ? ` (−${formatCurrencyCents(order.discountCents)})`
                          : ''}
                      </span>
                    )}
                  </p>
                </div>

                {/* One-tap Customer Comms & Packing Slip */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8DFE0]">
                  {order.phone && (
                    <a
                      href={buildSmsHref(order)}
                      className="min-h-[34px] px-3.5 rounded-full bg-[#EEF2E6] border border-[#CBD6B6] text-[#3C4D20] text-xs font-semibold hover:bg-[#E2EAD5] transition-colors inline-flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>
                        {order.status === 'ready' ? 'Text Ready (SMS)' : 'Text Customer'}
                      </span>
                    </a>
                  )}
                  {order.email && (
                    <a
                      href={buildEmailHref(order)}
                      className="min-h-[34px] px-3.5 rounded-full bg-[#FDF3F5] border border-[#EBC8D3] text-[#C91852] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors inline-flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Email Confirmation</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setPackingSlipOrder(order)}
                    className="min-h-[34px] px-3.5 rounded-full border border-[#E8DFE0] bg-white text-[#1F1D1E] text-xs font-semibold hover:bg-[#FCF9F7] transition-colors inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Packing Slip</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-[#E8DFE0] items-end">
                  <div className="md:col-span-6">
                    <label className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#625A5C] mb-1">
                      <Lock className="w-3 h-3 text-[#4E632B]" />
                      <span>Private Staff Note (Admin Only)</span>
                      {hasLegacyNote && (
                        <span className="text-[10px] font-semibold text-[#A51141] bg-[#FDF3F5] px-2 py-0.5 rounded-full">
                          Legacy — save to move to private vault
                        </span>
                      )}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={currentStaffNote}
                        onChange={(e) =>
                          setNotesDraft((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        placeholder="Pickup time, Venmo handle confirmed…"
                        className="flex-1 min-h-[38px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs"
                      />
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleSavePrivateNote(order)}
                        className="min-h-[38px] px-4 rounded-xl bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#3A3537] disabled:opacity-50"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <div className="md:col-span-6">
                    <label className="block text-[11px] font-semibold text-[#625A5C] mb-1">
                      Loyalty Points (At-Most-Once Ledger)
                    </label>
                    {!order.userId ? (
                      <p className="text-xs text-[#8F8588] py-2">
                        Guest order (no linked account)
                      </p>
                    ) : isAlreadyAwarded ? (
                      <div className="min-h-[38px] px-3.5 rounded-xl bg-[#EEF2E6] border border-[#CBD6B6] text-[#3C4D20] text-xs font-semibold inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>
                          Awarded +{awardedPoints} pts · Locked in Ledger
                        </span>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={1}
                          max={5000}
                          value={pointsDraft[order.id] ?? '10'}
                          onChange={(e) =>
                            setPointsDraft((prev) => ({
                              ...prev,
                              [order.id]: e.target.value,
                            }))
                          }
                          aria-label={`Points to award for ${order.orderNumber}`}
                          className="w-24 min-h-[38px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs tabular-nums"
                        />
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleAwardPoints(order)}
                          className="min-h-[38px] px-4 rounded-xl bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>Award Points</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          {adminHealth.orders.truncated && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] px-5 py-4">
              <p className="text-xs text-[#625A5C]">
                Showing the most recent <strong className="text-[#1F1D1E]">{orders.length}</strong> orders. Load older records for full history and analytics.
              </p>
              <button
                type="button"
                disabled={loadingMoreOrders}
                onClick={() => loadMoreOrders()}
                className="min-h-[38px] px-5 rounded-full bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#3A3537] disabled:opacity-50"
              >
                {loadingMoreOrders ? 'Loading…' : 'Load More Orders'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Printable Packing Slip Modal */}
      {packingSlipOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm print:static print:bg-white print:p-0"
          role="dialog"
          aria-modal="true"
          aria-label={`Packing slip for ${packingSlipOrder.orderNumber}`}
        >
          <div className="w-full max-w-lg bg-white rounded-3xl border border-[#E8DFE0] p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto print:border-0 print:rounded-none print:max-h-none print:shadow-none">
            <div className="flex items-start justify-between gap-4 border-b border-[#E8DFE0] pb-4">
              <div>
                <p className="text-xs font-semibold text-[#C91852]">
                  {siteConfig.businessName} · Kitchen Packing Slip
                </p>
                <h3 className="font-display text-3xl font-semibold text-[#1F1D1E] tabular-nums">
                  {packingSlipOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPackingSlipOrder(null)}
                className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center text-[#5C5255] hover:bg-[#FDF3F5] print:hidden"
                aria-label="Close packing slip"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-[#FCF9F7] border border-[#E8DFE0] rounded-2xl p-4">
              <div>
                <p className="text-[#625A5C]">Customer</p>
                <p className="font-semibold text-[#1F1D1E] mt-0.5">
                  {packingSlipOrder.customerName}
                </p>
                <p className="text-[#5C5255]">{packingSlipOrder.phone}</p>
              </div>
              <div>
                <p className="text-[#625A5C]">Fulfillment</p>
                <p className="font-semibold text-[#1F1D1E] capitalize mt-0.5">
                  {packingSlipOrder.fulfillmentMethod === 'delivery'
                    ? 'Monday Delivery'
                    : packingSlipOrder.orderType.replace('_', ' ')}
                </p>
                {packingSlipOrder.eventTitle && (
                  <p className="text-[#4E632B] font-medium">
                    {packingSlipOrder.eventTitle}
                  </p>
                )}
                {packingSlipOrder.preferredDate && (
                  <p className="text-[#5C5255]">
                    {formatEventDate(packingSlipOrder.preferredDate)}
                  </p>
                )}
                {packingSlipOrder.pickupWindow && (
                  <p className="text-[#5C5255] font-medium">
                    {packingSlipOrder.pickupWindow}
                  </p>
                )}
                {packingSlipOrder.fulfillmentMethod === 'delivery' &&
                  packingSlipOrder.deliveryAddress && (
                    <p className="text-[#C91852] font-semibold mt-1">
                      {getDeliveryLabelText(
                        packingSlipOrder.deliveryAddressLabel
                      )}
                      : {formatAddressSingleLine(packingSlipOrder.deliveryAddress)}
                    </p>
                  )}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#1F1D1E] mb-2">
                Item Checklist
              </p>
              <ul className="divide-y divide-[#E8DFE0] border border-[#E8DFE0] rounded-2xl">
                {packingSlipOrder.items.map((item) => (
                  <li
                    key={`slip-${item.menuItemId}`}
                    className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-4 h-4 rounded border border-[#1F1D1E] inline-block shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-medium text-[#1F1D1E]">
                        <strong>{item.quantity}×</strong> {item.name}
                      </span>
                    </div>
                    <span className="text-xs text-[#5C5255] tabular-nums">
                      {typeof item.unitPriceCents === 'number'
                        ? formatCurrencyCents(item.unitPriceCents * item.quantity)
                        : item.priceLabel || 'TBD'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {packingSlipOrder.notes && (
              <div className="rounded-2xl border border-[#EBC8D3] bg-[#FDF3F5] p-4">
                <p className="text-xs font-semibold text-[#A51141]">
                  Allergies / Customer Notes
                </p>
                <p className="text-sm text-[#1F1D1E] mt-1">
                  {packingSlipOrder.notes}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between text-sm font-semibold text-[#1F1D1E] pt-2 border-t border-[#E8DFE0] tabular-nums">
              <span>
                Total: {formatCurrencyCents(packingSlipOrder.subtotalCents)}
                {packingSlipOrder.hasUnpricedItems ? ' (+ TBD)' : ''}
              </span>
              <span className="text-xs capitalize text-[#4E632B]">
                {packingSlipOrder.paymentStatus.replace('_', ' ')}
              </span>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 print:hidden">
              <button
                type="button"
                onClick={() => setPackingSlipOrder(null)}
                className="min-h-[42px] px-5 rounded-full border border-[#E8DFE0] text-xs font-semibold text-[#1F1D1E]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[42px] px-6 rounded-full bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Packing Slip</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
