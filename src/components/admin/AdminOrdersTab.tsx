import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, ShoppingBag } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatCurrencyCents, formatEventDate } from '../../lib/validation';
import type {
  CustomerOrder,
  OrderStatus,
  OrderType,
  PaymentStatus,
} from '../../types';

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
  { value: 'paid_stripe', label: 'Paid (Stripe)' },
  { value: 'paid_venmo', label: 'Paid (Venmo)' },
  { value: 'paid_cash', label: 'Paid (Cash)' },
  { value: 'paid_other', label: 'Paid (Other)' },
  { value: 'refunded', label: 'Refunded' },
];

export const AdminOrdersTab: React.FC = () => {
  const { orders, updateOrderAdmin, adjustRewardsPoints } = useAppData();
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | OrderType>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [pointsDraft, setPointsDraft] = useState<Record<string, string>>({});

  const filtered = useMemo(
    () =>
      orders.filter((o) => {
        if (statusFilter !== 'all' && o.status !== statusFilter) return false;
        if (typeFilter !== 'all' && o.orderType !== typeFilter) return false;
        return true;
      }),
    [orders, statusFilter, typeFilter]
  );

  const handleSaveOrder = async (
    order: CustomerOrder,
    nextStatus: OrderStatus,
    nextPayment: PaymentStatus
  ) => {
    setBusyId(order.id);
    setError(null);
    setMessage(null);
    try {
      await updateOrderAdmin(order.id, {
        status: nextStatus,
        paymentStatus: nextPayment,
        adminNotes: notesDraft[order.id] ?? order.adminNotes ?? '',
        pointsAwarded: order.pointsAwarded ?? null,
      });
      setMessage(`Updated order ${order.orderNumber}.`);
    } catch {
      setError(`Could not update order ${order.orderNumber}.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleAwardPoints = async (order: CustomerOrder) => {
    if (!order.userId) {
      setError('This order was placed as a guest without a linked account.');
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
      await adjustRewardsPoints({
        userId: order.userId,
        customerName: order.customerName,
        email: order.email,
        deltaPoints: pts,
        note: `Order ${order.orderNumber} reward`,
      });
      await updateOrderAdmin(order.id, {
        status: order.status,
        paymentStatus: order.paymentStatus,
        adminNotes: notesDraft[order.id] ?? order.adminNotes ?? '',
        pointsAwarded: (order.pointsAwarded ?? 0) + pts,
      });
      setMessage(`Awarded +${pts} pts to ${order.customerName} for ${order.orderNumber}.`);
    } catch {
      setError('Unable to award loyalty points right now.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Orders &amp; Pop-Up Preorders
          </h2>
          <p className="mt-1 text-sm text-[#625A5C]">
            Confirm pickup or event preorders, track Venmo/in-person payments,
            and award loyalty points.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | OrderType)}
            aria-label="Filter orders by type"
            className="min-h-[40px] rounded-full border border-[#E8DFE0] bg-white px-4 text-xs font-semibold text-[#1F1D1E]"
          >
            <option value="all">All Types</option>
            <option value="menu_pickup">Menu Pickup</option>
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
          {filtered.map((order) => (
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
                  {order.preferredDate && (
                    <p className="text-xs text-[#625A5C]">
                      Preferred pickup: {formatEventDate(order.preferredDate)}
                    </p>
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
                      handleSaveOrder(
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
                      handleSaveOrder(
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
                    Total: {formatCurrencyCents(order.subtotalCents)}
                    {order.hasUnpricedItems ? ' (+ TBD items)' : ''}
                  </span>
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

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-[#E8DFE0] items-end">
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-semibold text-[#625A5C] mb-1">
                    Internal Admin Notes
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={notesDraft[order.id] ?? order.adminNotes ?? ''}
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
                      onClick={() =>
                        handleSaveOrder(order, order.status, order.paymentStatus)
                      }
                      className="min-h-[38px] px-4 rounded-xl bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#3A3537] disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                </div>

                <div className="md:col-span-6">
                  <label className="block text-[11px] font-semibold text-[#625A5C] mb-1">
                    Loyalty Points{' '}
                    {typeof order.pointsAwarded === 'number' &&
                    order.pointsAwarded > 0
                      ? `(${order.pointsAwarded} awarded)`
                      : ''}
                  </label>
                  {order.userId ? (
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
                  ) : (
                    <p className="text-xs text-[#8F8588] py-2">
                      Guest order (no linked account)
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
