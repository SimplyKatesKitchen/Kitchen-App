import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  ChefHat,
  CreditCard,
  Gift,
  Inbox,
  Megaphone,
  Package,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useCycle } from '../../lib/operations';
import { formatCurrencyCents, formatEventDate } from '../../lib/validation';
import type { AdminTabKey } from './AdminOverviewTab';

interface AdminNotificationsCenterTabProps {
  onSelectTab: (tab: AdminTabKey) => void;
}

type AdminNotifCategory =
  | 'orders'
  | 'inventory'
  | 'catering'
  | 'reviews'
  | 'health';

type AdminNotifFilter = 'all' | 'urgent' | AdminNotifCategory;

interface AdminNotificationEntry {
  id: string;
  category: AdminNotifCategory;
  severity: 'urgent' | 'attention' | 'info';
  title: string;
  body: string;
  meta: string;
  targetTab: AdminTabKey;
  actionLabel: string;
}

const ACK_STORAGE_KEY = 'sk_admin_notifs_ack_v1';

function loadAckIds(): Set<string> {
  try {
    const raw = localStorage.getItem(ACK_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((v): v is string => typeof v === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

function saveAckIds(ids: Set<string>): void {
  try {
    localStorage.setItem(ACK_STORAGE_KEY, JSON.stringify(Array.from(ids).slice(-250)));
  } catch {
    // ignore storage errors
  }
}

export const AdminNotificationsCenterTab: React.FC<
  AdminNotificationsCenterTabProps
> = ({ onSelectTab }) => {
  const {
    siteConfig,
    orders,
    inquiries,
    reviews,
    giftCards,
    subscriptions,
    menuItems,
    adminHealth,
    legacyAdminNotesCount,
  } = useAppData();
  const { data: cycle, upcoming, closed } = useCycle();

  const [filter, setFilter] = useState<AdminNotifFilter>('all');
  const [showAcked, setShowAcked] = useState(false);
  const [ackIds, setAckIds] = useState<Set<string>>(() => loadAckIds());

  const items = useMemo<AdminNotificationEntry[]>(() => {
    const list: AdminNotificationEntry[] = [];

    // 1. Unpaid open orders waiting for Square / Venmo verification
    const openOrders = orders.filter((o) =>
      ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status)
    );
    const unpaidOpen = openOrders.filter((o) => o.paymentStatus === 'unpaid');
    unpaidOpen.slice(0, 8).forEach((order) => {
      list.push({
        id: `unpaid-order:${order.id}:${order.status}`,
        category: 'orders',
        severity: 'urgent',
        title: `Verify payment · ${order.orderNumber} (${order.customerName})`,
        body: `Open order for ${formatCurrencyCents(order.subtotalCents)} is still unpaid. Confirm receipt in Square or Venmo before moving to Confirmed.`,
        meta: [
          order.pickupWindow || 'Pickup window TBD',
          order.preferredDate ? formatEventDate(order.preferredDate) : undefined,
          `${order.items.reduce((sum, i) => sum + i.quantity, 0)} items`,
        ]
          .filter(Boolean)
          .join(' · '),
        targetTab: 'orders',
        actionLabel: 'Open Orders',
      });
    });

    // 1b. Cancelled orders that still show a paid status (refund check)
    const cancelledPaid = orders.filter(
      (o) => o.status === 'cancelled' && o.paymentStatus.startsWith('paid_')
    );
    cancelledPaid.slice(0, 6).forEach((order) => {
      list.push({
        id: `refund-check:${order.id}:${order.paymentStatus}`,
        category: 'orders',
        severity: 'urgent',
        title: `Check refund · ${order.orderNumber} (${order.customerName})`,
        body: `Order was cancelled while marked ${order.paymentStatus.replaceAll('_', ' ')} (${formatCurrencyCents(order.subtotalCents)}). Issue or confirm refund in Square/Venmo and update payment status.`,
        meta: 'Payment reconciliation alert',
        targetTab: 'orders',
        actionLabel: 'Review Refund',
      });
    });

    // 2. Ready-for-pickup & active prep queue summary
    const readyOrders = openOrders.filter((o) => o.status === 'ready');
    if (readyOrders.length > 0) {
      list.push({
        id: `ready-orders:${readyOrders.map((o) => o.id).join(',')}`,
        category: 'orders',
        severity: 'attention',
        title: `${readyOrders.length} order${readyOrders.length === 1 ? '' : 's'} packed & ready for pickup`,
        body: `Mark each order Handed Off in Dispatch or Completed in Orders as customers arrive.`,
        meta: readyOrders
          .slice(0, 3)
          .map((o) => `${o.orderNumber} (${o.customerName})`)
          .join(' · '),
        targetTab: 'prep',
        actionLabel: 'Open Prep & Dispatch',
      });
    }

    const prepDishes = orders
      .filter(
        (o) =>
          (o.paymentStatus.startsWith('paid_') ||
            (o.paymentStatus === 'unpaid' &&
              o.subtotalCents === 0 &&
              !o.hasUnpricedItems &&
              !!o.promoId)) &&
          (o.status === 'confirmed' || o.status === 'preparing')
      )
      .reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0);

    if (prepDishes > 0) {
      list.push({
        id: `prep-queue:${prepDishes}`,
        category: 'orders',
        severity: 'info',
        title: `${prepDishes} paid dish${prepDishes === 1 ? '' : 'es'} queued in Prep Sheet`,
        body: 'Review dish totals, print portion labels, and check the grocery & cost summary before cooking.',
        meta: 'Live kitchen production queue',
        targetTab: 'prep',
        actionLabel: 'Open Prep Sheet',
      });
    }

    // 3. Inventory / Stock & Storefront Cycle Alerts
    if (!siteConfig.orderingEnabled) {
      list.push({
        id: 'storefront:paused',
        category: 'inventory',
        severity: 'attention',
        title: 'Storefront ordering is currently paused',
        body: 'Customers can browse the Weekly Menu, but checkout is disabled until you re-enable ordering in Operations or Settings.',
        meta: 'Global ordering toggle',
        targetTab: 'operations',
        actionLabel: 'Open Operations',
      });
    }

    if (closed) {
      list.push({
        id: `cycle:closed:${cycle.revision}`,
        category: 'inventory',
        severity: 'attention',
        title: 'Weekly ordering cutoff has passed',
        body: 'New orders are paused by the Operations schedule. Use "Move draft 1 week ahead" in Operations when opening the next menu cycle.',
        meta: 'Operations weekly schedule',
        targetTab: 'operations',
        actionLabel: 'Roll Next Cycle',
      });
    } else if (upcoming) {
      list.push({
        id: `cycle:upcoming:${cycle.revision}`,
        category: 'inventory',
        severity: 'info',
        title: 'Scheduled menu drop has not opened yet',
        body: 'Your upcoming open time is armed in Operations. Verify dish stock quantities and photos before launch.',
        meta: 'Scheduled weekly drop',
        targetTab: 'operations',
        actionLabel: 'Review Schedule',
      });
    }

    const publishedItems = menuItems.filter((m) => m.status === 'published');
    const soldOutItems = publishedItems.filter(
      (m) =>
        m.availability === 'sold_out' ||
        (Object.hasOwn(cycle.stock, m.id) && cycle.stock[m.id] <= 0)
    );
    const lowStockItems = publishedItems.filter(
      (m) =>
        m.availability === 'available' &&
        Object.hasOwn(cycle.stock, m.id) &&
        cycle.stock[m.id] > 0 &&
        cycle.stock[m.id] <= 5
    );

    if (soldOutItems.length > 0) {
      list.push({
        id: `inventory:soldout:${soldOutItems.map((m) => m.id).join(',')}`,
        category: 'inventory',
        severity: 'urgent',
        title: `${soldOutItems.length} published dish${soldOutItems.length === 1 ? '' : 'es'} sold out`,
        body: soldOutItems
          .slice(0, 5)
          .map((m) => m.name)
          .join(', '),
        meta: 'Restock quantity in Menu or Operations',
        targetTab: 'menu',
        actionLabel: 'Manage Stock',
      });
    }

    if (lowStockItems.length > 0) {
      list.push({
        id: `inventory:low:${lowStockItems.map((m) => `${m.id}:${cycle.stock[m.id]}`).join(',')}`,
        category: 'inventory',
        severity: 'attention',
        title: `${lowStockItems.length} dish${lowStockItems.length === 1 ? '' : 'es'} running low (5 or fewer left)`,
        body: lowStockItems
          .slice(0, 5)
          .map((m) => `${m.name} (${cycle.stock[m.id]} left)`)
          .join(' · '),
        meta: 'Live operations/live inventory',
        targetTab: 'menu',
        actionLabel: 'Update Quantities',
      });
    }

    // 4. Catering Inquiries, Gift Cards & Meal Prep Subscriptions
    const openInquiries = inquiries.filter(
      (inq) => inq.status === 'new' || inq.status === 'reviewed'
    );
    openInquiries.slice(0, 6).forEach((inq) => {
      list.push({
        id: `inquiry:${inq.id}:${inq.status}`,
        category: 'catering',
        severity: inq.status === 'new' ? 'urgent' : 'attention',
        title: `${inq.status === 'new' ? 'New catering inquiry' : 'Catering follow-up'} · ${inq.customerName}`,
        body: `${inq.eventType} for ${inq.guestCount} guests on ${formatEventDate(inq.eventDate)} at ${inq.eventLocation}.`,
        meta: inq.quotedAmountCents
          ? `Quoted ${formatCurrencyCents(inq.quotedAmountCents)}`
          : 'Needs quote & proposal',
        targetTab: 'inquiries',
        actionLabel: 'Open Catering',
      });
    });

    const requestedGifts = giftCards.filter((g) => g.status === 'requested');
    if (requestedGifts.length > 0) {
      list.push({
        id: `gifts:requested:${requestedGifts.map((g) => g.id).join(',')}`,
        category: 'catering',
        severity: 'attention',
        title: `${requestedGifts.length} gift card request${requestedGifts.length === 1 ? '' : 's'} awaiting activation`,
        body: requestedGifts
          .slice(0, 4)
          .map((g) => `${g.recipientName} (${formatCurrencyCents(g.amountCents)})`)
          .join(' · '),
        meta: 'Verify payment before setting Active',
        targetTab: 'rewards',
        actionLabel: 'Open Rewards & Gifts',
      });
    }

    const requestedSubs = subscriptions.filter((s) => s.status === 'requested');
    if (requestedSubs.length > 0) {
      list.push({
        id: `subs:requested:${requestedSubs.map((s) => s.id).join(',')}`,
        category: 'catering',
        severity: 'attention',
        title: `${requestedSubs.length} new meal prep subscription request${requestedSubs.length === 1 ? '' : 's'}`,
        body: requestedSubs
          .slice(0, 4)
          .map((s) => `${s.customerName} · ${s.planName}`)
          .join(' · '),
        meta: 'Confirm cadence & pickup window',
        targetTab: 'plans',
        actionLabel: 'Open Plans',
      });
    }

    // 5. Pending Reviews
    const pendingReviews = reviews.filter((r) => r.status === 'pending');
    if (pendingReviews.length > 0) {
      list.push({
        id: `reviews:pending:${pendingReviews.map((r) => r.id).join(',')}`,
        category: 'reviews',
        severity: 'attention',
        title: `${pendingReviews.length} customer review${pendingReviews.length === 1 ? '' : 's'} waiting for approval`,
        body: `Approve verified testimonials so they publish to the storefront.`,
        meta: pendingReviews
          .slice(0, 3)
          .map((r) => `${r.customerName} (${r.rating}★)`)
          .join(' · '),
        targetTab: 'promos',
        actionLabel: 'Review Testimonials',
      });
    }

    // 6. System & Data Health Alerts
    const healthErrors = Object.entries(adminHealth).filter(([, state]) => state.error);
    healthErrors.forEach(([key, state]) => {
      list.push({
        id: `health:err:${key}:${state.error}`,
        category: 'health',
        severity: 'urgent',
        title: `Collection read warning · ${key}`,
        body: state.error || 'Unable to sync this collection cleanly.',
        meta: 'Click Refresh Data or check Operations health',
        targetTab: 'operations',
        actionLabel: 'Check System Health',
      });
    });

    const truncatedCollections = Object.entries(adminHealth).filter(
      ([, state]) => state.truncated
    );
    if (truncatedCollections.length > 0) {
      list.push({
        id: `health:trunc:${truncatedCollections.map(([k]) => k).join(',')}`,
        category: 'health',
        severity: 'info',
        title: `Large collection cap reached (${truncatedCollections.map(([k]) => k).join(', ')})`,
        body: 'Admin view shows the most recent documents. Run an encrypted backup in Operations to keep full archives.',
        meta: 'Operations backup & recovery',
        targetTab: 'operations',
        actionLabel: 'Open Backup',
      });
    }

    if (legacyAdminNotesCount > 0) {
      list.push({
        id: `health:legacy-notes:${legacyAdminNotesCount}`,
        category: 'health',
        severity: 'attention',
        title: `${legacyAdminNotesCount} legacy private note${legacyAdminNotesCount === 1 ? '' : 's'} ready to migrate`,
        body: 'Move legacy notes into the private /staffNotes vault from the Overview tab so customer documents stay strictly clean.',
        meta: 'Privacy & staff vault hygiene',
        targetTab: 'overview',
        actionLabel: 'Open Overview',
      });
    }

    return list;
  }, [
    orders,
    siteConfig.orderingEnabled,
    closed,
    upcoming,
    cycle.revision,
    cycle.stock,
    menuItems,
    inquiries,
    giftCards,
    subscriptions,
    reviews,
    adminHealth,
    legacyAdminNotesCount,
  ]);

  const unackedItems = useMemo(
    () => items.filter((item) => !ackIds.has(item.id)),
    [items, ackIds]
  );

  const visibleItems = useMemo(() => {
    const base = showAcked ? items : unackedItems;
    if (filter === 'all') return base;
    if (filter === 'urgent') return base.filter((i) => i.severity === 'urgent');
    return base.filter((i) => i.category === filter);
  }, [items, unackedItems, showAcked, filter]);

  const urgentCount = unackedItems.filter((i) => i.severity === 'urgent').length;

  const toggleAck = (id: string) => {
    const next = new Set(ackIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setAckIds(next);
    saveAckIds(next);
  };

  const markAllReviewed = () => {
    const next = new Set(ackIds);
    items.forEach((item) => next.add(item.id));
    setAckIds(next);
    saveAckIds(next);
  };

  const iconFor = (cat: AdminNotifCategory) => {
    switch (cat) {
      case 'orders':
        return CreditCard;
      case 'inventory':
        return Package;
      case 'catering':
        return Inbox;
      case 'reviews':
        return Star;
      case 'health':
        return ShieldAlert;
    }
  };

  const FILTERS: Array<{ key: AdminNotifFilter; label: string }> = [
    { key: 'all', label: 'All Active' },
    { key: 'urgent', label: `Urgent (${urgentCount})` },
    { key: 'orders', label: 'Orders & Prep' },
    { key: 'inventory', label: 'Stock & Cycle' },
    { key: 'catering', label: 'Catering & Gifts' },
    { key: 'reviews', label: 'Reviews' },
    { key: 'health', label: 'System Health' },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="rounded-3xl bg-white border border-[#EBC8D3] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C91852]">
            <Bell className="w-4 h-4" />
            <span>Admin Notification Center</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B1718]">
            Live Kitchen Operations Inbox
          </h2>
          <p className="text-xs sm:text-sm text-[#625A5C]">
            Every unpaid order, low-stock item, catering inquiry, pending review, and system warning in one prioritized feed. Click any action button to jump directly to the right tab.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('alerts')}
            className="min-h-[42px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2"
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Broadcast Customer Alert</span>
          </button>
          {unackedItems.length > 0 && (
            <button
              type="button"
              onClick={markAllReviewed}
              className="min-h-[42px] px-4 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-xs font-semibold text-[#1B1718] hover:bg-[#F9E5EB] transition-colors inline-flex items-center gap-1.5"
            >
              <CheckCheck className="w-4 h-4 text-[#C91852]" />
              <span>Mark All Reviewed</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAcked((prev) => !prev)}
            className={`min-h-[42px] px-4 rounded-full border text-xs font-semibold transition-colors ${
              showAcked
                ? 'bg-[#1B1718] text-white border-[#1B1718]'
                : 'bg-white border-[#E8DFE0] text-[#4E4649] hover:border-[#C91852]/50'
            }`}
          >
            {showAcked ? 'Showing Reviewed' : 'Show Reviewed'}
          </button>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1">
        {FILTERS.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#1B1718] text-white'
                  : 'bg-white border border-[#EBC8D3] text-[#4E4649] hover:bg-[#FDF3F5] hover:text-[#1B1718]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Live Feed */}
      {visibleItems.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#EBC8D3] p-10 text-center space-y-3">
          <ChefHat className="w-9 h-9 text-[#4E632B] mx-auto" />
          <h3 className="font-display text-2xl font-semibold text-[#1B1718]">
            Kitchen inbox is clear
          </h3>
          <p className="text-sm text-[#625A5C] max-w-md mx-auto">
            No unreviewed alerts match this filter right now. New orders, stock warnings, and customer inquiries will appear here automatically.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onSelectTab('orders')}
              className="min-h-[42px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852]"
            >
              View Orders
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('menu')}
              className="min-h-[42px] px-4 rounded-full border border-[#EBC8D3] text-xs font-semibold text-[#1B1718] hover:bg-[#FDF3F5]"
            >
              Manage Menu Stock
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((entry) => {
            const Icon = iconFor(entry.category);
            const isAcked = ackIds.has(entry.id);
            const accentClass =
              entry.severity === 'urgent'
                ? 'border-[#C91852]/50 bg-[#FDF3F5]'
                : entry.severity === 'attention'
                  ? 'border-[#EBC8D3] bg-white'
                  : 'border-[#E8DFE0] bg-white/90';

            return (
              <article
                key={entry.id}
                className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                  isAcked ? 'opacity-70 bg-white border-[#ECE2E5]' : accentClass
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        entry.severity === 'urgent' && !isAcked
                          ? 'bg-[#C91852] text-white'
                          : 'bg-[#1B1718] text-[#F6B3C7]'
                      }`}
                    >
                      {entry.severity === 'urgent' ? (
                        <AlertTriangle className="w-4 h-4" />
                      ) : entry.category === 'catering' && entry.title.includes('gift') ? (
                        <Gift className="w-4 h-4" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-semibold text-[#1B1718]">
                          {entry.title}
                        </h3>
                        <span
                          className={`text-[11px] font-semibold uppercase tracking-wide ${
                            entry.severity === 'urgent'
                              ? 'text-[#C91852]'
                              : entry.severity === 'attention'
                                ? 'text-[#8C3F57]'
                                : 'text-[#4E632B]'
                          }`}
                        >
                          {entry.severity}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#4E4649] leading-relaxed">
                        {entry.body}
                      </p>
                      <p className="text-xs text-[#7A6C70]">{entry.meta}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectTab(entry.targetTab)}
                      className="min-h-[42px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-1.5"
                    >
                      <span>{entry.actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAck(entry.id)}
                      className="min-h-[42px] px-3.5 rounded-full border border-[#EBC8D3] bg-white text-xs font-semibold text-[#4E4649] hover:text-[#1B1718] hover:bg-[#FDF3F5] inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isAcked ? 'Reopen' : 'Reviewed'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
