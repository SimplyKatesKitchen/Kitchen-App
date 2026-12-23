import type { CustomerOrder as Order, PopupEvent } from "../types";
import type { Recipes } from "./kitchenMath";
import { paid, dated, type Expense } from "./finance";
import { today } from "./fulfillment";
export const channels = [
  "Instagram",
  "TikTok",
  "Facebook",
  "Google",
  "Gym",
  "Printed QR",
  "Email",
  "SMS",
  "Referral",
  "Other",
];
export function siteTag(ref: string, own: string) {
  try {
    const u = new URL(ref),
      host = u.hostname.toLowerCase();
    if (
      !/^https?:$/.test(u.protocol) ||
      host === own ||
      host.length > 58 ||
      !/^([a-z0-9-]+\.)+[a-z]{2,24}$/.test(host) ||
      /\.(local|internal|lan|home)$/.test(host)
    )
      return "";
    return "site_" + host.replaceAll(".", "_");
  } catch {
    return "";
  }
}
export function audience(rows: Record<string, any>[]) {
  const sessions = new Map<
    string,
    {
      source: string;
      site: string;
      device: string;
      browser: string;
      region: string;
      customer: string;
      steps: Set<string>;
    }
  >();
  for (const r of rows) {
    const v = sessions.get(r.visit) || {
      source: r.source || "Unknown",
      site: "",
      device: r.device || "Unknown",
      browser: r.browser || "Unknown",
      region:
        [r.city, r.region, r.country].filter(Boolean).join(", ") || "Unknown",
      customer: r.returning ? "Returning browser" : "New browser",
      steps: new Set<string>(),
    };
    if (r.kind === "visit" && /^site_[a-z0-9_-]+$/.test(r.product))
      v.site = r.product.slice(5).replaceAll("_", ".");
    v.steps.add(r.kind);
    sessions.set(r.visit, v);
  }
  const all = [...sessions.values()];
  function group(k: keyof Omit<(typeof all)[number], "steps">) {
    const groups = new Map<string, typeof all>();
    for (const v of all) {
      if (!v[k]) continue;
      const list = groups.get(v[k]) || [];
      list.push(v);
      groups.set(v[k], list);
    }
    return [...groups]
      .map(([label, list]) => ({
        label,
        count: list.length,
        cart: list.filter((v) => v.steps.has("cart")).length,
        checkout: list.filter((v) => v.steps.has("checkout")).length,
        orders: list.filter((v) => v.steps.has("order")).length,
      }))
      .sort((a, b) => b.count - a.count);
  }
  const stages = [all.length];
  let list = all;
  for (const k of ["cart", "checkout", "order"]) {
    list = list.filter((v) => v.steps.has(k));
    stages.push(list.length);
  }
  return { group, stages };
}
const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hourCycle: "h23",
  hour: "2-digit",
});
export function windowStart(day: string, days: number) {
  const d = new Date(day + "T12:00Z");
  d.setUTCDate(d.getUTCDate() - days + 1);
  return d.toISOString().slice(0, 10);
}
export interface History {
  orders: Order[];
  events: PopupEvent[];
  recipes: Recipes;
  expenses: Expense[];
  tags: Map<string, string>;
}
type Total = {
  label: string;
  count: number;
  sales: number;
  units: number;
  cost: number | null;
  spend: number | null;
};
export function performanceReport(
  history: History,
  days: number,
  day = today(),
) {
  const start = windowStart(day, days);
  const inside = (s: string) => s >= start && s <= day;
  const hours = new Map<string, Total>(),
    events = new Map<string, Total>(),
    sources = new Map<string, Total>();
  const titles = new Map(
    history.events.map((e) => [
      e.id,
      [
        e.title,
        e.date,
        e.locationName,
        e.eventType === "gym_pop_up" ? "Gym" : "",
      ]
        .filter(Boolean)
        .join(" · "),
    ]),
  );
  function row(m: Map<string, Total>, id: string, label = id) {
    let v = m.get(id);
    if (!v) {
      v = { label, count: 0, sales: 0, units: 0, cost: 0, spend: null };
      m.set(id, v);
    }
    return v;
  }
  const first = new Map<string, number>();
  const active = new Set<string>();
  let guests = 0;
  const dates = new Map<string, string>();
  for (const o of history.orders) {
    if (!paid(o) || !o.createdAt) continue;
    const date = dated(o);
    dates.set(o.id, date);
    if (o.userId)
      first.set(
        o.userId,
        Math.min(first.get(o.userId) ?? Infinity, o.createdAt.toMillis()),
      );
  }
  for (const o of history.orders) {
    if (!inside(dates.get(o.id) || "")) continue;
    if (o.userId) active.add(o.userId);
    else guests++;
    const hour = clock.format(o.createdAt!.toDate()) + ":00";
    const code = o.promoCode?.trim().toUpperCase();
    const channel = (code && history.tags.get(code)) || "Unattributed";
    const buckets = [row(hours, hour), row(sources, channel)];
    if (o.eventId || o.orderType === "popup_preorder") {
      const id = o.eventId || o.eventTitle || "Unspecified";
      buckets.push(row(events, id, titles.get(id) || o.eventTitle || id));
    }
    for (const v of buckets) {
      v.count++;
      v.sales += o.subtotalCents;
      if (!o.items.length) v.cost = null;
      for (const line of o.items) {
        v.units += line.quantity;
        const parts = history.recipes[line.menuItemId]?.parts;
        if (!parts?.length || parts.some((p) => p.cost == null)) v.cost = null;
        else if (v.cost !== null)
          v.cost +=
            100 *
            line.quantity *
            parts.reduce((s, p) => s + p.qty * p.cost!, 0);
      }
    }
  }
  for (const e of history.expenses)
    if (!e.voided && e.category === "Marketing" && e.channel && inside(e.day)) {
      const v = row(sources, e.channel);
      v.spend = (v.spend ?? 0) + e.cents;
    }
  const repeat = [...active].filter(
    (id) => today(new Date(first.get(id)!)) < start,
  ).length;
  function finish(m: Map<string, Total>) {
    return [...m.values()].map((v) => {
      const cost = v.cost === null ? null : Math.round(v.cost);
      const gross = cost === null ? null : v.sales - cost;
      return {
        ...v,
        cost,
        gross,
        profit: gross === null || v.spend === null ? null : gross - v.spend,
      };
    });
  }
  return {
    start,
    day,
    repeat,
    newBuyers: active.size - repeat,
    guests,
    undated: history.orders.filter((o) => paid(o) && !o.createdAt).length,
    hours: finish(hours).sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label),
    ),
    events: finish(events).sort((a, b) => b.sales - a.sales),
    sources: finish(sources).sort((a, b) =>
      a.profit === null
        ? b.profit === null
          ? b.sales - a.sales
          : 1
        : b.profit === null
          ? -1
          : b.profit - a.profit,
    ),
  };
}
