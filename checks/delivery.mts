import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BASE_DELIVERY_FEE_CENTS,
  DELIVERY_RADIUS_MILES,
  EXTENDED_RADIUS_SURCHARGE_CENTS,
  FREE_DELIVERY_THRESHOLD_CENTS,
  KITCHEN_ORIGIN,
  MAX_DELIVERY_RADIUS_MILES,
  MIN_ORDER_CENTS,
  SERVICE_AREA_LABEL,
  buildOutsideRadiusContactMessage,
  calculateOrderPricing,
  countWeeklyDeliveries,
  crossCheckProfileDeliveryAddress,
  estimateDistanceFromKitchenMiles,
  formatAddressSingleLine,
  getActiveDeliveryMondayIso,
  getCutoffFridayIsoForMonday,
  getUpcomingMondays,
  getWeeklyCutoffStatus,
  isMondayDate,
  isMondayOrderOpen,
  resolveServiceArea,
  validateSavedAddress,
} from '../src/lib/delivery.ts';
import type { CustomerOrder, SavedAddress, UserProfile } from '../src/types.ts';

// 1. Constants, private origin coordinates & service area fallback
assert.equal(MIN_ORDER_CENTS, 5000);
assert.equal(FREE_DELIVERY_THRESHOLD_CENTS, 10000);
assert.equal(BASE_DELIVERY_FEE_CENTS, 1000);
assert.equal(EXTENDED_RADIUS_SURCHARGE_CENTS, 1000);
assert.equal(DELIVERY_RADIUS_MILES, 15);
assert.equal(MAX_DELIVERY_RADIUS_MILES, 25);
assert.equal(KITCHEN_ORIGIN.lat, 39.8313);
assert.equal(KITCHEN_ORIGIN.lng, -75.0977);
assert.equal(SERVICE_AREA_LABEL, 'Serving Philadelphia and South Jersey');
assert.equal(resolveServiceArea(''), 'Serving Philadelphia and South Jersey');
assert.equal(resolveServiceArea(null), 'Serving Philadelphia and South Jersey');
assert.equal(resolveServiceArea('Custom Area'), 'Custom Area');

// Privacy check: private kitchen street address must NEVER appear in public source files or HTML
for (const file of [
  'src/lib/delivery.ts',
  'src/lib/constants.ts',
  'src/components/CartDrawer.tsx',
  'src/pages/HomePage.tsx',
  'index.html',
]) {
  const contents = readFileSync(file, 'utf8');
  assert.equal(
    /1750\s+deptford|deptford\s+center/i.test(contents),
    false,
    `Private kitchen street address must not appear in ${file}`
  );
}

// 2. Three-tier radius verification: <=15 mi local, 15-25 mi extended (+$10), >25 mi blocked
for (const localZip of ['19103', '19147', '08034', '08108', '08057', '08028', '08081']) {
  const res = estimateDistanceFromKitchenMiles(localZip);
  assert.equal(res.valid, true, `ZIP ${localZip} should be valid`);
  assert.equal(res.withinRadius, true, `ZIP ${localZip} (${res.miles} mi) should be within 15 miles`);
  assert.equal(res.outsideRadius, false);
  assert.equal(res.beyondMaxRadius, false);
}

for (const extendedZip of ['08055', '08016', '19020', '19406', '19801']) {
  const res = estimateDistanceFromKitchenMiles(extendedZip);
  assert.equal(res.valid, true, `ZIP ${extendedZip} should be valid`);
  assert.equal(res.withinRadius, false, `ZIP ${extendedZip} (${res.miles} mi) should be > 15 miles`);
  assert.equal(res.outsideRadius, true);
  assert.equal(res.beyondMaxRadius, false, `ZIP ${extendedZip} (${res.miles} mi) should be <= 25 miles`);
}

for (const blockedZip of ['08401', '19380', '08540', '18901', '10001']) {
  const res = estimateDistanceFromKitchenMiles(blockedZip);
  assert.equal(res.valid, true, `ZIP ${blockedZip} should be valid`);
  assert.equal(res.withinRadius, false);
  assert.equal(res.outsideRadius, true);
  assert.equal(
    res.beyondMaxRadius,
    true,
    `ZIP ${blockedZip} (${res.miles} mi) must be blocked (> 25 miles)`
  );
}

