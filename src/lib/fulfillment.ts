import type { CustomerOrder as Order, PopupEvent } from "../types";
export function pickupDay(o: Order, events: PopupEvent[]) {
  return (
    (o.eventId && events.find((x) => x.id === o.eventId)?.date) ||
    o.preferredDate ||
    ""
  );
}
export function today(date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/New_York",
  }).format(date);
}
export function reminder(o: Order, date: string, day = today()) {
  if (
    !["confirmed", "preparing", "ready"].includes(o.status) ||
    o.paymentStatus === "refunded"
  )
    return "";
  if (o.status === "ready") return "Ready for pickup";
  return date === day ? "Pickup today · wait for ready confirmation" : "";
}
export function calendar(o: Order, date: string) {
  const safe = (s: string) => s.replace(/[^A-Za-z0-9_-]/g, "");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !["confirmed", "preparing", "ready"].includes(o.status) ||
    o.paymentStatus === "refunded"
  )
    return "";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Simply Kates//Pickup//EN",
    "BEGIN:VEVENT",
    "UID:" + safe(o.id) + "@simplykateskitchen.shop",
    "DTSTAMP:" +
      new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) +
      "Z",
    "DTSTART;VALUE=DATE:" + date.replaceAll("-", ""),
    "SUMMARY:Simply Kate’s pickup " + safe(o.orderNumber),
    "DESCRIPTION:Check Account for pickup details and ready status.",
    "BEGIN:VALARM",
    "TRIGGER:PT8H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Check your pickup details",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
export function audit(orders: Order[], receipts: Record<string, any>[]) {
  const issues: string[] = [];
  const byId = new Map(orders.map((o) => [o.id, o]));
  const seen = new Set<string>();
  for (const r of receipts) {
    const o = byId.get(r.order);
    if (!o) {
      issues.push(r.reference + " · order outside loaded history");
      continue;
    }
    if (seen.has(r.order)) issues.push(o.orderNumber + " · multiple receipts");
    seen.add(r.order);
    if (
      r.method !== o.paymentStatus ||
      r.amount !== o.subtotalCents ||
      o.status === "cancelled"
    )
      issues.push(
        o.orderNumber +
          " · check method, amount or refund against " +
          r.reference,
      );
  }
  for (const o of orders)
    if (
      ["paid_square", "paid_venmo"].includes(o.paymentStatus) &&
      !seen.has(o.id)
    )
      issues.push(o.orderNumber + " · no receipt in loaded history");
  return issues;
}
export function providerCheck(
  rows: Record<string, any>[],
  method: string,
  ref: string,
  amount: string,
) {
  if (!ref.trim() || !/^\d+(\.\d{1,2})?$/.test(amount))
    return "Enter a transaction ID and dollar amount.";
  const match = rows.filter(
    (x) => x.method === method && x.reference === ref.trim().toUpperCase(),
  );
  if (match.length !== 1) return "No unique match in loaded receipts.";
  return match[0].amount === Math.round(Number(amount) * 100)
    ? "Reference and amount match the recorded receipt."
    : "Amount mismatch. Review in Orders.";
}
