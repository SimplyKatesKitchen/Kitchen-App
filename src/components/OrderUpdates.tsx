import {syncPrivacy} from '../lib/pushMetrics'
import {notify} from "../lib/deviceAlerts";
import type { CustomerOrder } from "../types";
import { calendar, reminder, pickupDay, today } from "../lib/fulfillment";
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
        We measure page visits, activity counts, approximate city, referring website hostname, device type
        and campaign performance. For marketing alerts we link display, dismissal, open and landing events to subscribers and paid orders within 24 hours. Analytics exclude contact details, chat text
        and payment IDs. Browser privacy signals take priority.
      </p>
      <button
        className="underline"
        onClick={() => {
          try {
            localStorage.setItem("sk-no-metrics", off ? "0" : "1");
            if (!off) localStorage.removeItem("sk-seen");
            set(disabled()); void syncPrivacy();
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
export function PickupCalendar({ order }: { order: CustomerOrder }) {
  const { events } = useAppData();
  const date = pickupDay(order, events);
  const file = calendar(order, date);
  if (!file) return null;
  return (
    <button
      className="underline text-sm"
      onClick={() => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([file], { type: "text/calendar;charset=utf-8" }),
        );
        a.download = "kate-pickup.ics";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      }}
    >
      Add {date} pickup to calendar · all day
    </button>
  );
}
export function OrderUpdates() {
  const { user } = useAuth();
  return user ? <Updates key={user.uid} uid={user.uid} /> : null;
}
function Updates({ uid }: { uid: string }) {
  const { refreshCustomerData, events } = useAppData();
  const [live, set] = useState<CustomerOrder[]>([]),
    [messages, show] = useState<Record<string, string>>({}),
    [day, tick] = useState(today);
  const seen = React.useRef(new Map<string, string>());
  useEffect(() => {
    const t = setInterval(() => tick(today()), 30000);
    const check = () => tick(today());
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  useEffect(() => {
    let initial = true;
    return onSnapshot(
      query(collection(db, "orders"), where("userId", "==", uid), limit(50)),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
        const rows = snap.docs.map(
          (d) => ({ ...d.data(), id: d.id }) as CustomerOrder,
        );
        set(rows);
        if (!initial && snap.docChanges().length)
          void refreshCustomerData().catch(() => {});
        initial = false;
      },
      () =>
        show({ error: "Live updates paused. Check Account for order status." }),
    );
  }, [uid, refreshCustomerData]);
  useEffect(() => {
    for (const o of live) {
      const date = pickupDay(o, events),
        note = reminder(o, date, day);
      const key = "sk-notice-" + uid + "-" + o.id;
      const state = [
        o.status,
        o.paymentStatus,
        date,
        o.pickupWindow,
        note,
      ].join("|");
      let previous = seen.current.get(key);
      try {
        previous ??= localStorage.getItem(key) || undefined;
        if (previous !== state) localStorage.setItem(key, state);
      } catch {}
      seen.current.set(key, state);
      if (previous === state) continue;
      if (!previous && !note && !["confirmed", "preparing"].includes(o.status))
        continue;
      const label =
        note ||
        (o.status === "confirmed"
          ? "Order confirmed"
          : o.status === "pending"
            ? "Request received"
            : o.status);
      const msg = [
        o.orderNumber,
        label,
        o.paymentStatus.replaceAll("_", " "),
        ...(["ready", "confirmed", "preparing"].includes(o.status)
          ? [date, o.pickupWindow, o.eventTitle]
          : []),
      ]
        .filter(Boolean)
        .join(" · ");
      if (previous || note) void notify(uid, `${o.id}:${state}`);
      show((prev) => ({ ...prev, [o.id]: msg }));
    }
  }, [live, day, events]);
  if (!Object.keys(messages).length) return null;
  return (
    <div
      role="status"
      className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] rounded-xl shadow-lg bg-[#482033] text-white p-4 max-h-[35vh] overflow-auto w-11/12 max-w-md text-sm"
    >
      {Object.entries(messages).map(([id, msg]) => (
        <p key={id} className="mb-2">
          {msg}
        </p>
      ))}
      <button className="underline" onClick={() => show({})}>
        Dismiss
      </button>
    </div>
  );
}
