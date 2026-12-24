import worker from "../../cloudflare/ask-kate/worker.mjs";

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 6;
const isolateBuckets = new Map();

function createFallbackLimiter() {
  return {
    async limit({ key }) {
      const now = Date.now();
      const bucketKey = String(key || "unknown").slice(0, 128);
      const timestamps = (isolateBuckets.get(bucketKey) || []).filter(
        (ts) => now - ts < WINDOW_MS
      );
      if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
        isolateBuckets.set(bucketKey, timestamps);
        return { success: false };
      }
      timestamps.push(now);
      isolateBuckets.set(bucketKey, timestamps);
      if (isolateBuckets.size > 500) {
        const oldestKey = isolateBuckets.keys().next().value;
        if (oldestKey) isolateBuckets.delete(oldestKey);
      }
      return { success: true };
    },
  };
}

const fallbackLimiter = createFallbackLimiter();

function findAiBinding(env) {
  if (!env || typeof env !== "object") return null;
  if (typeof env.AI?.run === "function") return env.AI;
  const candidateKeys = new Set([
    "simply-kates-kitchen",
    ...Object.keys(env),
    ...Object.getOwnPropertyNames(env),
  ]);
  for (const key in env) candidateKeys.add(key);
  for (const key of candidateKeys) {
    if (key === "ASSETS") continue;
    const value = env[key];
    if (value && typeof value === "object" && typeof value.run === "function") {
      return value;
    }
  }
  return null;
}

export async function onRequest(context) {
  const { request, env } = context;

  const url = new URL(request.url);
  const hasPagesVapid = Boolean(
    typeof env?.VAPID_PUBLIC_KEY === "string" &&
      env.VAPID_PUBLIC_KEY.trim().length >= 40 &&
      typeof env?.VAPID_PRIVATE_KEY === "string" &&
      env.VAPID_PRIVATE_KEY.trim().length >= 20
  );
  const isPushRoute =
    url.pathname === "/api/push-key" || url.pathname === "/api/push";

  // Preferred $0 architecture: internal Cloudflare Service Binding (API_WORKER -> simply-kates-kitchen)
  // Keeps Workers AI + native Cloudflare rate limits private inside Cloudflare's edge with zero workers.dev exposure.
  // If VAPID keys are configured directly on Cloudflare Pages, handle /api/push* locally so Pages env vars work seamlessly.
  if (
    env?.API_WORKER &&
    typeof env.API_WORKER.fetch === "function" &&
    !(isPushRoute && hasPagesVapid)
  ) {
    return env.API_WORKER.fetch(request);
  }

  // Direct Pages Functions path: automatically discovers any Workers AI binding
  // (whether named `AI` or a custom dashboard name like `simply-kates-kitchen`).
  const aiBinding = findAiBinding(env);
  const enabled =
    env?.ENABLED === "false"
      ? "false"
      : env?.ENABLED === "true" || Boolean(aiBinding)
        ? "true"
        : "false";

  const effectiveEnv = {
    ...env,
    ...(aiBinding ? { AI: aiBinding } : {}),
    ENABLED: enabled,
    KITCHEN_ORIGIN:
      env?.KITCHEN_ORIGIN ||
      "https://simplykateskitchen.com,https://www.simplykateskitchen.com,https://simply-kates-kitchen.pages.dev,https://simplykateskitchen.shop,https://www.simplykateskitchen.shop",
    LIMITER: env?.LIMITER?.limit ? env.LIMITER : fallbackLimiter,
    ADMIN_LIMITER: env?.ADMIN_LIMITER?.limit ? env.ADMIN_LIMITER : fallbackLimiter,
  };

  return worker.fetch(request, effectiveEnv);
}
