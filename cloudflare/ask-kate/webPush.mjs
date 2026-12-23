// Zero-dependency RFC 8291 (aes128gcm) + RFC 8292 (VAPID ES256) Web Push sender
// Built purely on Web Crypto API so it runs identically in Cloudflare Workers,
// Cloudflare Pages Functions, and Node.js 22+ unit tests.

const textEncoder = new TextEncoder();

const ALLOWED_PUSH_HOSTS = new Set([
  "fcm.googleapis.com",
  "web.push.apple.com",
  "updates.push.services.mozilla.com",
]);

const ALLOWED_PUSH_SUFFIXES = [
  ".push.apple.com",
  ".push.services.mozilla.com",
  ".notify.windows.com",
];

export const ALLOWED_PUSH_ROUTES = new Set([
  "home",
  "menu",
  "meal-prep",
  "events",
  "catering",
  "gallery",
  "gift-cards",
  "notifications",
  "about",
  "account",
  "admin",
]);

export function sanitizePushRoute(route) {
  if (typeof route === "string") {
    const cleaned = route.trim().replace(/^#?\/+/, "").split(/[?#]/)[0];
    if (ALLOWED_PUSH_ROUTES.has(cleaned)) return cleaned;
  }
  return "notifications";
}

export function base64UrlEncode(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function base64UrlDecode(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw new Error("Invalid base64url input");
  }
  const normalized = input.trim().replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function concatBytes(...chunks) {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

export function isAllowedPushEndpoint(endpoint) {
  if (typeof endpoint !== "string" || endpoint.length < 20 || endpoint.length > 1000) {
    return false;
  }
  let parsed;
  try {
    parsed = new URL(endpoint);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.port && parsed.port !== "443") return false;

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!hostname) return false;
  // Reject IPv4/IPv6 literals outright
  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname) || hostname.includes(":")) {
    return false;
  }
  if (ALLOWED_PUSH_HOSTS.has(hostname)) return true;
  return ALLOWED_PUSH_SUFFIXES.some(
    (suffix) => hostname.endsWith(suffix) && hostname.length > suffix.length
  );
}

export async function generateVapidKeyPair() {
  const keyPair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );
  const jwk = await crypto.subtle.exportKey("jwk", keyPair.privateKey);
  if (!jwk.x || !jwk.y || !jwk.d) {
    throw new Error("Failed to export P-256 VAPID JWK");
  }
  const xBytes = base64UrlDecode(jwk.x);
  const yBytes = base64UrlDecode(jwk.y);
  const uncompressedPub = concatBytes(Uint8Array.of(0x04), xBytes, yBytes);
  return {
    publicKey: base64UrlEncode(uncompressedPub),
    privateKey: jwk.d,
  };
}

async function importVapidPrivateKey(publicKeyB64Url, privateKeyB64Url) {
  const pubBytes = base64UrlDecode(publicKeyB64Url);
  if (pubBytes.length !== 65 || pubBytes[0] !== 0x04) {
    throw new Error("VAPID public key must be a 65-byte uncompressed P-256 key");
  }
  const x = base64UrlEncode(pubBytes.slice(1, 33));
  const y = base64UrlEncode(pubBytes.slice(33, 65));
  const dBytes = base64UrlDecode(privateKeyB64Url);
  if (dBytes.length !== 32) {
    throw new Error("VAPID private key must be a 32-byte P-256 scalar");
  }
  return crypto.subtle.importKey(
    "jwk",
    {
      kty: "EC",
      crv: "P-256",
      x,
      y,
      d: base64UrlEncode(dBytes),
      ext: true,
    },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
}

export async function createVapidAuthHeader({
  endpoint,
  publicKey,
  privateKey,
  subject = "mailto:simplykatesllc@gmail.com",
  expirationSeconds = 12 * 3600,
}) {
  const parsed = new URL(endpoint);
  const aud = parsed.origin;
  const safeSubject =
    typeof subject === "string" &&
    (subject.startsWith("mailto:") || subject.startsWith("https://"))
      ? subject.trim()
      : "mailto:simplykatesllc@gmail.com";

  const exp = Math.floor(Date.now() / 1000) + Math.min(Math.max(expirationSeconds, 300), 24 * 3600);
  const headerB64 = base64UrlEncode(textEncoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claimsB64 = base64UrlEncode(
    textEncoder.encode(JSON.stringify({ aud, exp, sub: safeSubject }))
  );
  const signingInput = `${headerB64}.${claimsB64}`;

  const signingKey = await importVapidPrivateKey(publicKey, privateKey);
  const signature = new Uint8Array(
    await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      signingKey,
      textEncoder.encode(signingInput)
    )
  );
  const jwt = `${signingInput}.${base64UrlEncode(signature)}`;
  return `vapid t=${jwt}, k=${publicKey.trim()}`;
}

async function hmacSha256(keyBytes, dataBytes) {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes.length > 0 ? keyBytes : new Uint8Array(32),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, dataBytes));
}

