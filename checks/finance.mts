import assert from "node:assert/strict";
import { Timestamp } from "firebase/firestore";
import {
  bounds,
  collected,
  forecast,
  summarize,
  csv,
  type Books,
} from "../src/lib/finance.ts";
import type { CateringInquiry, CustomerOrder, GiftCard } from "../src/types";
const day = "2026-12-22";
const createdAt = Timestamp.fromDate(new Date(day + "T12:00Z"));
const o = {
  createdAt,
  status: "completed",
  paymentStatus: "paid_venmo",
  subtotalCents: 1999,
  discountCents: 1,
  items: ["a", "b"].map((name) => ({
    menuItemId: name,
    name,
    unitPriceCents: 1000,
    quantity: 1,
  })),
} as CustomerOrder;
const job = {
  id: "j",
  createdAt,
  quotedAmountCents: 50000,
  depositAmountCents: 10000,
  paymentStatus: "deposit_paid",
} as CateringInquiry;
const recipe = {
  version: 1,
  parts: [{ name: "rice", qty: 100, unit: "g", cost: 0.02 }],
};
const expense = {
  id: "e",
  day,
  category: "Ingredients",
  event: "j",
  cents: 6000,
};
const b: Books = {
  orders: [
    o,
    { ...o, paymentStatus: "refunded" },
    { ...o, status: "cancelled" },
    { ...o, paymentStatus: "unpaid" },
  ],
  events: [job],
  cards: [
    {
      createdAt,
      status: "active",
      paymentStatus: "paid_square",
      amountCents: 2500,
    } as GiftCard,
  ],
  expenses: [expense, { ...expense, voided: true }],
  recipes: { a: recipe, b: recipe },
};
const r = summarize(b, day, "Day");
assert.equal(r.sales, 1999);
assert.equal(
  r.meals.reduce((s, x) => s + x.sales, 0),
  1999,
);
assert.equal(r.refunds, 1999);
assert.equal(r.cost, 400);
assert.equal(r.spend, 6000);
assert.equal(r.ingredients, 6000);
assert.equal(r.balances.length, 1);
assert.equal(r.gift, 2500);
assert.equal(r.catering, 10000);
assert.equal(r.jobs[0].due, 40000);
assert.equal(r.jobs[0].cost, 6000);
assert.equal(collected({ ...job, paymentStatus: "paid_square" }), 50000);
assert.equal(collected({ ...job, paymentStatus: "unpaid" }), 0);
assert.equal(summarize({ ...b, recipes: {} }, day, "Week").cost, null);
assert.equal(summarize(b, "2025-12-22", "Year").sales, 0);
assert.equal(bounds("2024-02-15", "Month").end, "2024-02-29");
assert.equal(bounds("2027-01-01", "Week").start, "2026-12-28");
assert.equal(forecast([o], day), null);
assert.equal(
  forecast(
    [{ ...o, createdAt: Timestamp.fromMillis(0) }, o, o, o, o],
    "2026-12-23",
  ),
  1999,
);
assert.equal(csv([["=SUM(1,2)"]]), '"\'=SUM(1,2)"');
console.log(
  "Finance period, allocation, refund, catering, expenses, forecast and export checks passed",
);
