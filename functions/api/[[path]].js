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

export async function onRequest(context) {
  const { request, env } = context;

  // Preferred $0 architecture: internal Cloudflare Service Binding (API_WORKER -> simply-kates-kitchen)
  // Keeps Workers AI + native Cloudflare rate limits private inside Cloudflare's edge with zero workers.dev exposure.
  if (env?.API_WORKER && typeof env.API_WORKER.fetch === "function") {
    return env.API_WORKER.fetch(request);
  }

  // Direct Pages Functions fallback when Workers AI is bound directly on the Cloudflare Pages project.
  const effectiveEnv = {
    ...env,
    KITCHEN_ORIGIN:
      env?.KITCHEN_ORIGIN ||
      "https://simply-kates-kitchen.pages.dev,https://simplykateskitchen.shop,https://www.simplykateskitchen.shop",
    LIMITER: env?.LIMITER?.limit ? env.LIMITER : fallbackLimiter,
    ADMIN_LIMITER: env?.ADMIN_LIMITER?.limit ? env.ADMIN_LIMITER : fallbackLimiter,
  };

  return worker.fetch(request, effectiveEnv);
}
