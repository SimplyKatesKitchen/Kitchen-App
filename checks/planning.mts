import assert from 'node:assert/strict';
import { consolidateSupplies, plan } from '../src/lib/planning.ts';
import worker from '../cloudflare/ask-kate/worker.mjs';

const now = Date.parse('2026-12-21T16:00:00Z');
const row = (
  days: number,
  status = 'completed',
  paymentStatus = 'paid_square',
  extra: Record<string, unknown> = {}
): any => ({
  createdAt: {
    toMillis: () => now - days * 86400000,
    toDate: () => new Date(now - days * 86400000),
  },
  status,
  paymentStatus,
  subtotalCents: 1500,
  eventId: 'gym',
  userId: 'a',
  items: [{ menuItemId: 'a', quantity: 4, name: 'Soup' }],
  ...extra,
});

// 1. Core 4-week demand, zero-weeks, cancellations, refunds, unpaid >1h, open orders, event sales, promo summary
const result = plan(
  [
    row(1, 'completed', 'paid_square', { id: 'o1', promoCode: 'SAVE10' }),
    row(1, 'completed', 'paid_square', { id: 'o1', promoCode: 'SAVE10' }), // duplicate order ID must be ignored
    row(8, 'completed', 'paid_square', { id: 'o2' }),
    row(29, 'completed', 'paid_square', { id: 'o3' }),
    row(2, 'cancelled', 'paid_square', { id: 'o4', orderNumber: 'SK-REF' }),
    row(2, 'cancelled', 'refunded', { id: 'o5', orderNumber: 'SK-DONE' }), // already refunded -> excluded & not re-flagged
    row(2, 'pending', 'unpaid', { id: 'o6', orderNumber: 'SK-UNP' }),
    row(0, 'ready', 'paid_square', { id: 'o7' }),
  ],
  {
    a: {
      version: 1,
      parts: [{ name: 'Carrots', qty: 3, unit: 'oz', cost: null }],
    },
  },
  now
);

assert.equal(result.current, 1500);
assert.equal(result.previous, 1500);
assert.equal(result.reviews.length, 2);
assert.equal(result.items[0].quantity, 2);
assert.equal(result.items[0].committed, 4);
assert.equal(result.supplies.list[0].qty, 6);
assert.equal(result.venues[0][1], 3000);
assert.equal(result.promos[0][0], 'SAVE10');
assert.equal(result.promos[0][1].cents, 1500);
assert.equal(result.activeWeeks, 2);
assert.equal(result.incompleteHistory, true);

// 2. Missing recipe flagging (never invents quantities)
const missingRecipe = plan([row(1, 'completed', 'paid_square', { id: 'm1' })], {}, now);
assert.deepEqual(missingRecipe.supplies.missing, ['Soup']);
assert.equal(missingRecipe.supplies.list.length, 0);

// 3. Compatible unit conversion (oz + lb -> lb; g + kg -> kg) and incompatible unit conflict flagging
const unitCheck = consolidateSupplies([
  { name: 'Chicken', qty: 8, unit: 'oz', cost: 2 },
  { name: 'Chicken', qty: 1, unit: 'lb', cost: 4 },
  { name: 'Rice', qty: 500, unit: 'g', cost: 1 },
  { name: 'Rice', qty: 1, unit: 'kg', cost: 2 },
  { name: 'Lemon', qty: 4, unit: 'oz', cost: 1 },
  { name: 'Lemon', qty: 2, unit: 'each', cost: 1 },
]);
assert.equal(unitCheck.list.find((r) => r.name === 'Chicken')?.unit, 'lb');
assert.equal(unitCheck.list.find((r) => r.name === 'Chicken')?.qty, 1.5);
assert.equal(unitCheck.list.find((r) => r.name === 'Rice')?.unit, 'kg');
assert.equal(unitCheck.list.find((r) => r.name === 'Rice')?.qty, 1.5);
assert.equal(unitCheck.unitConflicts.length, 1);
assert.match(unitCheck.unitConflicts[0], /Lemon/);

// 4. 10,000-row scale calculation
assert.equal(
  plan(
    Array.from({ length: 10000 }, (_, i) => row(1, 'completed', 'paid_square', { id: 'bulk_' + i })),
    {},
    now
  ).units,
  40000
);

console.log(
  'Demand, exceptions, deduplication, unit conversion, event/promo sales, grocery estimates and 10k-row local calculation passed'
);

// 5. Worker origin guard
const origin = 'https://simply-kates-kitchen.mynewline2025s.workers.dev';
const env = {
  KITCHEN_ORIGIN: origin,
  ENABLED: 'true',
  AI: { run: () => {} },
  LIMITER: { limit: () => ({ success: true }) },
};
for (const [source, status] of [
  [origin, 200],
  ['https://example.org', 403],
] as const) {
  const r = await worker.fetch(
    new Request(origin + '/api/health', { headers: { Origin: source } }),
    env
  );
  assert.equal(r.status, status);
}