assert.equal(estimateDistanceFromKitchenMiles('abc').valid, false);

// 3. $50 minimum, all 4 delivery fee tiers, pickup, and >25 mile hard block
const underMin = calculateOrderPricing({
  foodSubtotalCents: 4999,
  fulfillmentMethod: 'pickup',
});
assert.equal(underMin.meetsMinimum, false);
assert.equal(underMin.minimumShortfallCents, 1);
assert.equal(underMin.deliveryBlocked, false);

const pickup50 = calculateOrderPricing({
  foodSubtotalCents: 5000,
  fulfillmentMethod: 'pickup',
});
assert.equal(pickup50.meetsMinimum, true);
assert.equal(pickup50.deliveryFeeCents, 0);
assert.equal(pickup50.totalCents, 5000);
assert.equal(pickup50.deliveryBlocked, false);

// Tier A: $50–$100 within 15 mi -> $10 delivery fee
const local50 = calculateOrderPricing({
  foodSubtotalCents: 5000,
  fulfillmentMethod: 'delivery',
  deliveryZip: '19103',
});
assert.equal(local50.baseDeliveryCents, 1000);
assert.equal(local50.extendedRadiusSurchargeCents, 0);
assert.equal(local50.deliveryFeeCents, 1000);
assert.equal(local50.totalCents, 6000);
assert.equal(local50.deliveryBlocked, false);

// Exactly $100.00 is NOT "over $100" -> still $10 local fee
const local100 = calculateOrderPricing({
  foodSubtotalCents: 10000,
  fulfillmentMethod: 'delivery',
  deliveryZip: '08034',
});
assert.equal(local100.qualifiesForFreeLocalDelivery, false);
assert.equal(local100.deliveryFeeCents, 1000);
assert.equal(local100.totalCents, 11000);
assert.equal(local100.deliveryBlocked, false);

// Tier B: > $100 within 15 mi -> FREE ($0)
const local105 = calculateOrderPricing({
  foodSubtotalCents: 10500,
  fulfillmentMethod: 'delivery',
  deliveryZip: '08108',
});
assert.equal(local105.qualifiesForFreeLocalDelivery, true);
assert.equal(local105.deliveryFeeCents, 0);
assert.equal(local105.totalCents, 10500);
assert.equal(local105.deliveryBlocked, false);

// Tier C: $50–$100 in 15–25 mi extended zone -> $10 base + $10 extended = $20
const ext75 = calculateOrderPricing({
  foodSubtotalCents: 7500,
  fulfillmentMethod: 'delivery',
  deliveryZip: '19020',
});
assert.equal(ext75.baseDeliveryCents, 1000);
assert.equal(ext75.extendedRadiusSurchargeCents, 1000);
assert.equal(ext75.deliveryFeeCents, 2000);
assert.equal(ext75.totalCents, 9500);
assert.equal(ext75.deliveryBlocked, false);

// Tier D: > $100 in 15–25 mi extended zone -> $0 base + $10 extended = $10
const ext120 = calculateOrderPricing({
  foodSubtotalCents: 12000,
  fulfillmentMethod: 'delivery',
  deliveryZip: '08016',
});
assert.equal(ext120.baseDeliveryCents, 0);
assert.equal(ext120.extendedRadiusSurchargeCents, 1000);
assert.equal(ext120.deliveryFeeCents, 1000);
assert.equal(ext120.totalCents, 13000);
assert.equal(ext120.deliveryBlocked, false);

// Blocked tier: > 25 mi -> deliveryBlocked = true
const overMax = calculateOrderPricing({
  foodSubtotalCents: 12000,
  fulfillmentMethod: 'delivery',
  deliveryZip: '08401',
});
assert.equal(overMax.deliveryBlocked, true);
assert.equal(overMax.radius?.beyondMaxRadius, true);