async function hkdfExtract(salt, ikm) {
  return hmacSha256(salt, ikm);
}

async function hkdfExpand(prk, info, length) {
  if (length > 32) {
    throw new Error("hkdfExpand supports up to 32 bytes");
  }
  const okm = await hmacSha256(prk, concatBytes(info, Uint8Array.of(0x01)));
  return okm.slice(0, length);
}

export async function encryptWebPushPayload({
  payload,
  userPublicKeyB64Url,
  userAuthB64Url,
}) {
  const uaPublic = base64UrlDecode(userPublicKeyB64Url);
  if (uaPublic.length !== 65 || uaPublic[0] !== 0x04) {
    throw new Error("Invalid subscriber p256dh key");
  }
  const authSecret = base64UrlDecode(userAuthB64Url);
  if (authSecret.length !== 16) {
    throw new Error("Invalid subscriber auth secret");
  }

  const ephemeral = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"]
  );
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ephemeral.publicKey));
  const uaKey = await crypto.subtle.importKey(
    "raw",
    uaPublic,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "ECDH", public: uaKey },
      ephemeral.privateKey,
      256
    )
  );

  // RFC 8291 Section 3.3 Key Derivation
  const prkKey = await hkdfExtract(authSecret, ecdhSecret);
  const keyInfo = concatBytes(textEncoder.encode("WebPush: info\0"), uaPublic, asPublic);
  const ikm = await hkdfExpand(prkKey, keyInfo, 32);

  // RFC 8188 aes128gcm Content Encryption
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hkdfExtract(salt, ikm);
  const cek = await hkdfExpand(prk, textEncoder.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdfExpand(prk, textEncoder.encode("Content-Encoding: nonce\0"), 12);

  const payloadBytes =
    typeof payload === "string"
      ? textEncoder.encode(payload)
      : textEncoder.encode(JSON.stringify(payload));
  if (payloadBytes.length > 3500) {
    throw new Error("Push payload exceeds 3500-byte safety limit");
  }

  // Final record delimiter 0x02 per RFC 8188
  const paddedPlaintext = concatBytes(payloadBytes, Uint8Array.of(0x02));
  const aesKey = await crypto.subtle.importKey(
    "raw",
    cek,
    { name: "AES-GCM" },
    false,
    ["encrypt"]
  );
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aesKey, paddedPlaintext)
  );

  // Header: salt (16) || rs (4, BE uint32 = 4096) || idlen (1 = 65) || keyid (65)
  const recordSize = new Uint8Array(4);
  new DataView(recordSize.buffer).setUint32(0, 4096, false);
  const header = concatBytes(salt, recordSize, Uint8Array.of(asPublic.length), asPublic);
  return concatBytes(header, ciphertext);
}

export async function sendWebPush({
  subscription,
  payload,
  vapidPublicKey,
  vapidPrivateKey,
  vapidSubject = "mailto:simplykatesllc@gmail.com",
  ttl = 86400,
  urgency = "normal",
  fetchImpl = fetch,
}) {
  if (!subscription || !isAllowedPushEndpoint(subscription.endpoint)) {
    return { ok: false, status: 400, expired: false, reason: "invalid_endpoint" };
  }
  if (typeof subscription.p256dh !== "string" || typeof subscription.auth !== "string") {
    return { ok: false, status: 400, expired: false, reason: "invalid_keys" };
  }

  let encryptedBody;
  let authorization;
  try {
    encryptedBody = await encryptWebPushPayload({
      payload,
      userPublicKeyB64Url: subscription.p256dh,
      userAuthB64Url: subscription.auth,
    });
    authorization = await createVapidAuthHeader({
      endpoint: subscription.endpoint,
      publicKey: vapidPublicKey,
      privateKey: vapidPrivateKey,
      subject: vapidSubject,
    });
  } catch {
    return { ok: false, status: 400, expired: false, reason: "encryption_failed" };
  }

  const safeUrgency = ["very-low", "low", "normal", "high"].includes(urgency)
    ? urgency
    : "normal";

  try {
    const response = await fetchImpl(subscription.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Encoding": "aes128gcm",
        TTL: String(Math.min(Math.max(Number(ttl) || 86400, 60), 2419200)),
        Urgency: safeUrgency,
        Authorization: authorization,
      },
      body: encryptedBody,
    });

    return {
      ok: response.ok,
      status: response.status,
      expired: response.status === 404 || response.status === 410,
    };
  } catch {
    return { ok: false, status: 502, expired: false, reason: "network_error" };
  }
}
