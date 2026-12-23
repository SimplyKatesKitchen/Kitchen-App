import type { CustomerOrder, CateringInquiry, GiftCard } from "../types";
import type { Recipes } from "./kitchenMath";
import { today } from "./fulfillment";
export type Expense = {
  id: string;
  day: string;
  category: string;
  cents: number;
  event: string;
  voided?: boolean;
  channel?: string;
};
export type Books = {
  orders: CustomerOrder[];
  events: CateringInquiry[];
  cards: GiftCard[];
  recipes: Recipes;
  expenses: Expense[];
};
export type Period = "Day" | "Week" | "Month" | "Year";
function shift(date: string, n: number) {
  const x = new Date(date + "T12:00:00Z");
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
export function bounds(date: string, p: Period) {
  const x = new Date(date + "T12:00:00Z");
  const start =
    p === "Day"
      ? date
      : p === "Week"
        ? shift(date, -((x.getUTCDay() + 6) % 7))
        : p === "Month"
          ? date.slice(0, 7) + "-01"
          : date.slice(0, 4) + "-01-01";
  const end =
    p === "Day"
      ? date
      : p === "Week"
        ? shift(start, 6)
        : p === "Month"
          ? new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0))
              .toISOString()
              .slice(0, 10)
          : date.slice(0, 4) + "-12-31";
  return { start, end };
}
export function dated(x: { createdAt?: { toDate: () => Date } | null }) {
  return x.createdAt ? today(x.createdAt.toDate()) : "";
}
export const paid = (o: CustomerOrder) =>
  o.status !== "cancelled" && o.paymentStatus.startsWith("paid_");
export function collected(i: CateringInquiry) {
  return i.paymentStatus === "deposit_paid"
    ? (i.depositAmountCents ?? 0)
    : i.paymentStatus?.startsWith("paid_")
      ? (i.quotedAmountCents ?? 0)
      : 0;
}
export function forecast(orders: CustomerOrder[], date: string) {
  const from = shift(date, -28);
  const history = orders.filter((o) => dated(o) && dated(o) < date);
  const sales = history.filter((o) => paid(o) && dated(o) >= from);
  if (!history.some((o) => dated(o) <= from) || sales.length < 4) return null;
  return Math.round(sales.reduce((a, o) => a + o.subtotalCents, 0) / 4);
}
export function summarize(b: Books, date: string, p: Period) {
  const { start, end } = bounds(date, p);
  const inside = (d: string) => d >= start && d <= end;
  const orders = b.orders.filter((o) => inside(dated(o)));
  const expenses = b.expenses.filter((e) => !e.voided && inside(e.day));
  const events = b.events.filter((i) => inside(dated(i)));
  const cards = b.cards.filter(
    (c) =>
      inside(dated(c)) &&
      c.status !== "cancelled" &&
      c.paymentStatus.startsWith("paid_"),
  );
  const dishes = new Map<
    string,
    { name: string; qty: number; sales: number; cost: number | null }
  >();
  let sales = 0,
    discount = 0,
    refunds = 0,
    unallocated = 0;
  for (const o of orders) {
    if (o.paymentStatus === "refunded") refunds += o.subtotalCents;
    if (!paid(o)) continue;
    sales += o.subtotalCents;
    discount += o.discountCents || 0;
    const gross = o.items.reduce(
      (s, i) => s + i.quantity * (i.unitPriceCents || 0),
      0,
    );
    if (!gross || o.items.some((i) => i.unitPriceCents == null)) {
      unallocated++;
      continue;
    }
    let running = 0,
      allocated = 0;
    for (const i of o.items) {
      running += i.quantity * i.unitPriceCents!;
      const share = Math.round((running / gross) * o.subtotalCents);
      const line = dishes.get(i.menuItemId) || {
        name: i.name,
        qty: 0,
        sales: 0,
        cost: null,
      };
      line.qty += i.quantity;
      line.sales += share - allocated;
      allocated = share;
      const parts = b.recipes[i.menuItemId]?.parts;
      if (parts?.length && parts.every((x) => x.cost !== null))
        line.cost = Math.round(
          100 * line.qty * parts.reduce((s, x) => s + x.qty * x.cost!, 0),
        );
      dishes.set(i.menuItemId, line);
    }
  }
  const meals = [...dishes.values()].sort((a, b) => b.sales - a.sales);
  const cost =
    unallocated || meals.some((m) => m.cost === null)
      ? null
      : meals.reduce((s, m) => s + m.cost!, 0);
  const catering = events.reduce((a, i) => a + collected(i), 0);
  const gift = cards.reduce((s, c) => s + c.amountCents, 0);
  const spend = expenses.reduce((s, e) => s + e.cents, 0);
  const ingredients = expenses
    .filter((e) => e.category === "Ingredients")
    .reduce((s, e) => s + e.cents, 0);
  const balances = orders.filter(
    (o) =>
      o.status !== "cancelled" &&
      o.paymentStatus === "unpaid" &&
      o.subtotalCents > 0,
  );
  const jobs = events
    .filter((i) => i.quotedAmountCents || i.depositAmountCents || collected(i))
    .map((i) => {
      const entries = b.expenses.filter((e) => !e.voided && e.event === i.id);
      const cost = entries.length
        ? entries.reduce((s, e) => s + e.cents, 0)
        : null;
      return {
        i,
        cost,
        received: collected(i),
        due: Math.max(0, (i.quotedAmountCents || 0) - collected(i)),
      };
    });
  return {
    start,
    end,
    sales,
    cost,
    discount,
    refunds,
    unallocated,
    meals,
    orders,
    expenses,
    spend,
    ingredients,
    catering,
    gift,
    cards,
    balances,
    jobs,
  };
}
export function csv(rows: (string | number)[][]) {
  return rows
    .map((r) =>
      r
        .map(
          (v) =>
            '"' +
            (typeof v === "string" && /^\s*[=+@-]/.test(v) ? "'" : "") +
            String(v).replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
}
