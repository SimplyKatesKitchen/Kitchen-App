import {Finance} from './Finance'
import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  Star,
  TrendingUp,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatCurrencyCents } from '../../lib/validation';
import type { AdminCollectionKey } from '../../types';
import {
  DigitalBarChart,
  DigitalReadout,
  RadialGauge,
  SegmentedMeter,
  type DigitalBarItem,
} from './AdminTelemetryKit';

const COVERAGE_ITEMS: Array<{ key: AdminCollectionKey; label: string }> = [
  { key: 'orders', label: 'Orders' },
  { key: 'giftCards', label: 'Gift Cards' },
  { key: 'inquiries', label: 'Catering Inquiries' },
  { key: 'eventRsvps', label: 'Event RSVPs' },
  { key: 'subscriptions', label: 'Meal Prep Subs' },
];

export const AdminAnalyticsTab: React.FC = () => {
  const {
    orders,
    giftCards,
    inquiries,
    subscriptions,
    customers,
    reviews,
    eventRsvps,
    adminHealth,
    loadingMoreOrders,
    loadingMoreGiftCards,
    loadMoreOrders,
    loadMoreGiftCards,
  } = useAppData();
  const [feedback, setFeedback] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const paidOrders = validOrders.filter((o) =>
      o.paymentStatus.startsWith('paid_')
    );
    const unpaidOrders = validOrders.filter((o) => o.paymentStatus === 'unpaid');
    const paidGiftCards = giftCards.filter((g) =>
      g.paymentStatus.startsWith('paid_')
    );

    // Separate revenue streams cleanly
    const paidOrderRevenue = paidOrders.reduce(
      (sum, o) => sum + (o.subtotalCents || 0),
      0
    );
    const paidGiftRevenue = paidGiftCards.reduce(
      (sum, g) => sum + (g.amountCents || 0),
      0
    );

    const paidFullCatering = inquiries.filter(
      (inq) =>
        inq.paymentStatus === 'paid_square' || inq.paymentStatus === 'paid_stripe' ||
        inq.paymentStatus === 'paid_venmo' ||
        inq.paymentStatus === 'paid_cash'
    );
    const depositCatering = inquiries.filter(
      (inq) => inq.paymentStatus === 'deposit_paid'
    );
    const paidCateringFullCents = paidFullCatering.reduce(
      (sum, inq) => sum + (inq.quotedAmountCents || 0),
      0
    );
    const cateringDepositsCents = depositCatering.reduce(
      (sum, inq) => sum + (inq.depositAmountCents || 0),
      0
    );
    const totalCateringCollectedCents =
      paidCateringFullCents + cateringDepositsCents;

    const combinedPaidCashflow =
      paidOrderRevenue + paidGiftRevenue + totalCateringCollectedCents;

    const pendingOrderEstimates = unpaidOrders.reduce(
      (sum, o) => sum + (o.subtotalCents || 0),
      0
    );
    const totalDiscounts = validOrders.reduce(
      (sum, o) => sum + (o.discountCents || 0),
      0
    );
    const avgOrderValue =
      validOrders.length > 0
        ? Math.round(
            validOrders.reduce((s, o) => s + (o.subtotalCents || 0), 0) /
              validOrders.length
          )
        : 0;

    // Repeat customer count by normalized email
    const emailCounts = new Map<string, number>();
    validOrders.forEach((o) => {
      const key = o.email.trim().toLowerCase();
      emailCounts.set(key, (emailCounts.get(key) || 0) + 1);
    });
    const uniqueOrderers = emailCounts.size;
    const repeatOrderers = Array.from(emailCounts.values()).filter(
      (c) => c >= 2
    ).length;

    // Payment method breakdown across Orders, Gift Cards & Catering
    const paymentBreakdown: Array<{ label: string; cents: number }> = [
      { label: 'Square', cents: 0 },
      { label: 'Venmo', cents: 0 },
      { label: 'Historical cash / Stripe', cents: 0 },
      { label: 'Other / Deposit', cents: 0 },
    ];
    const addPayment = (status: string, cents: number) => {
      if (status === 'paid_square') paymentBreakdown[0].cents += cents;
      else if (status === 'paid_venmo') paymentBreakdown[1].cents += cents;
      else if (status === 'paid_cash' || status === 'paid_stripe') paymentBreakdown[2].cents += cents;
      else if (status === 'paid_other' || status === 'deposit_paid') {
        paymentBreakdown[3].cents += cents;
      }
    };
    paidOrders.forEach((o) => addPayment(o.paymentStatus, o.subtotalCents || 0));
    paidGiftCards.forEach((g) => addPayment(g.paymentStatus, g.amountCents || 0));
    paidFullCatering.forEach((inq) =>
      addPayment(inq.paymentStatus || '', inq.quotedAmountCents || 0)
    );
    depositCatering.forEach((inq) =>
      addPayment('deposit_paid', inq.depositAmountCents || 0)
    );

    // Order Type mix
    const typeCounts = {
      menu_pickup: 0,
      popup_preorder: 0,
      meal_prep: 0,
    };
    validOrders.forEach((o) => {
      if (o.orderType in typeCounts) {
        typeCounts[o.orderType] += 1;
      }
    });

    // Top Dishes
    const dishMap = new Map<
      string,
      { name: string; units: number; revenueCents: number }
    >();
    validOrders.forEach((o) => {
      o.items.forEach((item) => {
        const key = item.name.trim().toLowerCase();
        const prev = dishMap.get(key) || {
          name: item.name,
          units: 0,
          revenueCents: 0,
        };
        prev.units += item.quantity;
        if (typeof item.unitPriceCents === 'number') {
          prev.revenueCents += item.unitPriceCents * item.quantity;
        }
        dishMap.set(key, prev);
      });
    });
    const topDishes = Array.from(dishMap.values())
      .sort((a, b) => b.units - a.units)
      .slice(0, 8);

    // Verified rating average
    const approvedReviews = reviews.filter((r) => r.status === 'approved');
    const avgRating =
      approvedReviews.length > 0
        ? approvedReviews.reduce((s, r) => s + r.rating, 0) /
          approvedReviews.length
        : null;

    // Gift card liability & redemption tracker
    const outstandingGiftLiabilityCents = paidGiftCards
      .filter((g) => g.status === 'active')
      .reduce((sum, g) => sum + (g.balanceCents || 0), 0);
    const redeemedGiftValueCents = Math.max(
      0,
      paidGiftRevenue - outstandingGiftLiabilityCents
    );
    const activeGiftCardCount = giftCards.filter(
      (g) => g.status === 'active'
    ).length;

    // Promo code adoption tracker
    const promoOrderCount = validOrders.filter(
      (o) => Boolean(o.promoCode) || (o.discountCents || 0) > 0
    ).length;

    // Catering quoted pipeline vs collected
    const openCateringInquiries = inquiries.filter(
      (inq) => inq.status !== 'archived'
    );
    const quotedCateringPipelineCents = openCateringInquiries.reduce(
      (sum, inq) => sum + (inq.quotedAmountCents || 0),
      0
    );

    // Recent drop/order date revenue bars (last 7 active dates)
    const dateTotals = new Map<
      string,
      { cents: number; orders: number }
    >();
    validOrders.forEach((o) => {
      const createdIso = o.createdAt?.toDate
        ? o.createdAt.toDate().toISOString().slice(0, 10)
        : '';
      const rawDate = (o.preferredDate || createdIso || '').slice(0, 10);
      if (!rawDate) return;
      const prev = dateTotals.get(rawDate) || { cents: 0, orders: 0 };
      prev.cents += o.subtotalCents || 0;
      prev.orders += 1;
      dateTotals.set(rawDate, prev);
    });
    const orderTrendBars: DigitalBarItem[] = Array.from(dateTotals.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([dateStr, info], idx) => {
        const parts = dateStr.split('-');
        const shortLabel =
          parts.length === 3 ? `${parts[1]}/${parts[2]}` : dateStr;
        return {
          label: shortLabel,
          value: info.cents,
          displayValue: formatCurrencyCents(info.cents),
          sublabel: `${info.orders} ord`,
          tone: idx % 2 === 0 ? 'berry' : 'sage',
        };
      });

    return {
      validOrderCount: validOrders.length,
      paidOrderCount: paidOrders.length,
      paidGiftCardCount: paidGiftCards.length,
      paidCateringCount: paidFullCatering.length,
      depositCateringCount: depositCatering.length,
      paidOrderRevenue,
      paidGiftRevenue,
      outstandingGiftLiabilityCents,
      redeemedGiftValueCents,
      activeGiftCardCount,
      paidCateringFullCents,
      cateringDepositsCents,
      totalCateringCollectedCents,
      quotedCateringPipelineCents,
      openCateringCount: openCateringInquiries.length,
      combinedPaidCashflow,
      pendingOrderEstimates,
      totalDiscounts,
      promoOrderCount,
      avgOrderValue,
      uniqueOrderers,
      repeatOrderers,
      paymentBreakdown,
      typeCounts,
      topDishes,
      orderTrendBars,
      activeSubscriptions: subscriptions.filter((s) => s.status === 'active')
        .length,
      approvedReviewCount: approvedReviews.length,
      avgRating,
      totalRsvpGuests: eventRsvps.reduce((sum, r) => sum + (r.partySize || 1), 0),
    };
  }, [orders, giftCards, inquiries, subscriptions, reviews, eventRsvps]);

  const healthErrors = COVERAGE_ITEMS.filter(
    (item) => Boolean(adminHealth[item.key].error)
  );
  const truncatedCollections = COVERAGE_ITEMS.filter(
    (item) => adminHealth[item.key].truncated
  );

  const handleExportFinancialCsv = () => {
    const esc = (v: string | number | null | undefined) =>
      `"${String(v ?? '').replace(/"/g, '""')}"`;

    const rows: string[] = [
      [
        'Record Type',
        'Reference',
        'Category',
        'Customer',
        'Email',
        'Status',
        'Payment Status',
        'Promo Code',
        'Discount ($)',
        'Amount ($)',
        'Coverage Note',
      ]
        .map(esc)
        .join(','),
    ];

    const orderCoverage = adminHealth.orders.truncated
      ? `Truncated at ${orders.length} loaded`
      : 'Complete';
    orders.forEach((o) => {
      rows.push(
        [
          'Order',
          o.orderNumber,
          o.orderType,
          o.customerName,
          o.email,
          o.status,
          o.paymentStatus,
          o.promoCode || '',
          ((o.discountCents || 0) / 100).toFixed(2),
          (o.subtotalCents / 100).toFixed(2),
          orderCoverage,
        ]
          .map(esc)
          .join(',')
      );
    });

    const gcCoverage = adminHealth.giftCards.truncated
      ? `Truncated at ${giftCards.length} loaded`
      : 'Complete';
    giftCards.forEach((g) => {
      rows.push(
        [
          'Gift Card',
          g.code || g.id,
          'digital_gift_card',
          g.senderName,
          g.senderEmail,
          g.status,
          g.paymentStatus,
          '',
          '0.00',
          (g.amountCents / 100).toFixed(2),
          gcCoverage,
        ]
          .map(esc)
          .join(',')
      );
    });

    const inqCoverage = adminHealth.inquiries.truncated
      ? `Truncated at ${inquiries.length} loaded`
      : 'Complete';
    inquiries
      .filter(
        (inq) =>
          (inq.quotedAmountCents ?? 0) > 0 || (inq.depositAmountCents ?? 0) > 0
      )
      .forEach((inq) => {
        const collectedCents =
          inq.paymentStatus === 'deposit_paid'
            ? inq.depositAmountCents || 0
            : inq.paymentStatus && inq.paymentStatus.startsWith('paid_')
              ? inq.quotedAmountCents || 0
              : 0;
        rows.push(
          [
            inq.paymentStatus === 'deposit_paid'
              ? 'Catering Deposit'
              : 'Catering',
            inq.id,
            inq.eventType,
            inq.customerName,
            inq.email,
            inq.status,
            inq.paymentStatus || 'unpaid',
            '',
            '0.00',
            (collectedCents / 100).toFixed(2),
            inqCoverage,
          ]
            .map(esc)
            .join(',')
        );
      });

    const blob = new Blob([rows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `simply-kates-financial-summary-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setFeedback(
      truncatedCollections.length > 0
        ? `Exported CSV (${orders.length} orders, ${giftCards.length} gift cards, ${inquiries.length} catering inquiries). Note: ${truncatedCollections
            .map((c) => c.label)
            .join(', ')} hit page limit — load more first for full historical totals.`
        : `Exported complete bookkeeping CSV (${orders.length} orders, ${giftCards.length} gift cards, and quoted catering records).`
    );
  };

  const maxDishUnits = metrics.topDishes[0]?.units || 1;
  const maxPaymentCents = Math.max(
    1,
    ...metrics.paymentBreakdown.map((p) => p.cents)
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Business Insights &amp; Revenue
          </h2>
          <p className="mt-1 text-sm text-[#625A5C]">
            Separate revenue streams for Meal/Menu Orders, Gift Card Sales, and
            Catering Deposits/Payments, with live Firestore query coverage.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportFinancialCsv}
          className="min-h-[42px] px-5 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#342E30] inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Bookkeeping CSV</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-xs text-[#3C4D20] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <Finance/>
      {/* Data Coverage & Query Health Banner */}
      <section className="bg-[#FCF9F7] border border-[#E8DFE0] rounded-3xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#4E632B]" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1F1D1E]">
              Firestore Data Coverage &amp; Query Health
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {adminHealth.orders.truncated && (
              <button
                type="button"
                disabled={loadingMoreOrders}
                onClick={() => loadMoreOrders()}
                className="min-h-[32px] px-3.5 rounded-full bg-[#1F1D1E] text-white text-[11px] font-semibold hover:bg-[#3A3537] disabled:opacity-50"
              >
                {loadingMoreOrders ? 'Loading Orders…' : 'Load More Orders'}
              </button>
            )}
            {adminHealth.giftCards.truncated && (
              <button
                type="button"
                disabled={loadingMoreGiftCards}
                onClick={() => loadMoreGiftCards()}
                className="min-h-[32px] px-3.5 rounded-full bg-[#1F1D1E] text-white text-[11px] font-semibold hover:bg-[#3A3537] disabled:opacity-50"
              >
                {loadingMoreGiftCards
                  ? 'Loading Gift Cards…'
                  : 'Load More Gift Cards'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
          {COVERAGE_ITEMS.map((item) => {
            const h = adminHealth[item.key];
            return (
              <div
                key={item.key}
                className={`admin-digital-card rounded-2xl px-3.5 py-2.5 ${
                  h.error
                    ? 'border-[#C91852] bg-[#FDF3F5]'
                    : h.truncated
                      ? 'border-[#C91852]/50'
                      : ''
                }`}
              >
                <p className="text-[11px] font-medium text-[#625A5C]">
                  {item.label}
                </p>
                <p
                  className={`admin-digital-digits text-lg font-bold mt-0.5 ${
                    h.error
                      ? 'text-[#C91852]'
                      : h.truncated
                        ? 'text-[#A51141]'
                        : 'text-[#4E632B]'
                  }`}
                >
                  {h.error ? 'ERR' : h.loaded}
                </p>
                <p className="text-[10px] text-[#7A6E72]">
                  {h.error
                    ? 'Query failed'
                    : h.truncated
                      ? `Cap (${h.limit}+)`
                      : 'Full range'}
                </p>
              </div>
            );
          })}
        </div>

        {healthErrors.length > 0 && (
          <div
            role="alert"
            className="rounded-xl bg-[#FDF3F5] border border-[#EBC8D3] px-3.5 py-2.5 text-xs text-[#A51141] space-y-1"
          >
            {healthErrors.map((item) => (
              <p key={item.key} className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  <strong>{item.label}:</strong> {adminHealth[item.key].error}
                </span>
              </p>
            ))}
          </div>
        )}
      </section>

      {/* Digital Gauges & Channel Share Trackers */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <RadialGauge
            value={metrics.paidOrderCount}
            max={Math.max(metrics.validOrderCount, 1)}
            label="Order Paid Rate"
            sublabel={`${metrics.paidOrderCount}/${metrics.validOrderCount} orders`}
            tone="sage"
            size={92}
          />
          <RadialGauge
            value={metrics.repeatOrderers}
            max={Math.max(metrics.uniqueOrderers, 1)}
            label="Repeat Customers"
            sublabel={`${metrics.repeatOrderers}/${metrics.uniqueOrderers} returning`}
            tone="berry"
            size={92}
          />
          <RadialGauge
            value={metrics.avgRating ? Math.round((metrics.avgRating / 5) * 100) : 0}
            max={100}
            displayValue={metrics.avgRating ? `${metrics.avgRating.toFixed(1)}★` : '—'}
            label="Customer Rating"
            sublabel={`${metrics.approvedReviewCount} approved`}
            tone="rose"
            size={92}
          />
        </div>

        <div className="lg:col-span-5 admin-digital-card rounded-2xl p-5 flex flex-col justify-center space-y-3.5">
          <p className="text-xs font-semibold text-[#1B1718]">
            Verified Payment Channel Mix
          </p>
          {metrics.paymentBreakdown.slice(0, 2).map((ch, idx) => (
            <SegmentedMeter
              key={ch.label}
              label={ch.label}
              value={ch.cents}
              max={Math.max(metrics.combinedPaidCashflow, 1)}
              valueLabel={formatCurrencyCents(ch.cents)}
              tone={idx === 0 ? 'berry' : 'sage'}
              segments={12}
            />
          ))}
        </div>
      </section>

      {/* Separated Revenue Streams Row — Digital Console */}
      <section className="admin-command-banner rounded-3xl p-4 sm:p-5 text-white border border-[#EBC8D3]/25">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <DigitalReadout
            label="Paid Meal & Menu Orders"
            value={formatCurrencyCents(metrics.paidOrderRevenue)}
            detail={`${metrics.paidOrderCount} paid · Unpaid est: ${formatCurrencyCents(metrics.pendingOrderEstimates)}`}
            tone="sage"
            dark
          />
          <DigitalReadout
            label="Paid Gift Card Sales"
            value={formatCurrencyCents(metrics.paidGiftRevenue)}
            detail={`${metrics.paidGiftCardCount} paid cards · Tracked separately`}
            tone="berry"
            dark
          />
          <DigitalReadout
            label="Paid Catering & Deposits"
            value={formatCurrencyCents(metrics.totalCateringCollectedCents)}
            detail={`Full (${metrics.paidCateringCount}): ${formatCurrencyCents(metrics.paidCateringFullCents)} · Dep (${metrics.depositCateringCount}): ${formatCurrencyCents(metrics.cateringDepositsCents)}`}
            tone="rose"
            dark
          />
        </div>
      </section>

      {/* Customer & Operations KPI Row — Digital Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="admin-digital-card rounded-2xl p-5">
          <p className="text-xs font-medium text-[#625A5C]">Average Order Value</p>
          <p className="admin-digital-digits text-3xl font-bold text-[#1B1718] mt-1.5">
            {formatCurrencyCents(metrics.avgOrderValue)}
          </p>
          <p className="text-[11px] text-[#7A6E72] mt-1.5">
            Across {metrics.validOrderCount} active/completed orders
          </p>
        </div>

        <div className="admin-digital-card rounded-2xl p-5">
          <p className="text-xs font-medium text-[#625A5C]">Repeat Customers</p>
          <p className="admin-digital-digits text-3xl font-bold text-[#C91852] mt-1.5">
            {metrics.repeatOrderers}
          </p>
          <p className="text-[11px] text-[#7A6E72] mt-1.5">
            {metrics.uniqueOrderers} unique buyers · {customers.length} accounts
          </p>
        </div>

        <div className="admin-digital-card rounded-2xl p-5">
          <p className="text-xs font-medium text-[#625A5C]">
            Pop-Up RSVPs &amp; Plans
          </p>
          <p className="admin-digital-digits text-3xl font-bold text-[#4E632B] mt-1.5">
            {metrics.totalRsvpGuests}
          </p>
          <p className="text-[11px] text-[#7A6E72] mt-1.5">
            RSVP guests · {metrics.activeSubscriptions} active meal prep plans
          </p>
        </div>

        <div className="admin-digital-card rounded-2xl p-5">
          <p className="text-xs font-medium text-[#625A5C]">Community Rating</p>
          <p className="admin-digital-digits text-3xl font-bold text-[#1B1718] mt-1.5 flex items-center gap-1.5">
            {metrics.avgRating !== null ? (
              <>
                <span>{metrics.avgRating.toFixed(1)}</span>
                <Star className="w-5 h-5 fill-[#C91852] text-[#C91852]" />
              </>
            ) : (
              '—'
            )}
          </p>
          <p className="text-[11px] text-[#7A6E72] mt-1.5">
            {metrics.approvedReviewCount} approved reviews
          </p>
        </div>
      </div>

      {/* NEW: Order Revenue Velocity Bar Chart */}
      <DigitalBarChart
        title="Order Revenue Velocity by Drop Date"
        subtitle="Live order volume and subtotal totals across your most recent active pickup/event dates."
        items={metrics.orderTrendBars}
        emptyMessage="Revenue bars populate automatically as customer orders are scheduled."
        dark
      />

      {/* NEW: Gift Card Liability & Promo / Catering Pipeline Trackers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="admin-digital-card rounded-3xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#1B1718]">
                Gift Card Liability Tracker
              </h3>
              <p className="text-xs text-[#625A5C] mt-0.5">
                Track issued gift card balances vs. redeemed value for clean bookkeeping.
              </p>
            </div>
            <span className="admin-digital-digits text-xs font-bold px-2.5 py-1 rounded-full bg-[#FDF3F5] border border-[#EBC8D3] text-[#C91852] shrink-0">
              {metrics.activeGiftCardCount} active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 flex justify-center">
              <RadialGauge
                value={metrics.redeemedGiftValueCents}
                max={Math.max(metrics.paidGiftRevenue, 1)}
                label="Redeemed Share"
                sublabel={`${formatCurrencyCents(metrics.redeemedGiftValueCents)} used`}
                tone="berry"
                size={96}
              />
            </div>
            <div className="sm:col-span-7 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-[#FAF4F6] border border-[#EBC8D3]/70 px-3.5 py-2.5">
                  <p className="text-[11px] font-medium text-[#625A5C]">
                    Open Liability
                  </p>
                  <p className="admin-digital-digits text-lg font-bold text-[#C91852] mt-0.5">
                    {formatCurrencyCents(metrics.outstandingGiftLiabilityCents)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF4F6] border border-[#EBC8D3]/70 px-3.5 py-2.5">
                  <p className="text-[11px] font-medium text-[#625A5C]">
                    Redeemed Value
                  </p>
                  <p className="admin-digital-digits text-lg font-bold text-[#4E632B] mt-0.5">
                    {formatCurrencyCents(metrics.redeemedGiftValueCents)}
                  </p>
                </div>
              </div>
              <SegmentedMeter
                label="Redeemed vs Total Gift Cards Sold"
                value={metrics.redeemedGiftValueCents}
                max={Math.max(metrics.paidGiftRevenue, 1)}
                valueLabel={`${formatCurrencyCents(metrics.redeemedGiftValueCents)} / ${formatCurrencyCents(metrics.paidGiftRevenue)}`}
                tone="sage"
                segments={12}
              />
            </div>
          </div>
        </section>

        <section className="admin-digital-card rounded-3xl p-6 space-y-4">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#1B1718]">
              Promo Impact &amp; Catering Pipeline
            </h3>
            <p className="text-xs text-[#625A5C] mt-0.5">
              Monitor promo code discounts honored alongside quoted vs. collected catering revenue.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#FAF4F6] border border-[#EBC8D3]/70 px-4 py-3">
              <p className="text-[11px] font-medium text-[#625A5C]">
                Promo Savings Honored
              </p>
              <p className="admin-digital-digits text-2xl font-bold text-[#C91852] mt-1">
                {formatCurrencyCents(metrics.totalDiscounts)}
              </p>
              <p className="text-[11px] text-[#7A6E72] mt-0.5">
                Across {metrics.promoOrderCount} discounted orders
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF4F6] border border-[#EBC8D3]/70 px-4 py-3">
              <p className="text-[11px] font-medium text-[#625A5C]">
                Quoted Catering Pipeline
              </p>
              <p className="admin-digital-digits text-2xl font-bold text-[#4E632B] mt-1">
                {formatCurrencyCents(metrics.quotedCateringPipelineCents)}
              </p>
              <p className="text-[11px] text-[#7A6E72] mt-0.5">
                {metrics.openCateringCount} active non-archived leads
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <SegmentedMeter
              label="Orders Using Promo Codes"
              value={metrics.promoOrderCount}
              max={Math.max(metrics.validOrderCount, 1)}
              valueLabel={`${metrics.promoOrderCount}/${metrics.validOrderCount} orders`}
              tone="rose"
              segments={12}
            />
            <SegmentedMeter
              label="Catering Collected vs Quoted Pipeline"
              value={metrics.totalCateringCollectedCents}
              max={Math.max(
                metrics.quotedCateringPipelineCents,
                metrics.totalCateringCollectedCents,
                1
              )}
              valueLabel={`${formatCurrencyCents(metrics.totalCateringCollectedCents)} / ${formatCurrencyCents(Math.max(metrics.quotedCateringPipelineCents, metrics.totalCateringCollectedCents))}`}
              tone="sage"
              segments={12}
            />
          </div>
        </section>
      </div>

      {/* Payment Channels & Order Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#4E632B]" />
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
              Confirmed Collections by Channel
            </h3>
          </div>

          <div className="space-y-3.5">
            {metrics.paymentBreakdown.map((ch) => {
              const widthPct =
                metrics.combinedPaidCashflow > 0
                  ? Math.max(4, Math.round((ch.cents / maxPaymentCents) * 100))
                  : 0;
              return (
                <div key={ch.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#1F1D1E]">
                    <span>{ch.label}</span>
                    <span className="tabular-nums">
                      {formatCurrencyCents(ch.cents)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#F5ECEF] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#C91852] transition-all duration-300"
                      style={{ width: `${ch.cents > 0 ? widthPct : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#E8DFE0] space-y-1 text-xs text-[#625A5C]">
            <p>
              Combined collected cashflow (Orders + Gift Cards + Catering):{' '}
              <strong className="text-[#1F1D1E] tabular-nums">
                {formatCurrencyCents(metrics.combinedPaidCashflow)}
              </strong>
            </p>
            {metrics.totalDiscounts > 0 && (
              <p>
                Total promo savings honored:{' '}
                <strong className="text-[#4E632B] tabular-nums">
                  {formatCurrencyCents(metrics.totalDiscounts)}
                </strong>
              </p>
            )}
          </div>
        </section>

        <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#C91852]" />
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
              Top Ordered Dishes
            </h3>
          </div>

          {metrics.topDishes.length === 0 ? (
            <p className="text-sm text-[#625A5C]">
              Once customer orders start coming in, your best-selling meals,
              bowls, and wraps will rank automatically here.
            </p>
          ) : (
            <div className="space-y-3">
              {metrics.topDishes.map((dish) => {
                const pct = Math.max(
                  8,
                  Math.round((dish.units / maxDishUnits) * 100)
                );
                return (
                  <div key={dish.name} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#1F1D1E] truncate">
                        {dish.name}
                      </span>
                      <span className="text-[#625A5C] tabular-nums shrink-0">
                        {dish.units} sold
                        {dish.revenueCents > 0
                          ? ` · ${formatCurrencyCents(dish.revenueCents)}`
                          : ''}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EEF2E6] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#4E632B]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-3 border-t border-[#E8DFE0] flex flex-wrap gap-3 text-[11px] text-[#625A5C]">
            <span>
              Pickup:{' '}
              <strong className="text-[#1F1D1E]">
                {metrics.typeCounts.menu_pickup}
              </strong>
            </span>
            <span>
              Pop-Up Preorders:{' '}
              <strong className="text-[#1F1D1E]">
                {metrics.typeCounts.popup_preorder}
              </strong>
            </span>
            <span>
              Meal Prep:{' '}
              <strong className="text-[#1F1D1E]">
                {metrics.typeCounts.meal_prep}
              </strong>
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
