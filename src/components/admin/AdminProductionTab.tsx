import {Dispatch} from './Dispatch'
import {pickupDay,today} from '../../lib/fulfillment'
import {Grocery} from './Grocery'
import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  UtensilsCrossed,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatCurrencyCents, formatEventDate } from '../../lib/validation';
import { formatAddressSingleLine } from '../../lib/delivery';
import type { OrderType } from '../../types';
import { DigitalReadout } from './AdminTelemetryKit';

const ACTIVE_PREP_STATUSES = new Set(['confirmed', 'preparing']);

interface DishSummary {
  key: string;
  name: string;
  totalQty: number;
  breakdowns: Array<{
    orderNumber: string;
    customerName: string;
    qty: number;
    status: string;
    preferredDate?: string | null;
    eventTitle?: string | null;
    notes?: string | null;
  }>;
}

export const AdminProductionTab: React.FC = () => {
  const { orders,events } = useAppData();
  const [day,chooseDay]=useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | OrderType>('all');
  const [eventFilter, setEventFilter] = useState<string>('all');
  const [includeReady, setIncludeReady] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const eventOptions = useMemo(() => {
    const names = new Set<string>();
    orders.forEach((o) => {
      if (o.eventTitle) names.add(o.eventTitle);
    });
    return Array.from(names).sort();
  }, [orders]);

  const activeOrders = useMemo(
    () =>
      orders.filter((o) => {
        const statusOk =
          ACTIVE_PREP_STATUSES.has(o.status) ||
          (includeReady && o.status === 'ready');
        if (!(o.paymentStatus.startsWith('paid_') || (o.paymentStatus === 'unpaid' && o.subtotalCents === 0 && !o.hasUnpricedItems && !!o.promoId)) || !statusOk) return false;
        if(day && pickupDay(o,events)!==day)return false;
        if (typeFilter !== 'all' && o.orderType !== typeFilter) return false;
        if (eventFilter !== 'all' && o.eventTitle !== eventFilter) return false;
        return true;
      }),
    [orders, day, events, typeFilter, eventFilter, includeReady]
  );

  const dishTotals = useMemo<DishSummary[]>(() => {
    const map = new Map<string, DishSummary>();
    activeOrders.forEach((order) => {
      order.items.forEach((item) => {
        const key = item.menuItemId || item.name.toLowerCase();
        const existing = map.get(key) || {
          key,
          name: item.name,
          totalQty: 0,
          breakdowns: [],
        };
        existing.totalQty += item.quantity;
        existing.breakdowns.push({
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          qty: item.quantity,
          status: order.status,
          preferredDate: order.preferredDate,
          eventTitle: order.eventTitle,
          notes: order.notes,
        });
        map.set(key, existing);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.totalQty - a.totalQty);
  }, [activeOrders]);

  const totalUnits = useMemo(
    () => dishTotals.reduce((sum, d) => sum + d.totalQty, 0),
    [dishTotals]
  );

  const totalRevenueCents = useMemo(
    () => activeOrders.reduce((sum, o) => sum + (o.subtotalCents || 0), 0),
    [activeOrders]
  );

  const handleCopyChecklist = async () => {
    if (dishTotals.length === 0) return;
    const lines = [
      `SIMPLY KATE'S KITCHEN PREP SHEET (${activeOrders.length} active orders · ${totalUnits} total items)`,
      '',
      ...dishTotals.map(
        (d) =>
          `[ ] ${d.totalQty}x ${d.name} (${d.breakdowns
            .map((b) => `${b.customerName} x${b.qty}`)
            .join(', ')})`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setFeedback('Prep checklist copied to clipboard.');
    } catch {
      setFeedback('Unable to copy automatically — please copy manually.');
    }
  };

  const handleExportCsv = () => {
    if (activeOrders.length === 0) return;
    const escapeCsv = (val: string | number | null | undefined) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };
    const header = [
      'Order Number',
      'Fulfillment',
      'Delivery Address',
      'Type',
      'Event',
      'Status',
      'Payment',
      'Customer',
      'Email',
      'Phone',
      'Preferred Date',
      'Item',
      'Qty',
      'Order Total',
      'Notes',
    ];
    const rows: string[] = [header.map(escapeCsv).join(',')];
    activeOrders.forEach((order) => {
      order.items.forEach((item) => {
        rows.push(
          [
            order.orderNumber,
            order.fulfillmentMethod === 'delivery' ? 'Monday Delivery' : 'Monday Pickup',
            order.fulfillmentMethod === 'delivery'
              ? formatAddressSingleLine(order.deliveryAddress)
              : '',
            order.orderType,
            order.eventTitle || '',
            order.status,
            order.paymentStatus,
            order.customerName,
            order.email,
            order.phone,
            order.preferredDate || '',
            item.name,
            item.quantity,
            (order.subtotalCents / 100).toFixed(2),
            order.notes || '',
          ]
            .map(escapeCsv)
            .join(',')
        );
      });
    });

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `simply-kates-prep-sheet-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedback('Downloaded prep sheet CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Kitchen Prep &amp; Production Sheet
          </h2>
          <p className="mt-1 text-sm text-[#625A5C]">
            Real-time dish counts aggregated from active customer orders and
            pop-up preorders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={dishTotals.length === 0}
            onClick={handleCopyChecklist}
            className="min-h-[40px] px-4 rounded-full border border-[#E8DFE0] bg-white text-xs font-semibold text-[#1F1D1E] hover:bg-[#FDF3F5] inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Prep Checklist</span>
          </button>
          <button
            type="button"
            disabled={activeOrders.length === 0}
            onClick={handleExportCsv}
            className="min-h-[40px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#3A3537] inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-xs text-[#3C4D20] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#4E4649] bg-white border border-[#EBC8D3] rounded-full pl-3.5 pr-2 py-1">
          <span>Pickup date</span>
          <input
            type="date"
            className="min-h-[34px] rounded-full px-2.5 text-xs font-medium text-[#1B1718] bg-[#FCF7F6] border border-[#E8DFE0]"
            value={day}
            onChange={(e) => chooseDay(e.target.value)}
          />
        </label>
        <button
          type="button"
          onClick={() => chooseDay(today())}
          className={`min-h-[40px] px-4 rounded-full text-xs font-semibold transition-colors ${
            day === today()
              ? 'bg-[#C91852] text-white'
              : 'bg-white border border-[#EBC8D3] text-[#1B1718] hover:bg-[#FDF3F5]'
          }`}
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => chooseDay('')}
          className={`min-h-[40px] px-4 rounded-full text-xs font-semibold transition-colors ${
            day === ''
              ? 'bg-[#1B1718] text-white'
              : 'bg-white border border-[#EBC8D3] text-[#1B1718] hover:bg-[#FDF3F5]'
          }`}
        >
          All dates
        </button>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | OrderType)}
          aria-label="Filter prep sheet by order type"
          className="min-h-[40px] rounded-full border border-[#E8DFE0] bg-white px-4 text-xs font-semibold text-[#1F1D1E]"
        >
          <option value="all">All Order Types</option>
          <option value="menu_pickup">Menu Pickup</option>
          <option value="popup_preorder">Pop-Up Preorder</option>
          <option value="meal_prep">Meal Prep</option>
        </select>

        {eventOptions.length > 0 && (
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            aria-label="Filter prep sheet by pop-up event"
            className="min-h-[40px] rounded-full border border-[#E8DFE0] bg-white px-4 text-xs font-semibold text-[#1F1D1E]"
          >
            <option value="all">All Pop-Up Events</option>
            {eventOptions.map((ev) => (
              <option key={ev} value={ev}>
                {ev}
              </option>
            ))}
          </select>
        )}

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#5C5255] cursor-pointer px-2">
          <input
            type="checkbox"
            checked={includeReady}
            onChange={(e) => setIncludeReady(e.target.checked)}
            className="w-4 h-4 accent-[#C91852]"
          />
          <span>Include &ldquo;Ready&rdquo; orders</span>
        </label>
      </div>

      {/* Summary Cards — Digital Console */}
      <section className="admin-command-banner rounded-3xl p-4 sm:p-5 text-white border border-[#EBC8D3]/25">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <DigitalReadout
            label="Active Orders to Prep"
            value={activeOrders.length}
            detail="Payment-verified tickets"
            tone="rose"
            dark
          />
          <DigitalReadout
            label="Total Dishes / Units"
            value={totalUnits}
            detail="Combined portions to cook"
            tone="berry"
            dark
          />
          <DigitalReadout
            label="Queued Order Value"
            value={formatCurrencyCents(totalRevenueCents)}
            detail="Active prep batch value"
            tone="sage"
            dark
          />
        </div>
      </section>

      <Dispatch orders={activeOrders}/>
      <Grocery orders={activeOrders}/>
      {dishTotals.length === 0 ? (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl p-10 text-center space-y-2">
          <ClipboardList className="w-8 h-8 text-[#C91852] mx-auto stroke-[1.5]" />
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Kitchen prep queue is clear
          </h3>
          <p className="text-sm text-[#625A5C]">
            Payment-verified, confirmed and preparing orders automatically tally here by
            dish so you know exact quantities to cook.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {dishTotals.map((dish) => (
            <article
              key={dish.key}
              className="bg-white border border-[#E8DFE0] rounded-3xl p-5 sm:p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] flex items-center justify-center shrink-0">
                    <UtensilsCrossed className="w-4 h-4 text-[#C91852]" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#1F1D1E] truncate">
                    {dish.name}
                  </h3>
                </div>
                <div className="px-4 py-1.5 rounded-full bg-[#1B1718] text-white text-sm font-semibold tabular-nums shrink-0">
                  {dish.totalQty}× to prep
                </div>
              </div>

              <div className="border-t border-[#E8DFE0] pt-3 space-y-2">
                {dish.breakdowns.map((b, idx) => (
                  <div
                    key={`${dish.key}-${b.orderNumber}-${idx}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs bg-[#FCF9F7] border border-[#E8DFE0]/80 rounded-xl px-3.5 py-2.5"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-[#1F1D1E]">
                        {b.qty}× · {b.customerName}{' '}
                        <span className="font-normal text-[#8F8588] tabular-nums">
                          ({b.orderNumber})
                        </span>
                      </p>
                      {b.notes && (
                        <p className="text-[11px] text-[#A51141]">
                          Note: {b.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#625A5C]">
                      {b.eventTitle && (
                        <span className="px-2 py-0.5 rounded-full bg-[#EEF2E6] text-[#3C4D20] font-medium">
                          {b.eventTitle}
                        </span>
                      )}
                      {b.preferredDate && (
                        <span>Pickup: {formatEventDate(b.preferredDate)}</span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8DFE0] capitalize font-semibold">
                        {b.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
