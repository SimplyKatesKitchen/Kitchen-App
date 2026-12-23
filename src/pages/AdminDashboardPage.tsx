import {Operations,Visitors} from '../components/admin/BusinessTools'
import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  CalendarCheck,
  ClipboardList,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Megaphone,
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
import {
  AdminOverviewTab,
  type AdminTabKey,
} from '../components/admin/AdminOverviewTab';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminProductionTab } from '../components/admin/AdminProductionTab';
import { AdminNotificationsTab } from '../components/admin/AdminNotificationsTab';
import { AdminPromosReviewsTab } from '../components/admin/AdminPromosReviewsTab';
import { AdminAnalyticsTab } from '../components/admin/AdminAnalyticsTab';
import { AdminMenuTab } from '../components/admin/AdminMenuTab';
import { AdminMealPrepTab } from '../components/admin/AdminMealPrepTab';
import { AdminEventsTab } from '../components/admin/AdminEventsTab';
import { AdminInquiriesTab } from '../components/admin/AdminInquiriesTab';
import { AdminRewardsGiftCardsTab } from '../components/admin/AdminRewardsGiftCardsTab';
import { AdminCustomersTab } from '../components/admin/AdminCustomersTab';
import { AdminBusinessTab } from '../components/admin/AdminBusinessTab';
import { AdminMediaTab } from '../components/admin/AdminMediaTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AdminGuideAIDrawer } from '../components/admin/AdminGuideAIDrawer';
import type { RoutePath } from '../types';

interface AdminDashboardPageProps {
  navigate: (route: RoutePath) => void;
}

const TABS: Array<{
  key: AdminTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'orders', label: 'Orders', icon: ShoppingBag },
  { key: 'prep', label: 'Prep Sheet', icon: ClipboardList },
  { key: 'alerts', label: 'Alerts & SMS', icon: Megaphone },
  { key: 'promos', label: 'Promos & Reviews', icon: Tag },
  { key: 'visitors', label: 'Visitors', icon: BarChart3 },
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
}) => {
  const { user, authReady, isAdmin } = useAuth();
  const { refreshPublicData, refreshAdminData, loadingAdmin } = useAppData();
  const [activeTab, setActiveTab] = useState<AdminTabKey>('overview');
  const [aiOpen, setAiOpen] = useState(false);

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8DFE0] mb-6">
        <div>
          <p className="text-xs font-semibold text-[#C91852] mb-1">
            Administration Dashboard
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#1F1D1E]">
            Simply Kate&apos;s Kitchen Manager
          </h1>
          <p className="text-xs text-[#625A5C] mt-1">
            Signed in as {user.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            className="min-h-[40px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-2 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F6B3C7]" />
            <span>Ask Admin AI</span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loadingAdmin}
            className="min-h-[40px] px-4 rounded-full border border-[#E8DFE0] bg-white text-xs font-semibold text-[#1F1D1E] hover:bg-[#FDF3F5] inline-flex items-center gap-2"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingAdmin ? 'animate-spin' : ''}`}
            />
            <span>Refresh Data</span>
          </button>
        </div>
      </div>

      {/* Horizontal Tab Bar — guaranteed single-line, ordered, no overlap */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-3 mb-8 border-b border-[#E8DFE0]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`min-h-[42px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors ${
                active
                  ? 'bg-[#1B1718] text-white'
                  : 'bg-[#FDF3F5] border border-[#EBC8D3]/70 text-[#5C5255] hover:text-[#1B1718] hover:bg-[#F9E5EB]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      {activeTab === 'overview' && (
        <AdminOverviewTab onSelectTab={setActiveTab} />
      )}
      {activeTab === 'orders' && <AdminOrdersTab />}
      {activeTab === 'prep' && <AdminProductionTab />}
      {activeTab === 'alerts' && <AdminNotificationsTab />}
      {activeTab === 'promos' && <AdminPromosReviewsTab />}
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

      {/* Admin-only floating quick-access trigger (rendered strictly behind admin gate) */}
      {!aiOpen && (
        <button
          type="button"
          onClick={() => setAiOpen(true)}
          aria-label="Open Admin Guide AI"
          className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 h-12 px-4 rounded-full bg-[#1B1718] text-white border border-[#C91852]/50 shadow-lg hover:bg-[#C91852] transition-all inline-flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-[#F6B3C7]" />
          <span className="text-xs font-semibold tracking-wide">
            Admin AI
          </span>
        </button>
      )}

      <AdminGuideAIDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        navigate={navigate}
      />
    </div>
  );
};