// Contact Kitchen Inbox prefill message never reveals private kitchen address
const contactMsg = buildOutsideRadiusContactMessage({
  zip: '08401',
  miles: overMax.radius?.miles,
  addressLine: '100 Boardwalk, Atlantic City, NJ 08401',
  subtotalCents: 12000,
});
assert.ok(contactMsg.includes('25-mile'));
assert.ok(contactMsg.includes('08401'));
assert.equal(/1750|deptford|woodbury|08096/i.test(contactMsg), false);

// Promo discount + delivery fee calculation
const promoDeliv = calculateOrderPricing({
  foodSubtotalCents: 6000,
  discountCents: 600,
  fulfillmentMethod: 'delivery',
  deliveryZip: '19103',
});
assert.equal(promoDeliv.discountedFoodCents, 5400);
assert.equal(promoDeliv.deliveryFeeCents, 1000);
assert.equal(promoDeliv.totalCents, 6400);

// 4. Profile address validation & cross-check
const homeAddr: SavedAddress = {
  street: '1500 Market St',
  unit: 'Apt 12',
  city: 'Philadelphia',
  state: 'PA',
  zip: '19102',
  instructions: 'Call on arrival',
};
const workAddr: SavedAddress = {
  street: '2000 Route 38',
  unit: null,
  city: 'Cherry Hill',
  state: 'NJ',
  zip: '08002',
  instructions: null,
};
assert.equal(validateSavedAddress(homeAddr), null);
assert.ok(validateSavedAddress({ ...homeAddr, zip: '123' }));
assert.equal(
  formatAddressSingleLine(homeAddr),
  '1500 Market St, Apt 12, Philadelphia, PA 19102'
);

const mockProfile = {
  uid: 'u1',
  displayName: 'Alex',
  email: 'alex@example.com',
  phone: '2155550199',
  preferredContact: 'email',
  dietaryNotes: '',
  homeAddress: homeAddr,
  workAddress: workAddr,
  notifications: {
    weeklyMenu: true,
    popupEvents: true,
    mealPrepUpdates: true,
    promotions: true,
  },
  memberSince: null,
  updatedAt: null,
} as UserProfile;

const matchHome = crossCheckProfileDeliveryAddress(mockProfile, {
  ...homeAddr,
  street: ' 1500  MARKET ST ',
});
assert.equal(matchHome.verifiedFromProfile, true);
assert.equal(matchHome.matchedLabel, 'home');

const matchWork = crossCheckProfileDeliveryAddress(mockProfile, workAddr);
assert.equal(matchWork.verifiedFromProfile, true);
assert.equal(matchWork.matchedLabel, 'work');

const mismatch = crossCheckProfileDeliveryAddress(mockProfile, {
  street: '100 Boardwalk',
  unit: null,
  city: 'Atlantic City',
  state: 'NJ',
  zip: '08401',
  instructions: null,
});
assert.equal(mismatch.verifiedFromProfile, false);
assert.equal(mismatch.matchedLabel, null);

// 5. Friday 11:59 PM Eastern Time cutoff & Monday schedule helpers
assert.equal(getCutoffFridayIsoForMonday('2026-04-20'), '2026-04-17');

// Wed Apr 15, 2026 12:00 PM EDT (16:00 UTC) -> Mon Apr 20 is OPEN
const wednesday = new Date('2026-04-15T16:00:00Z');
assert.equal(isMondayOrderOpen('2026-04-20', wednesday), true);
const wedMondays = getUpcomingMondays(4, wednesday);
assert.equal(wedMondays.length, 4);
assert.equal(wedMondays[0].iso, '2026-04-20');
assert.equal(wedMondays[0].cutoffIso, '2026-04-17');
assert.equal(wedMondays[1].iso, '2026-04-27');
for (const m of wedMondays) {
  assert.equal(isMondayDate(m.iso), true, `${m.iso} must be a Monday`);
}
assert.equal(isMondayDate('2026-04-15'), false);

