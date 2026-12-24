import { DeviceAlerts } from "../components/DeviceAlerts";
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  Gift,
  Megaphone,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { PickupCalendar } from '../components/OrderUpdates';
import { CustomerMessagesPanel } from '../components/CustomerMessagesPanel';
import { isThreadUnreadForViewer, subscribeCustomerThread } from '../lib/dmService';
import {
  buildUserNotifications,
  loadReadUserNotifIds,
  saveReadUserNotifIds,
  subscribeUserNotifChanges,
  type UserNotificationCategory,
} from '../lib/notificationsFeed';
import {
  clearInboxContactDraft,
  readInboxContactDraft,
  type InboxContactDraft,
} from '../lib/delivery';
import type { RoutePath } from '../types';

interface NotificationsPageProps {
  navigate: (route: RoutePath) => void;
}

type FilterKey = 'all' | UserNotificationCategory;

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All Updates' },
  { key: 'orders', label: 'Orders & Pickup' },
  { key: 'alerts', label: 'Kitchen Alerts' },
  { key: 'rewards', label: 'Proposals & Gifts' },
  { key: 'events', label: 'Pop-Ups' },
];

export const NotificationsPage: React.FC<NotificationsPageProps> = ({ navigate }) => {
  const { user, profile, isAdmin } = useAuth();
  const {
    announcements,
    myOrders,
    myInquiries,
    myGiftCards,
    mySubscriptions,
    myEventRsvps,
    events,
  } = useAppData();

  const [pendingContactDraft, setPendingContactDraft] =
    useState<InboxContactDraft | null>(() => readInboxContactDraft());
  const [section, setSection] = useState<'updates' | 'messages'>(() =>
    readInboxContactDraft() ? 'messages' : 'updates'
  );
  const [hasUnreadDm, setHasUnreadDm] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [readIds, setReadIds] = useState<Set<string>>(() =>
    loadReadUserNotifIds(user?.uid)
  );

  // If user arrives again from Contact Kitchen while NotificationsPage is mounted, open Messages
  useEffect(() => {
    const syncDraft = () => {
      const draft = readInboxContactDraft();
      if (draft) {
        setPendingContactDraft(draft);
        setSection('messages');
      }
    };
    window.addEventListener('sk-inbox-contact-draft', syncDraft);
    return () => window.removeEventListener('sk-inbox-contact-draft', syncDraft);
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setHasUnreadDm(false);
      return;
    }
    const unsub = subscribeCustomerThread(
      user.uid,
      (thread) => {
        setHasUnreadDm(
          Boolean(thread && isThreadUnreadForViewer(thread, 'customer', user.uid))
        );
      },
      () => {
        // Non-fatal badge listener
      }
    );
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    setReadIds(loadReadUserNotifIds(user?.uid));
    return subscribeUserNotifChanges(() => {
      setReadIds(loadReadUserNotifIds(user?.uid));
    });
  }, [user?.uid]);

  const notifications = useMemo(
    () =>
      buildUserNotifications({
        isSignedIn: Boolean(user),
        announcements,
        myOrders,
        myInquiries,
        myGiftCards,
        mySubscriptions,
        myEventRsvps,
        events,
        preferences: profile?.notifications,
      }),
    [
      user,
      profile?.notifications,
      announcements,
      myOrders,
      myInquiries,
      myGiftCards,
      mySubscriptions,
      myEventRsvps,
      events,
    ]
  );

  const unreadCount = useMemo(
    () => notifications.filter((item) => !readIds.has(item.id)).length,
    [notifications, readIds]
  );

  const filtered = useMemo(() => {
    if (activeFilter === 'all') return notifications;
    return notifications.filter((item) => item.category === activeFilter);
  }, [notifications, activeFilter]);

  const toggleRead = (id: string) => {
    const next = new Set(readIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setReadIds(next);
    saveReadUserNotifIds(user?.uid, next);
  };

  const markAllRead = () => {
    const next = new Set(readIds);
    notifications.forEach((n) => next.add(n.id));
    setReadIds(next);
    saveReadUserNotifIds(user?.uid, next);
  };

  const iconForCategory = (category: UserNotificationCategory) => {
    switch (category) {
      case 'orders':
        return ShoppingBag;
      case 'alerts':
        return Megaphone;
      case 'rewards':
        return Gift;
      case 'events':
        return Calendar;
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-6">
      {user && <DeviceAlerts uid={user.uid} />}
      {/* Header Banner */}
      <section className="rounded-3xl bg-white border border-[#EBC8D3] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C91852]">
            <Bell className="w-4 h-4" />
            <span>Notification Center</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1718] leading-tight">
            Kitchen updates &amp; order alerts
          </h1>
          <p className="text-sm text-[#625A5C] max-w-xl leading-relaxed">
            {user
              ? 'Track live pickup reminders, order status changes, catering proposals, gift cards, and kitchen announcements in one place.'
              : 'View kitchen announcements and upcoming pop-ups here. Sign in to unlock live order status, pickup reminders, and catering updates.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => navigate('account')}
              className="min-h-[44px] px-4 rounded-full border border-[#E8DFE0] bg-white text-xs font-semibold text-[#1B1718] hover:bg-[#FDF3F5] transition-colors inline-flex items-center gap-2"
            >
              <User className="w-4 h-4 text-[#C91852]" />
              <span>Notification Preferences</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('account')}
              className="min-h-[44px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2"
            >
              <User className="w-4 h-4" />
              <span>Sign In for Order Alerts</span>
            </button>
          )}
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="min-h-[44px] px-4 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-xs font-semibold text-[#1B1718] hover:bg-[#F9E5EB] transition-colors inline-flex items-center gap-2"
            >
              <CheckCheck className="w-4 h-4 text-[#C91852]" />
              <span>Mark All Read ({unreadCount})</span>
            </button>
          )}
        </div>
      </section>

      {/* Primary Mode Switcher: Kitchen Updates vs Direct Messages */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Inbox sections"
          className="inline-flex items-center gap-1.5 bg-white border border-[#EBC8D3] p-1 rounded-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'updates'}
            onClick={() => setSection('updates')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
              section === 'updates'
                ? 'bg-[#1B1718] text-white'
                : 'text-[#4E4649] hover:text-[#1B1718]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Updates &amp; Alerts</span>
            {unreadCount > 0 && (
              <span className="tabular-nums text-[11px] font-bold text-[#F6B3C7]">
                ({unreadCount})
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={section === 'messages'}
            onClick={() => setSection('messages')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 transition-colors relative ${
              section === 'messages'
                ? 'bg-[#C91852] text-white'
                : 'text-[#4E4649] hover:text-[#1B1718]'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Direct Messages</span>
            {hasUnreadDm && (
              <span
                aria-label="New message from Simply Kate's"
                className="w-2.5 h-2.5 rounded-full bg-[#C91852] ring-2 ring-white"
              />
            )}
          </button>
        </div>

        {isAdmin && section === 'messages' && (
          <button
            type="button"
            onClick={() => navigate('admin')}
            className="min-h-[40px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-2"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#F6B3C7]" />
            <span>Open Admin Team &amp; Customer Inbox</span>
          </button>
        )}
      </div>

      {section === 'messages' ? (
        <CustomerMessagesPanel
          onUnreadChange={setHasUnreadDm}
          initialDraft={pendingContactDraft?.text ?? null}
          draftBanner={
            pendingContactDraft
              ? 'Outside our 25-mile max delivery radius — review or edit your message below and tap Send so the kitchen team can help explore another option.'
              : null
          }
          onInitialDraftConsumed={() => {
            clearInboxContactDraft();
          }}
          onRequestSignIn={() => navigate('account')}
        />
      ) : (
        <>
          {/* Filter Bar */}
          <div
            role="tablist"
            aria-label="Notification categories"
            className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-2"
          >
        {FILTERS.map((tab) => {
          const active = activeFilter === tab.key;
          const count =
            tab.key === 'all'
              ? notifications.length
              : notifications.filter((n) => n.category === tab.key).length;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveFilter(tab.key)}
              className={`min-h-[42px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#1B1718] text-white'
                  : 'bg-white border border-[#E8DFE0] text-[#4E4649] hover:border-[#C91852]/50 hover:text-[#1B1718]'
              }`}
            >
              {tab.label}{' '}
              <span className="tabular-nums opacity-75">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Feed List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#E8DFE0] p-10 text-center space-y-3">
          <Bell className="w-8 h-8 text-[#C91852]/60 mx-auto" />
          <h2 className="font-display text-2xl font-semibold text-[#1B1718]">
            You&apos;re all caught up
          </h2>
          <p className="text-sm text-[#625A5C] max-w-md mx-auto">
            {activeFilter === 'orders' && !user
              ? 'Sign in to your Simply Kate’s account to see live pickup reminders and order progress.'
              : 'There are no updates in this section right now. Check the Weekly Menu or Upcoming Events for fresh drops.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('menu')}
              className="min-h-[44px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141]"
            >
              Browse Weekly Menu
            </button>
            <button
              type="button"
              onClick={() => navigate('events')}
              className="min-h-[44px] px-5 rounded-full border border-[#E8DFE0] text-xs font-semibold text-[#1B1718] hover:bg-[#FDF3F5]"
            >
              View Pop-Up Events
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const Icon = iconForCategory(item.category);
            const isRead = readIds.has(item.id);
            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-5 transition-colors ${
                  isRead
                    ? 'bg-white/80 border-[#ECE2E5]'
                    : item.priority === 'high'
                      ? 'bg-[#FDF3F5] border-[#E3AFC0]'
                      : 'bg-white border-[#EBC8D3]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isRead
                          ? 'bg-[#F5ECEF] text-[#7A6C70]'
                          : 'bg-[#1B1718] text-[#F6B3C7]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm sm:text-base font-semibold text-[#1B1718]">
                          {item.title}
                        </h2>
                        {!isRead && (
                          <span className="text-[11px] font-semibold text-[#C91852]">
                            New
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-[#4E4649] leading-relaxed">
                        {item.body}
                      </p>
                      <p className="text-xs text-[#7A6C70]">{item.meta}</p>
                      {item.order && (
                        <div className="pt-1 text-[#C91852]">
                          <PickupCalendar order={item.order} />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isRead) toggleRead(item.id);
                        navigate(item.actionRoute);
                      }}
                      className="min-h-[40px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-1.5"
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleRead(item.id)}
                      className="min-h-[40px] px-3.5 rounded-full border border-[#E8DFE0] bg-white text-xs font-medium text-[#5C5255] hover:text-[#1B1718] hover:border-[#C91852]/50 inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isRead ? 'Mark Unread' : 'Mark Read'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
};
