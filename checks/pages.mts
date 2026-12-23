import assert from "node:assert/strict";
import { edge, host, legacy, pages } from "./hosts.mjs";
import worker from "../cloudflare/ask-kate/worker.mjs";
import { onRequest } from "../functions/api/[[path]].js";
import { getUserInitials, isSafeAvatarUrl } from "../src/lib/validation.ts";
import {
  computeKitchenPassport,
  computeWeeklyBoxSummary,
  countMacroFilterMatches,
  matchesAllMacroFilters,
  pickSurpriseMenuItem,
} from "../src/lib/menuFun.ts";

// 1. Deployment host allowlist checks
assert.equal(host(pages), "https://simply-kates-kitchen.pages.dev/");
assert.equal(host(edge), "https://simply-kates-kitchen.mynewline2025s.workers.dev/");
assert.equal(host(legacy), "https://simplykateskitchen.github.io/Kitchen-App/");
assert.equal(host("https://simplykateskitchen.shop/"), "https://simplykateskitchen.shop/");
assert.throws(() => host("https://evil.example.com/"));

// 2. Multi-origin strict allowlist & workers.dev canonical redirect in Worker
const multiOriginEnv = {
  ENABLED: "true",
  CANONICAL_ORIGIN: "https://simply-kates-kitchen.pages.dev",
  KITCHEN_ORIGIN:
    "https://simply-kates-kitchen.mynewline2025s.workers.dev, https://simply-kates-kitchen.pages.dev, https://simplykateskitchen.shop",
  AI: { run: async () => ({ response: "Fresh weekly meals are listed on the Weekly Menu page." }) },
  LIMITER: { limit: async () => ({ success: true }) },
};

const redirectRes = await worker.fetch(
  new Request("https://simply-kates-kitchen.mynewline2025s.workers.dev/discover/menu/?ref=qr"),
  multiOriginEnv
);
assert.equal(redirectRes.status, 301);
assert.equal(
  redirectRes.headers.get("Location"),
  "https://simply-kates-kitchen.pages.dev/discover/menu/?ref=qr"
);

const swUnregRes = await worker.fetch(
  new Request("https://simply-kates-kitchen.mynewline2025s.workers.dev/sw.js"),
  multiOriginEnv
);
assert.equal(swUnregRes.status, 200);
assert.ok((await swUnregRes.text()).includes("unregister"));

for (const allowedOrigin of [
  "https://simply-kates-kitchen.mynewline2025s.workers.dev",
  "https://simply-kates-kitchen.pages.dev",
  "https://simplykateskitchen.shop",
]) {
  const res = await worker.fetch(
    new Request("https://simply-kates-kitchen.pages.dev/api/health", {
      headers: { Origin: allowedOrigin },
    }),
    multiOriginEnv
  );
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), allowedOrigin);
}

for (const badOrigin of [
  "https://simply-kates-kitchen.pages.dev.evil.com",
  "http://simply-kates-kitchen.pages.dev",
  "https://example.com",
]) {
  const res = await worker.fetch(
    new Request("https://simply-kates-kitchen.pages.dev/api/health", {
      headers: { Origin: badOrigin },
    }),
    multiOriginEnv
  );
  assert.equal(res.status, 403);
}

// 3. Cloudflare Pages Function — Service Binding path (primary)
let forwarded = false;
const sbRes = await onRequest({
  request: new Request("https://simply-kates-kitchen.pages.dev/api/health", {
    headers: { Origin: "https://simply-kates-kitchen.pages.dev" },
  }),
  env: {
    API_WORKER: {
      fetch: async () => {
        forwarded = true;
        return Response.json({ configured: true, adminAi: true });
      },
    },
  },
});
assert.equal(forwarded, true);
assert.equal(sbRes.status, 200);

// 4. Cloudflare Pages Function — direct AI binding fallback path (standard `AI` and custom dashboard names)
const directRes = await onRequest({
  request: new Request("https://simply-kates-kitchen.pages.dev/api/health", {
    headers: { Origin: "https://simply-kates-kitchen.pages.dev" },
  }),
  env: {
    ENABLED: "true",
    AI: { run: async () => ({ response: "Hello" }) },
  },
});
assert.equal(directRes.status, 200);
const directPayload = await directRes.json();
assert.equal(directPayload.configured, true);

