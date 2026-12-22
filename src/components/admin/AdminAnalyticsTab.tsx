import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  Star,
  TrendingUp,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatCurrencyCents } from '../../lib/validation';

export const AdminAnalyticsTab: React.FC = () => {
  const { orders, giftCards, subscriptions, customers, reviews } = useAppData();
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

    const paidOrderRevenue = paidOrders.reduce(
      (sum, o) => sum + (o.subtotalCents || 0),
      0
    );
    const paidGiftRevenue = paidGiftCards.reduce(
      (sum, g) => sum + (g.amountCents || 0),
      0
    );
    const totalPaidRevenue = paidOrderRevenue + paidGiftRevenue;
    const pendingRevenue = unpaidOrders.reduce(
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

    // Payment method breakdown
    const paymentBreakdown: Array<{ label: string; cents: number }> = [
      { label: 'Stripe Card', cents: 0 },
      { label: 'Venmo', cents: 0 },
      { label: 'Cash', cents: 0 },
      { label: 'Other', cents: 0 },
    ];
    const addPayment = (status: string, cents: number) => {
      if (status === 'paid_stripe') paymentBreakdown[0].cents += cents;
      else if (status === 'paid_venmo') paymentBreakdown[1].cents += cents;
      else if (status === 'paid_cash') paymentBreakdown[2].cents += cents;
      else if (status === 'paid_other') paymentBreakdown[3].cents += cents;
    };
    paidOrders.forEach((o) => addPayment(o.paymentStatus, o.subtotalCents || 0));
    paidGiftCards.forEach((g) => addPayment(g.paymentStatus, g.amountCents || 0));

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

    return {
      validOrderCount: validOrders.length,
      totalPaidRevenue,
      pendingRevenue,
      totalDiscounts,
      avgOrderValue,
      uniqueOrderers,
      repeatOrderers,
      paymentBreakdown,
      typeCounts,
      topDishes,
      activeSubscriptions: subscriptions.filter((s) => s.status === 'active')
        .length,
      approvedReviewCount: approvedReviews.length,
      avgRating,
    };
  }, [orders, giftCards, subscriptions, reviews]);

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
        'Net Total ($)',
      ]
        .map(esc)
        .join(','),
    ];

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
        ]
          .map(esc)
          .join(',')
      );
    });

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
        ]
          .map(esc)
          .join(',')
      );
    });

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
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
    setFeedback('Exported full financial summary CSV for bookkeeping.');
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
            Live kitchen performance computed directly from your Firestore
            orders, gift cards, subscriptions, and approved reviews.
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

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E8DFE0] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#625A5C]">Confirmed Paid Revenue</p>
          <p className="font-display text-4xl font-semibold text-[#4E632B] tabular-nums mt-1">
            {formatCurrencyCents(metrics.totalPaidRevenue)}
          </p>
          <p className="text-[11px] text-[#8F8588] mt-1">
            Pending unpaid: {formatCurrencyCents(metrics.pendingRevenue)}
          </p>
        </div>

        <div className="bg-white border border-[#E8DFE0] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#625A5C]">Average Order Value</p>
          <p className="font-display text-4xl font-semibold text-[#1F1D1E] tabular-nums mt-1">
            {formatCurrencyCents(metrics.avgOrderValue)}
          </p>
          <p className="text-[11px] text-[#8F8588] mt-1">
            Across {metrics.validOrderCount} active/completed orders
          </p>
        </div>

        <div className="bg-white border border-[#E8DFE0] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#625A5C]">Repeat Customers</p>
          <p className="font-display text-4xl font-semibold text-[#C91852] tabular-nums mt-1">
            {metrics.repeatOrderers}
          </p>
          <p className="text-[11px] text-[#8F8588] mt-1">
            {metrics.uniqueOrderers} unique buyers · {customers.length} accounts
          </p>
        </div>

        <div className="bg-white border border-[#E8DFE0] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#625A5C]">Community Rating</p>
          <p className="font-display text-4xl font-semibold text-[#1F1D1E] tabular-nums mt-1 flex items-center gap-1.5">
            {metrics.avgRating !== null ? (
              <>
                <span>{metrics.avgRating.toFixed(1)}</span>
                <Star className="w-5 h-5 fill-[#C91852] text-[#C91852]" />
              </>
            ) : (
              '—'
            )}
          </p>
          <p className="text-[11px] text-[#8F8588] mt-1">
            {metrics.approvedReviewCount} approved reviews · {metrics.activeSubscriptions}{' '}
            active plans
          </p>
        </div>
      </div>

      {/* Payment Channels & Order Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#4E632B]" />
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
              Confirmed Revenue by Channel
            </h3>
          </div>

          <div className="space-y-3.5">
            {metrics.paymentBreakdown.map((ch) => {
              const widthPct =
                metrics.totalPaidRevenue > 0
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

          {metrics.totalDiscounts > 0 && (
            <p className="text-xs text-[#625A5C] pt-2 border-t border-[#E8DFE0]">
              Total promo savings honored:{' '}
              <strong className="text-[#4E632B] tabular-nums">
                {formatCurrencyCents(metrics.totalDiscounts)}
              </strong>
            </p>
          )}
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
              Pickup: <strong className="text-[#1F1D1E]">{metrics.typeCounts.menu_pickup}</strong>
            </span>
            <span>
              Pop-Up Preorders:{' '}
              <strong className="text-[#1F1D1E]">{metrics.typeCounts.popup_preorder}</strong>
            </span>
            <span>
              Meal Prep:{' '}
              <strong className="text-[#1F1D1E]">{metrics.typeCounts.meal_prep}</strong>
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
