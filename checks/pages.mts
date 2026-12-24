import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { edge, host, legacy, pages, primary } from "./hosts.mjs";
import worker from "../cloudflare/ask-kate/worker.mjs";
import {
  base64UrlDecode,
  base64UrlEncode,
  createVapidAuthHeader,
  encryptWebPushPayload,
  generateVapidKeyPair,
  isAllowedPushEndpoint,
  sanitizePushRoute,
} from "../cloudflare/ask-kate/webPush.mjs";
import { onRequest } from "../functions/api/[[path]].js";
import { getUserInitials, isSafeAvatarUrl } from "../src/lib/validation.ts";
import {
  buildDropReminderIcs,
  computeKitchenPassport,
  computeWeeklyBoxSummary,
  countMacroFilterMatches,
  formatCountdownParts,
  matchesAllMacroFilters,
  pickSurpriseMenuItem,
  recommendMealBundle,
} from "../src/lib/menuFun.ts";
import {
  adminDirectThreadId,
  customerThreadId,
  groupMessageReactions,
  isThreadUnreadForViewer,
  sanitizeDmAvatar,
} from "../src/lib/dmHelpers.ts";

// 1. Deployment host allowlist checks
assert.equal(host(primary), "https://simplykateskitchen.com/");
assert.equal(host("https://www.simplykateskitchen.com/"), "https://www.simplykateskitchen.com/");
assert.equal(host(pages), "https://simply-kates-kitchen.pages.dev/");
assert.equal(host(edge), "https://simply-kates-kitchen.mynewline2025s.workers.dev/");
assert.equal(host(legacy), "https://simplykateskitchen.github.io/Kitchen-App/");
assert.equal(host("https://simplykateskitchen.shop/"), "https://simplykateskitchen.shop/");
assert.throws(() => host("https://evil.example.com/"));

// 2. Multi-origin strict allowlist & workers.dev canonical redirect in Worker
const multiOriginEnv = {
  ENABLED: "true",
  CANONICAL_ORIGIN: "https://simplykateskitchen.com",
  KITCHEN_ORIGIN:
    "https://simplykateskitchen.com, https://www.simplykateskitchen.com, https://simply-kates-kitchen.mynewline2025s.workers.dev, https://simply-kates-kitchen.pages.dev, https://simplykateskitchen.shop",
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
  "https://simplykateskitchen.com/discover/menu/?ref=qr"
);

const swUnregRes = await worker.fetch(
  new Request("https://simply-kates-kitchen.mynewline2025s.workers.dev/sw.js"),
  multiOriginEnv
);
assert.equal(swUnregRes.status, 200);
assert.ok((await swUnregRes.text()).includes("unregister"));

