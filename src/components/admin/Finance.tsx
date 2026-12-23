import {channels} from '../../lib/performance'
import React, { useState } from "react";
import {
  collection,
  getDocsFromServer,
  query,
  where,
  setDoc,
  doc,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { entry, logRef } from "../../lib/operations";
import { recipes } from "../../lib/kitchenReports";
import { today } from "../../lib/fulfillment";
import { formatCurrencyCents as money } from "../../lib/validation";
import {
  dated,
  paid,
  forecast,
  summarize,
  csv,
  type Books,
  type Period,
  type Expense,
} from "../../lib/finance";
const btn =
  "min-h-[42px] rounded-full px-4 py-2 bg-[#C91852] hover:bg-[#A51141] transition-colors text-white text-xs font-semibold disabled:opacity-50";
const field =
  "min-h-[42px] rounded-xl border border-[#EBC8D3] bg-[#FCF7F6] px-3 py-2 min-w-0 max-w-full text-xs sm:text-sm text-[#1B1718]";
const table =
  "text-left w-full whitespace-nowrap [&_td]:p-2.5 [&_th]:p-2.5 [&_th]:text-xs [&_th]:text-[#625A5C] [&_tr]:border-b [&_tr]:border-[#F2E4E8] tabular-nums";
const show = (n: number | null) => (n === null ? "Missing costs" : money(n));
const margin = (sales: number, cost: number | null) =>
  !sales || cost === null
    ? "—"
    : (((sales - cost) * 100) / sales).toFixed(1) + "%";
async function load() {
  async function all<T>(path: string) {
    return (await getDocsFromServer(collection(db, path))).docs.map(
      (d) => ({ ...d.data(), id: d.id }) as T,
    );
  }
  const [orders, events, cards, book, ledger] = await Promise.all([
    all<Books["orders"][number]>("orders"),
    all<Books["events"][number]>("cateringInquiries"),
    all<Books["cards"][number]>("giftCards"),
    recipes(),
    getDocsFromServer(
      query(
        collection(db, "activity"),
        where("action", "in", ["Expense", "Void expense"]),
      ),
    ),
  ]);
  const voids = new Set(
    ledger.docs
      .filter((d) => d.data().action === "Void expense")
      .map((d) => d.data().target),
  );
  const expenses = ledger.docs
    .filter((d) => d.data().action === "Expense")
    .map((d) => ({ ...d.data(), id: d.id, voided: voids.has(d.id) }) as Expense)
    .sort((a, b) => b.day.localeCompare(a.day));
  return { orders, events, cards, recipes: book, expenses };
}
export function Finance() {
  const [books, set] = useState<Books>(),
    [busy, lock] = useState(false),
    [msg, say] = useState("");
  const [period, select] = useState<Period>("Month"),
    [date, pick] = useState(today);
  const [day, when] = useState(today),
    [category, kind] = useState("Ingredients"),
    [amount, price] = useState(""),
    [event, link] = useState("");
  const [marketing,pickChannel]=useState('')
  const channel=category==='Marketing'?marketing:''
  async function refresh() {
    lock(true);
    say("Reading full history…");
    try {
      set(await load());
      link("");
      say("Snapshot · " + new Date().toLocaleString());
    } catch {
      set(undefined);
      say("Unable to load all financial records. Retry online.");
    } finally {
      lock(false);
    }
  }
  async function save(voidId?: string) {
    if (!books || busy) return;
    const cents = Math.round(Number(amount) * 100);
    if (
      !voidId &&
      (!day ||
        day > today() ||
        !/^\d+(\.\d{1,2})?$/.test(amount) ||
        !Number.isSafeInteger(cents) ||
        cents <= 0)
    ) {
      say("Enter a positive amount and a valid expense date.");
      return;
    }
    if (
      !confirm(
        voidId
          ? "Void this expense? The audit record will remain."
          : "Record " + money(cents) + " for " + category + " on " + day + "?",
      )
    )
      return;
    lock(true);
    try {
      const ref = voidId ? doc(db, "activity", "void_" + voidId) : logRef();
      await setDoc(
        ref,
        voidId
          ? entry("Void expense", voidId)
          : { ...entry("Expense", category), day, category, event, channel, cents },
      );
      set({
        ...books,
        expenses: voidId
          ? books.expenses.map((e) =>
              e.id === voidId ? { ...e, voided: true } : e,
            )
          : [{ id: ref.id, day, category, event, channel, cents }, ...books.expenses],
      });
      if (!voidId) {
        price("");pickChannel("");
        link("");
        pick(day);
      }
      say(voidId ? "Expense voided." : "Expense recorded.");
    } catch {
      say("Could not save. Refresh before retrying.");
    } finally {
      lock(false);
    }
  }
  const r = React.useMemo(
    () => books && summarize(books, date, period),
    [books, date, period],
  );
  const missing = React.useMemo(
    () =>
      books
        ? [...books.orders, ...books.events, ...books.cards].filter(
            (x) => !x.createdAt,
          ).length
        : 0,
    [books],
  );
  const now = today();
  const projection = React.useMemo(
    () => (books ? forecast(books.orders, now) : null),
    [books, now],
  );
  function download() {
    if (!r) return;
    const usd = (n: number | null) => (n === null ? "" : n / 100);
    const rows = csv([
      [
        "Eastern date",
        "Type",
        "Reference",
        "Status",
        "Payment or linked event ID",
        "Paid USD",
        "Refunded USD",
        "Expense USD",
        "Discount USD",
        "Outstanding order USD",
      ],
      ...r.orders.map((o) => [
        dated(o),
        "Food",
        o.orderNumber,
        o.status,
        o.paymentStatus,
        paid(o) ? usd(o.subtotalCents) : 0,
        o.paymentStatus === "refunded" ? usd(o.subtotalCents) : 0,
        "",
        usd(o.discountCents || 0),
        r.balances.includes(o) ? usd(o.subtotalCents) : 0,
      ]),
      ...r.jobs.map((j) => [
        dated(j.i),
        "Catering",
        j.i.id,
        j.i.status,
        j.i.paymentStatus || "unpaid",
        usd(j.received),
        "",
        "",
        "",
        "",
      ]),
      ...r.cards.map((c) => [
        dated(c),
        "Gift card",
        c.id,
        c.status,
        c.paymentStatus,
        usd(c.amountCents),
        "",
        "",
        "",
        "",
      ]),
      ...r.expenses.map((e) => [
        e.day,
        e.channel?e.category+" · "+e.channel:e.category,
        e.id,
        "Expense",
        e.event,
        "",
        "",
        usd(e.cents),
        "",
        "",
      ]),
      [],
      [
        "Meal",
        "Units",
        "Net sales USD",
        "Current recipe cost USD",
        "Estimated gross profit USD",
        "Margin",
      ],
      ...r.meals.map((m) => [
        m.name,
        m.qty,
        usd(m.sales),
        usd(m.cost),
        usd(m.cost === null ? null : m.sales - m.cost),
        margin(m.sales, m.cost),
      ]),
      [],
      [
        "Catering ID",
        "Quote USD",
        "Received USD",
        "Quote balance USD",
        "All linked expenses USD",
      ],
      ...r.jobs.map((j) => [
        j.i.id,
        usd(j.i.quotedAmountCents ?? null),
        usd(j.received),
        usd(j.i.quotedAmountCents ? j.due : null),
        usd(j.cost),
      ]),
      [],
      [
        "Sales use record creation dates and current status. Expenses use purchase dates. Blank costs unknown. Unallocated orders",
        r.unallocated,
        "Excluded undated records",
        missing,
      ],
    ]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([rows], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "kate-finance-" + r.start + "-" + r.end + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  return (
    <section className="min-w-0 p-5 sm:p-6 rounded-3xl border border-[#EBC8D3] bg-white space-y-4 text-sm text-[#1B1718]">
      <h3 className="font-display text-3xl font-semibold">Financial reports</h3>
      <button className={btn} disabled={busy} onClick={refresh}>
        {books ? "Refresh" : "Load"} full history
      </button>{" "}
      <span role="status">{msg}</span>
      {missing > 0 && (
        <p role="alert">
          {missing} records with no creation date excluded. Reports may be
          incomplete.
        </p>
      )}
      {books && r && (
        <>
          <div className="flex flex-wrap gap-2">
            {(["Day", "Week", "Month", "Year"] as const).map((p) => (
              <button
                key={p}
                aria-pressed={period === p}
                className={p === period ? btn : field}
                onClick={() => select(p)}
              >
                {p}
              </button>
            ))}
            <input
              aria-label="Report date"
              type="date"
              className={field}
              value={date}
              onChange={(e) => {
                if (e.target.value) pick(e.target.value);
              }}
            />
            <button className={btn} onClick={download}>
              Download report CSV
            </button>
          </div>
          <p>
            {r.start} through {r.end} · Eastern time, Monday weeks. Sales use
            creation dates and current payment status, not bank settlement
            dates. Cancelled food orders and refunds are excluded from sales.
            Gift cards are separate.
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {Object.entries({
              "Paid food sales": money(r.sales),
              "Paid order discounts": money(r.discount),
              "Refunded food": money(r.refunds),
              "Catering collected": money(r.catering),
              "Gift cards sold": money(r.gift),
              "Ingredient purchases": money(r.ingredients),
              "Total logged expenses": money(r.spend),
              "Food recipe cost": show(r.cost),
              "Est. food gross profit": show(
                r.cost === null ? null : r.sales - r.cost,
              ),
              "Food gross margin": margin(r.sales, r.cost),
              "Open food balances": money(
                r.balances.reduce((s, o) => s + o.subtotalCents, 0),
              ),
            }).map(([k, v]) => (
              <div key={k} className="rounded-xl p-3 bg-[#fff5f8] break-words">
                {k}
                <strong className="block text-lg">{v}</strong>
              </div>
            ))}
          </div>
          <p>
            Next 7 days ·{" "}
            {projection === null
              ? "Need 28 days of order history and four recent paid orders."
              : money(projection) +
                " estimated food sales, based on the weekly average of the 28 complete days before today."}
          </p>
          <h4 className="font-bold">Meal profitability</h4>
          <p>
            After proportional discounts and current recipe costs, before labor,
            fees and overhead. Purchases are tracked separately to avoid double
            counting. {r.unallocated} orders lack usable line prices.
          </p>
          <div className="overflow-auto">
            <table className={table}>
              <thead>
                <tr>
                  {[
                    "Dish",
                    "Units",
                    "Sales",
                    "Recipe cost",
                    "Gross profit",
                    "Margin",
                  ].map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.meals.map((m, i) => (
                  <tr key={i}>
                    <td>{m.name}</td>
                    <td>{m.qty}</td>
                    <td>{money(m.sales)}</td>
                    <td>{show(m.cost)}</td>
                    <td>{show(m.cost === null ? null : m.sales - m.cost)}</td>
                    <td>{margin(m.sales, m.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h4 className="font-bold">Catering profitability</h4>
          <p>
            Projected profit uses the quote less all linked expenses across
            dates. Quotes are estimates. A deposit counts once toward the quote.
          </p>
          {!r.jobs.length && <p>No quoted jobs in this period.</p>}
          {r.jobs.map(({ i, cost, received, due }) => (
            <div className="border-t pt-2" key={i.id}>
              <b>
                {i.eventType} · {i.eventDate} · {i.customerName} ({i.status})
              </b>
              <p>
                Quote{" "}
                {i.quotedAmountCents ? money(i.quotedAmountCents) : "unknown"} ·
                Received {money(received)} · Quote balance{" "}
                {i.quotedAmountCents ? money(due) : "unknown"} · Costs{" "}
                {show(cost)} · Projected profit{" "}
                {i.quotedAmountCents && cost !== null
                  ? money(i.quotedAmountCents - cost) +
                    " (" +
                    margin(i.quotedAmountCents, cost) +
                    ")"
                  : "—"}
              </p>
            </div>
          ))}
          <details>
            <summary>Unpaid food orders ({r.balances.length})</summary>
            {r.balances.map((o) => (
              <p key={o.id}>
                {o.orderNumber} · {dated(o)} · {o.status} ·{" "}
                {money(o.subtotalCents)}
              </p>
            ))}
          </details>
          <h4 className="font-bold">Record an expense</h4>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <input
              className={field}
              type="date"
              aria-label="Expense date"
              required
              max={today()}
              value={day}
              onChange={(e) => when(e.target.value)}
            />
            <select
              className={field}
              aria-label="Expense category"
              value={category}
              onChange={(e) => kind(e.target.value)}
            >
              {[
                "Ingredients",
                "Marketing",
                "Packaging",
                "Labor",
                "Transport",
                "Processing fees",
                "Overhead",
                "Other",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <input
              className={field}
              required
              type="number"
              min=".01"
              max="9999999"
              step=".01"
              placeholder="Amount USD"
              aria-label="Expense USD"
              value={amount}
              onChange={(e) => price(e.target.value)}
            />
            {category==='Marketing'&&<select required className={field} aria-label="Marketing expense channel" value={marketing} onChange={e=>pickChannel(e.target.value)}><option value="">Select marketing channel</option>{channels.map(c=><option key={c}>{c}</option>)}</select>}
            <select
              className={field}
              aria-label="Link catering job"
              value={event}
              onChange={(e) => link(e.target.value)}
            >
              <option value="">No catering link</option>
              {books.events.map((i) => (
                <option value={i.id} key={i.id}>
                  {i.eventDate} · {i.customerName} · {i.eventType} ·{" "}
                  {i.id.slice(-5)}
                </option>
              ))}
            </select>
            <button disabled={busy} className={btn}>
              Record expense
            </button>
          </form>
          <p>
            Entries stay in admin history. Void errors and enter a correction.
          </p>
          {r.expenses.map((e) => (
            <p key={e.id}>
              {e.day} · {e.category} {e.channel} · {money(e.cents)}{" "}
              {e.event &&
                " · " +
                  (books.events.find((i) => i.id === e.event)?.customerName ||
                    e.event)}{" "}
              <button
                disabled={busy}
                className="underline"
                onClick={() => save(e.id)}
              >
                Void
              </button>
            </p>
          ))}
        </>
      )}
    </section>
  );
}
