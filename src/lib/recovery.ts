import {
  Timestamp,
  collection,
  getDocsFromServer,
  getDocFromServer,
  doc,
  type Firestore,
} from "firebase/firestore";

export const collections = [
  "users",
  "orders",
  "paymentLinks",
  "receipts",
  "giftCards",
  "events",
  "eventRsvps",
  "menuItems",
  "mealPrepPlans",
  "mealPrepSubscriptions",
  "cateringInquiries",
  "announcements",
  "reviews",
  "staffNotes",
  "promoCodes",
  "rewardsAccounts",
  "rewardAwards",
  "mediaAssets",
  "activity",
];
export const singles = ["operations/live", "siteConfig/business"];
export type Snapshot = {
  created: string;
  project: string;
  database: string;
  records: [string, Record<string, unknown>][];
};
export async function capture(
  db: Firestore,
  project: string,
  database: string,
  check: () => void,
) {
  const snap: Snapshot = {
    created: new Date().toISOString(),
    project,
    database,
    records: [],
  };
  for (const path of singles) {
    check();
    const d = await getDocFromServer(doc(db, path));
    if (d.exists()) snap.records.push([path, d.data()]);
  }
  for (const c of collections) {
    check();
    const rows = await getDocsFromServer(collection(db, c));
    rows.forEach((d) => snap.records.push([d.ref.path, d.data()]));
  }
  check();
  return snap;
}
const text = new TextEncoder();
const magic = text.encode("SKBK01");
async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  if (password.length < 16) throw Error("Longer passphrase needed");
  const source = await crypto.subtle.importKey(
    "raw",
    text.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    source,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
function encode(value: any): any {
  if (value instanceof Timestamp)
    return ["t", value.seconds, value.nanoseconds];
  if (Array.isArray(value)) return ["a", value.map(encode)];
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean" ||
    Number.isFinite(value)
  )
    return value;
  if (
    value &&
    typeof value === "object" &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    return ["m", Object.entries(value).map(([k, v]) => [k, encode(v)])];
  throw Error("Unsupported record value");
}
function decode(v: any): any {
  if (!Array.isArray(v)) return v;
  if (v[0] === "t") return new Timestamp(v[1], v[2]);
  if (v[0] === "a") return v[1].map(decode);
  if (v[0] === "m")
    return Object.fromEntries(
      v[1].map(([k, d]: [string, unknown]) => [k, decode(d)]),
    );
  throw Error("Invalid format");
}
export async function seal(snap: Snapshot, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await derive(password, salt),
    text.encode(JSON.stringify(encode(snap))),
  );
  return new Blob([magic, salt, iv, bytes], {
    type: "application/octet-stream",
  });
}
export async function openBackup(
  file: Blob,
  password: string,
  project: string,
  database: string,
) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!magic.every((v, i) => v === bytes[i])) throw Error("Invalid file");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.slice(22, 34) },
    await derive(password, bytes.slice(6, 22)),
    bytes.slice(34),
  );
  const snap: Snapshot = decode(JSON.parse(new TextDecoder().decode(plain)));
  if (
    snap.project !== project ||
    snap.database !== database ||
    !Array.isArray(snap.records)
  )
    throw Error("Wrong database");
  const seen = new Set();
  for (const [path] of snap.records) {
    const [c, id, ...extra] = path.split("/");
    if (
      !id ||
      extra.length ||
      seen.has(path) ||
      (!collections.includes(c) && !singles.includes(path))
    )
      throw Error("Unexpected path");
    seen.add(path);
  }
  return snap;
}
