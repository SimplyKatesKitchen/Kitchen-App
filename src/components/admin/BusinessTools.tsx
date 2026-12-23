import KitchenPlan from "./KitchenPlan";
import Recovery from './Recovery'
import {Performance} from './Performance'
import {Campaigns} from './Campaigns'
import {Receipts} from './Dispatch'
import {ASK_KATE_CONFIG} from '../../lib/askKateAdapter'
import React, { useState, useEffect } from "react";
import { Check, Copy, Download, RefreshCw, ShieldCheck } from "lucide-react";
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
import {
  CockpitArcDial,
  CockpitBreakdownBay,
  CockpitHistogram,
  CockpitLedBar,
  CockpitReadoutCell,
  CockpitSection,
} from "./VisitorCockpitGauges";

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
type CockpitBayKey =
  | "all"
  | "audience"
  | "commerce"
  | "search"
  | "ai"
  | "app"
  | "radar"
  | "performance"
  | "campaigns";

const COCKPIT_BAYS: Array<{ key: CockpitBayKey; label: string }> = [
  { key: "all", label: "All Sections" },
  { key: "performance", label: "Performance" },
  { key: "audience", label: "Audience" },
  { key: "commerce", label: "Funnel & Orders" },
  { key: "search", label: "Search" },
  { key: "ai", label: "AI Assistants" },
  { key: "app", label: "App & Speed" },
  { key: "radar", label: "Geo & Devices" },
  { key: "campaigns", label: "Campaign Links" },
];