// Fri Apr 17, 2026 11:50 PM EDT (2026-04-18T03:50:00Z) -> Mon Apr 20 is STILL OPEN
const fridayLateEt = new Date('2026-04-18T03:50:00Z');
assert.equal(isMondayOrderOpen('2026-04-20', fridayLateEt), true);
assert.equal(getUpcomingMondays(2, fridayLateEt)[0].iso, '2026-04-20');
assert.equal(
  getWeeklyCutoffStatus(fridayLateEt).cutoffPassedForComingMonday,
  false
);

// Sat Apr 18, 2026 12:05 AM EDT (2026-04-18T04:05:00Z) -> Mon Apr 20 is CLOSED, advances to Mon Apr 27!
const saturdayEarlyEt = new Date('2026-04-18T04:05:00Z');
assert.equal(isMondayOrderOpen('2026-04-20', saturdayEarlyEt), false);
assert.equal(isMondayOrderOpen('2026-04-27', saturdayEarlyEt), true);
const satStatus = getWeeklyCutoffStatus(saturdayEarlyEt);
assert.equal(satStatus.cutoffPassedForComingMonday, true);
assert.equal(satStatus.closedMondayIso, '2026-04-20');
assert.equal(satStatus.nextOpenMondayIso, '2026-04-27');
assert.equal(getUpcomingMondays(2, saturdayEarlyEt)[0].iso, '2026-04-27');

// Sun Apr 19, 2026 2:00 PM EDT -> Mon Apr 20 is CLOSED, advances to Mon Apr 27!
const sundayEt = new Date('2026-04-19T18:00:00Z');
assert.equal(isMondayOrderOpen('2026-04-20', sundayEt), false);
assert.equal(getUpcomingMondays(2, sundayEt)[0].iso, '2026-04-27');
// Admin active delivery week on Sunday STILL targets coming Monday (Apr 20) being prepped!
assert.equal(getActiveDeliveryMondayIso(sundayEt), '2026-04-20');

// Mon Apr 20, 2026 10:00 AM EDT -> today is active delivery day; next open checkout is Apr 27
const mondayEt = new Date('2026-04-20T14:00:00Z');
assert.equal(getActiveDeliveryMondayIso(mondayEt), '2026-04-20');
assert.equal(getUpcomingMondays(2, mondayEt)[0].iso, '2026-04-27');

const makeOrder = (overrides: Partial<CustomerOrder>): CustomerOrder =>
  ({
    id: 'o',
    orderNumber: 'SK-1001',
    orderType: 'menu_pickup',
    fulfillmentMethod: 'pickup',
    customerName: 'Alex',
    email: 'alex@example.com',
    phone: '2155550199',
    preferredDate: '2026-04-20',
    items: [],
    subtotalCents: 6000,
    hasUnpricedItems: false,
    status: 'confirmed',
    paymentStatus: 'paid_square',
    createdAt: null,
    updatedAt: null,
    ...overrides,
  }) as CustomerOrder;

const weeklyStats = countWeeklyDeliveries(
  [
    makeOrder({ id: '1', fulfillmentMethod: 'delivery', deliveryOutsideRadius: false, preferredDate: '2026-04-20' }),
    makeOrder({ id: '2', fulfillmentMethod: 'delivery', deliveryOutsideRadius: true, preferredDate: '2026-04-20' }),
    makeOrder({ id: '3', fulfillmentMethod: 'delivery', status: 'cancelled', preferredDate: '2026-04-20' }),
    makeOrder({ id: '4', fulfillmentMethod: 'delivery', preferredDate: '2026-04-27' }), // next week
    makeOrder({ id: '5', fulfillmentMethod: 'pickup', preferredDate: '2026-04-20' }),
  ],
  wednesday
);

assert.equal(weeklyStats.targetMondayIso, '2026-04-20');
assert.equal(weeklyStats.thisWeekDeliveries, 2);
assert.equal(weeklyStats.thisWeekWithinRadius, 1);
assert.equal(weeklyStats.thisWeekExtendedRadius, 1);
assert.equal(weeklyStats.totalActiveDeliveries, 3);
assert.equal(weeklyStats.thisWeekPickupCount, 1);

console.log('Monday delivery, 25-mile max radius, Friday 11:59 PM cutoff & weekly counter checks passed');
