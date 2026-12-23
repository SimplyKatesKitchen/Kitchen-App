import assert from 'node:assert/strict';
import { audit, providerCheck } from '../src/lib/fulfillment.ts';
import { plan } from '../src/lib/planning.ts';
import {
  formatCurrencyCents,
  normalizeUsername,
  validateOrderInput,
  validateUsername,
} from '../src/lib/validation.ts';
import { getAdminRoleTitle } from '../src/lib/constants.ts';
import type { CustomerOrder, PromoCode } from '../src/types';

function computeDiscountCents(subtotalCents: number, promo: PromoCode | null, todayIso: string): number {
  if (!promo || !promo.active) return 0;
  if (promo.expiresAt && promo.expiresAt < todayIso) return 0;
  if (promo.minSubtotalCents && subtotalCents < promo.minSubtotalCents) return 0;
  if (promo.discountType === 'percent') {
    return Math.min(subtotalCents, Math.round((subtotalCents * promo.discountValue) / 100));
  }
  return Math.min(subtotalCents, promo.discountValue);
}

const todayIso = '2026-12-23';
const pctPromo: PromoCode = {
  id: 'p1',
  code: 'SAVE15',
  discountType: 'percent',
  discountValue: 15,
  minSubtotalCents: 2000,
  expiresAt: '2027-01-01',
  active: true,
  createdBy: 'admin_test',
};
const fixedPromo: PromoCode = {
  id: 'p2',
  code: 'TENOFF',
  discountType: 'fixed',
  discountValue: 1000,
  minSubtotalCents: 1500,
  expiresAt: '2027-01-01',
  active: true,
  createdBy: 'admin_test',
};
const expiredPromo: PromoCode = {
  ...pctPromo,
  id: 'p3',
  code: 'OLD',
  expiresAt: '2025-12-31',
};

// 1. Order totals & discount integrity (including minimum subtotal, expiry, and zero floor)
assert.equal(computeDiscountCents(4000, pctPromo, todayIso), 600);
assert.equal(computeDiscountCents(1999, pctPromo, todayIso), 0);
assert.equal(computeDiscountCents(2500, fixedPromo, todayIso), 1000);
assert.equal(computeDiscountCents(800, { ...fixedPromo, minSubtotalCents: null }, todayIso), 800);
assert.equal(computeDiscountCents(4000, expiredPromo, todayIso), 0);
assert.equal(computeDiscountCents(4000, { ...pctPromo, active: false }, todayIso), 0);
assert.equal(formatCurrencyCents(4000 - computeDiscountCents(4000, pctPromo, todayIso)), '$34.00');

// 2. Order validation guards (empty cart, oversized cart, popup preorder requiring eventId)
assert.ok(validateOrderInput({ customerName: 'Jane', email: 'j@example.com', phone: '5551234567', orderType: 'menu_pickup', itemCount: 0 }));
assert.ok(validateOrderInput({ customerName: 'Jane', email: 'j@example.com', phone: '5551234567', orderType: 'menu_pickup', itemCount: 31 }));
assert.ok(validateOrderInput({ customerName: 'Jane', email: 'j@example.com', phone: '5551234567', orderType: 'popup_preorder', itemCount: 2 }));
assert.equal(
  validateOrderInput({ customerName: 'Jane', email: 'j@example.com', phone: '5551234567', orderType: 'popup_preorder', eventId: 'evt1', itemCount: 2 }),
  null
);

// 3. Payment reconciliation, exceptions, and manual-confirmation guard
const now = Date.parse('2026-12-23T18:00:00Z');
const paidOrder = {
  id: 'ord1',
  orderNumber: 'SK-201',
  customerName: 'Alex',
  status: 'confirmed',
  paymentStatus: 'paid_square',
  subtotalCents: 2400,
  items: [{ menuItemId: 'm1', name: 'Bowl', quantity: 2, unitPriceCents: 1200 }],
  createdAt: { toMillis: () => now - 2 * 86400000, toDate: () => new Date(now - 2 * 86400000) },
} as unknown as CustomerOrder;
const unpaidAgingOrder = {
  ...paidOrder,
  id: 'ord2',
  orderNumber: 'SK-202',
  status: 'pending',
  paymentStatus: 'unpaid',
  createdAt: { toMillis: () => now - 2 * 3600000, toDate: () => new Date(now - 2 * 3600000) },
} as unknown as CustomerOrder;
const cancelledPaidOrder = {
  ...paidOrder,
  id: 'ord3',
  orderNumber: 'SK-203',
  status: 'cancelled',
  paymentStatus: 'paid_venmo',
} as unknown as CustomerOrder;

const goodReceipt = { order: 'ord1', method: 'paid_square', amount: 2400, reference: 'SQ-991' };
assert.equal(audit([paidOrder], [goodReceipt]).length, 0);
assert.equal(audit([paidOrder], [{ ...goodReceipt, amount: 2300 }]).length, 1);
assert.equal(audit([paidOrder], [{ ...goodReceipt, method: 'paid_venmo' }]).length, 1);
assert.match(providerCheck([goodReceipt], 'paid_square', 'sq-991', '24.00'), /match/);
assert.match(providerCheck([goodReceipt], 'paid_square', 'sq-991', '25.00'), /mismatch/);

const reviewReport = plan([paidOrder, unpaidAgingOrder, cancelledPaidOrder], {}, now);
assert.equal(reviewReport.reviews.length, 2);
assert.ok(reviewReport.reviews.some((r) => r.number === 'SK-202' && /Unverified/.test(r.reason)));
assert.ok(reviewReport.reviews.some((r) => r.number === 'SK-203' && /refund/i.test(r.reason)));

// 4. Profile username normalization/validation & Admin role titles
assert.equal(normalizeUsername('@Kate_Chef!'), 'kate_chef');
assert.equal(validateUsername('ab'), 'Username must be at least 3 characters (letters, numbers, ., _, or -).');
assert.equal(validateUsername('kate.kitchen_1'), null);
assert.equal(validateUsername(''), null);
assert.equal(getAdminRoleTitle('mynewline2025s@gmail.com', true), 'Administrator');
assert.equal(getAdminRoleTitle('simplykatesllc@gmail.com', true), 'Master Chef');
assert.equal(getAdminRoleTitle('customer@example.com', false), null);

console.log('Payment integrity, discounts, reconciliation, usernames, and admin title checks passed');
