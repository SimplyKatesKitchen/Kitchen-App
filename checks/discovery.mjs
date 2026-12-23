import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import {host} from "./hosts.mjs";
const base=host(process.env.KITCHEN_URL);
const config = JSON.parse(readFileSync("firebase-applet-config.json"));
const db =
  "https://firestore.googleapis.com/v1/projects/" +
  config.projectId +
  "/databases/" +
  config.firestoreDatabaseId +
  "/documents";
const test = process.argv.includes("--test");
async function records() {
  if (test)
    return ["published", "draft", "published"].map((status, i) => ({
      name: "doc/" + i,
      fields: {
        name: { stringValue: "Soup <script> & rice" },
        status: { stringValue: status },
        isDevelopmentSample: { booleanValue: i === 2 },
      },
    }));
  const response = await fetch(db + ":runQuery", {
    method: "POST",
    signal: AbortSignal.timeout(20000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "menuItems" }],
        select: {
          fields: [
            "name",
            "description",
            "category",
            "status",
            "imageUrl",
            "isDevelopmentSample",
          ].map((fieldPath) => ({ fieldPath })),
        },
        where: {
          fieldFilter: {
            field: { fieldPath: "status" },
            op: "EQUAL",
            value: { stringValue: "published" },
          },
        },
      },
    }),
  });
  if (!response.ok) throw Error("Menu query " + response.status);
  const data = await response.json();
  assert(
    data.length && data.every((r) => !r.error && (r.document || r.readTime)),
  );
  return data.flatMap((r) => (r.document ? [r.document] : []));
}
async function location() {
  if (test) return "Test & Town";
  const r = await fetch(
    db + "/siteConfig/business?mask.fieldPaths=serviceArea",
    { signal: AbortSignal.timeout(15000) },
  );
  if (r.status === 404) return "";
  if (!r.ok) throw Error("Business settings " + r.status);
  return (await r.json()).fields?.serviceArea?.stringValue?.trim() || "";
}
const area = await location();
const esc = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const json = (o) => JSON.stringify(o).replaceAll("<", "\\u003c");
const brand = "Simply Kate’s";
const provider = {
  "@type": "FoodEstablishment",
  name: brand,
  url: base,
  ...(area ? { areaServed: area } : {}),
};
const pages = new Map();
const fallback =
  base +
  "assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_17_PM_eab90898.webp";
const links =
  '<nav><a href="' +
  base +
  'discover/menu/">Weekly menu</a> · <a href="' +
  base +
  'discover/catering/">Catering</a> · <a href="' +
  base +
  'discover/meal-prep/">Meal prep</a></nav>';
