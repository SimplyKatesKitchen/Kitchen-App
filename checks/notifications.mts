import assert from 'node:assert/strict';
import { buildUserNotifications } from '../src/lib/notificationsFeed.ts';
import { shouldDeliverDeviceAlert } from '../src/lib/deviceAlerts.ts';
import type {
  Announcement,
  CustomerOrder,
  EventRsvp,
  GiftCard,
  PopupEvent,
} from '../src/types';

const todayIso = '2026-12-23';

const readyOrder = {
  id: 'o1',
  orderNumber: 'SK-501',
  customerName: 'Sam',
  status: 'ready',
  paymentStatus: 'paid_square',
  subtotalCents: 1800,
  preferredDate: todayIso,
  pickupWindow: '11 AM – 1 PM',
  items: [{ menuItemId: 'm1', name: 'Bowl', quantity: 1, unitPriceCents: 1800 }],
} as unknown as CustomerOrder;

const activeGift = {
  id: 'g1',
  code: 'SK-GIFT-2026',
  recipientName: 'Taylor',
  amountCents: 5000,
  status: 'active',
  paymentStatus: 'paid_venmo',
} as unknown as GiftCard;

const pinnedAnnouncement = {
  id: 'a1',
  title: 'Holiday Pickup Hours',
  message: 'Pickup closes at 4 PM this Friday.',
  status: 'published',
  pinned: true,
  actionRoute: 'menu',
} as unknown as Announcement;

const promoAnnouncement = {
  id: 'a2',
  title: 'New Winter Menu Live',
  message: 'Check out our newest bowls.',
  status: 'published',
  pinned: false,
  actionRoute: 'menu',
} as unknown as Announcement;

const rsvpEvent = {
  id: 'e1',
  title: 'Gym Pop-Up',
  date: '2026-12-28',
  locationName: 'Fit Club',
  status: 'published',
  preorderEnabled: true,
} as unknown as PopupEvent;

const openEvent = {
  id: 'e2',
  title: 'Sunday Market',
  date: '2026-12-29',
  locationName: 'Town Square',
  status: 'published',
  preorderEnabled: false,
} as unknown as PopupEvent;

const rsvps = [{ id: 'r1', eventId: 'e1' }] as unknown as EventRsvp[];

// 1. Default signed-in feed includes orders, gift cards, announcements, events, and deduplicates duplicates
const fullFeed = buildUserNotifications({
  isSignedIn: true,
  announcements: [pinnedAnnouncement, promoAnnouncement, promoAnnouncement],
  myOrders: [readyOrder, readyOrder],
  myInquiries: [],
  myGiftCards: [activeGift],
  mySubscriptions: [],
  myEventRsvps: rsvps,
  events: [rsvpEvent, openEvent],
  todayIso,
});

assert.equal(new Set(fullFeed.map((i) => i.id)).size, fullFeed.length);
assert.ok(fullFeed.some((i) => i.id.startsWith('order:o1:ready')));
assert.ok(fullFeed.some((i) => i.id.startsWith('gift:g1:active')));
assert.ok(fullFeed.some((i) => i.id === 'announcement:a1'));
assert.ok(fullFeed.some((i) => i.id === 'announcement:a2'));
assert.ok(fullFeed.some((i) => i.id === 'event:e1:rsvp'));
assert.ok(fullFeed.some((i) => i.id === 'event:e2:open'));

// 2. Unsubscribed optional preferences mute non-pinned promos & un-RSVPed events while preserving transactional orders, gifts, pinned notices, and RSVPs
const mutedFeed = buildUserNotifications({
  isSignedIn: true,
  announcements: [pinnedAnnouncement, promoAnnouncement],
  myOrders: [readyOrder],
  myInquiries: [],
  myGiftCards: [activeGift],
  mySubscriptions: [],
  myEventRsvps: rsvps,
  events: [rsvpEvent, openEvent],
  preferences: {
    weeklyMenu: false,
    popupEvents: false,
    mealPrepUpdates: false,
    promotions: false,
  },
  todayIso,
});

assert.ok(mutedFeed.some((i) => i.id.startsWith('order:o1:ready')));
assert.ok(mutedFeed.some((i) => i.id.startsWith('gift:g1:active')));
assert.ok(mutedFeed.some((i) => i.id === 'announcement:a1'));
assert.ok(!mutedFeed.some((i) => i.id === 'announcement:a2'));
assert.ok(mutedFeed.some((i) => i.id === 'event:e1:rsvp'));
assert.ok(!mutedFeed.some((i) => i.id === 'event:e2:open'));

// 3. Device alert deduplication prevents rapid duplicate notifications for the same order transition
const t0 = 1_700_000_000_000;
assert.equal(shouldDeliverDeviceAlert('u1:o1:ready', t0), true);
assert.equal(shouldDeliverDeviceAlert('u1:o1:ready', t0 + 10_000), false);
assert.equal(shouldDeliverDeviceAlert('u1:o1:ready', t0 + 65_000), true);
assert.equal(shouldDeliverDeviceAlert('u1:o1:completed', t0 + 10_000), true);

console.log('Notifications feed, preference opt-out, RSVP preservation, and duplicate prevention checks passed');
