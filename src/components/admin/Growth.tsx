import React, { useState } from "react";
import {
  collection,
  doc,
  getDocsFromServer,
  query,
  where,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import { entry } from "../../lib/operations";
import { today } from "../../lib/fulfillment";
import { inviteCode, candidates, eligible, type Claim } from "../../lib/growth";
import { adjust } from "../../lib/loyalty";
import { getRewardsTier } from "../../lib/validation";
import type { CustomerOrder, UserProfile } from "../../types";
import { useAppData } from "../../context/AppDataContext";
const btn =
  "min-h-[42px] bg-[#C91852] hover:bg-[#A51141] transition-colors text-white text-xs font-semibold px-4 py-2 rounded-full disabled:opacity-40";
async function load() {
  const [profiles, history, balances, log] = await Promise.all([
    getDocsFromServer(collection(db, "users")),
    getDocsFromServer(collection(db, "orders")),
    getDocsFromServer(collection(db, "rewardsAccounts")),
    getDocsFromServer(
      query(collection(db, "activity"), where("action", "==", "Growth reward")),
    ),
  ]);
  const users = new Map(
    profiles.docs.map((d) => [d.id, { ...d.data(), uid: d.id } as UserProfile]),
  );
  const codes = new Map<string, UserProfile>();
  for (const [id, u] of users) {
    const code = await inviteCode(id);
    if (codes.has(code)) throw Error("Duplicate code");
    codes.set(code, u);
  }
  const orders = history.docs.map(
    (d) => ({ ...d.data(), id: d.id }) as CustomerOrder,
  );
  const seen = new Set(log.docs.map((d) => d.id));
  const claims = candidates(orders, users, codes, today().slice(0, 4)).filter(
    (c) => !seen.has(c.key),
  );
  const buyers = new Map<string, number>();
  for (const o of orders)
    if (
      o.userId &&
      o.status !== "cancelled" &&
      o.paymentStatus.startsWith("paid_")
    )
      buyers.set(o.userId, (buyers.get(o.userId) || 0) + 1);
  const repeat = [...buyers.values()].filter((n) => n > 1).length;
  const tiers = new Map<string, number>();
  for (const b of balances.docs) {
    const t = getRewardsTier(b.data().lifetimePoints || 0);
    tiers.set(t, (tiers.get(t) || 0) + 1);
  }
  const awards = log.docs.map((d) => d.data());
  return { claims, repeat, buyers: buyers.size, tiers, awards };
}
async function award(c: Claim, points: number) {
  const marker = doc(db, "activity", c.key),
    ref = doc(db, "rewardsAccounts", c.to.uid);
  await runTransaction(db, async (tx) => {
    const [prior, order, balance, link] = await Promise.all([
      tx.get(marker),
      tx.get(doc(db, "orders", c.order.id)),
      tx.get(ref),
      tx.get(doc(db, "paymentLinks", c.order.id)),
    ]);
    const o = order.data() as CustomerOrder;
    if (
      prior.exists() ||
      !o ||
      !eligible(o) ||
      o.userId !== c.order.userId ||
      o.notes !== c.order.notes ||
      !link.exists()
    )
      throw Error("Review receipt");
    const receipt = await tx.get(doc(db, "receipts", link.data().receipt));
    const r = receipt.data();
    if (
      !r ||
      r.order !== c.order.id ||
      r.amount !== o.subtotalCents ||
      r.method !== o.paymentStatus
    )
      throw Error("Review receipt");
    const old = balance.data();
    const { nextBalance, nextLifetime } = adjust(
      old?.pointsBalance || 0,
      old?.lifetimePoints || 0,
      points,
    );
    tx.set(marker, {
      ...entry("Growth reward", c.order.orderNumber),
      reason: c.reason,
      points,
      recipient: c.to.uid,
    });
    tx.set(ref, {
      userId: c.to.uid,
      email: c.to.email,
      customerName: c.to.displayName || "Member",
      pointsBalance: nextBalance,
      lifetimePoints: nextLifetime,
      lastNote: c.reason + " reward",
      updatedBy: auth.currentUser!.uid,
      updatedAt: serverTimestamp(),
    });
  });
}
export function Growth() {
  const { refreshAdminData } = useAppData();
  const [data, set] = useState<Awaited<ReturnType<typeof load>>>(),
    [busy, lock] = useState(false),
    [msg, say] = useState("");
  async function read() {
    lock(true);
    say("");
    try {
      set(await load());
    } catch {
      set(undefined);
      say("Unable to verify history. Retry online.");
    } finally {
      lock(false);
    }
  }
  async function approve(c: Claim) {
    const raw = prompt(
      c.reason + " · Points for " + (c.to.displayName || c.to.email) + "?",
    );
    if (raw === null) return;
    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n < 1)
      return say("Enter positive whole points.");
    if (
      !confirm(
        "Award " +
          n +
          " points to " +
          c.to.email +
          "? This updates loyalty balances.",
      )
    )
      return;
    lock(true);
    try {
      const fresh = await load();
      const valid = fresh.claims.find(
        (x) =>
          x.key === c.key && x.to.uid === c.to.uid && x.order.id === c.order.id,
      );
      if (!valid) throw Error("Changed");
      await award(valid, n);
      say("Awarded " + n + " points.");
      set(undefined);
      void refreshAdminData().catch(() => {});
      try {
        set(await load());
      } catch {
        say("Points awarded. Reload history.");
      }
    } catch {
      say(
        "No award confirmed. Check for a prior award, a changed order or a missing matching receipt. Refresh before retrying.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#EBC8D3] space-y-3 text-sm text-[#1B1718]">
      <h3 className="font-display text-2xl font-semibold">
        Referrals, birthdays & retention
      </h3>
      <button className={btn} disabled={busy} onClick={read}>
        {busy ? "Checking…" : "Load reward reviews & retention"}
      </button>
      <p role="status">{msg}</p>
      {data && (
        <>
          <p>
            Repeat signed-in buyers · {data.repeat} of {data.buyers} with paid
            orders{" "}
            {data.buyers > 0 &&
              "(" + Math.round((100 * data.repeat) / data.buyers) + "%)"}
          </p>
          <p>
            Rewards accounts ·{" "}
            {[...data.tiers].map(([k, n]) => k + " " + n).join(" · ") ||
              "None yet"}
          </p>
          <p>
            Approved referrals ·{" "}
            {data.awards.filter((a) => a.reason === "Referral").length} ·
            Birthday awards ·{" "}
            {data.awards.filter((a) => a.reason.startsWith("Birthday")).length}
          </p>
          <p>
            Review first paid referrals and current-year birthday requests.
            Verify birthday month or referral eligibility with the customer.
            Each award requires a matching Square or Venmo receipt. Review
            refunds separately.
          </p>
          {!data.claims.length && <p>No requests awaiting review.</p>}
          {data.claims.map((c) => (
            <div className="border-t py-3" key={c.key}>
              <b>
                {c.reason} · {c.order.orderNumber} ·{" "}
                {today(c.order.createdAt!.toDate())}
              </b>
              <p>
                Buyer {c.order.customerName} · Reward recipient{" "}
                {c.to.displayName} ({c.to.email})
              </p>
              <button
                className={btn}
                disabled={busy}
                onClick={() => approve(c)}
              >
                Review & award points
              </button>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
