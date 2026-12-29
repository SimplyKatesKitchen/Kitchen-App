import {Alerts} from './Dispatch'
import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { FUTURE_ROADMAP_MODULES } from '../../lib/constants';
import { countWeeklyDeliveries } from '../../lib/delivery';
import { formatCurrencyCents } from '../../lib/validation';
import type { AdminCollectionKey } from '../../types';
import {
  PipelineTracker,
  RadialGauge,
  SegmentedMeter,
} from './AdminTelemetryKit';

export type AdminTabKey =
  | 'overview'
  | 'notifications'
  | 'messages'
  | 'orders'
  | 'prep'
  | 'alerts'
  | 'marketing'
  | 'promos'
  | 'affiliates'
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

export type OverviewSectionId = 'roadmap' | 'features';

interface AdminOverviewTabProps {
  onSelectTab: (tab: AdminTabKey, returnToSection?: OverviewSectionId) => void;
  onOpenAi?: () => void;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  onSelectTab,
  onOpenAi,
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
    gymMemberships,
    adminHealth,
    legacyAdminNotesCount,
    migrateLegacyAdminNotes,
  } = useAppData();

  const [migratingNotes, setMigratingNotes] = useState(false);
  const [migrationMessage, setMigrationMessage] = useState<string | null>(null);
  const [migrationError, setMigrationError] = useState<string | null>(null);
  const [roadmapReturnSection, setRoadmapReturnSection] = useState<string | null>(null);

  const scrollToOverviewAnchor = (elementId: string, block: ScrollLogicalPosition = 'start') => {
    const el = document.getElementById(elementId);
    if (!el) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block,
    });
  };

  const handleRoadmapOverviewJump = (sectionId: string) => {
    setRoadmapReturnSection(sectionId);
    scrollToOverviewAnchor(sectionId, 'center');
  };

  const handleReturnToRoadmap = () => {
    setRoadmapReturnSection(null);
    scrollToOverviewAnchor('admin-overview-roadmap', 'start');
  };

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
  const pendingGymApprovalsCount = gymMemberships.filter(
    (m) => m.status === 'pending'
  ).length;
  const approvedGymMembersCount = gymMemberships.filter(
    (m) => m.status === 'approved'
  ).length;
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

  const weeklyDeliveries = countWeeklyDeliveries(orders);

  const stats: Array<{
    label: string;
    value: string | number;
    detail: string;
    tab: AdminTabKey;
    accent: string;
  }> = [
    {
      label: 'Deliveries Required This Week',
      value: weeklyDeliveries.thisWeekDeliveries,
      detail: `${weeklyDeliveries.targetMondayLabel} · ${weeklyDeliveries.thisWeekWithinRadius} local, ${weeklyDeliveries.thisWeekExtendedRadius} >15 mi`,
      tab: 'orders',
      accent: 'text-[#C91852]',
    },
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
      label: 'Gym Partner Members',
      value: approvedGymMembersCount,
      detail: `${pendingGymApprovalsCount} pending approval`,
      tab: 'affiliates',
      accent: 'text-[#4E632B]',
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
      <section
        id="admin-overview-gauges"
        aria-label="Performance gauges"
        className={`scroll-mt-24 rounded-3xl transition-shadow ${
          roadmapReturnSection === 'admin-overview-gauges'
            ? 'p-3 ring-2 ring-[#C91852] ring-offset-2 space-y-3'
            : ''
        }`}
      >
        {roadmapReturnSection === 'admin-overview-gauges' && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleReturnToRoadmap}
              className="min-h-[36px] px-3.5 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#F6B3C7]" />
              <span>Back to Expandable Module Roadmap</span>
            </button>
          </div>
        )}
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
      <div
        id="admin-overview-roadmap"
        className="scroll-mt-24 admin-command-banner border border-[#EBC8D3]/25 rounded-3xl p-6 sm:p-7 text-white"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h3 className="font-display text-2xl font-semibold text-white mb-1.5">
              Expandable Module Roadmap
            </h3>
            <p className="text-xs sm:text-sm text-[#D6C5CB]">
              Every live capability plugged into Simply Kate&apos;s Kitchen Manager plus upcoming expansion slots. Click any active module to jump straight to its workspace.
            </p>
          </div>
          <span className="admin-digital-digits text-xs font-semibold text-[#C5DF9B] shrink-0">
            {FUTURE_ROADMAP_MODULES.filter((m) => m.phase.startsWith('Active')).length} Live ·{' '}
            {FUTURE_ROADMAP_MODULES.filter((m) => !m.phase.startsWith('Active')).length} Planned
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {FUTURE_ROADMAP_MODULES.map((mod) => {
            const isActive = mod.phase.startsWith('Active');
            const targetTab = mod.tab as AdminTabKey | null;
            if (isActive && targetTab) {
              return (
                <button
                  key={mod.name}
                  type="button"
                  onClick={() => {
                    if (targetTab === 'overview') {
                      handleRoadmapOverviewJump(
                        mod.sectionId || 'admin-overview-gauges'
                      );
                    } else {
                      setRoadmapReturnSection(null);
                      onSelectTab(targetTab, 'roadmap');
                    }
                  }}
                  className="admin-digital-bezel rounded-2xl p-4 text-left hover:border-[#F6B3C7]/60 hover:bg-white/[0.06] transition-colors flex flex-col justify-between gap-2 min-h-[96px]"
                >
                  <p className="font-semibold text-[#FAF5F3] leading-snug">
                    {mod.name}
                  </p>
                  <p className="admin-digital-digits text-[11px] text-[#C5DF9B] flex items-center justify-between gap-2">
                    <span>{mod.phase}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#F6B3C7] shrink-0" />
                  </p>
                </button>
              );
            }
            return (
              <div
                key={mod.name}
                className="admin-digital-bezel rounded-2xl p-4 opacity-80 flex flex-col justify-between gap-2 min-h-[96px]"
              >
                <p className="font-semibold text-[#FAF5F3] leading-snug">
                  {mod.name}
                </p>
                <p className="admin-digital-digits text-[11px] text-[#F6B3C7]">
                  {mod.phase}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Admin Features & Tools Directory — Every Active Admin Tool Clickable */}
      <section
        id="admin-overview-features"
        className="scroll-mt-24 admin-digital-card rounded-3xl p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#C91852]">
              Active Admin Directory
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B1718] mt-0.5">
              All Active Admin Features &amp; Tools
            </h3>
            <p className="text-xs sm:text-sm text-[#625A5C] mt-1">
              Click any tool or information panel below to jump directly to that section at the top of the page.
            </p>
          </div>
          <span className="admin-digital-digits text-xs font-semibold text-[#4E632B] shrink-0">
            25 Active Tools · 19 Tabs
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(
            [
              {
                title: 'Admin Notification Center',
                tab: 'notifications' as AdminTabKey,
                category: 'Operations',
                description:
                  'Prioritized live inbox for unpaid orders, low stock, catering leads, pending reviews, and system alerts.',
              },
              {
                title: 'Private Direct Messages (Team & Customers)',
                tab: 'messages' as AdminTabKey,
                category: 'Messaging',
                description:
                  'Private Admin-to-Admin team chat and 1-on-1 customer text threads with profile pics, emojis, reactions, and Inbox Refresh.',
              },
              {
                title: 'Orders & Square/Venmo Verification',
                tab: 'orders' as AdminTabKey,
                category: 'Orders',
                description:
                  'Verify Square/Venmo receipts, update statuses, print packing slips, save private /staffNotes, and award points.',
              },
              {
                title: 'Kitchen Prep Sheet & Date Filters',
                tab: 'prep' as AdminTabKey,
                category: 'Kitchen',
                description:
                  'Aggregated dish cooking counts filtered by Today, All Dates, pickup type, or pop-up event with CSV & print.',
              },
              {
                title: 'Pickup Dispatch & Portion Labels',
                tab: 'prep' as AdminTabKey,
                category: 'Kitchen',
                description:
                  'Check orders off as Handed Off, Missed, or Late and print 4-column container portion labels.',
              },
              {
                title: 'Grocery List & Recipe Food Costing',
                tab: 'prep' as AdminTabKey,
                category: 'Kitchen',
                description:
                  'Attach ingredient recipes and unit prices per dish to auto-generate shopping lists and food-cost margins.',
              },
              {
                title: '50-Item Shop Menu Import & Stock Qty',
                tab: 'menu' as AdminTabKey,
                category: 'Menu',
                description:
                  'Sync all 50 dishes from simplykateskitchen.shop/meals, update inline quantities, or reset stock for a new week.',
              },
              {
                title: 'Per-Dish Live Photos & Nutrition Editor',
                tab: 'menu' as AdminTabKey,
                category: 'Menu',
                description:
                  'Upload photos directly to dishes so they publish live on Weekly Menu, plus edit macros, allergens, and dietary tags.',
              },
              {
                title: 'Weekly Cycle Rollover & Cutoff Timer',
                tab: 'operations' as AdminTabKey,
                category: 'Operations',
                description:
                  'Schedule weekly opens/closes times, shift drafts 1 week ahead in one click, and manage pickup slot capacities.',
              },
              {
                title: 'Square & Venmo Receipt Payment Matcher',
                tab: 'operations' as AdminTabKey,
                category: 'Operations',
                description:
                  'Cross-check provider transaction IDs and exact dollar amounts against recorded receipts and flag discrepancies.',
              },
              {
                title: 'Encrypted .skbk Backup & System Health',
                tab: 'operations' as AdminTabKey,
                category: 'Operations',
                description:
                  'Export passphrase-encrypted kitchen backups, verify archives locally, check live service health, and monitor quota.',
              },
              {
                title: '7-Section Visitor Intelligence Cockpit',
                tab: 'visitors' as AdminTabKey,
                category: 'Analytics',
                description:
                  'Privacy-safe traffic telemetry, acquisition sources (Instagram/TikTok/Google), top pages, devices, and city geography.',
              },
              {
                title: 'Performance Sales & Promo Attribution',
                tab: 'visitors' as AdminTabKey,
                category: 'Analytics',
                description:
                  'Track repeat-buyer rate, average order value, and map promo codes to marketing channels to measure ROI.',
              },
              {
                title: 'Campaign QR Code PNGs & Abandonment',
                tab: 'visitors' as AdminTabKey,
                category: 'Analytics',
                description:
                  'Generate tracked campaign links, download print-ready QR code PNGs, and inspect estimated cart abandonment.',
              },
              {
                title: 'Google Search Console & /discover/ SEO',
                tab: 'visitors' as AdminTabKey,
                category: 'Analytics',
                description:
                  'Manage public sitemap.xml and /discover/ search landing pages plus optional Search Console inspection.',
              },
              {
                title: 'Financial Reports, Expenses & Voiding',
                tab: 'insights' as AdminTabKey,
                category: 'Finance',
                description:
                  'Separated Orders, Gift Cards & Catering cashflow, expense recording/voiding audit trail, Net Profit, and 7-day forecast.',
              },
              {
                title: 'Bookkeeping CSV & Data Coverage Check',
                tab: 'insights' as AdminTabKey,
                category: 'Finance',
                description:
                  'Verify full collection coverage with Load More pagination before exporting clean accounting spreadsheets.',
              },
              {
                title: 'Storefront Alerts & SMS/Email Broadcasts',
                tab: 'alerts' as AdminTabKey,
                category: 'Marketing',
                description:
                  'Publish pinned kitchen banners linked to storefront pages and draft SMS/Email drops for opted-in customers.',
              },
              {
                title: 'Promo Codes & Customer Review Moderation',
                tab: 'promos' as AdminTabKey,
                category: 'Marketing',
                description:
                  'Create percent or dollar-off promo codes and approve, feature on Home, or reply to customer reviews.',
              },
              {
                title: 'Private Gym Partner Codes & Member Approvals',
                tab: 'affiliates' as AdminTabKey,
                category: 'Partners',
                description:
                  'Configure private codes for Club Sweat, GFiT Cherry Hill, Laughing Buddha, and The Firm and approve or deny member verification requests.',
              },
              {
                title: 'Meal Prep Plans & Subscription Requests',
                tab: 'plans' as AdminTabKey,
                category: 'Services',
                description:
                  'Publish weekly or biweekly meal prep bundles and manage Requested, Active, Paused, or Cancelled member plans.',
              },
              {
                title: 'Pop-Up Events, Preorders & RSVP Tracker',
                tab: 'events' as AdminTabKey,
                category: 'Services',
                description:
                  'Schedule gym pop-ups and markets, toggle event preorders on/off, and monitor expected guest RSVPs.',
              },
              {
                title: 'Catering Proposals, Deposits & Printing',
                tab: 'inquiries' as AdminTabKey,
                category: 'Services',
                description:
                  'Build customer-visible quotes and deposits, send email drafts, print proposals, and track paid balances.',
              },
              {
                title: 'Rewards, Referrals, Birthdays & Gift Cards',
                tab: 'rewards' as AdminTabKey,
                category: 'Loyalty',
                description:
                  'Approve friend referral bonuses and birthday month perks, adjust loyalty points, and activate digital gift cards.',
              },
              {
                title: 'Registered Customers Directory',
                tab: 'customers' as AdminTabKey,
                category: 'Directory',
                description:
                  'Look up registered member profiles, dietary preferences, and SMS/email opt-in permissions.',
              },
              {
                title: 'Photos, Business Info & Master Settings',
                tab: 'media' as AdminTabKey,
                category: 'Storefront',
                description:
                  'Upload 1–10 gallery photos, assign Hero/Flyer slots, or update hours, Square/Venmo links, and ordering toggles.',
              },
            ] as const
          ).map((feature) => (
            <button
              key={feature.title}
              type="button"
              onClick={() => onSelectTab(feature.tab, 'features')}
              className="group rounded-2xl border border-[#EBC8D3] bg-[#FCF7F6] hover:bg-[#FDF3F5] hover:border-[#C91852] p-4 text-left transition-colors flex flex-col justify-between gap-3 min-h-[124px]"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8C3F57]">
                    {feature.category}
                  </span>
                  <span className="text-[11px] font-semibold text-[#4E632B]">
                    Active
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#1B1718] group-hover:text-[#C91852] transition-colors leading-snug">
                  {feature.title}
                </p>
                <p className="text-xs text-[#625A5C] leading-relaxed">
                  {feature.description}
                </p>
              </div>
              <span className="text-xs font-semibold text-[#C91852] inline-flex items-center gap-1">
                <span>Open tool</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>

        {/* Direct shortcuts for Business Info, Master Settings & Admin Guide AI */}
        <div
          id="admin-overview-ai"
          className={`scroll-mt-24 pt-3 border-t border-[#F0DFE4] rounded-2xl transition-all ${
            roadmapReturnSection === 'admin-overview-ai'
              ? 'p-4 bg-[#FDF3F5] border border-[#C91852] ring-2 ring-[#C91852]/25 space-y-3'
              : 'flex flex-wrap items-center gap-2.5'
          }`}
        >
          {roadmapReturnSection === 'admin-overview-ai' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#A51141]">
                Admin Guide AI &amp; Storefront Ask Kate controls are right here (or tap the floating Admin AI button anytime).
              </p>
              <button
                type="button"
                onClick={handleReturnToRoadmap}
                className="min-h-[36px] px-3.5 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#F6B3C7]" />
                <span>Back to Expandable Module Roadmap</span>
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectTab('business', 'features')}
              className="min-h-[42px] px-4 rounded-full border border-[#EBC8D3] bg-white text-xs font-semibold text-[#1B1718] hover:border-[#C91852] hover:bg-[#FDF3F5] transition-colors inline-flex items-center gap-1.5"
            >
              <span>Business Info &amp; Payment Links</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C91852]" />
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('settings', 'features')}
              className="min-h-[42px] px-4 rounded-full border border-[#EBC8D3] bg-white text-xs font-semibold text-[#1B1718] hover:border-[#C91852] hover:bg-[#FDF3F5] transition-colors inline-flex items-center gap-1.5"
            >
              <span>Master Settings &amp; Ask Kate Toggle</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C91852]" />
            </button>
            {onOpenAi && (
              <button
                type="button"
                onClick={onOpenAi}
                className="min-h-[42px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-1.5"
              >
                <span>Open Admin Guide AI (19-Tab Source of Truth)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
