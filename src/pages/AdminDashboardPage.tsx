import {owners} from '../lib/marketing'
const MarketingCenter=lazy(()=>import('../components/admin/MarketingCenter'))
import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  Calendar,
  CalendarCheck,
  ClipboardList,
  Clock,
  Dumbbell,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import type {
  AdminTabKey,
  OverviewSectionId,
} from '../components/admin/AdminOverviewTab';
import {
  AdminTabTelemetryStrip,
  DigitalReadout,
} from '../components/admin/AdminTelemetryKit';
import { formatCurrencyCents } from '../lib/validation';
import { countWeeklyDeliveries } from '../lib/delivery';
import { isThreadUnreadForViewer, subscribeAdminThreads } from '../lib/dmService';
import type { FulfillmentMethod, RoutePath } from '../types';

const AdminOverviewTab = lazy(() =>
  import('../components/admin/AdminOverviewTab').then((m) => ({ default: m.AdminOverviewTab }))
);
const AdminOrdersTab = lazy(() =>
  import('../components/admin/AdminOrdersTab').then((m) => ({ default: m.AdminOrdersTab }))
);
const AdminNotificationsCenterTab = lazy(() =>
  import('../components/admin/AdminNotificationsCenterTab').then((m) => ({
    default: m.AdminNotificationsCenterTab,
  }))
);
const AdminMessagesTab = lazy(() =>
  import('../components/admin/AdminMessagesTab').then((m) => ({
    default: m.AdminMessagesTab,
  }))
);
const AdminProductionTab = lazy(() =>
  import('../components/admin/AdminProductionTab').then((m) => ({ default: m.AdminProductionTab }))
);
const AdminNotificationsTab = lazy(() =>
  import('../components/admin/AdminNotificationsTab').then((m) => ({
    default: m.AdminNotificationsTab,
  }))
);
const AdminPromosReviewsTab = lazy(() =>
  import('../components/admin/AdminPromosReviewsTab').then((m) => ({
    default: m.AdminPromosReviewsTab,
  }))
);
const AdminAffiliatesTab = lazy(() =>
  import('../components/admin/AdminAffiliatesTab').then((m) => ({
    default: m.AdminAffiliatesTab,
  }))
);
const AdminAnalyticsTab = lazy(() =>
  import('../components/admin/AdminAnalyticsTab').then((m) => ({ default: m.AdminAnalyticsTab }))
);
const AdminMenuTab = lazy(() =>
  import('../components/admin/AdminMenuTab').then((m) => ({ default: m.AdminMenuTab }))
);
const AdminMealPrepTab = lazy(() =>
  import('../components/admin/AdminMealPrepTab').then((m) => ({ default: m.AdminMealPrepTab }))
);
const AdminEventsTab = lazy(() =>
  import('../components/admin/AdminEventsTab').then((m) => ({ default: m.AdminEventsTab }))
);
const AdminInquiriesTab = lazy(() =>
  import('../components/admin/AdminInquiriesTab').then((m) => ({ default: m.AdminInquiriesTab }))
);
const AdminRewardsGiftCardsTab = lazy(() =>
  import('../components/admin/AdminRewardsGiftCardsTab').then((m) => ({
    default: m.AdminRewardsGiftCardsTab,
  }))
);
const AdminCustomersTab = lazy(() =>
  import('../components/admin/AdminCustomersTab').then((m) => ({ default: m.AdminCustomersTab }))
);
const AdminBusinessTab = lazy(() =>
  import('../components/admin/AdminBusinessTab').then((m) => ({ default: m.AdminBusinessTab }))
);
const AdminMediaTab = lazy(() =>
  import('../components/admin/AdminMediaTab').then((m) => ({ default: m.AdminMediaTab }))
);
const AdminSettingsTab = lazy(() =>
  import('../components/admin/AdminSettingsTab').then((m) => ({ default: m.AdminSettingsTab }))
);
const Operations = lazy(() =>
  import('../components/admin/BusinessTools').then((m) => ({ default: m.Operations }))
);
const Visitors = lazy(() =>
  import('../components/admin/BusinessTools').then((m) => ({ default: m.Visitors }))
);
const AdminGuideAIDrawer = lazy(() =>
  import('../components/admin/AdminGuideAIDrawer').then((m) => ({ default: m.AdminGuideAIDrawer }))
);

interface AdminDashboardPageProps {
  scrollPageToTop: () => void;
  navigate: (route: RoutePath) => void;
}

