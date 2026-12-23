import React, { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  onSnapshot,
  limit,
} from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import { useAppData } from "../context/AppDataContext";
import { db } from "../lib/firebase";
import { disabled } from "../lib/traffic";

export function MetricsControl() {
  const [off, set] = useState(disabled);
  return (
    <details className="text-center p-5 text-xs text-[#65515a]">
      <summary className="cursor-pointer">Visitor analytics & privacy</summary>
      <p className="max-w-lg mx-auto p-3">
        We measure page visits, activity counts, approximate city, device type
        and campaign performance. Analytics exclude contact details, chat text
        and payment IDs. Browser privacy signals take priority.
      </p>
      <button
        className="underline"
        onClick={() => {
          try {
            localStorage.setItem("sk-no-metrics", off ? "0" : "1");
            if (!off) localStorage.removeItem("sk-seen");
            set(disabled());
          } catch {
            set(true);
          }
        }}
      >
        {off
          ? "Analytics off · Allow on this device"
          : "Turn analytics off on this device"}
      </button>
    </details>
  );
}
export function OrderUpdates() {
  const { user } = useAuth(),
    { refreshCustomerData } = useAppData();
  const [msg, set] = useState("");
  useEffect(() => {
    set("");
    if (!user) return;
    let initial = true;
    return onSnapshot(
      query(
        collection(db, "orders"),
        where("userId", "==", user.uid),
        limit(50),
      ),
      (snap) => {
        for (const change of snap.docChanges()) {
          const o = change.doc.data();
          if (change.type === "removed") continue;
          const key = "sk-status-" + change.doc.id,
            state = o.status + " · " + o.paymentStatus.replace("_", " ");
          let previous = "";
          try {
            previous = localStorage.getItem(key) || "";
            localStorage.setItem(key, state);
          } catch {}
          if (
            previous !== state &&
            (previous || !initial || o.status === "ready")
          ) {
            set("Order " + o.orderNumber + " · " + state);
            if (!initial) void refreshCustomerData().catch(() => {});
          }
        }
        initial = false;
      },
      () => set("Live updates paused. Check your Account for order status."),
    );
  }, [user?.uid, refreshCustomerData]);
  return msg && user ? (
    <div
      role="status"
      className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] rounded-xl shadow-lg bg-[#482033] text-white p-4"
    >
      {msg}{" "}
      <button className="underline ml-2" onClick={() => set("")}>
        Dismiss
      </button>
    </div>
  ) : null;
}
