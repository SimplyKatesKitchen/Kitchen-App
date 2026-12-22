import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { FUTURE_ROADMAP_MODULES } from '../../lib/constants';
import { formatCurrencyCents } from '../../lib/validation';

export type AdminTabKey =
  | 'overview'
  | 'orders'
  | 'prep'
  | 'alerts'
  | 'promos'
  | 'insights'
  | 'menu'
  | 'plans'
  | 'events'
  | 'inquiries'
  | 'rewards'
  | 'customers'
  | 'business'
  | 'media'
  | 'settings';

interface AdminOverviewTabProps {
  onSelectTab: (tab: AdminTabKey) => void;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  onSelectTab,
}) => {
  const {
    menuItems,
    events,
    inquiries,
    customers,
    orders,
    subscriptions,
    giftCards,
    announcements,
    promoCodes,
    reviews,
  } = useAppData();

  const publishedMenuCount = menuItems.filter(
    (m) => m.status === 'published'
  ).length;
  const publishedEventCount = events.filter(
    (e) => e.status === 'published'
  ).length;
  const openInquiryCount = inquiries.filter(
    (i) => i.status === 'new' || i.status === 'reviewed'
  ).length;
  const openOrderCount = orders.filter(
    (o) =>
      o.status === 'pending' ||
      o.status === 'confirmed' ||
      o.status === 'preparing' ||
      o.status === 'ready'
  ).length;
  const prepItemCount = orders
    .filter(
      (o) =>
        o.status === 'pending' ||
        o.status === 'confirmed' ||
        o.status === 'preparing'
    )
    .reduce(
      (sum, o) => sum + o.items.reduce((itemSum, i) => itemSum + i.quantity, 0),
      0
    );
  const liveAlertCount = announcements.filter(
    (a) => a.status === 'published'
  ).length;
  const activePromoCount = promoCodes.filter((p) => p.active).length;
  const pendingReviewCount = reviews.filter((r) => r.status === 'pending').length;
  const activeSubCount = subscriptions.filter(
    (s) => s.status === 'active' || s.status === 'requested'
  ).length;
  const pendingGiftCardCount = giftCards.filter(
    (g) => g.status === 'requested'
  ).length;
  const paidRevenueCents =
    orders
      .filter((o) => o.paymentStatus.startsWith('paid_'))
      .reduce((sum, o) => sum + (o.subtotalCents || 0), 0) +
    giftCards
      .filter((g) => g.paymentStatus.startsWith('paid_'))
      .reduce((sum, g) => sum + (g.amountCents || 0), 0);

  const stats: Array<{
    label: string;
    value: string | number;
    detail: string;
    tab: AdminTabKey;
  }> = [
    {
      label: 'Open Orders & Preorders',
      value: openOrderCount,
      detail: `${orders.length} total order requests`,
      tab: 'orders',
    },
    {
      label: 'Kitchen Prep Queue',
      value: prepItemCount,
      detail: 'Dishes queued across active orders',
      tab: 'prep',
    },
    {
      label: 'Live Kitchen Alerts',
      value: liveAlertCount,
      detail: `${announcements.length} total announcements`,
      tab: 'alerts',
    },
    {
      label: 'Active Promos & Reviews',
      value: activePromoCount,
      detail: `${pendingReviewCount} reviews awaiting approval`,
      tab: 'promos',
    },
    {
      label: 'Active / Requested Plans',
      value: activeSubCount,
      detail: `${subscriptions.length} total subscriptions`,
      tab: 'plans',
    },
    {
      label: 'Confirmed Paid Revenue',
      value: formatCurrencyCents(paidRevenueCents),
      detail: `${pendingGiftCardCount} pending gift cards`,
      tab: 'insights',
    },
    {
      label: 'Published Menu Items',
      value: publishedMenuCount,
      detail: `${menuItems.length} total in catalog`,
      tab: 'menu',
    },
    {
      label: 'Published Events',
      value: publishedEventCount,
      detail: `${events.length} total scheduled`,
      tab: 'events',
    },
    {
      label: 'Open Catering Inquiries',
      value: openInquiryCount,
      detail: `${inquiries.length} total submitted`,
      tab: 'inquiries',
    },
    {
      label: 'Registered Customers',
      value: customers.length,
      detail: 'Verified Firestore profiles',
      tab: 'customers',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Business Overview
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Live counts and confirmed revenue directly from Firestore.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={() => onSelectTab(stat.tab)}
            className="text-left bg-white border border-[#E8DFE0] rounded-2xl p-6 hover:border-[#EBC8D3] transition-colors flex flex-col justify-between"
          >
            <div>
              <p className="text-xs font-medium text-[#625A5C]">{stat.label}</p>
              <p className="mt-2 font-display text-4xl font-semibold text-[#1F1D1E] tabular-nums">
                {stat.value}
              </p>
            </div>
            <p className="mt-3 text-xs text-[#8F8588] flex items-center justify-between">
              <span>{stat.detail}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C91852]" />
            </p>
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8">
        <h3 className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
          Quick Actions
        </h3>
        <div className="flex flex-wrap gap-3 mt-4">
          <button
            type="button"
            onClick={() => onSelectTab('prep')}
            className="min-h-[42px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors"
          >
            Open Kitchen Prep Sheet
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('alerts')}
            className="min-h-[42px] px-5 rounded-full bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#3A3537] transition-colors"
          >
            Send Kitchen Alert / SMS
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('promos')}
            className="min-h-[42px] px-5 rounded-full border border-[#E8DFE0] bg-[#FCF9F7] text-[#1F1D1E] text-xs font-semibold hover:bg-[#FDF3F5] transition-colors"
          >
            Promos &amp; Reviews
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('insights')}
            className="min-h-[42px] px-5 rounded-full border border-[#E8DFE0] bg-[#FCF9F7] text-[#1F1D1E] text-xs font-semibold hover:bg-[#FDF3F5] transition-colors"
          >
            Business Insights &amp; CSV
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('menu')}
            className="min-h-[42px] px-5 rounded-full border border-[#E8DFE0] bg-[#FCF9F7] text-[#1F1D1E] text-xs font-semibold hover:bg-[#FDF3F5] transition-colors"
          >
            Manage Weekly Menu
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className="min-h-[42px] px-5 rounded-full border border-[#E8DFE0] bg-[#FCF9F7] text-[#1F1D1E] text-xs font-semibold hover:bg-[#FDF3F5] transition-colors"
          >
            Manage Pop-Up Events
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('business')}
            className="min-h-[42px] px-5 rounded-full border border-[#E8DFE0] bg-[#FCF9F7] text-[#1F1D1E] text-xs font-semibold hover:bg-[#FDF3F5] transition-colors"
          >
            Edit Business &amp; Stripe Link
          </button>
        </div>
      </div>

      <div className="bg-[#FDF3F5] border border-[#EBC8D3] rounded-3xl p-6 sm:p-8">
        <h3 className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
          Expandable Module Roadmap
        </h3>
        <p className="text-sm text-[#625A5C] mb-5">
          This dashboard is structured so each upcoming phase plugs in as a
          dedicated tab without rebuilding the foundation.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {FUTURE_ROADMAP_MODULES.map((mod) => (
            <div
              key={mod.name}
              className="bg-white border border-[#E8DFE0] rounded-2xl p-4"
            >
              <p className="font-semibold text-[#1F1D1E]">{mod.name}</p>
              <p className="text-[#8F8588] mt-1">{mod.phase}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
