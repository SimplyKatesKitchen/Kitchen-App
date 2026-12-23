import { SearchPanel } from "./SearchPanel";
import React, { useMemo, useState } from "react";
import {
  collection,
  query,
  where,
  getDocsFromServer,
  setDoc,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { entry, logRef } from "../../lib/operations";
import { recipes } from "../../lib/kitchenReports";
import { useAppData } from "../../context/AppDataContext";
import { formatCurrencyCents as money } from "../../lib/validation";
import { csv, type Expense } from "../../lib/finance";
import {
  audience,
  channels,
  performanceReport,
  type History,
} from "../../lib/performance";
import { today } from "../../lib/fulfillment";
const field = "rounded-xl px-3 py-2 bg-white text-[#392333] border max-w-full";
const btn =
  "rounded-full bg-[#b01346] px-4 py-2 text-white disabled:opacity-40";
const usd = (n: number | null) => (n === null ? "—" : money(n));
const percent = (a: number, b: number) =>
  b ? ((100 * a) / b).toFixed(1) + "%" : "—";
function Grid({
  headers,
  rows,
}: {
  headers: string[];
  rows: (string | number)[][];
}) {
  return rows.length ? (
    <div className="overflow-auto max-h-80">
      <table className="w-full whitespace-nowrap text-left text-sm [&_td]:p-2 [&_th]:p-2 [&_tr]:border-b [&_tr]:border-white/15">
        <thead className="sticky top-0 bg-[#302230]">
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>No matching records in this period.</p>
  );
}
async function read(): Promise<History> {
  const [orders, events, book, log] = await Promise.all([
    getDocsFromServer(collection(db, "orders")),
    getDocsFromServer(collection(db, "events")),
    recipes(),
    getDocsFromServer(
      query(
        collection(db, "activity"),
        where("action", "in", ["Expense", "Void expense", "Marketing channel"]),
      ),
    ),
  ]);
  const tags = new Map<string, string>(),
    voids = new Set<string>(),
    expenses: Expense[] = [];
  for (const d of log.docs.sort(
    (a, b) => a.data().at.toMillis() - b.data().at.toMillis(),
  )) {
    const v = d.data();
    if (v.action === "Void expense") voids.add(v.target);
    else if (v.action === "Marketing channel") tags.set(v.target, v.channel);
    else expenses.push({ ...v, id: d.id } as Expense);
  }
  return {
    orders: orders.docs.map(
      (d) => ({ ...d.data(), id: d.id }) as History["orders"][number],
    ),
    events: events.docs.map(
      (d) => ({ ...d.data(), id: d.id }) as History["events"][number],
    ),
    recipes: book,
    tags,
    expenses: expenses.filter((e) => !voids.has(e.id)),
  };
}
const dimensions = {
  source: "Traffic source",
  site: "Referring website",
  customer: "New vs returning browsers",
  device: "Device",
  browser: "Browser",
  region: "Location",
};
export function Performance({
  rows,
  days,
  source,
}: {
  rows: Record<string, any>[];
  days: number;
  source: string;
}) {
  const { promoCodes } = useAppData();
  const [dimension, choose] = useState<keyof typeof dimensions>("source");
  const [history, set] = useState<History>(),
    [busy, lock] = useState(false),
    [message, say] = useState("");
  const [code, select] = useState(""),
    [channel, pick] = useState("");
  const metrics = useMemo(() => audience(rows), [rows]);
  const day = today();
  const report = useMemo(
    () => history && performanceReport(history, days, day),
    [history, days, day],
  );
  const codes = useMemo(
    () =>
      [
        ...new Set(
          [
            ...promoCodes.map((p) => p.code),
            ...(history?.orders.map((o) => o.promoCode) || []),
            ...Array.from(history?.tags.keys() || []),
          ]
            .map((c) => c?.trim().toUpperCase() || "")
            .filter(Boolean),
        ),
      ].sort(),
    [history, promoCodes],
  );
  async function update(save = false) {
    if (
      save &&
      (!code ||
        !confirm(
          "Apply " +
            (channel || "Unattributed") +
            " to all orders with " +
            code +
            ", including past orders?",
        ))
    )
      return;
    lock(true);
    say("");
    try {
      if (save)
        await setDoc(logRef(), {
          ...entry("Marketing channel", code),
          channel,
        });
      set(await read());
      say("Snapshot refreshed " + new Date().toLocaleString());
    } catch {
      set(undefined);
      say(
        "Could not confirm current data. Reload online before making changes.",
      );
    } finally {
      lock(false);
    }
  }
  function download() {
    if (!report) return;
    const data = csv([
      ["Eastern calendar dates", report.start, report.day],
      [
        "Group",
        "Name",
        "Paid orders",
        "Units",
        "Paid USD",
        "Estimated recipe cost USD",
        "Marketing USD",
        "Estimated gross USD",
        "After marketing USD",
      ],
      ...(["sources", "events", "hours"] as const).flatMap((k) =>
        report[k].map((v) => [
          k,
          v.label,
          v.count,
          v.units,
          ...[v.sales, v.cost, v.spend, v.gross, v.profit].map((n) =>
            n === null ? "" : n / 100,
          ),
        ]),
      ),
      [],
      ["New buyers", "Returning buyers", "Guest orders"],
      [report.newBuyers, report.repeat, report.guests],
      [
        "Current recipe estimates. Blank costs unknown or not applicable. Groups overlap. Do not sum groups.",
      ],
    ]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([data], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "kate-performance-" + report.start + "-" + report.day + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  return (
    <section className="cockpit-deck rounded-3xl p-5 sm:p-6 space-y-4 text-white min-w-0 text-sm">
      <h2 className="font-display text-3xl">Visitor & sales performance</h2>
      <SearchPanel sources={metrics.group("source")} />
      <p>
        Tracked sessions · {source || "All sources"} ·{" "}
        {days === 1 ? "24 hours" : days + " days"}. Each funnel stage requires
        all preceding actions in the same session. Order requests can be unpaid.
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {["Visits", "Added to bag", "Checkout", "Order request"].map((k, i) => (
          <div key={k} className="bg-white/10 rounded-xl p-4">
            <p>{k}</p>
            <strong className="text-2xl">{metrics.stages[i]}</strong>
            <p>
              {i
                ? percent(metrics.stages[i], metrics.stages[i - 1]) +
                  " of previous stage"
                : "Unique sessions"}
            </p>
          </div>
        ))}
      </div>
      <select
        aria-label="Compare sessions by"
        className={field}
        value={dimension}
        onChange={(e) => choose(e.target.value as keyof typeof dimensions)}
      >
        {Object.entries(dimensions).map(([k, v]) => (
          <option value={k} key={k}>
            {v}
          </option>
        ))}
      </select>
      <Grid
        headers={[
          dimensions[dimension],
          "Visits",
          "Bag",
          "Checkout",
          "Requests",
          "Request rate",
        ]}
        rows={metrics
          .group(dimension)
          .map((x) => [
            x.label,
            x.count,
            x.cart,
            x.checkout,
            x.orders,
            percent(x.orders, x.count),
          ])}
      />
      <p>
        Table counts each action independently once per session. Location is
        approximate. Website reports start with this release and require a
        referrer. Browser status is device-specific.
      </p>
      <div className="border-t border-white/20 pt-5 space-y-3">
        <h3 className="font-display text-2xl">Paid food orders</h3>
        <p>
          Across all sources · last {days} Eastern calendar{" "}
          {days === 1 ? "day" : "days"} including today. Uses order creation
          time and current paid status. Excludes cancelled and refunded orders.
          Loading reads full order, event, recipe and marketing history.
        </p>
        <button className={btn} disabled={busy} onClick={() => update()}>
          {busy ? "Loading…" : history ? "Refresh sales" : "Load sales report"}
        </button>{" "}
        <span role="status">{message}</span>
        {report && history && (
          <>
            <p>
              {report.start} through {report.day} · {report.newBuyers}{" "}
              first-time buyers · {report.repeat} returning buyers ·{" "}
              {report.guests} guest orders
            </p>
            <p>
              Returning buyers had a paid order before this period. Guests are
              counted by order only.{" "}
              {report.undated > 0 &&
                report.undated + " undated orders excluded."}
            </p>
            <button className="underline" onClick={download}>
              Download sales breakdown CSV
            </button>
            <h4 className="font-semibold text-lg">
              Peak ordering hours · Eastern
            </h4>
            <Grid
              headers={[
                "Hour starting",
                "Orders",
                "Units",
                "Sales",
                "Average order",
              ]}
              rows={report.hours.map((v) => [
                v.label,
                v.count,
                v.units,
                money(v.sales),
                money(Math.round(v.sales / v.count)),
              ])}
            />
            <h4 className="font-semibold text-lg">Gyms & pop-ups</h4>
            <Grid
              headers={[
                "Event · date · location",
                "Preorders",
                "Units",
                "Sales",
                "Est. gross profit",
              ]}
              rows={report.events.map((v) => [
                v.label,
                v.count,
                v.units,
                money(v.sales),
                usd(v.gross),
              ])}
            />
            <h4 className="font-semibold text-lg">
              Marketing channel profitability
            </h4>
            <p>
              Use a distinct promo code for each channel. Mapping a shared code
              can misattribute sales. Record Marketing costs under Insights →
              Financial reports. Estimated contribution subtracts current recipe
              costs and recorded marketing from discounted sales, before labor,
              fees and overhead. A dash means missing data. Other sales remain
              unattributed.
            </p>
            <div className="flex flex-wrap gap-2">
              <select
                className={field}
                aria-label="Attribution promo code"
                value={code}
                onChange={(e) => {
                  select(e.target.value);
                  pick(history.tags.get(e.target.value) || "");
                }}
              >
                <option value="">Choose code</option>
                {codes.map((c) => (
                  <option key={c} value={c}>
                    {c} · {history.tags.get(c) || "Unattributed"}
                  </option>
                ))}
              </select>
              <select
                className={field}
                aria-label="Marketing channel"
                value={channel}
                onChange={(e) => pick(e.target.value)}
              >
                <option value="">Unattributed</option>
                {channels.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <button
                disabled={!code || busy}
                className={btn}
                onClick={() => update(true)}
              >
                Save mapping
              </button>
            </div>
            <Grid
              headers={[
                "Channel",
                "Orders",
                "Sales",
                "Est. gross profit",
                "Spend",
                "Est. contribution",
                "Sales / spend",
              ]}
              rows={report.sources.map((v) => [
                v.label,
                v.count,
                money(v.sales),
                usd(v.gross),
                usd(v.spend),
                usd(v.profit),
                v.spend ? (v.sales / v.spend).toFixed(2) + "×" : "—",
              ])}
            />
          </>
        )}
      </div>
    </section>
  );
}
