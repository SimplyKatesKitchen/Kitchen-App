import assert from "node:assert/strict";
import { edge, host, legacy, pages } from "./hosts.mjs";
import worker from "../cloudflare/ask-kate/worker.mjs";
import { onRequest } from "../functions/api/[[path]].js";
import { getUserInitials, isSafeAvatarUrl } from "../src/lib/validation.ts";

// 1. Deployment host allowlist checks
assert.equal(host(pages), "https://simply-kates-kitchen.pages.dev/");
assert.equal(host(edge), "https://simply-kates-kitchen.mynewline2025s.workers.dev/");
assert.equal(host(legacy), "https://simplykateskitchen.github.io/Kitchen-App/");
assert.equal(host("https://simplykateskitchen.shop/"), "https://simplykateskitchen.shop/");
assert.throws(() => host("https://evil.example.com/"));

// 2. Multi-origin strict allowlist in Worker
const multiOriginEnv = {
  ENABLED: "true",
  KITCHEN_ORIGIN:
    "https://simply-kates-kitchen.mynewline2025s.workers.dev, https://simply-kates-kitchen.pages.dev, https://simplykateskitchen.shop",
  AI: { run: async () => ({ response: "Fresh weekly meals are listed on the Weekly Menu page." }) },
  LIMITER: { limit: async () => ({ success: true }) },
};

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

console.log("Cloudflare Pages routing, multi-origin allowlist, and avatar validation checks passed");
