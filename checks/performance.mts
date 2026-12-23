import assert from "node:assert/strict";
import { Timestamp } from "firebase/firestore";
import {
  performanceReport,
  siteTag,
  audience,
  windowStart,
  type History,
} from "../src/lib/performance.ts";
import type { CustomerOrder, PopupEvent } from "../src/types";
const tag = siteTag(
  "https://gym.example.com/special?email=user#secret",
  "shop.com",
);
assert.equal(tag, "site_gym_example_com");
for (const r of [
  "https://shop.com/page",
  "http://127.0.0.1",
  "https://local.lan",
  "invalid",
  "",
])
  assert.equal(siteTag(r, "shop.com"), "");
const a = audience(
  ["visit", "cart", "cart", "checkout", "order", "order"]
    .map(
      (kind) =>
        ({ visit: "a", kind, product: tag, returning: true }) as Record<
          string,
          any
        >,
    )
    .concat([
      { visit: "b", kind: "order" },
      { visit: "c", kind: "checkout" },
    ]),
);
assert.deepEqual(a.stages, [3, 1, 1, 1]);
assert.equal(a.group("site")[0].label, "gym.example.com");
assert.equal(
  a.group("customer").find((x) => x.label === "Returning browser")?.orders,
  1,
);
assert.equal(windowStart("2027-01-01", 7), "2026-12-26");
const ts = (d: string) => Timestamp.fromDate(new Date(d));
const o = {
  id: "a",
  userId: "one",
  status: "confirmed",
  orderType: "popup_preorder",
  eventId: "gym",
  createdAt: ts("2026-12-23T05:00:00Z"),
  paymentStatus: "paid_square",
  promoCode: "gym10",
  subtotalCents: 1500,
  items: [{ menuItemId: "dish", quantity: 2 }],
} as CustomerOrder;
const history: History = {
  orders: [
    o,
    { ...o, id: "b", createdAt: ts("2026-12-23T04:59:59Z") },
    { ...o, id: "c", userId: "two" },
    { ...o, id: "d", userId: null, promoCode: null },
    { ...o, id: "e", paymentStatus: "refunded" },
    { ...o, id: "f", status: "cancelled" },
    { ...o, id: "g", paymentStatus: "unpaid" },
  ],
  events: [
    {
      id: "gym",
      title: "East",
      date: "2026-12-27",
      eventType: "gym_pop_up",
    } as PopupEvent,
  ],
  recipes: {
    dish: {
      version: 1,
      parts: [{ name: "Rice", unit: "g", qty: 100, cost: 0.02 }],
    },
  },
  expenses: [
    {
      id: "cost",
      category: "Marketing",
      day: "2026-12-23",
      event: "",
      channel: "Gym",
      cents: 500,
    },
    {
      id: "void",
      category: "Marketing",
      day: "2026-12-23",
      event: "",
      channel: "Gym",
      cents: 1000,
      voided: true,
    },
  ],
  tags: new Map([["GYM10", "Gym"]]),
};
const report = performanceReport(history, 1, "2026-12-23");
assert.deepEqual([report.newBuyers, report.repeat, report.guests], [1, 1, 1]);
assert.equal(report.hours[0].label, "00:00");
assert.equal(report.hours[0].count, 3);
assert.equal(report.events[0].units, 6);
assert.equal(report.events[0].sales, 4500);
assert.match(report.events[0].label, /East/);
assert.equal(report.sources[0].profit, 1700);
assert.equal(report.sources[1].label, "Unattributed");
assert.equal(report.sources[1].profit, null);
assert.equal(
  performanceReport({ ...history, recipes: {} }, 1, "2026-12-23").events[0]
    .gross,
  null,
);
assert.equal(
  performanceReport({ ...history, expenses: [] }, 1, "2026-12-23").sources[0]
    .profit,
  null,
);
console.log("Performance checks passed");
