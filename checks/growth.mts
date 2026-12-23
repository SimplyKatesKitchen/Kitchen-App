import assert from "node:assert/strict";
import { Timestamp } from "firebase/firestore";
import {
  candidates,
  eligible,
  inviteCode,
  withClaims,
  funnel,
  validCode,
} from "../src/lib/growth.ts";
import type { CustomerOrder, UserProfile } from "../src/types";
const a = { uid: "a", email: "a@example.com" } as UserProfile,
  b = { uid: "b", email: "b@example.com" } as UserProfile;
const code = await inviteCode("a");
assert(validCode(code));
assert.equal(code, await inviteCode("a"));
assert.notEqual(code, await inviteCode("b"));
const users = new Map([
    ["a", a],
    ["b", b],
  ]),
  codes = new Map([[code, a]]);
const notes = withClaims("No peanuts", code, true);
assert(notes.startsWith("No peanuts\n"));
assert.throws(() => withClaims("a".repeat(1000), code, false));
assert.throws(() => withClaims("", "bad", true));
const o = {
  id: "one",
  notes,
  userId: "b",
  status: "confirmed",
  paymentStatus: "paid_square",
  subtotalCents: 1000,
  createdAt: Timestamp.fromDate(new Date("2026-12-01T16:00Z")),
} as CustomerOrder;
const check = (orders: CustomerOrder[]) =>
  candidates(orders, users, codes, "2026");
const later = {
  ...o,
  id: "two",
  createdAt: Timestamp.fromMillis(o.createdAt!.toMillis() + 1000),
};
assert.deepEqual(
  check([later, o]).map((c) => c.key),
  ["invite_b", "birthday_2026_b"],
);
assert.equal(check([o])[0].to.uid, "a");
assert.equal(check([{ ...o, userId: "a" }]).length, 1);
assert.equal(check([{ ...o, notes: "" }, later]).length, 1);
assert.equal(check([{ ...o, status: "cancelled" }]).length, 0);
assert.equal(check([{ ...o, paymentStatus: "refunded" }]).length, 0);
assert.equal(check([{ ...o, paymentStatus: "unpaid" }]).length, 0);
assert(!eligible({ ...o, subtotalCents: 0 }));
assert.equal(candidates([o], users, codes, "2027").length, 1);
const start = {
  visit: "a",
  kind: "checkout",
  product: "opened",
  at: Timestamp.fromMillis(1000),
};
assert.equal(funnel([start], 1800999).abandoned, 0);
assert.equal(funnel([start, start], 1801000).abandoned, 1);
assert.equal(
  funnel([start, { ...start, kind: "order" }], 2000000).abandoned,
  0,
);
assert.equal(
  funnel(
    [start, { ...start, kind: "view", at: Timestamp.fromMillis(1999000) }],
    2000000,
  ).abandoned,
  0,
);
console.log("Referral, eligibility, birthday and session checks passed");
