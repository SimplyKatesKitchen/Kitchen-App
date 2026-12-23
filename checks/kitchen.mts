import type {MenuItem,CustomerOrder} from "../src/types";
import assert from "node:assert/strict";
import {
  matches,
  defaults,
  totals,
  recommend,
  shopping,
  report,
  topic,
} from "../src/lib/kitchenMath.ts";
const dish = {
  id: "one",
  name: "Pear wrap",
  status: "published",
  priceCents: 1200,
  ingredients: "Pear, almond",
  allergens: "Tree nuts",
  nutrition: { verified: true, calories: 345, proteinGrams: 20, fiberGrams: 0 },
} as MenuItem;
const other = {
  ...dish,
  id: "two",
  name: "Bowl",
  nutrition: { verified: false, calories: 123 },
};
const lines = [{ menuItemId: "one", name: dish.name, quantity: 3, unitPriceCents:1200 }];
assert.equal(totals(lines, [dish])[0].sum, 1035);
assert.equal(totals(lines, [dish])[4].sum, 0);
assert.equal(totals(lines, [dish])[2].sum, null);
assert.equal(
  totals([...lines, { menuItemId: "two", quantity: 1 }], [dish, other])[0].sum,
  null,
);
assert(!matches(dish, { ...defaults, exclude: "almond" }));
assert(!matches(other, { ...defaults, calories: "400" }));
assert(!matches(dish, { ...defaults, budget: "11" }));
assert(!matches({ ...dish, status: "draft" }, defaults));
assert.match(
  recommend("suggest a meal under $13", [dish], defaults)!,
  /Pear wrap/,
);
assert.doesNotMatch(
  recommend("suggest a meal under $12", [dish], defaults)!,
  /Pear wrap/,
);
assert.match(
  recommend(
    "alternative to Pear wrap",
    [{ ...dish, availability: "sold_out" }, other],
    defaults,
  )!,
  /Bowl/,
);
assert.equal(topic("How much protein in the wraps?"), "nutrition_wraps");
const now = new Date(2026, 6, 10, 12);
const o = {
  items: lines,
  customerName: "Example",
  userId: "u",
  subtotalCents: 3600,
  paymentStatus: "paid_square",
  createdAt: { toMillis: () => now.getTime() },
} as CustomerOrder;
const stats = report(
  "Returning customers",
  [o, o, { ...o, status: "cancelled" }, { ...o, paymentStatus: "unpaid" }],
  now,
);
assert.match(stats!, /Example × 2/);
assert.match(stats!, /\$72.00/);
const part = { name: "Rice", unit: "g", qty: 80, cost: 0.005 };
const list = shopping([o, o], {
  one: { version: 1, parts: [part, { ...part, name: " rice ", qty: 20 }] },
});
assert.equal(list.list[0].qty, 600);
assert.equal(list.cents, 300);
assert.equal(shopping([o], {}).partial, true);
assert.equal(
  shopping([o], { one: { version: 1, parts: [{ ...part, cost: null }] } })
    .partial,
  true,
);
console.log("Kitchen calculation checks passed");
