import {ASK_KATE_CONFIG} from '../../lib/askKateAdapter'
import React, { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  where,
  Timestamp,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAppData } from "../../context/AppDataContext";
import { useCycle, saveCycle, type Cycle } from "../../lib/operations";
import { formatCurrencyCents as money } from "../../lib/validation";
import { PipelineTracker } from "./AdminTelemetryKit";

type Row = Record<string, any>;
const panel =
  "admin-digital-card rounded-3xl p-5 sm:p-6 space-y-4 min-w-0";
const btn =
  "rounded-full bg-[#C91852] hover:bg-[#A51141] transition-colors px-4 py-2 text-white font-semibold text-sm disabled:opacity-50";
const field =
  "max-w-full min-w-0 rounded-xl border border-[#EBC8D3] bg-white p-2 text-sm text-[#1B1718]";
const stamp = (v: any) => v?.toDate?.().toLocaleString() || "—";
const local = (d: Date) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
function csv(name: string, rows: unknown[][]) {
  const text = rows
    .map((row) =>
      row
        .map((v) => {
          const s = String(v ?? "");
          return (
            '"' +
            (/^\s*[=+@-]/.test(s) ? "'" : "") +
            s.replaceAll('"', '""') +
            '"'
          );
        })
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.download = "simply-kates-" + name + ".csv";
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function useRows(path: string, n: number, days = 0) {
  const [state, set] = useState<{ rows: Row[]; note: string }>({
    rows: [],
    note: "Loading…",
  });
  const [key, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    set({ rows: [], note: "Loading…" });
    const conditions = days
      ? [where("at", ">=", new Date(Date.now() - days * 86400000))]
      : [];
    getDocs(
      query(
        collection(db, path),
        ...conditions,
        orderBy("at", "desc"),
        limit(n + 1),
      ),
    )
      .then((s) => {
        if (active)
          set({
            rows: s.docs.slice(0, n).map((d) => d.data()),
            note: s.metadata.fromCache
              ? "Cached results only"
              : s.size > n
                ? "Partial report · latest " + n + " records"
                : s.empty
                  ? "No records yet."
                  : "",
          });
      })
      .catch(
        () =>
          active &&
          set({
            rows: [],
            note: "Unavailable. Check permissions and connection.",
          }),
      );
    return () => {
      active = false;
    };
  }, [key, path, n, days]);
  return { ...state, reload: () => refresh((k) => k + 1) };
}
const TILE_VALUE_ACCENTS = [
  "text-[#F6B3C7]",
  "text-[#C5DF9B]",
  "text-[#FAD0DE]",
  "text-[#FAF5F3]",
] as const;

function Tiles({ values }: { values: Row }) {
  return (
    <div className="admin-command-banner rounded-2xl p-3 sm:p-4 border border-[#EBC8D3]/25">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {Object.entries(values).map(([k, v], idx) => (
          <div
            key={k}
            className="admin-digital-bezel rounded-2xl px-3.5 py-3 min-w-0"
          >
            <span className="block text-[11px] font-medium text-[#D6C5CB] truncate">
              {k}
            </span>
            <div
              className={`mt-1.5 admin-digital-digits text-xl sm:text-2xl font-bold leading-none break-words ${
                TILE_VALUE_ACCENTS[idx % TILE_VALUE_ACCENTS.length]
              }`}
            >
              {v}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
function Ranking({ title, labels }: { title: string; labels: string[] }) {
  const map = new Map<string, number>();
  for (const label of labels)
    map.set(label || "Unknown", (map.get(label || "Unknown") || 0) + 1);
  return (
    <section className={panel}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-display text-xl font-semibold text-[#1B1718]">
          {title}
        </h3>
        <span className="admin-digital-digits text-xs font-semibold text-[#C91852]">
          {labels.length}
        </span>
      </div>
      {!labels.length && (
        <p className="text-xs text-[#625A5C]">No activity yet</p>
      )}
      <div className="space-y-2.5">
        {[...map]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([k, v]) => (
            <div key={k}>
              <div className="flex justify-between gap-3 text-xs sm:text-sm">
                <span className="truncate text-[#1B1718] font-medium" title={k}>
                  {k}
                </span>
                <b className="admin-digital-digits text-[#C91852] shrink-0">
                  {v}
                </b>
              </div>
              <div className="h-2 rounded-full bg-[#F5E6EA] mt-1 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#C91852] to-[#E05281] h-full rounded-full transition-all duration-300"
                  style={{ width: (100 * v) / labels.length + "%" }}
                />
              </div>
            </div>
          ))}
      </div>
    </section>
  );
}
export function Visitors() {
  const [days, period] = useState(7),
    [source, filter] = useState(""),
    [campaign, setName] = useState("weekly_menu"),
    [channel, setChannel] = useState("tiktok");
  const { menuItems } = useAppData();
  const { rows, note, reload } = useRows("traffic", 2000, days);
  const usage=useRows("activity",500,days)
  const guides=usage.rows.filter(x=>x.action==="Admin Guide").map(x=>String(x.target))
  const [health,status]=useState("Not checked")
  async function check(){
    status("Checking…")
    if(!ASK_KATE_CONFIG.endpoint)return status("Endpoint unavailable")
    try{
      const res=await fetch(new URL("/api/health",ASK_KATE_CONFIG.endpoint),{cache:"no-store",signal:AbortSignal.timeout(8000)})
      const body=await res.json()
      status(res.ok&&body.configured&&body.adminAi?"Worker configured for both assistants":"Check Worker configuration")
    }catch{status("Health check unavailable")}
  }
  const r = rows.filter((x) => !source || x.source === source);
  const visits = [...new Map(r.map((x) => [x.visit, x])).values()];
  const events = (k: string) => r.filter((x) => x.kind === k);
  const count = (k: string) => events(k).length;
  const unique = (k: string) => new Set(events(k).map((x) => x.visit)).size;
  const pct = (a: number, b = visits.length) =>
    b ? ((100 * a) / b).toFixed(1) + "%" : "—";
  const ms = (k: string) => {
    const times = events(k)
      .map((e) => Number(e.product))
      .filter((n) => Number.isFinite(n) && n > 0 && n <= 120000);
    return times.length
      ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) + " ms"
      : "—";
  };
  const views = events("view");
  const sources = [...new Set(rows.map((x) => x.source))].sort();
  const link =
    location.origin +
    location.pathname +
    "?utm_source=" +
    channel +
    "&utm_medium=" +
    (channel === "qr" ? "print" : "social") +
    "&utm_campaign=" +
    campaign +
    "#/menu";
  return (
    <div className="space-y-5">
      <section className={panel}>
        <h2 className="text-3xl font-display">Visitor intelligence</h2>
        <div className="flex flex-wrap gap-2">
          <select
            className={field}
            aria-label="Reporting period"
            value={days}
            onChange={(e) => {
              period(+e.target.value);
              filter("");
            }}
          >
            {[1, 7, 30, 90].map((d) => (
              <option key={d} value={d}>
                {d === 1 ? "24 hours" : d + " days"}
              </option>
            ))}
          </select>
          <select
            className={field}
            aria-label="Referral source"
            value={source}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All sources</option>
            {[...new Set(["tiktok", "instagram", "google", ...sources])].map(
              (s) => (
                <option key={s}>{s}</option>
              ),
            )}
          </select>
          <button onClick={()=>{reload();usage.reload()}} className={btn}>
            Refresh
          </button>
          <button
            className={btn}
            disabled={!r.length}
            onClick={() => {
              const keys = [
                "kind",
                "page",
                "source",
                "medium",
                "campaign",
                "device",
                "platform",
                "browser",
                "mode",
                "country",
                "region",
                "city",
                "seconds",
                "product",
              ];
              csv("traffic", [
                ["Time", ...keys],
                ...r.map((x) => [stamp(x.at), ...keys.map((k) => x[k])]),
              ]);
            }}
          >
            Export events
          </button>
        </div>
        <p role="status">{note}</p>
        <Tiles
          values={{
            Sessions: visits.length,
            "Active in 5 min": visits.filter(
              (x) => x.at?.toMillis() > Date.now() - 300000,
            ).length,
            "Page opens": views.length,
            "Views / session": visits.length
              ? (views.length / visits.length).toFixed(1)
              : "—",
            "Returning sessions": visits.filter((x) => x.returning).length,
            "Avg. visible seconds": visits.length
              ? Math.round(r.reduce((s, x) => s + x.seconds, 0) / visits.length)
              : "—",
            Signups: count("signup"),
            "Sign-ins": count("login"),
            "Admin Guide questions":guides.length,
            "Likely admin gaps":guides.filter(x=>x.endsWith("_gap")).length,
            "Likely customer gaps":events("ask").filter(x=>String(x.product).endsWith("_gap")).length,
            "Ask Kate questions": count("ask"),
            "Menu item opens": count("product"),
            "Cart additions": count("cart"),
            "Checkout attempts": count("checkout"),
            "Order requests": count("order"),
            "Sessions with orders": pct(unique("order")),
            "Square clicks": count("square"),
            "Venmo clicks": count("venmo"),
            "Plan requests": count("plan"),
            "Catering leads": count("catering"),
            "Gift requests": count("gift"),
            RSVPs: count("rsvp"),
            "Install prompts": count("prompt"),
            "Prompt acceptance": pct(count("accept"), count("prompt")),
            "Install clicks": count("install_click"),
            "Manual guides": count("guide"),
            "Accepted prompts": count("accept"),
            "Dismissed prompts": count("dismiss"),
            "Installs reported": count("install"),
            "Menu searches": count("search") + count("empty_search"),
            "No results": count("empty_search"),
            "Search to item": count("search_open"),
            Directions: count("directions"),
            "Avg. page load": ms("performance"),
            "Avg. first paint": ms("paint"),
            "Share sessions": pct(unique("share")),
            "Signup sessions": pct(unique("signup")),
            Shares: count("share"),
            "Instagram clicks": count("instagram"),
            "TikTok sessions": visits.filter((x) => x.source === "tiktok")
              .length,
            "Search sessions": visits.filter((x) => x.medium === "organic")
              .length,
            "Installed app sessions": visits.filter(
              (x) => x.mode === "Installed",
            ).length,
          }}
        />
        <p className="text-xs text-[#625A5C]">
          Estimated from browser activity, including anonymous visits. Sessions
          restart on reload or after 30 minutes of inactivity. Visible time uses
          completed page intervals. Privacy controls and blocked requests can
          reduce counts. Payment clicks do not confirm sales. Search counts are
          referrals only.
        </p>
      </section>
      <PipelineTracker
        title="Storefront Conversion Funnel"
        subtitle="Live progression from visitor sessions through dish views, cart additions, checkout, and order requests."
        stages={[
          { label: "Sessions", count: visits.length, tone: "charcoal" },
          { label: "Item Opens", count: count("product"), tone: "rose" },
          { label: "Cart Adds", count: count("cart"), tone: "berry" },
          { label: "Checkouts", count: count("checkout"), tone: "berry" },
          { label: "Orders", count: count("order"), tone: "sage" },
        ]}
      />
      <section className={panel}>
        <h3 className="font-semibold">Campaign link for the menu</h3>
        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Campaign channel"
            className={field}
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
          >
            {[
              "tiktok",
              "instagram",
              "facebook",
              "youtube",
              "qr",
              "gym",
              "referral",
            ].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input
            className={field}
            aria-label="Campaign label"
            value={campaign}
            onChange={(e) =>
              setName(
                e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9_-]/g, "")
                  .slice(0, 40),
              )
            }
          />
        </div>
        <input
          readOnly
          aria-label="Select campaign URL to copy"
          onFocus={(e) => e.target.select()}
          className={field + " w-full"}
          value={link}
        />
        <p className="text-xs">
          Use a campaign name starting with a letter. Avoid personal details.
          Tap the link field to select it for copying.
        </p>
      </section>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="col-span-full space-y-2 text-sm">
          <p>Admin Guide includes all sources in this period. {usage.note} Gaps are estimated from fallback and error wording. Older events may lack labels.</p>
          <button className={btn} onClick={check}>Check AI connection</button> <span role="status">{health}</span>
        </div>
        <Ranking title="Customer topics" labels={events("ask").map(x=>x.product?.split("_")[0]||"Unclassified")}/>
        <Ranking title="Meal mentions" labels={events("ask").map(x=>x.product?.split("_")[1]).filter(x=>x&&x!=="general")}/>
        <Ranking title="Customer answer sources" labels={events("ask").map(x=>x.product?.split("_")[2]||"Unclassified")}/>
        <Ranking title="Admin topics" labels={guides.map(x=>x.split("_")[0])}/>
        <Ranking title="Admin answer sources" labels={guides.map(x=>x.split("_")[2]||"Unknown")}/>
        <Ranking title="Order requests by campaign" labels={events("order").map(x=>x.campaign||"Untagged")}/>
        <Ranking title="Most visited pages" labels={views.map((x) => x.page)} />
        <Ranking
          title="Session starts by day"
          labels={visits.map((x) =>
            x.at?.toDate ? local(x.at.toDate()).slice(0, 10) : "Pending",
          )}
        />
        {[
          "source",
          "medium",
          "campaign",
          "device",
          "browser",
          "platform",
          "country",
          "region",
          "city",
        ].map((k) => (
          <Ranking
            key={k}
            title={"Sessions by " + k}
            labels={visits.map((x) => x[k])}
          />
        ))}
        <Ranking
          title="Orders by traffic source"
          labels={events("order").map((x) => x.source)}
        />
        <Ranking
          title="Signups by campaign"
          labels={events("signup").map((x) => x.campaign)}
        />
        <Ranking
          title="Ask Kate by region"
          labels={events("ask").map((x) => x.region)}
        />
        <Ranking
          title="Most viewed items"
          labels={events("product").map(
            (x) => menuItems.find((m) => m.id === x.product)?.name || x.product,
          )}
        />
        <Ranking
          title="Top products added"
          labels={events("cart").map(
            (x) => menuItems.find((m) => m.id === x.product)?.name || x.product,
          )}
        />
      </div>
    </div>
  );
}
function Schedule({ initial }: { initial: Cycle }) {
  const { menuItems, siteConfig } = useAppData();
  const [base, reset] = useState(initial),
    [draft, edit] = useState(initial),
    [notice, say] = useState(""),
    [busy, lock] = useState(false);
  const slots = [
    ...new Set([
      ...(siteConfig.pickupWindows || "")
        .split(/[\n,]+/)
        .map((x) => x.trim())
        .filter(Boolean),
      ...Object.keys(draft.slots),
    ]),
  ];
  const quantity = (key: "stock" | "slots", id: string, name: string) => (
    <label key={id} className="flex items-center justify-between gap-3 text-sm">
      {name}
      <input
        type="number"
        min="0"
        max="99999"
        placeholder="—"
        className={field + " w-24"}
        value={draft[key][id] ?? ""}
        onChange={(e) => {
          const map = { ...draft[key] };
          if (e.target.value === "") delete map[id];
          else map[id] = Number(e.target.value);
          edit({ ...draft, [key]: map });
        }}
      />
    </label>
  );
  return (
    <form
      className={panel}
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          draft.opens &&
          draft.closes &&
          draft.opens.toMillis() >= draft.closes.toMillis()
        ) {
          say("The deadline must follow opening.");
          return;
        }
        lock(true);
        try {
          await saveCycle(base, draft);
          say("Saved. Reload current counts before making further changes.");
        } catch {
          say("Could not save. Reload the latest counts and try again.");
        } finally {
          lock(false);
        }
      }}
    >
      <h3 className="font-display text-2xl">Weekly availability</h3>
      <p>
        Set when published items appear in the storefront and when ordering
        stops. All times use {Intl.DateTimeFormat().resolvedOptions().timeZone}.
        Leave dates blank for no time restrictions.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        {(["opens", "closes"] as const).map((k) => (
          <label key={k}>
            {k === "opens" ? "Open menu" : "Order deadline"}
            <input
              type="datetime-local"
              className={field + " block w-full"}
              value={draft[k] ? local(draft[k]!.toDate()) : ""}
              onChange={(e) =>
                edit({
                  ...draft,
                  [k]: e.target.value
                    ? Timestamp.fromDate(new Date(e.target.value))
                    : null,
                })
              }
            />
          </label>
        ))}
      </div>
      <h4 className="font-semibold">Remaining portions</h4>
      <p className="text-sm">
        Blank means unlimited. Zero means sold out. Pending orders reserve stock
        immediately. Restore cancelled or abandoned reservations manually after
        checking payments. Set new counts each cycle.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        {menuItems
          .filter((m) => !m.isDevelopmentSample)
          .map((m) => quantity("stock", m.id, m.name))}
      </div>
      <h4 className="font-semibold">Pickup slots · remaining orders</h4>
      <p className="text-sm">
        Define time windows under Business. Once any limit is set, only numbered
        windows are offered. Capacity applies across this cycle, excluding event
        preorders.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        {slots.map((s) => quantity("slots", s, s))}
      </div>
      <label className="block">
        Public pickup instructions
        <textarea
          className={field + " block w-full"}
          maxLength={400}
          value={draft.instructions}
          onChange={(e) => edit({ ...draft, instructions: e.target.value })}
        />
      </label>
      {initial.last !== base.last || initial.revision !== base.revision ? (
        <p>Counts changed. Reload to review.</p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <button
          disabled={
            busy ||
            initial.last !== base.last ||
            initial.revision !== base.revision
          }
          className={btn}
        >
          Save availability
        </button>
        <button
          type="button"
          className="underline"
          onClick={() => {
            edit(initial);
            reset(initial);
            say("Current counts loaded.");
          }}
        >
          Reload current counts
        </button>
      </div>
      <p role="status">{notice}</p>
    </form>
  );
}
export function Operations() {
  const { data, ready } = useCycle();
  const { orders, customers, adminHealth, giftCards, inquiries } = useAppData();
  const activity = useRows("activity", 100),
    receipts = useRows("receipts", 300);
  const [days, set] = useState(7);
  const start = Date.now() - days * 86400000;
  const recent = (r: any) => r.createdAt?.toMillis() >= start;
  const paid = (r: any) => r.paymentStatus?.startsWith("paid_");
  const paidOrders = orders.filter(
    (o) => recent(o) && paid(o) && o.status !== "cancelled",
  );
  const outstanding = orders.filter(
    (o) =>
      o.paymentStatus === "unpaid" &&
      o.status !== "cancelled" &&
      o.subtotalCents > 0,
  );
  const totals = [
    ["Orders", paidOrders.reduce((a, o) => a + o.subtotalCents, 0)],
    [
      "Gift card sales",
      giftCards
        .filter((g) => recent(g) && paid(g) && g.status !== "cancelled")
        .reduce((a, g) => a + g.amountCents, 0),
    ],
    [
      "Catering",
      inquiries
        .filter(recent)
        .reduce(
          (a, i) =>
            a +
            (paid(i)
              ? i.quotedAmountCents || 0
              : i.paymentStatus === "deposit_paid"
                ? i.depositAmountCents || 0
                : 0),
          0,
        ),
    ],
  ] as const;
  const issues = Object.entries(adminHealth)
    .filter(([, v]) => v.error || v.truncated)
    .map(([k]) => k);
  return (
    <div className="space-y-5">
      <section className={panel}>
        <h2 className="text-3xl font-display">Kitchen operations</h2>
        <select
          aria-label="Revenue reporting window"
          className={field}
          value={days}
          onChange={(e) => set(+e.target.value)}
        >
          {[1, 7, 30].map((d) => (
            <option key={d} value={d}>
              {d === 1 ? "24 hours" : d + " days"}
            </option>
          ))}
        </select>
        <p>
          Verified sales by request date, before fees. Gift cards are shown
          separately. Outstanding orders cover all loaded dates.
        </p>
        {issues.length > 0 && (
          <p role="alert">
            Partial or unavailable data · {issues.join(", ")}. Load remaining
            records in the respective tabs.
          </p>
        )}
        <Tiles
          values={{
            ...Object.fromEntries(totals.map(([k, n]) => [k, money(n)])),
            Outstanding: money(
              outstanding.reduce((a, o) => a + o.subtotalCents, 0),
            ),
          }}
        />
        <div className="flex gap-2 flex-wrap">
          <button
            className={btn}
            onClick={() =>
              csv("sales", [
                ["Window days", "Category", "USD"],
                ...totals.map(([k, n]) => [days, k, (n / 100).toFixed(2)]),
              ])
            }
          >
            Sales CSV
          </button>
          <button
            className={btn}
            onClick={() =>
              csv("customers", [
                ["Customer", "Email", "Phone", "Preferred contact"],
                ...customers.map((c) => [
                  c.displayName,
                  c.email,
                  c.phone,
                  c.preferredContact,
                ]),
              ])
            }
          >
            Customers CSV
          </button>
          <button
            className={btn}
            onClick={() =>
              csv("orders", [
                [
                  "Order",
                  "Created",
                  "Status",
                  "Amount USD",
                  "Payment",
                  "Pickup",
                ],
                ...orders.map((o) => [
                  o.orderNumber,
                  stamp(o.createdAt),
                  o.status,
                  (o.subtotalCents / 100).toFixed(2),
                  o.paymentStatus,
                  o.pickupWindow,
                ]),
              ])
            }
          >
            Orders CSV
          </button>
        </div>
        <details>
          <summary className="cursor-pointer font-semibold">
            Awaiting payment · {outstanding.length}
          </summary>
          {outstanding.map((o) => (
            <p className="py-2 border-b" key={o.id}>
              {o.orderNumber} · {o.customerName} · {money(o.subtotalCents)} ·{" "}
              {stamp(o.createdAt)}
            </p>
          ))}
        </details>
      </section>
      {ready ? <Schedule initial={data} /> : <p>Connecting to inventory…</p>}
      <section className={panel}>
        <h3 className="font-display text-2xl">Order receipts</h3>
        <p>
          Verify the transaction in Square or Venmo before marking an order paid
          under Orders. Each new receipt can be used once. Check refunds against
          the provider.
        </p>
        <button className={btn} onClick={receipts.reload}>
          Refresh receipts
        </button>
        <p>{receipts.note}</p>
        <div className="max-h-72 overflow-auto">
          {receipts.rows.map((x) => (
            <p
              key={x.method + x.reference}
              className="text-sm border-b py-2 break-words"
            >
              {stamp(x.at)} ·{" "}
              {orders.find((o) => o.id === x.order)?.orderNumber || x.order} ·{" "}
              {x.method} · {x.reference} · {money(x.amount)}
            </p>
          ))}
        </div>
      </section>
      <section className={panel}>
        <h3 className="font-display text-2xl">Admin activity</h3>
        <button className={btn} onClick={activity.reload}>
          Refresh activity
        </button>
        <p>{activity.note}</p>
        <div className="max-h-80 overflow-auto">
          {activity.rows.map((x, i) => (
            <div className="text-sm py-2 border-b break-words" key={i}>
              <b>
                {x.action} · {x.target}
              </b>
              <p>
                {stamp(x.at)} · {x.actor || x.by}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
