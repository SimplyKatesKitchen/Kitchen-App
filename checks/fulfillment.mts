import assert from "node:assert/strict";
import {
  audit,
  calendar,
  pickupDay,
  providerCheck,
  reminder,
  today,
} from "../src/lib/fulfillment.ts";
import type { CustomerOrder, PopupEvent } from "../src/types";
const o = {
  id: "abc",
  orderNumber: "SK-101",
  customerName: "Private Name",
  status: "confirmed",
  paymentStatus: "paid_square",
  subtotalCents: 1200,
  preferredDate: "2026-12-22",
} as CustomerOrder;
const date = pickupDay(o, []);
assert.equal(today(new Date("2026-12-23T04:59:00Z")), date);
assert.equal(today(new Date("2026-12-23T05:00:00Z")), "2026-12-23");
assert.equal(
  pickupDay({ ...o, eventId: "a" }, [
    { id: "a", date: "2026-12-25" } as PopupEvent,
  ]),
  "2026-12-25",
);
assert.match(reminder(o, date, date), /today/);
assert.equal(reminder({ ...o, status: "cancelled" }, date, date), "");
assert.equal(
  reminder({ ...o, status: "ready", paymentStatus: "refunded" }, date, date),
  "",
);
assert.match(reminder({ ...o, status: "ready" }, date, date), /Ready/);
assert.equal(calendar({ ...o, status: "pending" }, date), "");
assert.match(calendar(o, date), /DTSTART;VALUE=DATE:20261222/);
assert.doesNotMatch(calendar(o, date), /Private Name/);
const r = {
  order: "abc",
  method: "paid_square",
  amount: 1200,
  reference: "ABC1",
};
assert.equal(audit([o], [r]).length, 0);
assert.equal(audit([o], []).length, 1);
assert.equal(audit([o], [r, r]).length, 1);
assert.equal(audit([o], [{ ...r, amount: 1201 }]).length, 1);
assert.equal(audit([{ ...o, paymentStatus: "refunded" }], [r]).length, 1);
assert.match(
  providerCheck([r], "paid_square", "abc1", "12.00"),
  /match the recorded/,
);
assert.match(providerCheck([r], "paid_square", "abc1", "12.01"), /mismatch/);
assert.match(providerCheck([r], "paid_venmo", "abc1", "12.00"), /No unique/);
console.log("Pickup dates, notices, calendars and payment checks passed");
