import {siteTag} from './performance'
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
const clean = (v: string = "") =>
  v
    .normalize("NFD")
    .replace(/[^a-zA-Z0-9 _-]/g, "")
    .slice(0, 64);
const campaignTag = (s: string | null) =>
  s && /^[a-z][a-z0-9_-]{0,39}$/i.test(s) ? s.toLowerCase() : "";
let current = "",
  last = 0,
  count = 0,
  session: any,
  area: Promise<any>;
export function disabled() {
  try {
    return (
      navigator.doNotTrack === "1" ||
      (navigator as any).globalPrivacyControl ||
      localStorage.getItem("sk-no-metrics") === "1"
    );
  } catch {
    return true;
  }
}
function start() {
  const ua = navigator.userAgent,
    q = new URLSearchParams(location.search),
    ref = document.referrer ? new URL(document.referrer).hostname : "";
  const raw = campaignTag(q.get("utm_source") || q.get("src") || q.get("from"));
  const sources = [
    "tiktok",
    "instagram",
    "facebook",
    "youtube",
    "google",
    "bing",
    "reddit",
    "pinterest",
    "linkedin",
    "duckduckgo",
    "qr",
    "email",
    "sms",
    "gym",
    "referral",
  ];
  const social = /tiktok|musical_ly|bytedance/i.test(ua)
    ? "tiktok"
    : /Instagram/i.test(ua)
      ? "instagram"
      : /FBAN|FBAV/i.test(ua)
        ? "facebook"
        : "";
  const alias: Record<string, string> = {
    tt: "tiktok",
    tiktok_bio: "tiktok",
    "tiktok-bio": "tiktok",
    ig: "instagram",
    fb: "facebook",
    yt: "youtube",
  };
  const source = raw
    ? Object.hasOwn(alias, raw)
      ? alias[raw]
      : sources.includes(raw)
        ? raw
        : "other"
    : sources.find(
        (s) => ref === s + ".com" || ref.endsWith("." + s + ".com"),
      ) ||
      social ||
      (ref && ref !== location.hostname ? "referral" : "direct");
  const medium =
    campaignTag(q.get("utm_medium")) ||
    (["bing", "google", "duckduckgo"].includes(source)
      ? "organic"
      : ["direct", "referral"].includes(source)
        ? source
        : "social");
  const campaign = campaignTag(q.get("utm_campaign"));
  const device = /ipad|tablet/i.test(ua)
    ? "Tablet"
    : /Mobile|Android/i.test(ua)
      ? "Phone"
      : "Desktop";
  const browser = /Edg/.test(ua)
    ? "Edge"
    : /Firefox|FxiOS/.test(ua)
      ? "Firefox"
      : /Chrome|CriOS/.test(ua)
        ? "Chrome"
        : /Safari/.test(ua)
          ? "Safari"
          : "Other";
  const platform = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac/.test(ua)
          ? "Mac"
          : "Other";
  session = {
    visit: crypto.randomUUID(),
    source,
    medium,
    campaign,
    device,
    browser,
    platform,
    returning: !!localStorage.getItem("sk-seen"),
    mode: matchMedia("(display-mode: standalone)").matches
      ? "Installed"
      : "Web",
  };
  localStorage.setItem("sk-seen", "1");
  count = 0;
  area = Promise.resolve({});
  const isFirstPartyHost =
    Boolean(import.meta.env.VITE_KITCHEN_URL) ||
    [
      "simplykateskitchen.com",
      "www.simplykateskitchen.com",
      "simply-kates-kitchen.pages.dev",
      "simplykateskitchen.shop",
      "www.simplykateskitchen.shop",
    ].includes(location.hostname);
  area = fetch(
    isFirstPartyHost ? "/api/area" : "https://simply-kates-ask-kate.mynewline2025s.workers.dev/api/area",
    {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(3000),
    },
  )
    .then((r) => r.json())
    .catch(() => ({}));
}
export function track(kind: string, product = "", seconds = 0) {
  try {
    if (
      !import.meta.env.PROD ||
      (location.origin + "/" !== import.meta.env.VITE_KITCHEN_URL &&
        location.hostname !== "simplykateskitchen.github.io" &&
        ![
          "simplykateskitchen.com",
          "www.simplykateskitchen.com",
          "simply-kates-kitchen.pages.dev",
          "simplykateskitchen.shop",
          "www.simplykateskitchen.shop",
        ].includes(location.hostname)) ||
      disabled() ||
      !navigator.onLine ||
      !current ||
      current === "admin"
    )
      return;
    const fresh = !session || Date.now() - last > 1800000;
    if (fresh) start();
    last = Date.now();
    const info = { ...session, page: current };
    if (++count > 60) return;
    area
      .then(({ country, region, city }) => {
        if (disabled()) return;
        const log = (event: string) =>
          addDoc(collection(db, "traffic"), {
            ...info,
            kind: event,
            product: event==="visit"?siteTag(document.referrer,location.hostname):clean(product),
            seconds: Math.min(1800, seconds),
            country: clean(country || ""),
            region: clean(region || ""),
            city: clean(city || ""),
            at: serverTimestamp(),
          }).catch(() => {});
        if (fresh) void log("visit");
        void log(kind);
      })
      .catch(() => {});
  } catch {
    /* Metrics must never interrupt checkout. */
  }
}
let since = 0;
window.addEventListener(
  "load",
  () =>
    setTimeout(() => {
      const nav = performance.getEntriesByType(
        "navigation",
      )[0] as PerformanceNavigationTiming;
      const paint = performance.getEntriesByName("first-contentful-paint")[0];
      if (nav?.loadEventEnd)
        track("performance", String(Math.round(nav.loadEventEnd)));
      if (paint) track("paint", String(Math.round(paint.startTime)));
    }, 1200),
  { once: true },
);
function finish() {
  const elapsed = Math.floor((Date.now() - since) / 1000);
  if (since && elapsed >= 3) track("engagement", "", elapsed);
  since = 0;
}
export function view(page: string) {
  if (current === page) return;
  finish();
  current = page;
  since = Date.now();
  track("view");
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) finish();
  else since = Date.now();
});
window.addEventListener("appinstalled", () => track("install"));
document.addEventListener("click", (e) => {
  const url = (e.target as Element)?.closest?.("a")?.hostname;
  if (url?.endsWith("instagram.com")) track("instagram");
  if (
    url === "maps.apple.com" ||
    url === "maps.google.com" ||
    url === "www.google.com"
  )
    track("directions");
  if (url === "square.link") track("square");
  if (url === "venmo.com") track("venmo");
});