function page(
  path,
  name,
  description,
  action,
  route,
  schema,
  extra = "",
  image = fallback,
) {
  const url = base + "discover/" + path + "/";
  const title = esc(name + (area ? " • " + area : "") + " | " + brand);
  const desc = esc(description);
  const img = esc(image);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${title}</title><link rel="canonical" href="${url}"><meta name="description" content="${desc}">
 <meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:url" content="${url}"><meta property="og:description" content="${desc}"><meta property="og:image" content="${img}">
 <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${desc}"><meta name="twitter:image" content="${img}">
 <script type="application/ld+json">${json({ "@context": "https://schema.org", name, url, description, image, ...schema })}</script>
 <style>body{background:#fff6f8;color:#301923;font:17px/1.6 system-ui;margin:3rem auto;max-width:640px;padding:0 5%;overflow-wrap:anywhere}a{color:#982043}h1,b{font:italic 2.5rem/1.1 Georgia}b{font-size:1.6rem}img{width:100%;max-height:340px;object-fit:cover;border-radius:22px;margin-top:1rem}.go{display:inline-block;background:#b3164c;color:white;padding:.8rem 1.4rem;border-radius:40px;text-decoration:none}nav{margin-top:2rem}</style></head>
 <body><main><b>${brand}</b><br><img src="${img}" alt=""><h1>${esc(name)}</h1><p>${desc}</p>${area ? "<p>Service area · " + esc(area) + "</p>" : ""}
 <a class="go" href="${base}#/${route}">${action} →</a>${extra}</main>${links}</body></html>`;
  assert(!pages.has(path));
  pages.set(path, html);
}
let list = "";
for (const { fields: f, name: id } of await records()) {
  if (
    f.status?.stringValue !== "published" ||
    f.isDevelopmentSample?.booleanValue
  )
    continue;
  const name = f.name?.stringValue?.trim();
  if (!name) continue;
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 55) || "meal";
  const path =
    "meals/" +
    slug +
    "-" +
    createHash("sha256").update(id).digest("hex").slice(0, 12);
  const raw = f.imageUrl?.stringValue || "";
  const image = /^https:\/\/[^\s]+$/i.test(raw)
    ? raw
    : raw.startsWith("/assets/")
      ? base + raw.slice(1)
      : fallback;
  page(
    path,
    name,
    f.description?.stringValue ||
      "Explore this selection from our rotating menu.",
    "Check availability and order",
    "menu",
    {
      "@type": "MenuItem",
      inMenu: { "@type": "Menu", url: base + "discover/menu/" },
    },
    "<p>Selections change weekly. Check current prices, pickup options and availability in the app.</p>",
    image,
  );
  list +=
    '<li><a href="' +
    base +
    "discover/" +
    path +
    '/">' +
    esc(name) +
    "</a></li>";
}
page(
  "menu",
  "Weekly menu",
  "Browse Simply Kate’s rotating selections. Open the live menu for current prices and pickup windows.",
  "Open live menu",
  "menu",
  { "@type": "Menu", provider },
  list
    ? "<ul>" + list + "</ul>"
    : "<p>Check the app for the next menu release.</p>",
);
page(
  "catering",
  "Custom catering",
  "Planning a party or an office lunch? Send your event date, location, guest count and food preferences to Kate for a custom quote. Your booking is confirmed separately.",
  "Request catering",
  "catering",
  { "@type": "Service", provider },
  "",
  base +
    "assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_07_PM_ee903aa4.webp",
);
page(
  "meal-prep",
  "Weekly meal prep",
  "Plan your week around prepared meals. Review current meal plans, select your preferences and check the pickup schedule before ordering.",
  "Explore meal plans",
  "meal-prep",
  { "@type": "Service", provider },
);
const urls = [
  base,
  ...Array.from(pages.keys(), (p) => base + "discover/" + p + "/"),
];
const map =
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  urls.map((url) => "<url><loc>" + url + "</loc></url>").join("") +
  "</urlset>";
assert(!map.includes("#"));
if (test) {
  assert.equal(pages.size, 4);
  assert(list.includes("&lt;script&gt;"));
  assert(!list.includes("<script>"));
  for (const html of pages.values())
    JSON.parse(html.match(/ld\+json">(.*?)<\/script>/s)[1]);
} else {
  for (const [key, html] of pages) {
    const dir = "dist/discover/" + key;
    mkdirSync(dir, { recursive: true });
    writeFileSync(dir + "/index.html", html);
  }
  let home = readFileSync("dist/index.html", "utf8");
  for (const [key, token] of [
    ["google-site-verification", process.env.GOOGLE_VERIFICATION],
    ["msvalidate.01", process.env.BING_VERIFICATION],
  ]) {
    if (token) {
      assert(/^[\w-]+$/.test(token));
      home = home.replace(
        "</head>",
        '<meta name="' + key + '" content="' + token + '"></head>',
      );
    }
  }
  home = home
    .replace('<div id="root"></div>', '<div id="root">' + links + "</div>")
    .replace(
      '"@type": "FoodEstablishment",',
      () => '"@type": "FoodEstablishment", "hasMenu": "' +
        base +
        'discover/menu/", ' +
        (area ? '"areaServed": ' + json(area) + "," : ""),
    );
  assert(home.includes("discover/menu/"));
  writeFileSync("dist/index.html", home);
  writeFileSync("dist/sitemap.xml", map);
  writeFileSync("dist/kitchen-sitemap.xml", map);
}
console.log(urls.length, "public URLs");