const customNameRes = await onRequest({
  request: new Request("https://simply-kates-kitchen.pages.dev/api/health", {
    headers: { Origin: "https://simply-kates-kitchen.pages.dev" },
  }),
  env: {
    "simply-kates-kitchen": { run: async () => ({ response: "Hello from custom binding" }) },
  },
});
assert.equal(customNameRes.status, 200);
const customNamePayload = await customNameRes.json();
assert.equal(customNamePayload.configured, true);
assert.equal(customNamePayload.adminAi, true);

// 5. Profile avatar URL validation and initials checks
assert.equal(isSafeAvatarUrl(""), true);
assert.equal(isSafeAvatarUrl(null), true);
assert.equal(isSafeAvatarUrl("https://lh3.googleusercontent.com/a/avatar"), true);
assert.equal(
  isSafeAvatarUrl("data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA="),
  true
);
assert.equal(isSafeAvatarUrl("javascript:alert(1)"), false);
assert.equal(isSafeAvatarUrl("http://insecure.example.com/a.jpg"), false);
assert.equal(isSafeAvatarUrl("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="), false);
assert.equal(getUserInitials("Kate Smith", "kate@example.com"), "KS");
assert.equal(getUserInitials("", "mike@example.com"), "MI");

// 6. Macro quick filters, Spin the Menu picker, Weekly Prep Box & Kitchen Passport checks
const sampleDishes = [
  {
    id: "d1",
    name: "Honey Garlic Chicken",
    category: "Meals",
    description: "Grilled chicken",
    priceCents: 1000,
    priceLabel: "$10",
    imageUrl: "",
    availability: "available",
    status: "published",
    featured: true,
    sortOrder: 1,
    dietaryTags: ["High-Protein", "Gluten-Free"],
    nutrition: { calories: 420, proteinGrams: 38, carbsGrams: 28, fatGrams: 12, verified: true },
  },
  {
    id: "d2",
    name: "Waffle Bowl",
    category: "Bowls",
    description: "Fruit waffle bowl",
    priceCents: 900,
    priceLabel: "$9",
    imageUrl: "",
    availability: "sold_out",
    status: "published",
    featured: false,
    sortOrder: 2,
    dietaryTags: ["Dairy-Free"],
    nutrition: { calories: 560, proteinGrams: 18, carbsGrams: 68, fatGrams: 14, verified: true },
  },
] as any[];

assert.equal(matchesAllMacroFilters(sampleDishes[0], ["high_protein", "under_500", "gluten_free", "in_stock"]), true);
assert.equal(matchesAllMacroFilters(sampleDishes[1], ["in_stock"]), false);
const counts = countMacroFilterMatches(sampleDishes, [], {});
assert.equal(counts.high_protein, 1);
assert.equal(counts.dairy_free, 1);
assert.equal(pickSurpriseMenuItem(sampleDishes, "d1", () => 0)?.id, "d2");

const box = computeWeeklyBoxSummary(
  [{ menuItemId: "d1", name: "Honey Garlic Chicken", quantity: 3, unitPriceCents: 1000 }],
  sampleDishes,
  5
);
assert.equal(box.totalUnits, 3);
assert.equal(box.totalProtein, 114);
assert.equal(box.totalCalories, 1260);
assert.equal(box.slots.filter((s) => s.filled).length, 3);

const passport = computeKitchenPassport({
  orders: [
    {
      id: "o1",
      orderNumber: "SK-1",
      userId: "u1",
      orderType: "popup_preorder",
      customerName: "Alex",
      email: "a@example.com",
      phone: "555",
      items: [{ menuItemId: "d1", name: "Honey Garlic Chicken", quantity: 5, unitPriceCents: 1000 }],
      subtotalCents: 5000,
      status: "completed",
      paymentStatus: "paid_square",
    } as any,
  ],
  rewards: { id: "u1", userId: "u1", pointsBalance: 160, lifetimePoints: 520 } as any,
  profile: { uid: "u1", displayName: "Alex", email: "a@example.com", favoriteMenuIds: ["d1", "d2", "d3"] } as any,
  rsvpCount: 1,
  reviewCount: 0,
});
assert.equal(passport.stampsOnCurrentCard, 1);
assert.equal(passport.tierName, "Rose Regular");
assert.equal(passport.badges.find((b) => b.id === "first_taste")?.unlocked, true);
assert.equal(passport.badges.find((b) => b.id === "macro_master")?.unlocked, true);
assert.equal(passport.badges.find((b) => b.id === "popup_regular")?.unlocked, true);
assert.equal(passport.badges.find((b) => b.id === "rose_vip")?.unlocked, true);

console.log("Cloudflare Pages routing, multi-origin allowlist, avatar validation, and menu/passport checks passed");