for (const allowedOrigin of [
  "https://simplykateskitchen.com",
  "https://www.simplykateskitchen.com",
  "https://simply-kates-kitchen.mynewline2025s.workers.dev",
  "https://simply-kates-kitchen.pages.dev",
  "https://simplykateskitchen.shop",
]) {
  const res = await worker.fetch(
    new Request("https://simplykateskitchen.com/api/health", {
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

// 7. Weekly Drop Countdown, .ics calendar reminder, and Taste Quiz bundle recommender
const cd = formatCountdownParts(1_000_000 + 90061_000, 1_000_000);
assert.equal(cd.totalMs, 90061_000);
assert.equal(cd.days, 1);
assert.equal(cd.hours, 1);
assert.equal(cd.minutes, 1);
assert.equal(cd.seconds, 1);
assert.equal(formatCountdownParts(1000, 2000).totalMs, 0);

const ics = buildDropReminderIcs({
  title: "Simply Kate's Weekly Menu Drop",
  description: "Order fresh bowls before sellout",
  startDate: new Date("2026-12-27T17:00:00Z"),
  url: "https://simply-kates-kitchen.pages.dev/#/menu",
});
assert.ok(ics.includes("BEGIN:VCALENDAR"));
assert.ok(ics.includes("BEGIN:VALARM"));
assert.ok(ics.includes("TRIGGER:-PT30M"));

const quizResult = recommendMealBundle(
  sampleDishes,
  { goal: "high_protein", flavor: "savory", diet: "gluten_free" },
  {},
  2
);
assert.equal(quizResult.picks.length, 1);
assert.equal(quizResult.picks[0].item.id, "d1");
assert.equal(quizResult.totalProtein, 38);
assert.equal(quizResult.allDietMatched, true);

// 8. Private Direct Messaging helper checks
assert.equal(customerThreadId("user_123"), "cust_user_123");
assert.equal(adminDirectThreadId("uidB", "uidA"), "admin_uidA_uidB");
assert.equal(sanitizeDmAvatar("https://lh3.googleusercontent.com/a/me"), "https://lh3.googleusercontent.com/a/me");
assert.equal(sanitizeDmAvatar("javascript:alert(1)"), null);
const grouped = groupMessageReactions({ u1: "❤️", u2: "❤️", u3: "🔥" }, "u2");
assert.equal(grouped.length, 2);
assert.equal(grouped[0].emoji, "❤️");
assert.equal(grouped[0].count, 2);
assert.equal(grouped[0].reactedByMe, true);
assert.equal(
  isThreadUnreadForViewer(
    { kind: "admin_team", unreadByAdmin: true, unreadByCustomer: false, lastMessageSenderUid: "adminA" },
    "admin",
    "adminA"
  ),
  false
);
assert.equal(
  isThreadUnreadForViewer(
    { kind: "admin_team", unreadByAdmin: true, unreadByCustomer: false, lastMessageSenderUid: "adminA" },
    "admin",
    "adminB"
  ),
  true
);

// 9. Web Push SSRF allowlist, route sanitizer, RFC 8292 VAPID ES256 & RFC 8291 aes128gcm round-trip verification
assert.equal(isAllowedPushEndpoint("https://fcm.googleapis.com/fcm/send/dGVzdC10b2tlbg"), true);
assert.equal(isAllowedPushEndpoint("https://web.push.apple.com/QBSm6aTestEndpointToken123"), true);
assert.equal(isAllowedPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/gAAAAABtest"), true);
assert.equal(isAllowedPushEndpoint("https://wns2-bl2p.notify.windows.com/?token=AwYAAAtest"), true);
assert.equal(isAllowedPushEndpoint("http://fcm.googleapis.com/fcm/send/insecure"), false);
assert.equal(isAllowedPushEndpoint("https://localhost/push/1234567890"), false);
assert.equal(isAllowedPushEndpoint("https://169.254.169.254/latest/meta-data/"), false);
assert.equal(isAllowedPushEndpoint("https://10.0.0.1/internal/push"), false);
assert.equal(isAllowedPushEndpoint("https://fcm.googleapis.com.evil.com/fcm/send/abc"), false);
assert.equal(isAllowedPushEndpoint("https://user:pass@fcm.googleapis.com/fcm/send/abc"), false);

assert.equal(sanitizePushRoute("menu"), "menu");
assert.equal(sanitizePushRoute("#/account"), "account");
assert.equal(sanitizePushRoute("https://evil.example.com"), "notifications");
assert.equal(sanitizePushRoute("javascript:alert(1)"), "notifications");

const vapidKeys = await generateVapidKeyPair();
assert.equal(base64UrlDecode(vapidKeys.publicKey).length, 65);
assert.equal(base64UrlDecode(vapidKeys.privateKey).length, 32);

const vapidHeader = await createVapidAuthHeader({
  endpoint: "https://fcm.googleapis.com/fcm/send/example-token-12345",
  publicKey: vapidKeys.publicKey,
  privateKey: vapidKeys.privateKey,
  subject: "mailto:simplykatesllc@gmail.com",
});
assert.ok(vapidHeader.startsWith("vapid t="));
const vapidMatch = vapidHeader.match(/^vapid t=([^,\s]+), k=([^\s]+)$/);
assert.ok(vapidMatch);
const [, jwtToken, headerPub] = vapidMatch;
assert.equal(headerPub, vapidKeys.publicKey);
const [jwtHeadB64, jwtPayloadB64, jwtSigB64] = jwtToken.split(".");
const jwtClaims = JSON.parse(new TextDecoder().decode(base64UrlDecode(jwtPayloadB64)));
assert.equal(jwtClaims.aud, "https://fcm.googleapis.com");
assert.equal(jwtClaims.sub, "mailto:simplykatesllc@gmail.com");
const verifyKey = await crypto.subtle.importKey(
  "raw",
  base64UrlDecode(vapidKeys.publicKey),
  { name: "ECDSA", namedCurve: "P-256" },
  false,
  ["verify"]
);
const vapidSigOk = await crypto.subtle.verify(
  { name: "ECDSA", hash: "SHA-256" },
  verifyKey,
  base64UrlDecode(jwtSigB64),
  new TextEncoder().encode(`${jwtHeadB64}.${jwtPayloadB64}`)
);
assert.equal(vapidSigOk, true);

// Full RFC 8291 aes128gcm round-trip decrypt check
const uaKeys = await crypto.subtle.generateKey(
  { name: "ECDH", namedCurve: "P-256" },
  true,
  ["deriveBits"]
);
const uaPubRaw = new Uint8Array(await crypto.subtle.exportKey("raw", uaKeys.publicKey));
const uaAuth = crypto.getRandomValues(new Uint8Array(16));
const originalPayload = {
  title: "Order SK-42 Ready!",
  body: "Your Simply Kate's bowls are packed and ready for pickup.",
  route: "account",
  tag: "order-42",
};
const encrypted = await encryptWebPushPayload({
  payload: originalPayload,
  userPublicKeyB64Url: base64UrlEncode(uaPubRaw),
  userAuthB64Url: base64UrlEncode(uaAuth),
});
const salt = encrypted.slice(0, 16);
const rs = new DataView(encrypted.buffer, encrypted.byteOffset + 16, 4).getUint32(0, false);
const idLen = encrypted[20];
assert.equal(rs, 4096);
assert.equal(idLen, 65);
const asPubRaw = encrypted.slice(21, 21 + idLen);
const ciphertext = encrypted.slice(21 + idLen);

const asPubKey = await crypto.subtle.importKey(
  "raw",
  asPubRaw,
  { name: "ECDH", namedCurve: "P-256" },
  false,
  []
);
const sharedSecret = new Uint8Array(
  await crypto.subtle.deriveBits({ name: "ECDH", public: asPubKey }, uaKeys.privateKey, 256)
);
const testHmac = async (k: BufferSource, d: BufferSource) => {
  const key = await crypto.subtle.importKey("raw", k, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, d));
};
const te = new TextEncoder();
const prkKey = await testHmac(uaAuth, sharedSecret);
const keyInfo = new Uint8Array(14 + 65 + 65 + 1);
keyInfo.set(te.encode("WebPush: info\0"), 0);
keyInfo.set(uaPubRaw, 14);
keyInfo.set(asPubRaw, 79);
keyInfo[144] = 0x01;
const ikm = (await testHmac(prkKey, keyInfo)).slice(0, 32);
const prk = await testHmac(salt, ikm);
const cekInfo = new Uint8Array(28 + 1);
cekInfo.set(te.encode("Content-Encoding: aes128gcm\0"), 0);
cekInfo[28] = 0x01;
const cek = (await testHmac(prk, cekInfo)).slice(0, 16);
const nonceInfo = new Uint8Array(24 + 1);
nonceInfo.set(te.encode("Content-Encoding: nonce\0"), 0);
nonceInfo[24] = 0x01;
const nonce = (await testHmac(prk, nonceInfo)).slice(0, 12);
const aesDecKey = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["decrypt"]);
const decryptedPadded = new Uint8Array(
  await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, aesDecKey, ciphertext)
);
assert.equal(decryptedPadded[decryptedPadded.length - 1], 0x02);
const decryptedObj = JSON.parse(
  new TextDecoder().decode(decryptedPadded.slice(0, decryptedPadded.length - 1))
);
assert.deepEqual(decryptedObj, originalPayload);

// Worker /api/push-key and /api/push security tests
const pushUnconfRes = await worker.fetch(
  new Request("https://simply-kates-kitchen.pages.dev/api/push-key", {
    headers: { Origin: "https://simply-kates-kitchen.pages.dev" },
  }),
  multiOriginEnv
);
assert.equal(pushUnconfRes.status, 200);
assert.deepEqual(await pushUnconfRes.json(), { configured: false, publicKey: null });

const pushEnv = {
  ...multiOriginEnv,
  VAPID_PUBLIC_KEY: vapidKeys.publicKey,
  VAPID_PRIVATE_KEY: vapidKeys.privateKey,
  VAPID_SUBJECT: "mailto:simplykatesllc@gmail.com",
};
const pushConfRes = await worker.fetch(
  new Request("https://simply-kates-kitchen.pages.dev/api/push-key", {
    headers: { Origin: "https://simply-kates-kitchen.pages.dev" },
  }),
  pushEnv
);
assert.equal(pushConfRes.status, 200);
const pushConfText = await pushConfRes.text();
assert.ok(!pushConfText.includes(vapidKeys.privateKey));
assert.deepEqual(JSON.parse(pushConfText), {
  configured: true,
  publicKey: vapidKeys.publicKey,
});

// Unauthorized /api/push must be rejected with 403
const unauthPushRes = await worker.fetch(
  new Request("https://simply-kates-kitchen.pages.dev/api/push", {
    method: "POST",
    headers: {
      Origin: "https://simply-kates-kitchen.pages.dev",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: "Test",
      body: "Body",
      subscriptions: [{ endpoint: "https://fcm.googleapis.com/fcm/send/abc", p256dh: "x".repeat(60), auth: "y".repeat(20) }],
    }),
  }),
  pushEnv
);
assert.equal(unauthPushRes.status, 403);

// Pages Function routes /api/push-key locally when Pages VAPID keys are configured (even with API_WORKER bound)
let workerWasCalledForPush = false;
const pagesPushKeyRes = await onRequest({
  request: new Request("https://simplykateskitchen.com/api/push-key", {
    headers: { Origin: "https://simplykateskitchen.com" },
  }),
  env: {
    VAPID_PUBLIC_KEY: vapidKeys.publicKey,
    VAPID_PRIVATE_KEY: vapidKeys.privateKey,
    API_WORKER: {
      fetch: async () => {
        workerWasCalledForPush = true;
        return Response.json({ configured: false, publicKey: null });
      },
    },
  },
});
assert.equal(workerWasCalledForPush, false);
assert.equal(pagesPushKeyRes.status, 200);
assert.equal((await pagesPushKeyRes.json()).publicKey, vapidKeys.publicKey);

// 10. Standalone PWA zero-URL-bar guard check in checks/edge.mjs
const edgeSource = readFileSync("checks/edge.mjs", "utf8");
const redirectMatch = edgeSource.match(/const redirect = '<script>(.*?)<\/script>'/);
assert.ok(redirectMatch, "edge.mjs canonical redirect script must exist");
const runRedirect = (hostname: string, standalone: boolean, iosStandalone = false) => {
  let redirectedTo: string | null = null;
  const fakeWindow = {
    navigator: { standalone: iosStandalone },
    matchMedia: (q: string) => ({ matches: standalone && q.includes("standalone") }),
  };
  const fakeLocation = {
    hostname,
    pathname: "/",
    search: "",
    hash: "#/menu",
    replace: (u: string) => {
      redirectedTo = u;
    },
  };
  Function("window", "location", redirectMatch[1])(fakeWindow, fakeLocation);
  return redirectedTo;
};
// Installed PWA on pages.dev must NEVER redirect cross-origin (prevents OS URL bar on iOS/Android/Desktop)
assert.equal(runRedirect("simply-kates-kitchen.pages.dev", true, false), null);
assert.equal(runRedirect("simply-kates-kitchen.pages.dev", false, true), null);
assert.equal(runRedirect("simplykateskitchen.com", false, false), null);
// Regular browser tab on pages.dev or www still redirects cleanly to primary .com
assert.equal(
  runRedirect("simply-kates-kitchen.pages.dev", false, false),
  "https://simplykateskitchen.com/#/menu"
);
assert.equal(
  runRedirect("www.simplykateskitchen.com", false, false),
  "https://simplykateskitchen.com/#/menu"
);

console.log("Cloudflare Pages routing, multi-origin allowlist, standalone PWA guard, avatar validation, menu/passport, quiz, DM, and Web Push crypto/security checks passed");
