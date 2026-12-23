import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useAppData } from "../context/AppDataContext";
import { DIETARY_TAGS } from "../lib/constants";
import { formatCurrencyCents as money } from "../lib/validation";
import {
  defaults,
  keys,
  matches,
  nutrients,
  totals,
  value,
  available,
  type Pref,
} from "../lib/kitchenMath";
import type { OrderLineItem } from "../types";

const field =
  "w-full min-w-0 border border-[#dfc8ce] bg-white rounded-xl p-2 text-sm";
const button =
  "rounded-full bg-[#ad1547] text-white text-xs font-semibold px-4 py-3";
const prefKey = (uid?: string) => "sk-nutrition-1-" + (uid || "guest");
export function readPreferences(uid?: string): Pref {
  try {
    return {
      ...defaults,
      ...JSON.parse(localStorage.getItem(prefKey(uid)) || "{}").pref,
    };
  } catch {
    return { ...defaults };
  }
}
function Summary({
  lines,
}: {
  lines: Pick<OrderLineItem, "quantity" | "menuItemId">[];
}) {
  const { menuItems } = useAppData();
  const results = totals(lines, menuItems);
  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 my-2">
        {results.map(({ k, sum }) => (
          <div key={k} className="rounded-xl bg-[#fff5f7] p-2 text-center">
            <p className="text-xs">{nutrients[k]}</p>
            <b>{sum ?? "—"}</b>
          </div>
        ))}
      </div>
      <p className="text-xs">
        One menu unit counts as one serving.{" "}
        {results.some((r) => r.missing > 0)
          ? "A dash means at least one item lacks a verified value. No partial total is shown."
          : "Based on kitchen-verified values."}
      </p>
    </div>
  );
}
export function BagNutrition({ lines }: { lines: OrderLineItem[] }) {
  return (
    <details className="text-sm p-3 border rounded-xl border-[#e5ccd3]">
      <summary className="cursor-pointer font-semibold">
        Bag nutrition · {lines.reduce((a, l) => a + l.quantity, 0)} units
      </summary>
      <Summary lines={lines} />
    </details>
  );
}
export function NutritionPlanner() {
  const { user } = useAuth();
  return <Planner key={user?.uid || "guest"} uid={user?.uid} />;
}
function Planner({ uid }: { uid?: string }) {
  const { menuItems, siteConfig } = useAppData();
  const [p, set] = useState(() => readPreferences(uid)),
    [msg, say] = useState("");
  const [week, plan] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem(prefKey(uid)) || "{}").week || {};
    } catch {
      return {};
    }
  });
  const [compare, pick] = useState<string[]>([]);
  const fits = menuItems
    .filter((m) => matches(m, p))
    .sort((a, b) => a.priceCents! - b.priceCents!);
  const lines = Object.entries(week)
    .filter(([, n]) => n > 0)
    .map(([menuItemId, quantity]) => ({ menuItemId, quantity }));
  const prices = lines.map((l) => menuItems.find((m) => m.id === l.menuItemId));
  const pair = compare
    .map((id) => menuItems.find((m) => m.id === id && available(m)))
    .filter(Boolean);
  const update = (k: string, v: string) => {
    set({ ...p, [k]: v });
    say("");
  };
  function save(clear = false) {
    try {
      if (clear) {
        localStorage.removeItem(prefKey(uid));
        set({ ...defaults });
        plan({});
        pick([]);
      } else
        localStorage.setItem(prefKey(uid), JSON.stringify({ pref: p, week }));
      say(
        clear
          ? "Cleared on this device."
          : "Saved on this device. Ask Kate can use these filters for suggestions.",
      );
    } catch {
      say(
        "Device storage unavailable. Changes apply only while this page is open.",
      );
    }
  }
  return (
    <details className="rounded-3xl border border-[#ecc7d2] bg-white p-5 mb-6 text-sm">
      <summary className="font-display text-2xl cursor-pointer text-[#9e1942]">
        Find meals · Compare & plan my week
      </summary>
      <div className="mt-4 space-y-4">
        <p>
          Optional targets per menu unit. Filters use verified values.
          Ingredient exclusions match listed words only and hide dishes with
          incomplete ingredient or allergen lists. Confirm allergies and
          cross-contact with Kate.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label>
            Dietary tag
            <select
              className={field}
              value={p.diet}
              onChange={(e) => update("diet", e.target.value)}
            >
              <option value="">Any</option>
              {DIETARY_TAGS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Max price ($)
            <input
              type="number"
              min="0"
              step=".01"
              className={field}
              value={p.budget}
              onChange={(e) => update("budget", e.target.value)}
            />
          </label>
          {keys.map((k) => (
            <label key={k}>
              {["proteinGrams", "fiberGrams"].includes(k) ? "Min " : "Max "}
              {nutrients[k]}
              <input
                type="number"
                min="0"
                step="any"
                className={field}
                value={p[k]}
                onChange={(e) => update(k, e.target.value)}
              />
            </label>
          ))}
          <label className="col-span-2">
            Avoid ingredients (comma separated)
            <input
              maxLength={200}
              className={field}
              value={p.exclude}
              onChange={(e) => update("exclude", e.target.value)}
              placeholder="e.g. sesame, peanut"
            />
          </label>
        </div>
        <p className="text-xs">
          Save only on a trusted device. Anyone using this browser profile may
          access saved preferences. Your plan does not place an order.
        </p>
        <button className={button} onClick={() => save()}>
          Save filters & week
        </button>{" "}
        <button className="underline p-2" onClick={() => save(true)}>
          Clear saved plan
        </button>
        <p role="status">{msg}</p>
        <h3 className="font-semibold">
          {fits.length} matches · lowest price first
        </h3>
        {!siteConfig.orderingEnabled && (
          <p>Ordering is closed. Plans are for reference.</p>
        )}
        <div className="max-h-80 overflow-y-auto">
          {fits.map((m) => (
            <div
              className="flex flex-wrap items-center gap-3 py-3 border-b border-[#f0dfe3]"
              key={m.id}
            >
              <div className="flex-auto">
                <b>{m.name}</b> · {money(m.priceCents!)}
                <p className="text-xs">
                  {value(m, "calories") ?? "—"} kcal ·{" "}
                  {value(m, "proteinGrams") ?? "—"} g protein
                </p>
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={compare.includes(m.id)}
                  disabled={pair.length >= 2 && !compare.includes(m.id)}
                  onChange={(e) =>
                    pick(
                      e.target.checked
                        ? [...compare, m.id]
                        : compare.filter((i) => i !== m.id),
                    )
                  }
                />{" "}
                Compare
              </label>
              <label>
                Units/week{" "}
                <input
                  aria-label={m.name + " units per week"}
                  className="w-16 border p-2 rounded-xl"
                  type="number"
                  min="0"
                  max="99"
                  value={week[m.id] || ""}
                  placeholder="0"
                  onChange={(e) => {
                    plan({
                      ...week,
                      [m.id]: Math.min(
                        99,
                        Math.max(0, Math.floor(+e.target.value)),
                      ),
                    });
                    say("");
                  }}
                />
              </label>
            </div>
          ))}
        </div>
        {pair.length > 0 && (
          <table className="w-full text-left table-fixed break-words">
            <caption>Per unit · select up to two dishes</caption>
            <thead>
              <tr>
                <th>Nutrition</th>
                {pair.map((m) => (
                  <th key={m!.id}>{m!.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr className="border-b border-[#eedde1]" key={k}>
                  <td>{nutrients[k]}</td>
                  {pair.map((m) => (
                    <td key={m!.id}>{value(m, k) ?? "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {compare.length > 0 && (
          <button className="underline" onClick={() => pick([])}>
            Clear comparison
          </button>
        )}
        {lines.length > 0 && (
          <div>
            <h3 className="font-semibold">
              Weekly plan ·{" "}
              {prices.every((m) => m && available(m))
                ? money(
                    lines.reduce(
                      (sum, l, i) => sum + prices[i]!.priceCents! * l.quantity,
                      0,
                    ),
                  )
                : "Includes unavailable items"}
            </h3>
            {lines.map((l, i) => (
              <p key={l.menuItemId}>
                {l.quantity} × {prices[i]?.name || "Unavailable dish"}{" "}
                {(!prices[i] || !matches(prices[i]!, p)) &&
                  " · Outside current filters or unavailable"}{" "}
                <button
                  className="underline p-1"
                  onClick={() => {
                    plan({ ...week, [l.menuItemId]: 0 });
                    say("");
                  }}
                >
                  Remove
                </button>
              </p>
            ))}
            <Summary lines={lines} />
          </div>
        )}
        <p className="text-xs">
          A dash means the kitchen has not verified that value. Plans use
          current menu data. Availability is checked at checkout.
        </p>
      </div>
    </details>
  );
}
