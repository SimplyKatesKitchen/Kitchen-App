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

export type AdminTabKey =
  | 'overview'
  | 'orders'
  | 'prep'
  | 'alerts'
  | 'promos'
  | 'insights' | 'visitors' | 'operations'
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
        (o.paymentStatus.startsWith('paid_') || (o.paymentStatus === 'unpaid' && o.subtotalCents === 0 && !o.hasUnpricedItems && !!o.promoId)) && (o.status === 'confirmed' || o.status === 'preparing')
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

  const paidOrderRevenueCents = orders
    .filter((o) => o.status !== 'cancelled' && o.paymentStatus.startsWith('paid_'))
    .reduce((sum, o) => sum + (o.subtotalCents || 0), 0);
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

  const stats: Array<{
    label: string;
    value: string | number;
    detail: string;
    tab: AdminTabKey;
  }> = [
    {
      label: 'Open Orders & Preorders',
      value: openOrderCount,
      detail: `${orders.length} loaded order requests`,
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
      label: 'Paid Order Revenue',
      value: formatCurrencyCents(paidOrderRevenueCents),
      detail: `Gift cards: ${formatCurrencyCents(paidGiftCardSalesCents)} · Catering: ${formatCurrencyCents(paidCateringCents)}`,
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
          Live counts, separated revenue streams, and privacy health directly
          from Firestore.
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
            <p className="mt-3 text-xs text-[#8F8588] flex items-center justify-between gap-2">
              <span>{stat.detail}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C91852] shrink-0" />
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
            Edit Business &amp; Square Link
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