export function Visitors() {
  const [days, period] = useState(7),
    [source, filter] = useState(""),
    [campaign, setName] = useState("weekly_menu"),
    [channel, setChannel] = useState("tiktok"),
    [activeBay, setActiveBay] = useState<CockpitBayKey>("all"),
    [copiedLink, setCopiedLink] = useState(false);
  const { menuItems,promoCodes } = useAppData();
  const [offer,chooseOffer]=useState('')
  const { rows, note, reload } = useRows("traffic", 2000, days);
  const usage = useRows("activity", 500, days);
  const guides = usage.rows
    .filter((x) => x.action === "Admin Guide")
    .map((x) => String(x.target));
  const [health, status] = useState("Not checked");

  async function check() {
    status("Checking…");
    if (!ASK_KATE_CONFIG.endpoint) return status("Endpoint unavailable");
    try {
      const res = await fetch(
        new URL("/api/health", ASK_KATE_CONFIG.endpoint),
        { cache: "no-store", signal: AbortSignal.timeout(8000) },
      );
      const body = await res.json();
      status(
        res.ok && body.configured && body.adminAi
          ? "Worker configured for both assistants"
          : "Check Worker configuration",
      );
    } catch {
      status("Health check unavailable");
    }
  }

  const r = rows.filter((x) => !source || x.source === source);
  const visits = [...new Map(r.map((x) => [x.visit, x])).values()];
  const events = (k: string) => r.filter((x) => x.kind === k);
  const count = (k: string) => events(k).length;
  const unique = (k: string) => new Set(events(k).map((x) => x.visit)).size;
  const ratio = (a: number, b = visits.length) =>
    b > 0 ? Math.max(0, Math.min(1, a / b)) : 0;
  const pct = (a: number, b = visits.length) =>
    b ? ((100 * a) / b).toFixed(1) + "%" : "—";
  const avgMsNum = (k: string): number | null => {
    const times = events(k)
      .map((e) => Number(e.product))
      .filter((n) => Number.isFinite(n) && n > 0 && n <= 120000);
    return times.length
      ? Math.round(times.reduce((a, b) => a + b, 0) / times.length)
      : null;
  };
  const fmtMs = (val: number | null) => (val !== null ? `${val} ms` : "—");
  // Speed dial: lower latency yields a fuller health arc (0 ms = 100%, 5000 ms = 0%)
  const speedRatio = (val: number | null, ceilingMs: number) =>
    val === null ? 0 : Math.max(0.05, Math.min(1, 1 - val / ceilingMs));

  const views = events("view");
  const sources = [...new Set(rows.map((x) => x.source))].sort();

  const activeIn5Min = visits.filter(
    (x) => x.at?.toMillis() > Date.now() - 300000,
  ).length;
  const returningCount = visits.filter((x) => x.returning).length;
  const avgVisibleSec = visits.length
    ? Math.round(r.reduce((s, x) => s + x.seconds, 0) / visits.length)
    : null;
  const viewsPerSession = visits.length
    ? Number((views.length / visits.length).toFixed(1))
    : null;

  const tiktokSessions = visits.filter((x) => x.source === "tiktok").length;
  const organicSearchSessions = visits.filter(
    (x) => x.medium === "organic",
  ).length;
  const installedSessions = visits.filter((x) => x.mode === "Installed").length;

  const productOpens = count("product");
  const cartAdds = count("cart");
  const checkoutAttempts = events("checkout").filter(x=>x.product!=="opened").length;
  const orderRequests = count("order");
  const uniqueOrderSessions = unique("order");

  const searchHits = count("search");
  const emptySearches = count("empty_search");
  const totalSearches = searchHits + emptySearches;
  const searchOpens = count("search_open");

  const askEvents = events("ask");
  const askCount = askEvents.length;
  const customerGaps = askEvents.filter((x) =>
    String(x.product).endsWith("_gap"),
  ).length;
  const adminGaps = guides.filter((x) => x.endsWith("_gap")).length;

  const promptCount = count("prompt");
  const acceptCount = count("accept");
  const dismissCount = count("dismiss");
  const installClickCount = count("install_click");
  const manualGuideCount = count("guide");
  const installReportedCount = count("install");

  const loadMs = avgMsNum("performance");
  const paintMs = avgMsNum("paint");

  // Daily session histogram sorted chronologically (up to latest 14 days in window)
  const dayCountsMap = new Map<string, number>();
  for (const v of visits) {
    const dayKey = v.at?.toDate
      ? local(v.at.toDate()).slice(0, 10)
      : "Pending";
    dayCountsMap.set(dayKey, (dayCountsMap.get(dayKey) || 0) + 1);
  }
  const dailyVelocityEntries = [...dayCountsMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-14)
    .map(([label, c]) => ({ label, count: c }));

  const link =
    location.origin +
    location.pathname +
    "?utm_source=" +
    channel +
    "&utm_medium=" +
    (channel === "qr" ? "print" : "social") +
    "&utm_campaign=" +
    campaign +
    (offer?"&offer="+encodeURIComponent(offer):"")+
    "#/menu";

  const copyCampaignLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard blocked in restricted context; input remains selectable
    }
  };

  const showBay = (key: Exclude<CockpitBayKey, "all">) =>
    activeBay === "all" || activeBay === key;

  return (
    <div className="space-y-6">
      {/* Master Flight Deck Command Header + Primary 4-Dial Instrument Cluster */}
      <section className="cockpit-deck rounded-3xl p-5 sm:p-6 text-white space-y-5 min-w-0">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-4 border-b border-[#EBC8D3]/15">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#F6B3C7]">
              Simply Kate&apos;s Live Telemetry Console
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-0.5">
              Visitor intelligence
            </h2>
            <p className="text-xs text-[#C9B8BE] mt-1 max-w-2xl leading-relaxed">
              Dedicated instrument bays for storefront traffic, conversion
              velocity, menu search, AI assistants, app installs, speed, and
              regional reach.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              className="min-h-[40px] rounded-full border border-[#EBC8D3]/30 bg-[#1F181A] px-3.5 text-xs font-semibold text-[#FAF5F3]"
              aria-label="Reporting period"
              value={days}
              onChange={(e) => {
                period(+e.target.value);
                filter("");
              }}
            >
              {[1, 7, 30, 90].map((d) => (
                <option key={d} value={d} className="bg-[#1B1718] text-white">
                  {d === 1 ? "24 hours" : d + " days"}
                </option>
              ))}
            </select>

            <select
              className="min-h-[40px] rounded-full border border-[#EBC8D3]/30 bg-[#1F181A] px-3.5 text-xs font-semibold text-[#FAF5F3]"
              aria-label="Referral source"
              value={source}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="" className="bg-[#1B1718] text-white">
                All sources
              </option>
              {[...new Set(["tiktok", "instagram", "google", ...sources])].map(
                (s) => (
                  <option key={s} className="bg-[#1B1718] text-white">
                    {s}
                  </option>
                ),
              )}
            </select>

            <button
              type="button"
              onClick={() => {
                reload();
                usage.reload();
              }}
              className="min-h-[40px] px-4 rounded-full bg-white/10 hover:bg-white/20 border border-[#EBC8D3]/30 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="min-h-[40px] px-4 rounded-full bg-[#C91852] hover:bg-[#A51141] text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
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
              <Download className="w-3.5 h-3.5" />
              <span>Export events</span>
            </button>
          </div>
        </div>

        {/* Cockpit Section Switcher */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Visitor intelligence instrument sections"
        >
          {COCKPIT_BAYS.map((bay) => {
            const selected = activeBay === bay.key;
            return (
              <button
                key={bay.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {setActiveBay(bay.key);window.scrollTo({top:0,behavior:"instant"})}}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  selected
                    ? "bg-[#C91852] text-white"
                    : "bg-white/[0.06] text-[#D6C5CB] border border-[#EBC8D3]/15 hover:bg-white/[0.12] hover:text-white"
                }`}
              >
                {bay.label}
              </button>
            );
          })}
        </div>

        {note && (
          <p role="status" className="text-xs text-[#F6B3C7]">
            {note}
          </p>
        )}

        {/* Primary Flight-Deck 4-Dial Cluster */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <CockpitArcDial
            label="Order Conversion"
            valueText={pct(uniqueOrderSessions)}
            ratio={ratio(uniqueOrderSessions)}
            sublabel={`${uniqueOrderSessions} of ${visits.length} sessions`}
            tone="sage"
            minLabel="0%"
            maxLabel="100%"
          />
          <CockpitArcDial
            label="Returning Visitors"
            valueText={pct(returningCount)}
            ratio={ratio(returningCount)}
            sublabel={`${returningCount} repeat sessions`}
            tone="berry"
            minLabel="0%"
            maxLabel="100%"
          />
          <CockpitArcDial
            label="Installed App Share"
            valueText={pct(installedSessions)}
            ratio={ratio(installedSessions)}
            sublabel={`${installedSessions} PWA app sessions`}
            tone="rose"
            minLabel="0%"
            maxLabel="100%"
          />
          <CockpitArcDial
            label="First Paint Speed"
            valueText={fmtMs(paintMs)}
            ratio={speedRatio(paintMs, 4000)}
            sublabel={
              loadMs !== null ? `Avg full load ${loadMs} ms` : "Awaiting samples"
            }
            tone="sage"
            minLabel="4s"
            maxLabel="Fast"
          />
        </div>

        {/* Core Flight Readout Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <CockpitReadoutCell
            label="Sessions"
            value={visits.length}
            detail={`${days === 1 ? "Last 24h" : `Last ${days}d`}`}
            tone="berry"
          />
          <CockpitReadoutCell
            label="Active in 5 min"
            value={activeIn5Min}
            detail="Recent heartbeats"
            tone="sage"
          />
          <CockpitReadoutCell
            label="Page opens"
            value={views.length}
            detail="Total route views"
            tone="rose"
          />
          <CockpitReadoutCell
            label="Views / session"
            value={viewsPerSession !== null ? viewsPerSession : "—"}
            detail="Pages per visit"
            tone="charcoal"
          />
          <CockpitReadoutCell
            label="Avg. visible sec"
            value={avgVisibleSec !== null ? `${avgVisibleSec}s` : "—"}
            detail="Completed intervals"
            tone="berry"
          />
          <CockpitReadoutCell
            label="Order requests"
            value={orderRequests}
            detail={`${pct(uniqueOrderSessions)} of sessions`}
            tone="sage"
          />
        </div>
      </section>

      {/* SECTION 01: LIVE TRAFFIC & AUDIENCE VELOCITY */}
      {showBay("performance") && <Performance rows={r} days={days} source={source}/>}
      {showBay("audience") && (
        <CockpitSection
          id="cockpit-audience"
          sectionNumber="01"
          title="Live Traffic & Audience Velocity"
          subtitle="Daily session momentum, returning visitors, account activity, social reach, and top landing sources."
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 min-w-0">
              <CockpitHistogram
                title="Session starts by day"
                subtitle="Daily storefront visit volume across the selected window"
                entries={dailyVelocityEntries}
                tone="berry"
              />
            </div>
            <div className="lg:col-span-5 grid grid-cols-1 gap-2.5 min-w-0">
              <CockpitLedBar
                label="Returning sessions"
                value={returningCount}
                max={Math.max(visits.length, 1)}
                displayValue={`${returningCount} (${pct(returningCount)})`}
                detail="Repeat guests coming back"
                tone="sage"
              />
              <CockpitLedBar
                label="Signup sessions"
                value={unique("signup")}
                max={Math.max(visits.length, 1)}
                displayValue={pct(unique("signup"))}
                detail={`${count("signup")} signups · ${count("login")} sign-ins`}
                tone="berry"
              />
              <CockpitLedBar
                label="Share sessions"
                value={unique("share")}
                max={Math.max(visits.length, 1)}
                displayValue={pct(unique("share"))}
                detail={`${count("share")} shares · ${count("instagram")} Instagram clicks`}
                tone="rose"
              />
              <CockpitLedBar
                label="Social & Organic Channels"
                value={tiktokSessions + organicSearchSessions}
                max={Math.max(visits.length, 1)}
                displayValue={`${tiktokSessions} TikTok · ${organicSearchSessions} Organic`}
                detail="Direct social & search referrals"
                tone="charcoal"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <CockpitReadoutCell
              label="Returning sessions"
              value={returningCount}
              tone="sage"
            />
            <CockpitReadoutCell
              label="Signups"
              value={count("signup")}
              detail={`${pct(unique("signup"))} sessions`}
              tone="berry"
            />
            <CockpitReadoutCell
              label="Sign-ins"
              value={count("login")}
              tone="rose"
            />
            <CockpitReadoutCell
              label="Shares"
              value={count("share")}
              detail={`${pct(unique("share"))} sessions`}
              tone="sage"
            />
            <CockpitReadoutCell
              label="Instagram clicks"
              value={count("instagram")}
              tone="berry"
            />
            <CockpitReadoutCell
              label="TikTok / Organic"
              value={`${tiktokSessions} / ${organicSearchSessions}`}
              detail="Sessions"
              tone="charcoal"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
            <CockpitBreakdownBay
              title="Most visited pages"
              labels={views.map((x) => x.page)}
              tone="berry"
            />
            <CockpitBreakdownBay
              title="Sessions by source"
              labels={visits.map((x) => x.source)}
              tone="sage"
            />
            <CockpitBreakdownBay
              title="Sessions by medium"
              labels={visits.map((x) => x.medium)}
              tone="rose"
            />
            <CockpitBreakdownBay
              title="Sessions by campaign"
              labels={visits.map((x) => x.campaign)}
              tone="charcoal"
            />
          </div>
        </CockpitSection>
      )}

      {/* SECTION 02: CONVERSION FUNNEL & COMMERCE TRACKERS */}
      {showBay("commerce") && (
        <CockpitSection
          id="cockpit-commerce"
          sectionNumber="02"
          title="Conversion Funnel & Commerce Trackers"
          subtitle="Progression from storefront browsing to bag additions, checkout attempts, payment clicks, and service leads."
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <CockpitArcDial
              label="Item View → Cart"
              valueText={pct(cartAdds, productOpens)}
              ratio={ratio(cartAdds, productOpens)}
              sublabel={`${cartAdds} adds from ${productOpens} opens`}
              tone="berry"
              minLabel="0%"
              maxLabel="100%"
            />
            <CockpitArcDial
              label="Cart → Checkout"
              valueText={pct(checkoutAttempts, cartAdds)}
              ratio={ratio(checkoutAttempts, cartAdds)}
              sublabel={`${checkoutAttempts} checkouts from ${cartAdds} adds`}
              tone="rose"
              minLabel="0%"
              maxLabel="100%"
            />
            <CockpitArcDial
              label="Checkout → Order"
              valueText={pct(orderRequests, checkoutAttempts)}
              ratio={ratio(orderRequests, checkoutAttempts)}
              sublabel={`${orderRequests} orders from ${checkoutAttempts} starts`}
              tone="sage"
              minLabel="0%"
              maxLabel="100%"
            />
          </div>

          <PipelineTracker
            dark
            title="Storefront Conversion Funnel"
            subtitle="Live progression from visitor sessions through dish views, cart additions, checkout, and order requests."
            stages={[
              { label: "Sessions", count: visits.length, tone: "charcoal" },
              { label: "Item Opens", count: productOpens, tone: "rose" },
              { label: "Cart Adds", count: cartAdds, tone: "berry" },
              { label: "Checkouts", count: checkoutAttempts, tone: "berry" },
              { label: "Orders", count: orderRequests, tone: "sage" },
            ]}
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            <CockpitReadoutCell
              label="Menu item opens"
              value={productOpens}
              tone="rose"
            />
            <CockpitReadoutCell
              label="Cart additions"
              value={cartAdds}
              tone="berry"
            />
            <CockpitReadoutCell
              label="Checkout attempts"
              value={checkoutAttempts}
              tone="berry"
            />
            <CockpitReadoutCell
              label="Square clicks"
              value={count("square")}
              detail="Outbound links"
              tone="sage"
            />
            <CockpitReadoutCell
              label="Venmo clicks"
              value={count("venmo")}
              detail="Outbound links"
              tone="sage"
            />
            <CockpitReadoutCell
              label="Plan requests"
              value={count("plan")}
              detail="Meal prep leads"
              tone="berry"
            />
            <CockpitReadoutCell
              label="Catering leads"
              value={count("catering")}
              detail="Event inquiries"
              tone="rose"
            />
            <CockpitReadoutCell
              label="Gift requests"
              value={count("gift")}
              detail="Digital cards"
              tone="sage"
            />
            <CockpitReadoutCell
              label="Event RSVPs"
              value={count("rsvp")}
              detail="Pop-up guests"
              tone="charcoal"
            />
            <CockpitReadoutCell
              label="Sessions w/ orders"
              value={pct(uniqueOrderSessions)}
              detail={`${uniqueOrderSessions} unique`}
              tone="sage"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            <CockpitBreakdownBay
              title="Most viewed items"
              labels={events("product").map(
                (x) =>
                  menuItems.find((m) => m.id === x.product)?.name || x.product,
              )}
              tone="berry"
            />
            <CockpitBreakdownBay
              title="Top products added"
              labels={events("cart").map(
                (x) =>
                  menuItems.find((m) => m.id === x.product)?.name || x.product,
              )}
              tone="sage"
            />
            <CockpitBreakdownBay
              title="Orders by traffic source"
              labels={events("order").map((x) => x.source)}
              tone="rose"
            />
            <CockpitBreakdownBay
              title="Order requests by campaign"
              labels={events("order").map((x) => x.campaign || "Untagged")}
              tone="sage"
            />
            <CockpitBreakdownBay
              title="Signups by campaign"
              labels={events("signup").map((x) => x.campaign || "Untagged")}
              tone="berry"
            />
          </div>
        </CockpitSection>
      )}

      {/* SECTION 03: MENU SEARCH & DISCOVERY RADAR */}
      {showBay("search") && (
        <CockpitSection
          id="cockpit-search"
          sectionNumber="03"
          title="Menu Search & Discovery Radar"
          subtitle="Tracks how effectively visitors find dishes using search, zero-result gaps, and map directions requests."
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <CockpitArcDial
                label="Search Hit Rate"
                valueText={pct(searchHits, totalSearches)}
                ratio={ratio(searchHits, totalSearches)}
                sublabel={`${searchHits} matched · ${emptySearches} empty`}
                tone="sage"
                minLabel="0%"
                maxLabel="100%"
              />
              <CockpitArcDial
                label="Search → Dish Open"
                valueText={pct(searchOpens, totalSearches)}
                ratio={ratio(searchOpens, totalSearches)}
                sublabel={`${searchOpens} items opened from search`}
                tone="berry"
                minLabel="0%"
                maxLabel="100%"
              />
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between gap-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <CockpitReadoutCell
                  label="Menu searches"
                  value={totalSearches}
                  detail="Matched + empty"
                  tone="berry"
                />
                <CockpitReadoutCell
                  label="No results"
                  value={emptySearches}
                  detail="Zero-hit queries"
                  tone="rose"
                />
                <CockpitReadoutCell
                  label="Search to item"
                  value={searchOpens}
                  detail="Dish taps"
                  tone="sage"
                />
                <CockpitReadoutCell
                  label="Directions"
                  value={count("directions")}
                  detail="Map taps"
                  tone="charcoal"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <CockpitLedBar
                  label="Matched Search Volume"
                  value={searchHits}
                  max={Math.max(totalSearches, 1)}
                  displayValue={`${searchHits}/${totalSearches}`}
                  detail="Queries returning menu items"
                  tone="sage"
                />
                <CockpitLedBar
                  label="No-Result Search Gap"
                  value={emptySearches}
                  max={Math.max(totalSearches, 1)}
                  displayValue={pct(emptySearches, totalSearches)}
                  detail="Opportunity to add dishes or synonyms"
                  tone="rose"
                />
              </div>
            </div>
          </div>
        </CockpitSection>
      )}

      {/* SECTION 04: ASK KATE & ADMIN AI INTELLIGENCE DECK */}
      {showBay("ai") && (
        <CockpitSection
          id="cockpit-ai"
          sectionNumber="04"
          title="Ask Kate & Admin AI Intelligence Deck"
          subtitle="Answer coverage, topic breakdown, fallback gap monitoring, and live Cloudflare Worker health check."
          rightSlot={
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                className="min-h-[38px] px-4 rounded-full bg-[#C91852] hover:bg-[#A51141] text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                onClick={check}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Check AI connection</span>
              </button>
              <span
                role="status"
                className="text-xs font-medium text-[#C5DF9B]"
              >
                {health}
              </span>
            </div>
          }
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <CockpitArcDial
                label="Ask Kate Coverage"
                valueText={pct(Math.max(0, askCount - customerGaps), askCount)}
                ratio={ratio(Math.max(0, askCount - customerGaps), askCount)}
                sublabel={`${customerGaps} likely gaps of ${askCount}`}
                tone="sage"
                minLabel="0%"
                maxLabel="100%"
              />
              <CockpitArcDial
                label="Admin Guide Coverage"
                valueText={pct(
                  Math.max(0, guides.length - adminGaps),
                  guides.length,
                )}
                ratio={ratio(
                  Math.max(0, guides.length - adminGaps),
                  guides.length,
                )}
                sublabel={`${adminGaps} likely gaps of ${guides.length}`}
                tone="berry"
                minLabel="0%"
                maxLabel="100%"
              />
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between gap-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <CockpitReadoutCell
                  label="Ask Kate questions"
                  value={askCount}
                  tone="berry"
                />
                <CockpitReadoutCell
                  label="Likely customer gaps"
                  value={customerGaps}
                  tone="rose"
                />
                <CockpitReadoutCell
                  label="Admin Guide questions"
                  value={guides.length}
                  tone="sage"
                />
                <CockpitReadoutCell
                  label="Likely admin gaps"
                  value={adminGaps}
                  tone="rose"
                />
              </div>

              <div className="cockpit-instrument rounded-2xl px-4 py-3 text-xs text-[#C9B8BE] leading-relaxed">
                Admin Guide includes all sources in this period.{" "}
                {usage.note ? `${usage.note} ` : ""}
                Gaps are estimated from fallback and error wording. Older events
                may lack labels.
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            <CockpitBreakdownBay
              title="Customer topics"
              labels={askEvents.map(
                (x) => x.product?.split("_")[0] || "Unclassified",
              )}
              tone="berry"
            />
            <CockpitBreakdownBay
              title="Meal mentions"
              labels={askEvents
                .map((x) => x.product?.split("_")[1])
                .filter((x) => x && x !== "general")}
              tone="sage"
            />
            <CockpitBreakdownBay
              title="Customer answer sources"
              labels={askEvents.map(
                (x) => x.product?.split("_")[2] || "Unclassified",
              )}
              tone="rose"
            />
            <CockpitBreakdownBay
              title="Admin topics"
              labels={guides.map((x) => x.split("_")[0])}
              tone="berry"
            />
            <CockpitBreakdownBay
              title="Admin answer sources"
              labels={guides.map((x) => x.split("_")[2] || "Unknown")}
              tone="sage"
            />
            <CockpitBreakdownBay
              title="Ask Kate by region"
              labels={askEvents.map((x) => x.region)}
              tone="charcoal"
            />
          </div>
        </CockpitSection>
      )}

      {/* SECTION 05: PWA APP INSTALLS & PERFORMANCE TELEMETRY */}
      {showBay("app") && (
        <CockpitSection
          id="cockpit-app"
          sectionNumber="05"
          title="PWA App Installs & Speed Telemetry"
          subtitle="App install prompt funnel, manual install guides, standalone app sessions, and browser paint/load speeds."
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <CockpitArcDial
              label="Prompt Acceptance"
              valueText={pct(acceptCount, promptCount)}
              ratio={ratio(acceptCount, promptCount)}
              sublabel={`${acceptCount} accepted of ${promptCount} prompts`}
              tone="berry"
              minLabel="0%"
              maxLabel="100%"
            />
            <CockpitArcDial
              label="Avg. Page Load"
              valueText={fmtMs(loadMs)}
              ratio={speedRatio(loadMs, 6000)}
              sublabel="Full document load average"
              tone="sage"
              minLabel="6s"
              maxLabel="Fast"
            />
            <CockpitArcDial
              label="Avg. First Paint"
              valueText={fmtMs(paintMs)}
              ratio={speedRatio(paintMs, 4000)}
              sublabel="Time to initial screen paint"
              tone="rose"
              minLabel="4s"
              maxLabel="Fast"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            <CockpitReadoutCell
              label="Install prompts"
              value={promptCount}
              tone="berry"
            />
            <CockpitReadoutCell
              label="Accepted prompts"
              value={acceptCount}
              tone="sage"
            />
            <CockpitReadoutCell
              label="Dismissed prompts"
              value={dismissCount}
              tone="rose"
            />
            <CockpitReadoutCell
              label="Install clicks"
              value={installClickCount}
              tone="berry"
            />
            <CockpitReadoutCell
              label="Manual guides"
              value={manualGuideCount}
              tone="charcoal"
            />
            <CockpitReadoutCell
              label="Installs reported"
              value={installReportedCount}
              tone="sage"
            />
            <CockpitReadoutCell
              label="Installed sessions"
              value={installedSessions}
              detail={pct(installedSessions)}
              tone="sage"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <CockpitLedBar
              label="Install Prompt Acceptance Rate"
              value={acceptCount}
              max={Math.max(promptCount, 1)}
              displayValue={pct(acceptCount, promptCount)}
              detail={`${acceptCount} accepted · ${dismissCount} dismissed`}
              tone="sage"
            />
            <CockpitLedBar
              label="Installed App Session Share"
              value={installedSessions}
              max={Math.max(visits.length, 1)}
              displayValue={`${installedSessions}/${visits.length} (${pct(installedSessions)})`}
              detail="Visits launched from installed home screen icon"
              tone="berry"
            />
          </div>
        </CockpitSection>
      )}

      {/* SECTION 06: DEVICE, TECH & GEOGRAPHIC RADAR */}
      {showBay("radar") && (
        <CockpitSection
          id="cockpit-radar"
          sectionNumber="06"
          title="Device, Tech & Geographic Radar"
          subtitle="Hardware, operating systems, browsers, and regional footprint of active storefront visitors."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            <CockpitBreakdownBay
              title="Sessions by device"
              labels={visits.map((x) => x.device)}
              tone="berry"
            />
            <CockpitBreakdownBay
              title="Sessions by platform"
              labels={visits.map((x) => x.platform)}
              tone="rose"
            />
            <CockpitBreakdownBay
              title="Sessions by browser"
              labels={visits.map((x) => x.browser)}
              tone="charcoal"
            />
            <CockpitBreakdownBay
              title="Sessions by country"
              labels={visits.map((x) => x.country)}
              tone="sage"
            />
            <CockpitBreakdownBay
              title="Sessions by region"
              labels={visits.map((x) => x.region)}
              tone="berry"
            />
            <CockpitBreakdownBay
              title="Sessions by city"
              labels={visits.map((x) => x.city)}
              tone="sage"
            />
          </div>
        </CockpitSection>
      )}

      {/* SECTION 07: CAMPAIGN LINK BUILDER & ATTRIBUTION */}
      {showBay("campaigns") && (
        <CockpitSection
          id="cockpit-campaigns"
          sectionNumber="07"
          title="Campaign Link Builder"
          subtitle="Create tagged links for social posts, gyms and pop-ups. Customers can apply the included promo code at checkout."
        >
          <div className="cockpit-instrument rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap gap-3">
              <label className="space-y-1 text-xs text-[#C9B8BE]">
                <span className="block font-medium">Channel</span>
                <select
                  aria-label="Campaign channel"
                  className="min-h-[40px] rounded-xl border border-[#EBC8D3]/30 bg-[#181315] px-3.5 text-sm text-white"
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
                    <option key={c} className="bg-[#1B1718] text-white">
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs text-[#C9B8BE] flex-1 min-w-[180px]">
                <span className="block font-medium">Campaign label</span>
                <input
                  className="w-full min-h-[40px] rounded-xl border border-[#EBC8D3]/30 bg-[#181315] px-3.5 text-sm text-white"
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
              </label>
            </div>

            <label className="block text-white text-sm">Optional public promotion
              <select className="bg-black text-white p-2 ml-2 rounded-xl" value={offer} onChange={e=>chooseOffer(e.target.value)}>
                <option value="">No offer</option>
                {promoCodes.filter(p=>p.active&&(!p.expiresAt||p.expiresAt>=new Date().toISOString().slice(0,10))).map(p=><option key={p.id} value={p.code}>{p.code}</option>)}
              </select>
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                readOnly
                aria-label="Select campaign URL to copy"
                onFocus={(e) => e.target.select()}
                className="flex-1 min-w-0 min-h-[42px] rounded-xl border border-[#EBC8D3]/25 bg-black/40 px-3.5 text-xs admin-digital-digits text-[#F6B3C7]"
                value={link}
              />
              <button
                type="button"
                disabled={!/^[a-z][a-z0-9_-]{0,39}$/.test(campaign)} onClick={copyCampaignLink}
                className="min-h-[42px] px-4 rounded-xl bg-[#C91852] hover:bg-[#A51141] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-xs text-[#A8989E]">
              Use a campaign name starting with a letter. Avoid personal
              details. Tap Copy link or select the URL field directly.
            </p>
            <Campaigns rows={r} name={campaign} link={link}/>
          </div>
        </CockpitSection>
      )}

      {/* Telemetry Transparency Footer Note */}
      <p className="text-xs text-[#625A5C] px-1 leading-relaxed">
        Estimated from browser activity, including anonymous visits. Sessions
        restart on reload or after 30 minutes of inactivity. Visible time uses
        completed page intervals. Privacy controls and blocked requests can
        reduce counts. Payment clicks do not confirm sales. Search counts are
        referrals only.
      </p>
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
      <button type="button" className={btn} disabled={busy||!draft.opens||!draft.closes} onClick={()=>{
        function shift(t:Timestamp){const d=t.toDate();d.setDate(d.getDate()+7);return Timestamp.fromDate(d)}
        if(draft.opens&&draft.closes){edit({...draft,opens:shift(draft.opens),closes:shift(draft.closes)});say("Draft shifted one week. Check quantities, slots and published dishes before saving. Saving replaces the current window.")}
      }}>Move draft one week ahead</button>
      <p>At the deadline the customer menu expires automatically. Set both dates to shift the window.</p>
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
      <Recovery />
      <KitchenPlan />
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
        <p>{receipts.note}</p>{!receipts.note || receipts.rows.length ? <Receipts rows={receipts.rows}/> : null}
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
