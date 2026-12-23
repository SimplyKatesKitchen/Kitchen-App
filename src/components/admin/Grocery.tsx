import React, { useState, useEffect } from "react";
import { useAppData } from "../../context/AppDataContext";
import { recipes, saveRecipe } from "../../lib/kitchenReports";
import {
  shopping,
  round,
  type Part,
  type Recipes,
} from "../../lib/kitchenMath";
import type { CustomerOrder } from "../../types";
import { formatCurrencyCents as money } from "../../lib/validation";
const blank = (): Part => ({ name: "", unit: "each", qty: 0, cost: null });
const btn =
  "px-3 py-2 bg-[#88153c] text-white rounded-xl text-sm disabled:opacity-40";
const field = "border rounded-lg p-2 w-full min-w-0";
export function Grocery({ orders }: { orders: CustomerOrder[] }) {
  const [open, toggle] = useState(false);
  return (
    <details
      className="my-4 p-4 bg-white border rounded-2xl print:hidden"
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">
        Grocery list & private recipes
      </summary>
      {open && <Editor orders={orders} />}
    </details>
  );
}
function Editor({ orders }: { orders: CustomerOrder[] }) {
  const { menuItems, adminHealth } = useAppData();
  const [book, set] = useState<Recipes | null>(null),
    [id, choose] = useState(""),
    [parts, edit] = useState<Part[]>([]),
    [busy, wait] = useState(false),
    [msg, tell] = useState("Loading recipes…");
  useEffect(() => {
    recipes()
      .then((r) => {
        set(r);
        tell("");
      })
      .catch(() => tell("Recipes unavailable. Reopen to retry."));
  }, []);
  if (adminHealth.orders.error)
    return <p>Order data unavailable. Refresh before planning.</p>;
  if (!book) return <p>{msg}</p>;
  const r = shopping(orders, book);
  const options = new Map(
    orders.flatMap((o) => o.items.map((i) => [i.menuItemId, i.name] as const)),
  );
  menuItems.forEach((m) => options.set(m.id, m.name));
  const title =
    (adminHealth.orders.truncated ? "Partial order history · " : "") +
    orders.length +
    " selected prep orders · " +
    (r.partial ? "Incomplete estimate" : "Estimated cost") +
    " " +
    money(r.cents);
  const missing = r.missing.length
    ? "Missing recipes: " + r.missing.join(", ")
    : "";
  const rows = [
    ["Ingredient", "Quantity", "Unit", "Extended USD"],
    ...r.list.map((x) => [
      x.name,
      String(round(x.qty)),
      x.unit,
      x.cost === null ? "Unknown" : x.cost.toFixed(2),
    ]),
    [title],
    [missing],
  ];
  function output(print: boolean) {
    if (print) {
      const w = window.open("", "_blank");
      if (!w) return tell("Allow pop-ups to print.");
      const pre = w.document.createElement("pre");
      pre.style.whiteSpace = "pre-wrap";
      pre.textContent = rows.map((r) => r.join("    ")).join("\n");
      w.document.body.append(pre);
      w.print();
      return;
    }
    const csv = rows
      .map((r) =>
        r
          .map(
            (v) =>
              '"' +
              (/^\s*[=+@-]/.test(v) ? "'" : "") +
              v.replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.download = "kate-groceries.csv";
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <div className="space-y-3 py-3 text-sm">
      <b>{title}</b>
      <p>{missing}</p>
      <p>
        Uses saved recipes and current Prep Sheet filters. Matching names and
        units combine. Unknown costs are excluded.
      </p>
      {r.list.map((x) => (
        <p key={JSON.stringify([x.name, x.unit])}>
          {x.name} · {round(x.qty)} {x.unit} ·{" "}
          {x.cost === null ? "Cost unknown" : money(Math.round(x.cost * 100))}
        </p>
      ))}
      <button className={btn} onClick={() => output(true)}>
        Print
      </button>{" "}
      <button className={btn} onClick={() => output(false)}>
        Export CSV
      </button>
      <p role="status">{msg}</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!parts.length || !parts.every((x) => x.name.trim()) || busy)
            return;
          wait(true);
          const version = (book[id]?.version || 0) + 1;
          try {
            await saveRecipe(id, version, parts);
            set({ ...book, [id]: { version, parts } });
            tell("Recipe saved.");
          } catch {
            tell(
              "Save failed. Check connection or reopen to load newer edits.",
            );
          } finally {
            wait(false);
          }
        }}
      >
        <fieldset disabled={busy} className="space-y-3">
          <legend>
            Private recipe per one menu unit · saved versions stay in admin
            history
          </legend>
          <select
            aria-label="Recipe dish"
            className={field}
            value={id}
            onChange={(e) => {
              const k = e.target.value;
              choose(k);
              edit(book[k]?.parts || [blank()]);
              tell("");
            }}
          >
            <option value="">Choose dish</option>
            {[...options].map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
          {id && (
            <>
              {parts.map((x, i) => {
                const patch = (change: Partial<Part>) =>
                  edit(
                    parts.map((a, j) => (j === i ? { ...a, ...change } : a)),
                  );
                return (
                  <div
                    key={i}
                    className="grid grid-cols-2 md:grid-cols-5 gap-2"
                  >
                    <label>
                      Ingredient
                      <input
                        required
                        pattern=".*[^ ].*"
                        maxLength={80}
                        className={field}
                        value={x.name}
                        onChange={(e) => patch({ name: e.target.value })}
                      />
                    </label>
                    <label>
                      Quantity
                      <input
                        required
                        type="number"
                        min=".001"
                        max="1000000"
                        step=".001"
                        className={field}
                        value={x.qty || ""}
                        onChange={(e) => patch({ qty: +e.target.value })}
                      />
                    </label>
                    <label>
                      Unit
                      <select
                        className={field}
                        value={x.unit}
                        onChange={(e) =>
                          patch({ unit: e.target.value, cost: null })
                        }
                      >
                        {"each g kg oz lb ml L tsp tbsp cup"
                          .split(" ")
                          .map((u) => (
                            <option key={u}>{u}</option>
                          ))}
                      </select>
                    </label>
                    <label>
                      $ / unit
                      <input
                        type="number"
                        min="0"
                        max="100000"
                        step="any"
                        placeholder="Optional"
                        className={field}
                        value={x.cost ?? ""}
                        onChange={(e) =>
                          patch({
                            cost:
                              e.target.value === "" ? null : +e.target.value,
                          })
                        }
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => edit(parts.filter((_, j) => i !== j))}
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
              <button
                type="button"
                className="underline mr-4"
                onClick={() => edit([...parts, blank()])}
              >
                Add ingredient
              </button>
              <button className={btn} disabled={!parts.length}>
                Save recipe
              </button>
            </>
          )}
        </fieldset>
      </form>
    </div>
  );
}
