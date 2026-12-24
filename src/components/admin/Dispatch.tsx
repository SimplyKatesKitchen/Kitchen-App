import React, { useState } from "react";
import type { CustomerOrder as Order } from "../../types";
import { useAppData } from "../../context/AppDataContext";
import { audit, providerCheck, pickupDay } from "../../lib/fulfillment";
import { formatAddressSingleLine } from "../../lib/delivery";
import { useCycle } from "../../lib/operations";
const btn =
  "min-h-[42px] rounded-full bg-[#C91852] hover:bg-[#A51141] transition-colors text-white px-4 py-2 text-xs font-semibold disabled:opacity-50";
const box =
  "p-5 rounded-3xl border border-[#EBC8D3] bg-white space-y-3 text-sm my-4 print:hidden";
const field =
  "min-h-[40px] px-3 py-2 border border-[#EBC8D3] bg-[#FCF7F6] rounded-xl min-w-0 max-w-full text-sm text-[#1B1718]";
export function Dispatch({ orders }: { orders: Order[] }) {
  const { events, updateOrderAdmin, adminHealth } = useAppData();
  const [busy, set] = useState(false),
    [msg, say] = useState("");
  function print() {
    const w = window.open("", "_blank");
    if (!w) return say("Allow pop-ups to print labels.");
    const d = w.document;
    const style = d.createElement("style");
    style.textContent =
      "body{font:14pt sans-serif;margin:0} section{break-inside:avoid;border:1px dashed #777;padding:12pt;white-space:pre-wrap;overflow-wrap:anywhere}";
    d.head.append(style);
    for (const o of orders)
      for (const line of o.items)
        for (let i = 1; i <= line.quantity; i++) {
          const label = d.createElement("section");
          label.textContent = [
            "Simply Kate’s · " + o.orderNumber + " · " + o.customerName,
            line.name + " · " + i + " of " + line.quantity,
            [
              o.fulfillmentMethod === "delivery" ? "DELIVERY" : "PICKUP",
              pickupDay(o, events),
              o.pickupWindow,
              o.eventTitle,
            ]
              .filter(Boolean)
              .join(" · "),
            o.fulfillmentMethod === "delivery" && o.deliveryAddress
              ? formatAddressSingleLine(o.deliveryAddress)
              : "",
          ]
            .filter(Boolean)
            .join("\n");
          d.body.append(label);
        }
    w.print();
  }
  return (
    <section className={box}>
      <h3 className="font-display text-2xl">Fulfillment checklist</h3>
      <p>
        Uses prep filters. Include ready orders to record pickup. Each change
        updates the customer’s order.
      </p>
      {(adminHealth.orders.truncated || adminHealth.orders.error) && (
        <p>Partial order history. Refresh Orders before fulfillment.</p>
      )}
      <button className={btn} onClick={print} disabled={!orders.length}>
        Print portion labels
      </button>
      <p role="status">{msg}</p>
      {orders.map((o) => {
        const next =
          o.status === "confirmed"
            ? "preparing"
            : o.status === "preparing"
              ? "ready"
              : "completed";
        const action =
          next === "completed"
            ? "Confirm pickup"
            : next === "ready"
              ? "Mark ready"
              : "Start prep";
        return (
          <div
            key={o.id}
            className="border-t pt-2 flex flex-wrap justify-between gap-2"
          >
            <div>
              <b>
                {o.orderNumber} · {o.customerName} ·{" "}
                {o.fulfillmentMethod === "delivery" ? "Delivery" : "Pickup"}
              </b>
              <p>
                {pickupDay(o, events) || "No date"} {o.pickupWindow}{" "}
                {o.eventTitle} · {o.status}
              </p>
              {o.fulfillmentMethod === "delivery" && o.deliveryAddress && (
                <p className="text-xs font-medium text-[#C91852]">
                  Deliver to: {formatAddressSingleLine(o.deliveryAddress)}
                </p>
              )}
              {o.items.map((i) => i.quantity + " × " + i.name).join(", ")}
            </div>
            <button
              disabled={busy}
              className={btn}
              onClick={async () => {
                if (!confirm(action + " for " + o.orderNumber + "?")) return;
                set(true);
                try {
                  await updateOrderAdmin(o.id, {
                    status: next,
                    paymentStatus: o.paymentStatus,
                    expected: o.status + "|" + o.paymentStatus,
                  });
                  say(o.orderNumber + " · " + next);
                } catch {
                  say("Update failed. Refresh and review the current order.");
                } finally {
                  set(false);
                }
              }}
            >
              {action}
            </button>
          </div>
        );
      })}
    </section>
  );
}
export function Alerts() {
  const { menuItems } = useAppData(),
    { ready, data } = useCycle();
  const [threshold, change] = useState(3);
  const low = menuItems.filter(
    (m) =>
      m.status === "published" &&
      !m.isDevelopmentSample &&
      (m.availability === "sold_out" || data.stock[m.id] <= threshold),
  );
  if (!ready) return null;
  return (
    <div className={box}>
      <label>
        Stock alerts · at or below{" "}
        <input
          className={field + " w-20"}
          type="number"
          min="0"
          value={threshold}
          onChange={(e) => change(Math.max(0, Math.floor(+e.target.value)))}
        />
      </label>
      <p role="status">
        {low
          .map(
            (m) =>
              m.name +
              " · " +
              (m.availability === "sold_out" ? 0 : data.stock[m.id]) +
              " left",
          )
          .join(" / ") || "No shortages among tracked published items."}
      </p>
    </div>
  );
}
export function Receipts({ rows }: { rows: Record<string, any>[] }) {
  const { orders, adminHealth } = useAppData();
  const issues = audit(orders, rows);
  const [method, choose] = useState("paid_square"),
    [ref, enter] = useState(""),
    [amount, price] = useState("");
  return (
    <div className={box}>
      <b>Match provider payment</b>
      <p>
        Compare a transaction from the provider with loaded receipts. No payment
        status changes. Never enter card details.
      </p>
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Payment provider"
          className={field}
          value={method}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="paid_square">Square</option>
          <option value="paid_venmo">Venmo</option>
        </select>
        <input
          className={field}
          placeholder="Transaction ID"
          aria-label="Transaction ID"
          value={ref}
          onChange={(e) => enter(e.target.value)}
        />
        <input
          className={field}
          inputMode="decimal"
          placeholder="Amount USD"
          aria-label="Amount USD"
          value={amount}
          onChange={(e) => price(e.target.value)}
        />
      </div>
      <p role="status">{providerCheck(rows, method, ref, amount)}</p>
      <details>
        <summary>
          Review flags ({issues.length}) · loaded orders and receipts only
        </summary>
        {(adminHealth.orders.truncated || adminHealth.orders.error) && (
          <p>Order history incomplete.</p>
        )}
        {issues.map((x, i) => (
          <p key={i}>{x}</p>
        ))}
      </details>
    </div>
  );
}
