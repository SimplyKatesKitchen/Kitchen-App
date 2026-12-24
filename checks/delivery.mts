import assert from 'node:assert/strict';
import {
  BASE_DELIVERY_FEE_CENTS,
  DELIVERY_RADIUS_MILES,
  EXTENDED_RADIUS_SURCHARGE_CENTS,
  FREE_DELIVERY_THRESHOLD_CENTS,
  MIN_ORDER_CENTS,
  SERVICE_AREA_LABEL,
  calculateOrderPricing,
  countWeeklyDeliveries,
  crossCheckProfileDeliveryAddress,
  estimateDistanceFromKitchenMiles,
  formatAddressSingleLine,
  getActiveDeliveryMondayIso,
  getUpcomingMondays,
  isMondayDate,
  resolveServiceArea,
  validateSavedAddress,
} from '../src/lib/delivery.ts';
import type { CustomerOrder, SavedAddress, UserProfile } from '../src/types.ts';

// 1. Constants & service area fallback
assert.equal(MIN_ORDER_CENTS, 5000);
assert.equal(FREE_DELIVERY_THRESHOLD_CENTS, 10000);
assert.equal(BASE_DELIVERY_FEE_CENTS, 1000);
assert.equal(EXTENDED_RADIUS_SURCHARGE_CENTS, 1000);
assert.equal(DELIVERY_RADIUS_MILES, 15);
assert.equal(SERVICE_AREA_LABEL, 'Serving Philadelphia and South Jersey');
assert.equal(resolveServiceArea(''), 'Serving Philadelphia and South Jersey');
assert.equal(resolveServiceArea(null), 'Serving Philadelphia and South Jersey');
assert.equal(resolveServiceArea('Custom Area'), 'Custom Area');

// 2. 15-mile Philadelphia & South Jersey radius verification
for (const localZip of ['19103', '19147', '08034', '08108', '08057', '19003']) {
  const res = estimateDistanceFromKitchenMiles(localZip);
  assert.equal(res.valid, true, `ZIP ${localZip} should be valid`);
  assert.equal(res.withinRadius, true, `ZIP ${localZip} (${res.miles} mi) should be within 15 miles`);
  assert.equal(res.outsideRadius, false);
}

for (const farZip of ['08401', '19380', '08540', '19801', '10001']) {
  const res = estimateDistanceFromKitchenMiles(farZip);
  assert.equal(res.valid, true, `ZIP ${farZip} should be valid`);
  assert.equal(res.outsideRadius, true, `ZIP ${farZip} (${res.miles} mi) should be over 15 miles`);
  assert.equal(res.withinRadius, false);
}

assert.equal(estimateDistanceFromKitchenMiles('abc').valid, false);

// 3. $50 minimum & all 4 delivery fee tiers + pickup
const underMin = calculateOrderPricing({
  foodSubtotalCents: 4999,
  fulfillmentMethod: 'pickup',
});
assert.equal(underMin.meetsMinimum, false);
assert.equal(underMin.minimumShortfallCents, 1);

const pickup50 = calculateOrderPricing({
  foodSubtotalCents: 5000,
  fulfillmentMethod: 'pickup',
});
assert.equal(pickup50.meetsMinimum, true);
assert.equal(pickup50.deliveryFeeCents, 0);
assert.equal(pickup50.totalCents, 5000);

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

// Exactly $100.00 is NOT "over $100" -> still $10 local fee
const local100 = calculateOrderPricing({
  foodSubtotalCents: 10000,
  fulfillmentMethod: 'delivery',
  deliveryZip: '08034',
});
assert.equal(local100.qualifiesForFreeLocalDelivery, false);
assert.equal(local100.deliveryFeeCents, 1000);
assert.equal(local100.totalCents, 11000);

// Tier B: > $100 within 15 mi -> FREE ($0)
const local105 = calculateOrderPricing({
  foodSubtotalCents: 10500,
  fulfillmentMethod: 'delivery',
  deliveryZip: '08108',
});
assert.equal(local105.qualifiesForFreeLocalDelivery, true);
assert.equal(local105.deliveryFeeCents, 0);
assert.equal(local105.totalCents, 10500);

// Tier C: $50–$100 over 15 mi -> $10 base + $10 extended = $20
const far75 = calculateOrderPricing({
  foodSubtotalCents: 7500,
  fulfillmentMethod: 'delivery',
  deliveryZip: '08401',
});
assert.equal(far75.baseDeliveryCents, 1000);
assert.equal(far75.extendedRadiusSurchargeCents, 1000);
assert.equal(far75.deliveryFeeCents, 2000);
assert.equal(far75.totalCents, 9500);

// Tier D: > $100 over 15 mi -> $0 base + $10 extended = $10
const far120 = calculateOrderPricing({
  foodSubtotalCents: 12000,
  fulfillmentMethod: 'delivery',
  deliveryZip: '19380',
});
assert.equal(far120.baseDeliveryCents, 0);
assert.equal(far120.extendedRadiusSurchargeCents, 1000);
assert.equal(far120.deliveryFeeCents, 1000);
assert.equal(far120.totalCents, 13000);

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

// 5. Monday schedule helpers & Admin weekly delivery counter
const wednesday = new Date(2026, 3, 15); // Wed Apr 15, 2026 -> next Mon is 2026-04-20
const mondays = getUpcomingMondays(4, wednesday);
assert.equal(mondays.length, 4);
assert.equal(mondays[0].iso, '2026-04-20');
assert.equal(mondays[1].iso, '2026-04-27');
for (const m of mondays) {
  assert.equal(isMondayDate(m.iso), true, `${m.iso} must be a Monday`);
}
assert.equal(isMondayDate('2026-04-15'), false);
assert.equal(getActiveDeliveryMondayIso(wednesday), '2026-04-20');
assert.equal(getActiveDeliveryMondayIso(new Date(2026, 3, 20)), '2026-04-20');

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

console.log('Monday delivery, radius pricing, profile cross-check & weekly counter checks passed');
