import { useEffect, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp,
  writeBatch,
  type DocumentReference,
} from "firebase/firestore";
import { auth, db } from "./firebase";

export interface Cycle {
  opens: Timestamp | null;
  closes: Timestamp | null;
  stock: Record<string, number>;
  slots: Record<string, number>;
  last: string;
  instructions: string;
  revision: string;
}
export const emptyCycle: Cycle = {
  opens: null,
  closes: null,
  stock: {},
  slots: {},
  last: "",
  instructions: "",
  revision: "",
};
export const live = doc(db, "operations", "live");
export function useCycle() {
  const [data, set] = useState(emptyCycle),
    [now, tick] = useState(Date.now),
    [ready, loaded] = useState(false);
  useEffect(() => {
    const off = onSnapshot(
      live,
      (s) => {
        set(s.exists() ? (s.data() as Cycle) : emptyCycle);
        loaded(true);
      },
      () => loaded(false),
    );
    const timer = setInterval(() => tick(Date.now()), 15000);
    return () => {
      off();
      clearInterval(timer);
    };
  }, []);
  const upcoming = !!data.opens && data.opens.toMillis() > now;
  const closed = !!data.closes && data.closes.toMillis() <= now;
  return { data, ready, upcoming, closed };
}
export const logRef = () => doc(collection(db, "activity"));
export const entry = (action: string, target: string) => ({
  action,
  target,
  at: serverTimestamp(),
  by: auth.currentUser!.uid,
  actor: auth.currentUser!.email,
});
export async function record(
  action: string,
  ref: DocumentReference,
  value?: any,
) {
  const w = writeBatch(db);
  if (action === "remove") w.delete(ref);
  else if (action === "edit") w.update(ref, value);
  else w.set(ref, value);
  w.set(logRef(), entry(action, ref.path));
  await w.commit();
}
export async function saveCycle(old: Cycle, next: Cycle) {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(live),
      current = snap.data() as Cycle | undefined;
    if (
      (current?.revision ?? "") !== old.revision ||
      (current?.last ?? "") !== old.last
    )
      throw Error(
        "Inventory changed. Reload the current counts before saving.",
      );
    tx.set(live, { ...next, revision: crypto.randomUUID() });
    tx.set(
      logRef(),
      entry("Set schedule and remaining quantities", "operations/live"),
    );
  });
}
export function reserve(id: string, payload: any) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(live);
    if (snap.exists()) {
      const c = snap.data() as Cycle,
        stock = { ...c.stock },
        slots = { ...c.slots };
      for (const item of payload.items) {
        const key = item.menuItemId;
        if (Object.hasOwn(stock, key) && (stock[key] -= item.quantity) < 0)
          throw Error("Stock changed");
      }
      if (payload.orderType !== "popup_preorder" && Object.keys(slots).length) {
        if (
          !Object.hasOwn(slots, payload.pickupWindow) ||
          --slots[payload.pickupWindow] < 0
        )
          throw Error("Pickup full");
      }
      tx.update(live, { stock, slots, last: id });
    }
    tx.set(doc(db, "orders", id), payload);
  });
}
export function reconcile(id: string, payload: any, reference?: string, expected?: string) {
  const ref = doc(db, "orders", id);
  return runTransaction(db, async (tx) => {
    const current = (await tx.get(ref)).data()!;
    if (expected && expected !== current.status+"|"+current.paymentStatus) throw Error("Order changed. Refresh before editing.")
    if (
      payload.paymentStatus !== current.paymentStatus &&
      ["paid_square", "paid_venmo"].includes(payload.paymentStatus)
    ) {
      if (!reference || !/^[A-Z0-9_-]{4,80}$/.test(reference))
        throw Error("Reference required");
      const receipt = doc(
        db,
        "receipts",
        payload.paymentStatus + "_" + reference,
      );
      if ((await tx.get(receipt)).exists())
        throw Error("Reference already used");
      tx.set(doc(db, "paymentLinks", id), { receipt: receipt.id });
      tx.set(receipt, {
        order: id,
        method: payload.paymentStatus,
        reference,
        amount: current.subtotalCents,
        by: auth.currentUser!.uid,
        at: serverTimestamp(),
      });
    }
    tx.update(ref, payload);
    tx.set(
      logRef(),
      entry(
        current.status +
          " → " +
          payload.status +
          " · " +
          current.paymentStatus +
          " → " +
          payload.paymentStatus,
        current.orderNumber,
      ),
    );
  });
}