const TABS: Array<{
  key: AdminTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'messages', label: 'Messages', icon: MessageCircle },
  { key: 'orders', label: 'Orders', icon: ShoppingBag },
  { key: 'prep', label: 'Prep Sheet', icon: ClipboardList },
  { key: 'alerts', label: 'Alerts & SMS', icon: Megaphone },
  { key: 'marketing', label: 'Marketing Center', icon: BarChart3 },
  { key: 'promos', label: 'Promos & Reviews', icon: Tag },
  { key: 'affiliates', label: 'Gym Partners', icon: Dumbbell },
  { key: 'visitors', label: 'Visitors', icon: Activity },
  { key: 'operations', label: 'Operations', icon: CalendarCheck },
  { key: 'insights', label: 'Insights', icon: BarChart3 },
  { key: 'menu', label: 'Menu', icon: UtensilsCrossed },
  { key: 'plans', label: 'Plans', icon: CalendarCheck },
  { key: 'events', label: 'Events', icon: Calendar },
  { key: 'inquiries', label: 'Catering', icon: Inbox },
  { key: 'rewards', label: 'Rewards & Gifts', icon: Award },
  { key: 'customers', label: 'Customers', icon: Users },
  { key: 'business', label: 'Business', icon: Store },
  { key: 'media', label: 'Photos', icon: ImageIcon },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  navigate,
  scrollPageToTop,
}) => {
  const { user, profile, authReady, isAdmin, adminTitle } = useAuth();
  const {
    siteConfig,
    orders,
    inquiries,
    giftCards,
    reviews,
    gymMemberships,
    legacyAdminNotesCount,
    refreshPublicData,
    refreshAdminData,
    loadingAdmin,
  } = useAppData();
  // A repeat selection is navigation too. Data refreshes and filters keep their position.
  const [selection, select] = useState<{
    tab: AdminTabKey;
    returnTo: OverviewSectionId | null;
    scrollToSection: OverviewSectionId | null;
  }>({ tab: 'overview', returnTo: null, scrollToSection: null });
  const [ordersFulfillmentPreset, setOrdersFulfillmentPreset] = useState<
    'all' | FulfillmentMethod
  >('all');
  const activeTab = selection.tab;
  const setActiveTab = React.useCallback(
    (tab: AdminTabKey, returnToSection?: OverviewSectionId) => {
      if (tab !== 'orders') {
        setOrdersFulfillmentPreset('all');
      }
      select({
        tab,
        returnTo: tab === 'overview' ? null : (returnToSection ?? null),
        scrollToSection: null,
      });
    },
    []
  );
  const returnToOverviewSection = React.useCallback(
    (section: OverviewSectionId) =>
      select({
        tab: 'overview',
        returnTo: null,
        scrollToSection: section,
      }),
    []
  );
  React.useLayoutEffect(() => {
    if (selection.tab === 'overview' && selection.scrollToSection) {
      const targetId =
        selection.scrollToSection === 'roadmap'
          ? 'admin-overview-roadmap'
          : 'admin-overview-features';
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      let cancelled = false;
      let attempts = 0;

      const tryScroll = () => {
        if (cancelled) return;
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'start',
          });
          return;
        }
        attempts += 1;
        if (attempts < 40) {
          window.requestAnimationFrame(tryScroll);
        }
      };

      const frame = window.requestAnimationFrame(tryScroll);
      return () => {
        cancelled = true;
        window.cancelAnimationFrame(frame);
      };
    }

    scrollPageToTop();
    const frame = window.requestAnimationFrame(scrollPageToTop);
    return () => window.cancelAnimationFrame(frame);
  }, [selection, scrollPageToTop]);
  const [aiOpen, setAiOpen] = useState(false);
  const [nowTime, setNowTime] = useState(() => new Date());
  const [unreadDmCount, setUnreadDmCount] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTime(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!user?.uid || !isAdmin) {
      setUnreadDmCount(0);
      return;
    }
    const unsub = subscribeAdminThreads(
      (list) => {
        const count = list.filter((t) =>
          isThreadUnreadForViewer(t, 'admin', user.uid)
        ).length;
        setUnreadDmCount(count);
      },
      () => {
        // Non-fatal badge listener
      }
    );
    return () => unsub();
  }, [user?.uid, isAdmin]);

  const topMetrics = useMemo(() => {
    const openOrders = orders.filter(
      (o) =>
        o.status === 'pending' ||
        o.status === 'confirmed' ||
        o.status === 'preparing' ||
        o.status === 'ready'
    );
    const unpaidOpen = openOrders.filter((o) => o.paymentStatus === 'unpaid').length;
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
      .reduce(
        (sum, o) => sum + o.items.reduce((s, item) => s + item.quantity, 0),
        0
      );

    const paidOrdersCents = orders
      .filter((o) => o.status !== 'cancelled' && o.paymentStatus.startsWith('paid_'))
      .reduce((sum, o) => sum + (o.subtotalCents || 0), 0);
    const paidGiftCents = giftCards
      .filter((g) => g.paymentStatus.startsWith('paid_'))
      .reduce((sum, g) => sum + (g.amountCents || 0), 0);
    const paidCateringCents = inquiries.reduce((sum, inq) => {
      if (inq.paymentStatus === 'deposit_paid') return sum + (inq.depositAmountCents || 0);
      if (inq.paymentStatus?.startsWith('paid_')) return sum + (inq.quotedAmountCents || 0);
      return sum;
    }, 0);

    const openInquiries = inquiries.filter(
      (i) => i.status === 'new' || i.status === 'reviewed'
    ).length;
    const pendingReviews = reviews.filter((r) => r.status === 'pending').length;
    const pendingGifts = giftCards.filter((g) => g.status === 'requested').length;
    const pendingGymMemberships = gymMemberships.filter(
      (m) => m.status === 'pending'
    ).length;
    const attentionTotal =
      unpaidOpen +
      openInquiries +
      pendingReviews +
      pendingGifts +
      pendingGymMemberships +
      legacyAdminNotesCount;

    const weeklyDeliveries = countWeeklyDeliveries(orders);

    return {
      openOrdersCount: openOrders.length,
      unpaidOpen,
      prepDishes,
      combinedCashflowCents: paidOrdersCents + paidGiftCents + paidCateringCents,
      openInquiries,
      pendingReviews,
      pendingGymMemberships,
      attentionTotal,
      weeklyDeliveries,
    };
  }, [orders, inquiries, giftCards, reviews, gymMemberships, legacyAdminNotesCount]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-64 rounded-3xl bg-[#FDF3F5] border border-[#E8DFE0] animate-pulse" />
      </div>
    );
  }

  // Protected Route Gate
  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="bg-white border border-[#E8DFE0] rounded-3xl p-10 space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#C91852] mx-auto stroke-[1.5]" />
          <h1 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Administrator access required
          </h1>
          <p className="text-sm text-[#625A5C] leading-relaxed">
            {user
              ? 'Your signed-in account does not have administrator permissions for Simply Kate’s.'
              : 'Please sign in with an authorized administrator account to access this dashboard.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('account')}
              className="min-h-[44px] px-6 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141]"
            >
              {user ? 'View My Account' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="min-h-[44px] px-6 rounded-full border border-[#E8DFE0] text-sm font-semibold"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleRefresh = async () => {
    await Promise.all([refreshPublicData(), refreshAdminData()]);
  };

  const formattedClock = nowTime.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const formattedDate = nowTime.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const tabCounters: Partial<Record<AdminTabKey, number>> = {
    notifications: topMetrics.attentionTotal,
    messages: unreadDmCount,
    orders: topMetrics.openOrdersCount,
    prep: topMetrics.prepDishes,
    inquiries: topMetrics.openInquiries,
    promos: topMetrics.pendingReviews,
    affiliates: topMetrics.pendingGymMemberships,
  };

  return (
    <div className="admin-workspace max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 md:py-10">
      {/* Brand-Matched Digital Kitchen Command Header */}
      <section className="admin-command-banner rounded-3xl p-5 sm:p-7 text-white border border-[#EBC8D3]/25 mb-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#F6B3C7]">
              <span className="font-semibold">Kitchen Command Center</span>
              <span aria-hidden="true">·</span>
              <span className="admin-digital-digits inline-flex items-center gap-1 text-[#E8D7DC]">
                <Clock className="w-3 h-3 text-[#F6B3C7]" />
                {formattedDate} {formattedClock}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  siteConfig.orderingEnabled
                    ? 'text-[#C5DF9B] font-semibold'
                    : 'text-[#FAD0DE] font-semibold'
                }
              >
                {siteConfig.orderingEnabled ? 'Ordering Open' : 'Ordering Paused'}
              </span>
            </div>
            <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-white leading-tight">
              Simply Kate&apos;s Kitchen Manager
            </h1>
            <p className="text-xs text-[#CBBBC1] mt-1 truncate">
              {adminTitle || 'Administrator'}:{' '}
              {profile?.username ? `@${profile.username} · ` : ''}
              {user.email}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="min-h-[42px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FDE4EC]" />
              <span>Ask Admin AI</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loadingAdmin}
              className="min-h-[42px] px-4 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-white hover:bg-white/18 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingAdmin ? 'animate-spin' : ''}`}
              />
              <span>Refresh Data</span>
            </button>
          </div>
        </div>

        {/* Always-Visible Top Digital Readout Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <DigitalReadout
            label="Open Orders"
            value={topMetrics.openOrdersCount}
            detail={
              topMetrics.unpaidOpen > 0
                ? `${topMetrics.unpaidOpen} awaiting verify`
                : 'All open verified'
            }
            tone="berry"
            dark
            onClick={() => {
              setOrdersFulfillmentPreset('all');
              setActiveTab('orders');
            }}
          />
          <DigitalReadout
            label="Deliveries This Week"
            value={topMetrics.weeklyDeliveries.thisWeekDeliveries}
            detail={`${topMetrics.weeklyDeliveries.targetMondayLabel} · ${topMetrics.weeklyDeliveries.thisWeekWithinRadius} local / ${topMetrics.weeklyDeliveries.thisWeekExtendedRadius} >15 mi`}
            tone="rose"
            dark
            onClick={() => {
              setOrdersFulfillmentPreset('delivery');
              select({
                tab: 'orders',
                returnTo: null,
                scrollToSection: null,
              });
            }}
          />
          <DigitalReadout
            label="Prep Queue Dishes"
            value={topMetrics.prepDishes}
            detail="Confirmed & preparing"
            tone="sage"
            dark
            onClick={() => setActiveTab('prep')}
          />
          <DigitalReadout
            label="Collected Cashflow"
            value={formatCurrencyCents(topMetrics.combinedCashflowCents)}
            detail="Orders · Gifts · Catering"
            tone="rose"
            dark
            onClick={() => setActiveTab('insights')}
          />
          <DigitalReadout
            label="Action Queue"
            value={topMetrics.attentionTotal}
            detail={
              topMetrics.attentionTotal > 0
                ? 'Unpaid · Inquiries · Reviews'
                : 'Everything caught up'
            }
            tone={topMetrics.attentionTotal > 0 ? 'berry' : 'sage'}
            dark
            onClick={() => setActiveTab('notifications')}
          />
        </div>
      </section>

      {/* Horizontal Tab Bar — single-line, brand-matched blush/charcoal/berry */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-3 mb-6 border-b border-[#EBC8D3]"
      >
        {TABS.filter(t=>t.key!=='marketing'||(user.emailVerified&&owners.includes(user.email?.toLowerCase()||''))).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          const count = tabCounters[tab.key];
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`min-h-[42px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors ${
                active
                  ? 'bg-[#C91852] text-white shadow-sm'
                  : 'bg-white border border-[#EBC8D3] text-[#4E4649] hover:text-[#1B1718] hover:bg-[#FDF3F5]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              {typeof count === 'number' && count > 0 && (
                <span
                  className={`admin-digital-digits text-[11px] font-bold ${
                    active ? 'text-[#FDE4EC]' : 'text-[#C91852]'
                  }`}
                >
                  ({count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Contextual Back Navigation Bar on every non-Overview Admin page */}
      {activeTab !== 'overview' && (
        <div
          aria-label="Return navigation"
          className="mb-5 flex flex-wrap items-center gap-2.5"
        >
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="min-h-[40px] px-4 rounded-full bg-white border border-[#EBC8D3] text-xs font-semibold text-[#1B1718] hover:bg-[#FDF3F5] hover:border-[#C91852] transition-colors inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#C91852]" />
            <span>Back to Overview</span>
          </button>

          {selection.returnTo === 'roadmap' && (
            <button
              type="button"
              onClick={() => returnToOverviewSection('roadmap')}
              className="min-h-[40px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-1.5 shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#F6B3C7]" />
              <span>Back to Expandable Module Roadmap</span>
            </button>
          )}

          {selection.returnTo === 'features' && (
            <button
              type="button"
              onClick={() => returnToOverviewSection('features')}
              className="min-h-[40px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-1.5 shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#FDE4EC]" />
              <span>Back to All Active Admin Features &amp; Tools</span>
            </button>
          )}
        </div>
      )}

      {/* Per-Tab Live Digital Display, Gauge & Segmented Tracker across every admin section */}
      <AdminTabTelemetryStrip
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* Active Tab Content (lazy-loaded per tab for fast Admin initial paint) */}
      <Suspense
        fallback={
          <div
            role="status"
            aria-label="Loading section"
            className="space-y-4 py-4"
          >
            <div className="h-28 rounded-3xl bg-[#FDF3F5] border border-[#E8DFE0] animate-pulse" />
            <div className="h-64 rounded-3xl bg-white border border-[#E8DFE0] animate-pulse" />
          </div>
        }
      >
        {activeTab === 'overview' && (
          <AdminOverviewTab
            onSelectTab={setActiveTab}
            onOpenAi={() => setAiOpen(true)}
          />
        )}
        {activeTab === 'notifications' && (
          <AdminNotificationsCenterTab onSelectTab={setActiveTab} />
        )}
        {activeTab === 'messages' && <AdminMessagesTab />}
        {activeTab === 'orders' && (
          <AdminOrdersTab initialFulfillmentFilter={ordersFulfillmentPreset} />
        )}
        {activeTab === 'prep' && <AdminProductionTab />}
        {activeTab === 'alerts' && <AdminNotificationsTab />}
        {activeTab === 'marketing' && user.emailVerified && owners.includes(user.email?.toLowerCase()||'') && <MarketingCenter />}
        {activeTab === 'promos' && <AdminPromosReviewsTab />}
        {activeTab === 'affiliates' && <AdminAffiliatesTab navigate={navigate} />}
        {activeTab === 'visitors' && <Visitors />}
        {activeTab === 'operations' && <Operations />}
        {activeTab === 'insights' && <AdminAnalyticsTab />}
        {activeTab === 'menu' && <AdminMenuTab />}
        {activeTab === 'plans' && <AdminMealPrepTab />}
        {activeTab === 'events' && <AdminEventsTab />}
        {activeTab === 'inquiries' && <AdminInquiriesTab />}
        {activeTab === 'rewards' && <AdminRewardsGiftCardsTab />}
        {activeTab === 'customers' && <AdminCustomersTab />}
        {activeTab === 'business' && <AdminBusinessTab />}
        {activeTab === 'media' && <AdminMediaTab navigate={navigate} />}
        {activeTab === 'settings' && <AdminSettingsTab />}
      </Suspense>

      {/* Bottom Return Bar so long Admin pages also have 1-tap return without scrolling up */}
      {activeTab !== 'overview' && (
        <div
          aria-label="Bottom return navigation"
          className="mt-8 pt-5 border-t border-[#EBC8D3] flex flex-wrap items-center gap-2.5"
        >
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="min-h-[40px] px-4 rounded-full bg-white border border-[#EBC8D3] text-xs font-semibold text-[#1B1718] hover:bg-[#FDF3F5] hover:border-[#C91852] transition-colors inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#C91852]" />
            <span>Back to Overview</span>
          </button>

          {selection.returnTo === 'roadmap' && (
            <button
              type="button"
              onClick={() => returnToOverviewSection('roadmap')}
              className="min-h-[40px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-1.5 shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#F6B3C7]" />
              <span>Back to Expandable Module Roadmap</span>
            </button>
          )}

          {selection.returnTo === 'features' && (
            <button
              type="button"
              onClick={() => returnToOverviewSection('features')}
              className="min-h-[40px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-1.5 shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#FDE4EC]" />
              <span>Back to All Active Admin Features &amp; Tools</span>
            </button>
          )}
        </div>
      )}

      {/* Admin-only floating quick-access trigger (rendered strictly behind admin gate) */}
      {!aiOpen && (
        <button
          type="button"
          onClick={() => setAiOpen(true)}
          aria-label="Open Admin Guide AI"
          className="fixed bottom-20 md:bottom-6 right-3 sm:right-6 z-40 h-11 px-4 rounded-full bg-[#1B1718] text-white border border-[#C91852]/60 shadow-lg hover:bg-[#C91852] transition-colors inline-flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-[#F6B3C7]" />
          <span className="text-xs font-semibold tracking-wide whitespace-nowrap">
            Admin AI
          </span>
        </button>
      )}

      {aiOpen && (
        <Suspense fallback={null}>
          <AdminGuideAIDrawer
            open={aiOpen}
            onClose={() => setAiOpen(false)}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            navigate={navigate}
          />
        </Suspense>
      )}
    </div>
  );
};
