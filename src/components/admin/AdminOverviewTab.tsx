import {Alerts} from './Dispatch'
import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { FUTURE_ROADMAP_MODULES } from '../../lib/constants';
import { formatCurrencyCents } from '../../lib/validation';
import type { AdminCollectionKey } from '../../types';
import {
  PipelineTracker,
  RadialGauge,
  SegmentedMeter,
} from './AdminTelemetryKit';

export type AdminTabKey =
  | 'overview'
  | 'orders'
  | 'prep'
  | 'alerts'
  | 'promos'
  | 'insights'
  | 'visitors'
  | 'operations'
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
    adminHealth,
    legacyAdminNotesCount,
    migrateLegacyAdminNotes,
  } = useAppData();

  const [migratingNotes, setMigratingNotes] = useState(false);
  const [migrationMessage, setMigrationMessage] = useState<string | null>(null);
  const [migrationError, setMigrationError] = useState<string | null>(null);

  const handleMigrateLegacyNotes = async () => {
    setMigratingNotes(true);
    setMigrationMessage(null);
    setMigrationError(null);
    try {
      const result = await migrateLegacyAdminNotes();
      setMigrationMessage(
        `Migrated ${result.migrated} note(s) into the private admin-only vault and cleaned ${result.cleaned} customer-readable document(s).`
      );
    } catch {
      setMigrationError(
        'Could not finish migrating legacy staff notes. Please try again.'
      );
    } finally {
      setMigratingNotes(false);
    }
  };

  const healthEntries = Object.entries(adminHealth) as Array<
    [AdminCollectionKey, (typeof adminHealth)[AdminCollectionKey]]
  >;
  const erroredCollections = healthEntries.filter(([, h]) => Boolean(h.error));
  const truncatedCollections = healthEntries.filter(([, h]) => h.truncated);

  const publishedMenuCount = menuItems.filter(
    (m) => m.status === 'published'
  ).length;
  const publishedEventCount = events.filter(
    (e) => e.status === 'published'
  ).length;
  const openInquiryCount = inquiries.filter(
    (i) => i.status === 'new' || i.status === 'reviewed'
  ).length;

  const validOrders = orders.filter((o) => o.status !== 'cancelled');
  const paidOrders = validOrders.filter((o) =>
    o.paymentStatus.startsWith('paid_')
  );
  const openOrderCount = orders.filter(
    (o) =>
      o.status === 'pending' ||
      o.status === 'confirmed' ||
      o.status === 'preparing' ||
      o.status === 'ready'
  ).length;
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;
  const confirmedOrdersCount = orders.filter(
    (o) => o.status === 'confirmed'
  ).length;
  const preparingOrdersCount = orders.filter(
    (o) => o.status === 'preparing'
  ).length;
  const readyOrdersCount = orders.filter((o) => o.status === 'ready').length;
  const completedOrdersCount = orders.filter(
    (o) => o.status === 'completed'
  ).length;

  const prepItemCount = orders
    .filter(
      (o) =>
        (o.paymentStatus.startsWith('paid_') ||
          (o.paymentStatus === 'unpaid' &&
            o.subtotalCents === 0 &&
            !o.hasUnpricedItems &&
            !!o.promoId)) &&
        (o.status === 'confirmed' || o.status === 'preparing')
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

  const paidOrderRevenueCents = paidOrders.reduce(
    (sum, o) => sum + (o.subtotalCents || 0),
    0
  );
  const paidGiftCardSalesCents = giftCards
    .filter((g) => g.paymentStatus.startsWith('paid_'))
    .reduce((sum, g) => sum + (g.amountCents || 0), 0);
  const paidCateringCents = inquiries.reduce((sum, inq) => {
    if (inq.paymentStatus === 'deposit_paid') {
      return sum + (inq.depositAmountCents || 0);
    }
    if (inq.paymentStatus && inq.paymentStatus.startsWith('paid_')) {
      return sum + (inq.quotedAmountCents || 0);
    }
    return sum;
  }, 0);
  const totalRevenueCents =
    paidOrderRevenueCents + paidGiftCardSalesCents + paidCateringCents;

  const squareTotalCents =
    paidOrders
      .filter((o) => o.paymentStatus === 'paid_square')
      .reduce((s, o) => s + (o.subtotalCents || 0), 0) +
    giftCards
      .filter((g) => g.paymentStatus === 'paid_square')
      .reduce((s, g) => s + (g.amountCents || 0), 0) +
    inquiries
      .filter((i) => i.paymentStatus === 'paid_square')
      .reduce((s, i) => s + (i.quotedAmountCents || 0), 0);

  const venmoTotalCents =
    paidOrders
      .filter((o) => o.paymentStatus === 'paid_venmo')
      .reduce((s, o) => s + (o.subtotalCents || 0), 0) +
    giftCards
      .filter((g) => g.paymentStatus === 'paid_venmo')
      .reduce((s, g) => s + (g.amountCents || 0), 0) +
    inquiries
      .filter((i) => i.paymentStatus === 'paid_venmo')
      .reduce((s, i) => s + (i.quotedAmountCents || 0), 0);

  const totalInboxItems = reviews.length + inquiries.length;
  const handledInboxItems =
    totalInboxItems - pendingReviewCount - openInquiryCount;

  const stats: Array<{
    label: string;
    value: string | number;
    detail: string;
    tab: AdminTabKey;
    accent: string;
  }> = [
    {
      label: 'Open Orders & Preorders',
      value: openOrderCount,
      detail: `${orders.length} loaded order requests`,
      tab: 'orders',
      accent: 'text-[#C91852]',
    },
    {
      label: 'Kitchen Prep Queue',
      value: prepItemCount,
      detail: 'Dishes queued across paid orders',
      tab: 'prep',
      accent: 'text-[#4E632B]',
    },
    {
      label: 'Live Kitchen Alerts',
      value: liveAlertCount,
      detail: `${announcements.length} total announcements`,
      tab: 'alerts',
      accent: 'text-[#A51141]',
    },
    {
      label: 'Active Promos & Reviews',
      value: activePromoCount,
      detail: `${pendingReviewCount} reviews awaiting approval`,
      tab: 'promos',
      accent: 'text-[#C91852]',
    },
    {
      label: 'Active / Requested Plans',
      value: activeSubCount,
      detail: `${subscriptions.length} total subscriptions`,
      tab: 'plans',
      accent: 'text-[#4E632B]',
    },
    {
      label: 'Paid Order Revenue',
      value: formatCurrencyCents(paidOrderRevenueCents),
      detail: `Gift cards: ${formatCurrencyCents(paidGiftCardSalesCents)} · Catering: ${formatCurrencyCents(paidCateringCents)}`,
      tab: 'insights',
      accent: 'text-[#1B1718]',
    },
    {
      label: 'Published Menu Items',
      value: publishedMenuCount,
      detail: `${menuItems.length} total in catalog`,
      tab: 'menu',
      accent: 'text-[#C91852]',
    },
    {
      label: 'Published Events',
      value: publishedEventCount,
      detail: `${events.length} total scheduled`,
      tab: 'events',
      accent: 'text-[#4E632B]',
    },
    {
      label: 'Open Catering Inquiries',
      value: openInquiryCount,
      detail: `${inquiries.length} total submitted`,
      tab: 'inquiries',
      accent: 'text-[#A51141]',
    },
    {
      label: 'Registered Customers',
      value: customers.length,
      detail: 'Verified Firestore profiles',
      tab: 'customers',
      accent: 'text-[#1B1718]',
    },
  ];

  return (
    <div className="space-y-7"><Alerts/>
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Business Overview &amp; Live Gauges
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Real-time fulfillment gauges, order pipeline tracker, separated
          revenue meters, and privacy health directly from Firestore.
        </p>
      </div>

      {/* Privacy & Data Health Alerts */}
      {(legacyAdminNotesCount > 0 ||
        erroredCollections.length > 0 ||
        truncatedCollections.length > 0 ||
        migrationMessage ||
        migrationError) && (
        <div className="space-y-3">
          {migrationMessage && (
            <div className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-xs text-[#3C4D20] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{migrationMessage}</span>
            </div>
          )}
          {migrationError && (
            <div
              role="alert"
              className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141]"
            >
              {migrationError}
            </div>
          )}

          {legacyAdminNotesCount > 0 && (
            <div className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-[#1F1D1E]">
                <Lock className="w-4 h-4 text-[#C91852] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#A51141]">
                    {legacyAdminNotesCount} legacy staff note(s) still reside on
                    customer-readable records
                  </p>
                  <p className="text-[#625A5C] mt-0.5">
                    Move them into the admin-only <code>staffNotes</code> vault
                    and remove the legacy field from customer documents.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={migratingNotes}
                onClick={handleMigrateLegacyNotes}
                className="min-h-[38px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] disabled:opacity-50 shrink-0"
              >
                {migratingNotes
                  ? 'Migrating…'
                  : 'Migrate & Clean Legacy Notes'}
              </button>
            </div>
          )}

          {erroredCollections.length > 0 && (
            <div
              role="alert"
              className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] p-4 text-xs text-[#A51141] space-y-1"
            >
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Some Firestore admin queries returned errors:</span>
              </p>
              {erroredCollections.map(([key, h]) => (
                <p key={key} className="pl-5">
                  <strong>{key}:</strong> {h.error}
                </p>
              ))}
            </div>
          )}

          {truncatedCollections.length > 0 && (
            <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] px-4 py-3 text-xs text-[#5C5255] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#4E632B] shrink-0" />
                <span>
                  Page cap reached for:{' '}
                  <strong className="text-[#1F1D1E]">
                    {truncatedCollections.map(([k]) => k).join(', ')}
                  </strong>
                  . Open Business Insights to load additional pages before
                  exporting CSV.
                </span>
              </p>
              <button
                type="button"
                onClick={() => onSelectTab('insights')}
                className="text-xs font-semibold text-[#C91852] hover:underline shrink-0"
              >
                Review Coverage →
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4 Live SVG Digital Gauges */}
      <section aria-label="Performance gauges">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <RadialGauge
            value={paidOrders.length}
            max={Math.max(validOrders.length, 1)}
            label="Order Payment Rate"
            sublabel={`${paidOrders.length} of ${validOrders.length} verified`}
            tone="sage"
            size={104}
            onClick={() => onSelectTab('orders')}
          />
          <RadialGauge
            value={readyOrdersCount + completedOrdersCount}
            max={Math.max(validOrders.length, 1)}
            label="Fulfillment Progress"
            sublabel={`${readyOrdersCount} ready · ${completedOrdersCount} done`}
            tone="berry"
            size={104}
            onClick={() => onSelectTab('prep')}
          />
          <RadialGauge
            value={publishedMenuCount}
            max={Math.max(menuItems.length, 1)}
            label="Published Menu"
            sublabel={`${publishedMenuCount} of ${menuItems.length} dishes live`}
            tone="rose"
            size={104}
            onClick={() => onSelectTab('menu')}
          />
          <RadialGauge
            value={Math.max(handledInboxItems, 0)}
            max={Math.max(totalInboxItems, 1)}
            label="Inbox Clear Rate"
            sublabel={`${openInquiryCount} inquiries · ${pendingReviewCount} reviews`}
            tone="charcoal"
            size={104}
            onClick={() => onSelectTab('inquiries')}
          />
        </div>
      </section>

      {/* Order Fulfillment Pipeline Tracker */}
      <PipelineTracker
        title="Order Fulfillment Pipeline"
        subtitle="Live breakdown across every stage from new requests through pickup completion."
        stages={[
          { label: 'Pending', count: pendingOrdersCount, tone: 'rose' },
          { label: 'Confirmed', count: confirmedOrdersCount, tone: 'berry' },
          { label: 'Preparing', count: preparingOrdersCount, tone: 'berry' },
          { label: 'Ready', count: readyOrdersCount, tone: 'sage' },
          { label: 'Completed', count: completedOrdersCount, tone: 'charcoal' },
        ]}
        onAction={() => onSelectTab('orders')}
        actionLabel="Manage Orders"
      />

      {/* Revenue Stream & Payment Channel Segmented Meters */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="admin-command-banner rounded-3xl p-5 sm:p-6 text-white border border-[#EBC8D3]/25 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display text-2xl font-semibold text-white">
                Revenue Stream Meters
              </h3>
              <p className="text-xs text-[#C9B8BE]">
                Separated collected totals across Orders, Gift Cards &amp; Catering
              </p>
            </div>
            <span className="admin-digital-digits text-lg font-bold text-[#F6B3C7]">
              {formatCurrencyCents(totalRevenueCents)}
            </span>
          </div>

          <div className="space-y-3.5 admin-digital-bezel rounded-2xl p-4">
            <SegmentedMeter
              label="Paid Meal & Menu Orders"
              value={paidOrderRevenueCents}
              max={Math.max(totalRevenueCents, 1)}
              valueLabel={formatCurrencyCents(paidOrderRevenueCents)}
              tone="berry"
              dark
              segments={14}
            />
            <SegmentedMeter
              label="Paid Gift Card Sales"
              value={paidGiftCardSalesCents}
              max={Math.max(totalRevenueCents, 1)}
              valueLabel={formatCurrencyCents(paidGiftCardSalesCents)}
              tone="rose"
              dark
              segments={14}
            />
            <SegmentedMeter
              label="Paid Catering & Deposits"
              value={paidCateringCents}
              max={Math.max(totalRevenueCents, 1)}
              valueLabel={formatCurrencyCents(paidCateringCents)}
              tone="sage"
              dark
              segments={14}
            />
          </div>
        </div>

        <div className="admin-digital-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#1B1718]">
                Payment &amp; Operations Trackers
              </h3>
              <p className="text-xs text-[#625A5C]">
                Verified Square &amp; Venmo receipts plus live storefront readiness
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('insights')}
              className="text-xs font-semibold text-[#C91852] hover:underline whitespace-nowrap"
            >
              Full Insights →
            </button>
          </div>

          <div className="space-y-3.5 pt-1">
            <SegmentedMeter
              label="Square Verified Receipts"
              value={squareTotalCents}
              max={Math.max(squareTotalCents + venmoTotalCents, 1)}
              valueLabel={formatCurrencyCents(squareTotalCents)}
              tone="berry"
              segments={14}
            />
            <SegmentedMeter
              label="Venmo Verified Receipts"
              value={venmoTotalCents}
              max={Math.max(squareTotalCents + venmoTotalCents, 1)}
              valueLabel={formatCurrencyCents(venmoTotalCents)}
              tone="sage"
              segments={14}
            />
            <SegmentedMeter
              label="Published Events & Plans"
              value={publishedEventCount + activeSubCount}
              max={Math.max(events.length + subscriptions.length, 1)}
              valueLabel={`${publishedEventCount} events · ${activeSubCount} plans`}
              tone="rose"
              segments={14}
            />
          </div>
        </div>
      </div>

      {/* Digital KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={() => onSelectTab(stat.tab)}
            className="text-left admin-digital-card rounded-2xl p-5 hover:border-[#C91852]/60 transition-colors flex flex-col justify-between"
          >
            <div>
              <p className="text-xs font-medium text-[#625A5C]">{stat.label}</p>
              <p
                className={`mt-2 admin-digital-digits text-3xl font-bold leading-none ${stat.accent}`}
              >
                {stat.value}
              </p>
            </div>
            <p className="mt-3 text-[11px] text-[#7A6E72] flex items-center justify-between gap-2">
              <span className="truncate">{stat.detail}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C91852] shrink-0" />
            </p>
          </button>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="admin-digital-card rounded-3xl p-6 sm:p-7">
        <h3 className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
          Quick Actions
        </h3>
        <div className="flex flex-wrap gap-2.5 mt-4">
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
            className="min-h-[42px] px-5 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#3A3537] transition-colors"
          >
            Send Kitchen Alert / SMS
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('promos')}
            className="min-h-[42px] px-5 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-[#1F1D1E] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors"
          >
            Promos &amp; Reviews
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('insights')}
            className="min-h-[42px] px-5 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-[#1F1D1E] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors"
          >
            Business Insights &amp; CSV
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('menu')}
            className="min-h-[42px] px-5 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-[#1F1D1E] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors"
          >
            Manage Weekly Menu
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('media')}
            className="min-h-[42px] px-5 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-[#1F1D1E] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors"
          >
            Upload Gallery Photos
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('business')}
            className="min-h-[42px] px-5 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-[#1F1D1E] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors"
          >
            Edit Business &amp; Square Link
          </button>
        </div>
      </div>

      {/* Expandable Module Roadmap */}
      <div className="admin-command-banner border border-[#EBC8D3]/25 rounded-3xl p-6 sm:p-7 text-white">
        <h3 className="font-display text-2xl font-semibold text-white mb-1.5">
          Expandable Module Roadmap
        </h3>
        <p className="text-xs sm:text-sm text-[#D6C5CB] mb-5">
          This dashboard is structured so each upcoming phase plugs in as a
          dedicated tab without rebuilding the foundation.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {FUTURE_ROADMAP_MODULES.map((mod) => (
            <div
              key={mod.name}
              className="admin-digital-bezel rounded-2xl p-4"
            >
              <p className="font-semibold text-[#FAF5F3]">{mod.name}</p>
              <p className="admin-digital-digits text-[11px] text-[#F6B3C7] mt-1.5">
                {mod.phase}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
