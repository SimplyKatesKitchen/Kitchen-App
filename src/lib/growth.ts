import type { CustomerOrder as Order, UserProfile } from "../types";
import { today } from "./fulfillment";
export async function inviteCode(uid: string) {
  const bytes = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode("simply-kates-invite-v1:" + uid),
    ),
  );
  return (
    "SK" +
    Array.from(bytes.slice(0, 6), (n) => n.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}
export const validCode = (code: string) => /^SK[A-F0-9]{12}$/.test(code);
export function withClaims(notes: string, code: string, birthday: boolean) {
  if (code && !validCode(code))
    throw Error("Check your referral code or clear it.");
  const result = [
    notes.trim(),
    code ? "[Invite " + code + "]" : "",
    birthday ? "[Birthday review]" : "",
  ]
    .filter(Boolean)
    .join("\n");
  if (result.length > 1000)
    throw Error(
      "Shorten your notes to include reward requests. Keep allergy information.",
    );
  return result;
}
export function eligible(o: Order) {
  return (
    !!o.userId &&
    !!o.createdAt &&
    o.status !== "cancelled" &&
    o.subtotalCents > 0 &&
    ["paid_square", "paid_venmo"].includes(o.paymentStatus)
  );
}
export type Claim = {
  key: string;
  order: Order;
  to: UserProfile;
  reason: string;
};
export function candidates(
  orders: Order[],
  users: Map<string, UserProfile>,
  codes: Map<string, UserProfile>,
  year: string,
) {
  const claims: Claim[] = [];
  const counted = new Set<string>(),
    birthdays = new Set<string>();
  for (const o of [...orders].sort(
    (a, b) =>
      (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0) ||
      a.id.localeCompare(b.id),
  )) {
    if (
      !o.userId ||
      !o.createdAt ||
      o.status === "cancelled" ||
      !o.paymentStatus.startsWith("paid_")
    )
      continue;
    const uid = o.userId,
      first = !counted.has(uid);
    counted.add(uid);
    if (!eligible(o)) continue;
    const buyer = users.get(uid);
    if (!buyer) continue;
    const code = o.notes?.match(
      /(?:^|\n)\[Invite (SK[A-F0-9]{12})\](?:\n|$)/,
    )?.[1];
    const sponsor = code && codes.get(code);
    if (
      first &&
      sponsor &&
      sponsor.uid !== uid &&
      sponsor.email.toLowerCase() !== buyer.email.toLowerCase()
    )
      claims.push({
        order: o,
        key: "invite_" + uid,
        to: sponsor,
        reason: "Referral",
      });
    if (
      o.notes?.split("\n").includes("[Birthday review]") &&
      today(o.createdAt.toDate()).startsWith(year + "-") &&
      !birthdays.has(uid)
    ) {
      birthdays.add(uid);
      claims.push({
        order: o,
        key: "birthday_" + year + "_" + uid,
        to: buyer,
        reason: "Birthday " + year,
      });
    }
  }
  return claims;
}
export function funnel(rows: Record<string, any>[], now = Date.now()) {
  const visits = new Map<
    string,
    { last: number; start: boolean; order: boolean; signup: boolean }
  >();
  for (const r of rows) {
    const v = visits.get(r.visit) || {
      last: 0,
      start: false,
      order: false,
      signup: false,
    };
    v.last = Math.max(v.last, r.at?.toMillis?.() || 0);
    if (r.kind === "checkout" && r.product === "opened") v.start = true;
    if (r.kind === "order") v.order = true;
    if (r.kind === "signup") v.signup = true;
    visits.set(r.visit, v);
  }
  const all = [...visits.values()];
  return {
    visits: all.length,
    signups: all.filter((v) => v.signup).length,
    starts: all.filter((v) => v.start).length,
    orders: all.filter((v) => v.order).length,
    abandoned: all.filter(
      (v) => v.start && !v.order && v.last > 0 && now - v.last >= 1800000,
    ).length,
  };
}
