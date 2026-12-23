import type { MenuItem, CustomerOrder, OrderLineItem } from "../types";
import { formatCurrencyCents as money } from "./validation";
export const nutrients = {
  calories: "Calories",
  proteinGrams: "Protein (g)",
  carbsGrams: "Carbs (g)",
  fatGrams: "Fat (g)",
  fiberGrams: "Fiber (g)",
};
export const keys = Object.keys(nutrients) as (keyof typeof nutrients)[];
export const round = (n: number) => Math.round(n * 1000) / 1000;
export function value(item: MenuItem | undefined, k: (typeof keys)[number]) {
  const n = item?.nutrition;
  return n?.verified &&
    typeof n[k] === "number" &&
    Number.isFinite(n[k]) &&
    n[k] >= 0
    ? n[k]
    : null;
}
export function totals(
  items: Pick<OrderLineItem, "menuItemId" | "quantity">[],
  menu: MenuItem[],
) {
  return keys.map((k) => {
    let sum = 0,
      missing = 0;
    for (const row of items) {
      const n = value(
        menu.find((m) => m.id === row.menuItemId),
        k,
      );
      if (n === null) missing += row.quantity;
      else sum += row.quantity * n;
    }
    return { k, sum: missing ? null : round(sum), missing };
  });
}
export const defaults = {
  diet: "",
  exclude: "",
  budget: "",
  calories: "",
  proteinGrams: "",
  carbsGrams: "",
  fatGrams: "",
  fiberGrams: "",
};
export type Pref = typeof defaults;
export function available(m: MenuItem) {
  return (
    m.status === "published" &&
    !m.isDevelopmentSample &&
    m.availability !== "sold_out" &&
    Number.isInteger(m.priceCents) &&
    Number(m.priceCents) > 0
  );
}
export function matches(m: MenuItem, p: Pref) {
  if (
    !available(m) ||
    (p.diet &&
      !m.dietaryTags?.some((t) => t.toLowerCase() === p.diet.toLowerCase())) ||
    (p.budget && m.priceCents! > Math.round(+p.budget * 100))
  )
    return false;
  const avoid = p.exclude
    .toLowerCase()
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  if (
    avoid.length &&
    (!m.ingredients?.trim() ||
      !m.allergens?.trim() ||
      avoid.some((a) =>
        [m.name, m.description, m.ingredients, m.allergens]
          .join(" ")
          .toLowerCase()
          .includes(a),
      ))
  )
    return false;
  return keys.every((k) => {
    if (!p[k]) return true;
    const n = value(m, k);
    return (
      n !== null &&
      (["proteinGrams", "fiberGrams"].includes(k) ? n >= +p[k] : n <= +p[k])
    );
  });
}
export type Part = {
  name: string;
  qty: number;
  unit: string;
  cost: number | null;
};
export type Recipes = Record<string, { version: number; parts: Part[] }>;
export function shopping(orders: Pick<CustomerOrder,"items">[], recipes: Recipes) {
  const rows = new Map<string, Part>(),
    missing = new Set<string>();
  for (const order of orders)
    for (const line of order.items) {
      const recipe = recipes[line.menuItemId];
      if (!recipe?.parts?.length) {
        missing.add(line.name);
        continue;
      }
      for (const part of recipe.parts) {
        const name = part.name.trim().replace(/\s+/g, " "),
          id = JSON.stringify([name.toLowerCase(), part.unit]),
          qty = part.qty * line.quantity;
        const old = rows.get(id),
          cost =
            part.cost === null || old?.cost === null
              ? null
              : (old?.cost ?? 0) + qty * part.cost;
        rows.set(id, {
          name,
          qty: qty + (old?.qty ?? 0),
          unit: part.unit,
          cost,
        });
      }
    }
  const list = Array.from(rows.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  return {
    list,
    missing: [...missing],
    cents: Math.round(list.reduce((a, b) => a + (b.cost ?? 0), 0) * 100),
    partial: missing.size > 0 || list.some((x) => x.cost === null),
  };
}
export function topic(q: string) {
  const tests = [
    ["allergy", /allerg|intoleran/],
    ["nutrition", /calorie|protein|fat|fiber|carb|macro|nutrition/],
    ["catering", /cater/],
    ["plans", /meal prep|plan|subscription/],
    ["events", /gym|pop.up|events?/],
    ["payment", /pay|square|venmo|price/],
    ["loyalty", /points|reward|gift/],
    ["menu", /menu|recommend|dish|meal/],
    ["operations", /sales|revenue|stock|ingredient|prep/],
  ] as const;
  const category = [
    ["wraps", /wrap/],
    ["bowls", /bowl|fruit/],
    ["snacks", /snack|treat/],
    ["drinks", /drink|shake/],
    ["meals", /meals?|lunch|dinner/],
  ] as const;
  return [
    tests.find(([, r]) => r.test(q.toLowerCase()))?.[0] || "other",
    category.find(([, r]) => r.test(q.toLowerCase()))?.[0] || "general",
  ].join("_");
}
export function recommend(q: string, menu: MenuItem[], pref: Pref) {
  const s = q.toLowerCase();
  if (
    /allerg|intoleran|safe for|anaphyla|disease|pregnan|medicat|diabet|diagnos/.test(
      s,
    )
  )
    return;
  const item = menu
    .filter((m) => m.status === "published" && !m.isDevelopmentSample)
    .sort((a, b) => b.name.length - a.name.length)
    .find((m) => s.includes(m.name.toLowerCase()));
  const detail = (m: MenuItem) =>
    m.name +
    " · " +
    money(m.priceCents!) +
    " · " +
    keys.map((k) => nutrients[k] + ": " + (value(m, k) ?? "—")).join(", ");
  if (
    item &&
    available(item) &&
    /calorie|nutrition|macro|carb|fat|protein|fiber/.test(s)
  )
    return detail(item) + ". Per menu unit. — means unverified or missing.";
  if (
    /catering|subscription|pop.up|gift card|medical|weight loss|supplement|recipe|child|kidney|insulin|refund|payment|workout|vitamin/.test(
      s,
    )
  )
    return;
  if (
    !/recommend|suggest|alternative|high.protein|most protein|low.carb|under (?:\$|\d+ cal)/.test(
      s,
    ) &&
    !(item && !available(item))
  )
    return;
  if (/without|avoid|exclude|free of|no nuts/.test(s))
    return "Use the exclusion field in Weekly Menu to screen listed ingredients. Confirm ingredients and cross-contact directly with Kate before ordering.";
  const p = { ...pref };
  const cap = s.match(/(?:under|up to|max)\s*\$([0-9]+(?:\.\d{1,2})?)/);
  if (cap)
    p.budget = String(
      Math.min(
        Number(p.budget || Infinity),
        Number(cap[1]) - (s.includes("under") ? 0.01 : 0),
      ),
    );
  const kcal = s.match(/under (\d+) (?:k?cal|calories)/);
  if (kcal)
    p.calories = String(Math.min(Number(p.calories || Infinity), +kcal[1] - 1));
  const grams = s.match(/(\d+)\s*g(?:rams?)? (?:of )?protein/);
  if (grams)
    p.proteinGrams = String(Math.max(Number(p.proteinGrams), +grams[1]));
  const tag = [
    "vegan",
    "vegetarian",
    "nut-free",
    "dairy-free",
    "gluten-free",
    "low-carb",
  ].find((t) => s.replaceAll(" ", "-").includes(t));
  const protein = /protein/.test(s);
  const rows = menu.filter(
    (m) =>
      matches(m, p) &&
      (!tag || m.dietaryTags?.some((t) => t.toLowerCase() === tag)) &&
      (!protein || value(m, "proteinGrams") !== null) &&
      (!item || item.id !== m.id),
  );
  rows.sort((a, b) =>
    protein
      ? value(b, "proteinGrams")! - value(a, "proteinGrams")!
      : Number(b.category === item?.category) -
          Number(a.category === item?.category) ||
        a.priceCents! - b.priceCents!,
  );
  return (
    (item && !available(item) ? item.name + " is unavailable. " : "") +
    (rows.length
      ? "Current options using saved filters" +
        (cap ? " and budget" : "") +
        ": " +
        rows.slice(0, 3).map(detail).join(" • ") +
        ". — means missing or unverified. Review all requirements with Kate."
      : "No matching published options. Check Weekly Menu for availability and verified details.")
  );
}
export function report(q: string, orders: CustomerOrder[], now = new Date()) {
  const s = q.toLowerCase();
  if (
    !/best.sell|most popular|top (?:dish|meal|product)|prepare more|prep trend|prep more|revenue|sales|returning customers?|repeat buyers?|customers are returning/.test(
      s,
    )
  )
    return;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (/today/.test(s)) {
  } else if (/week/.test(s))
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  else start.setDate(1);
  if (/last |yesterday|previous|year/.test(s))
    return "Use Operations for other reporting periods. Quick reports support today, this week and this month.";
  const paid = orders.filter(
    (o) =>
      o.paymentStatus.startsWith("paid_") &&
      o.status !== "cancelled" &&
      (o.createdAt?.toMillis() ?? 0) >= start.getTime(),
  );
  const dishes = new Map<string, number>(),
    buyers = new Map<string, number>();
  for (const o of paid) {
    for (const i of o.items)
      dishes.set(i.name, (dishes.get(i.name) || 0) + i.quantity);
    if (o.userId) buyers.set(o.userId, (buyers.get(o.userId) || 0) + 1);
  }
  const top = [...dishes]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([n, v]) => n + " × " + v)
    .join(", ");
  const middle = (now.getTime() + start.getTime()) / 2;
  const delta = new Map<string, number>();
  for (const o of paid)
    for (const i of o.items)
      delta.set(
        i.name,
        (delta.get(i.name) || 0) +
          (o.createdAt!.toMillis() >= middle ? 1 : -1) * i.quantity,
      );
  const trend = [...delta]
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, v]) => name + " +" + v)
    .join(", ");
  const names = /returning|repeat buyers/.test(s)
    ? [...buyers]
        .filter(([, n]) => n >= 2)
        .map(
          ([id, n]) =>
            (paid.find((o) => o.userId === id)?.customerName || "Unnamed") +
            " × " +
            n,
        )
        .join(", ")
    : "";
  return (
    "Loaded paid food orders since " +
    start.toLocaleDateString() +
    " (order date, local time): " +
    paid.length +
    " · " +
    money(paid.reduce((a, o) => a + o.subtotalCents, 0)) +
    " before fees. Repeat signed-in buyers: " +
    [...buyers.values()].filter((n) => n >= 2).length +
    (names ? " (" + names + ")" : "") +
    ". Top items by units: " +
    (top || "none") +
    ". Unit increases in second vs first half of this period: " +
    (trend || "none") +
    ". Use actual prep orders to set quantities."
  );
}
