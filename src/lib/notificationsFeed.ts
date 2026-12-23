import { pickupDay, reminder, today } from './fulfillment';
import { formatCurrencyCents, formatEventDate } from './validation';
import type {
  Announcement,
  CateringInquiry,
  CustomerOrder,
  EventRsvp,
  GiftCard,
  MealPrepSubscription,
  NotificationPrefs,
  PopupEvent,
  RoutePath,
} from '../types';

export type UserNotificationCategory =
  | 'orders'
  | 'alerts'
  | 'rewards'
  | 'events';

export interface UserNotificationItem {
  id: string;
  category: UserNotificationCategory;
  priority: 'high' | 'normal';
  title: string;
  body: string;
  meta: string;
  actionLabel: string;
  actionRoute: RoutePath;
  order?: CustomerOrder;
}

const READ_EVENT = 'sk-user-notifs-changed';

export function getUserNotifStorageKey(uid?: string | null): string {
  return `sk_user_notifs_read_v1_${uid || 'guest'}`;
}

export function loadReadUserNotifIds(uid?: string | null): Set<string> {
  try {
    const raw = localStorage.getItem(getUserNotifStorageKey(uid));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((item): item is string => typeof item === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

export function saveReadUserNotifIds(uid: string | null | undefined, ids: Set<string>): void {
  try {
    localStorage.setItem(
      getUserNotifStorageKey(uid),
      JSON.stringify(Array.from(ids).slice(-200))
    );
    window.dispatchEvent(new Event(READ_EVENT));
  } catch {
    // ignore storage failures
  }
}

export function subscribeUserNotifChanges(cb: () => void): () => void {
  window.addEventListener(READ_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(READ_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

interface BuildUserFeedParams {
  isSignedIn: boolean;
  announcements: Announcement[];
  myOrders: CustomerOrder[];
  myInquiries: CateringInquiry[];
  myGiftCards: GiftCard[];
  mySubscriptions: MealPrepSubscription[];
  myEventRsvps: EventRsvp[];
  events: PopupEvent[];
  preferences?: NotificationPrefs | null;
  todayIso?: string;
}

export function buildUserNotifications(params: BuildUserFeedParams): UserNotificationItem[] {
  const items: UserNotificationItem[] = [];
  const seenIds = new Set<string>();
  const pushUnique = (item: UserNotificationItem) => {
    if (seenIds.has(item.id)) return;
    seenIds.add(item.id);
    items.push(item);
  };
  const todayIso = params.todayIso || today();
  const prefs = params.preferences;

  // 1. Live Orders & Pickup Reminders (Signed-in customers)
  if (params.isSignedIn) {
    params.myOrders.slice(0, 12).forEach((order) => {
      const date = pickupDay(order, params.events);
      const pickupNote = reminder(order, date, todayIso);
      const isOpen = ['pending', 'confirmed', 'preparing', 'ready'].includes(order.status);
      if (!isOpen && order.status !== 'completed') return;

      const statusCopy =
        order.status === 'ready'
          ? 'Your order is packed and ready for pickup.'
          : order.status === 'preparing'
            ? 'Kate’s kitchen is preparing your order now.'
            : order.status === 'confirmed'
              ? 'Your order is confirmed and queued for the kitchen.'
              : order.status === 'pending'
                ? order.paymentStatus === 'unpaid'
                  ? 'Order request received — complete Square or Venmo checkout so we can confirm your slot.'
                  : 'Order request received and awaiting kitchen confirmation.'
                : 'Order completed — thank you for supporting Simply Kate’s.';

      const details = [
        pickupNote || undefined,
        date ? `Pickup ${formatEventDate(date)}` : undefined,
        order.pickupWindow || undefined,
        order.subtotalCents ? formatCurrencyCents(order.subtotalCents) : undefined,
      ]
        .filter(Boolean)
        .join(' · ');

      pushUnique({
        id: `order:${order.id}:${order.status}:${order.paymentStatus}:${pickupNote ? 'due' : 'std'}`,
        category: 'orders',
        priority: order.status === 'ready' || Boolean(pickupNote) ? 'high' : 'normal',
        title:
          order.status === 'ready'
            ? `Order ${order.orderNumber} is ready for pickup`
            : pickupNote
              ? `Pickup today · Order ${order.orderNumber}`
              : `Order ${order.orderNumber} · ${order.status.replace('_', ' ')}`,
        body: statusCopy,
        meta: details || order.paymentStatus.replaceAll('_', ' '),
        actionLabel: 'View in Account',
        actionRoute: 'account',
        order,
      });
    });

    // 2. Catering Proposals & Updates
    params.myInquiries
      .filter((inq) => inq.status !== 'archived')
      .slice(0, 6)
      .forEach((inq) => {
        const hasQuote = Boolean(inq.quotedAmountCents || inq.proposalSummary);
        pushUnique({
          id: `catering:${inq.id}:${inq.status}:${inq.paymentStatus || 'unpaid'}:${inq.quotedAmountCents || 0}`,
          category: 'rewards',
          priority: hasQuote ? 'high' : 'normal',
          title: hasQuote
            ? `Catering proposal ready · ${inq.eventType}`
            : `Catering request received · ${inq.eventType}`,
          body:
            inq.proposalSummary ||
            `Request for ${inq.guestCount} guests on ${formatEventDate(inq.eventDate)} is currently marked ${inq.status}.`,
          meta: [
            inq.quotedAmountCents ? `Quote ${formatCurrencyCents(inq.quotedAmountCents)}` : undefined,
            inq.depositAmountCents ? `Deposit ${formatCurrencyCents(inq.depositAmountCents)}` : undefined,
            inq.eventLocation,
          ]
            .filter(Boolean)
            .join(' · '),
          actionLabel: 'Open Account',
          actionRoute: 'account',
        });
      });

    // 3. Gift Cards & Meal Prep Subscriptions
    params.myGiftCards.slice(0, 6).forEach((gift) => {
      pushUnique({
        id: `gift:${gift.id}:${gift.status}:${gift.paymentStatus}`,
        category: 'rewards',
        priority: gift.status === 'active' ? 'high' : 'normal',
        title:
          gift.status === 'active'
            ? `Gift card active · ${formatCurrencyCents(gift.amountCents)}`
            : `Gift card ${gift.status} · ${formatCurrencyCents(gift.amountCents)}`,
        body:
          gift.status === 'active'
            ? `Code ${gift.code || 'Pending'} for ${gift.recipientName} is active and ready to redeem.`
            : `Gift card for ${gift.recipientName} is currently ${gift.status.replace('_', ' ')}.`,
        meta: `${gift.code ? `Code ${gift.code} · ` : ''}${gift.paymentStatus.replaceAll('_', ' ')}`,
        actionLabel: 'View Gift Cards',
        actionRoute: 'gift-cards',
      });
    });

    params.mySubscriptions
      .filter((sub) => sub.status !== 'cancelled')
      .slice(0, 4)
      .forEach((sub) => {
        pushUnique({
          id: `sub:${sub.id}:${sub.status}`,
          category: 'rewards',
          priority: 'normal',
          title: `Meal prep plan · ${sub.planName}`,
          body: `Your ${sub.cadence} plan (${sub.mealsPerWeek} meals per week) is ${sub.status}.`,
          meta: sub.startDate
            ? `Target start: ${formatEventDate(sub.startDate)}`
            : `Cadence: ${sub.cadence}`,
          actionLabel: 'Manage in Account',
          actionRoute: 'account',
        });
      });
  }

  // 4. Published Kitchen Announcements (respects opt-outs for signed-in users except pinned operational notices)
  const allowGeneralAnnouncements =
    !prefs || prefs.weeklyMenu || prefs.promotions || prefs.mealPrepUpdates;
  const publishedAnnouncements = params.announcements
    .filter((a) => a.status === 'published')
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  publishedAnnouncements.forEach((ann) => {
    if (!ann.pinned && !allowGeneralAnnouncements) return;
    const targetRoute: RoutePath =
      ann.actionRoute && ann.actionRoute !== 'none' ? ann.actionRoute : 'menu';
    pushUnique({
      id: `announcement:${ann.id}`,
      category: 'alerts',
      priority: ann.pinned ? 'high' : 'normal',
      title: ann.title,
      body: ann.message,
      meta: ann.pinned ? 'Pinned kitchen announcement' : 'Kitchen update',
      actionLabel:
        ann.actionRoute && ann.actionRoute !== 'none' ? 'Open linked page' : 'Browse Weekly Menu',
      actionRoute: targetRoute,
    });
  });

  // 5. Upcoming Pop-Up Events & RSVPs (always keep events the user RSVPed to; honor popupEvents opt-out for general promos)
  const allowEventPromos = !prefs || prefs.popupEvents;
  const rsvpEventIds = new Set(params.myEventRsvps.map((r) => r.eventId));
  const upcomingEvents = params.events
    .filter((ev) => ev.status === 'published' && (!ev.date || ev.date >= todayIso))
    .slice(0, 5);

  upcomingEvents.forEach((ev) => {
    const hasRsvp = rsvpEventIds.has(ev.id);
    if (!hasRsvp && !allowEventPromos) return;
    pushUnique({
      id: `event:${ev.id}:${hasRsvp ? 'rsvp' : 'open'}`,
      category: 'events',
      priority: hasRsvp ? 'high' : 'normal',
      title: hasRsvp ? `You’re RSVPed · ${ev.title}` : `Upcoming pop-up · ${ev.title}`,
      body: ev.description || `Join Simply Kate’s at ${ev.locationName}.`,
      meta: [
        formatEventDate(ev.date),
        ev.startTime ? `${ev.startTime}${ev.endTime ? ` – ${ev.endTime}` : ''}` : undefined,
        ev.locationName,
      ]
        .filter(Boolean)
        .join(' · '),
      actionLabel: ev.preorderEnabled ? 'View Event & Preorder' : 'View Event Details',
      actionRoute: 'events',
    });
  });

  return items;
}
