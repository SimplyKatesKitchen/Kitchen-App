import { readFileSync } from "node:fs";
const config = JSON.parse(readFileSync("firebase-applet-config.json", "utf8"));
const site = "https://simplykateskitchen.github.io/Kitchen-App/";
const origin = new URL(site).origin;
const checks = {
  Storefront: async () => {
    const html = await (await get(site)).text();
    const entry = html.match(/src="(\/Kitchen-App\/assets\/index-[^"]+\.js)"/);
    if (!entry || !html.includes("Simply Kate"))
      throw Error("Unexpected site markup");
    const js = await get(origin + entry[1]);
    if (!js.headers.get("content-type")?.includes("javascript"))
      throw Error("Missing application bundle");
    await js.body?.cancel();
    const manifest = await (await get(site + "manifest.webmanifest")).json();
    if (manifest.start_url !== "/Kitchen-App/")
      throw Error("Invalid app launch path");
  },
  Worker: async () => {
    const result = await (
      await get(
        "https://simply-kates-ask-kate.mynewline2025s.workers.dev/api/health",
        { Origin: origin },
      )
    ).json();
    if (!result.configured || !result.adminAi)
      throw Error("Assistant configuration incomplete");
  },
  Firestore: async () => {
    // The settings document is optional. Run a read-only query allowed for signed-out visitors.
    const response = await fetch(
      "https://firestore.googleapis.com/v1/projects/" +
        config.projectId +
        "/databases/" +
        config.firestoreDatabaseId +
        "/documents:runQuery",
      {
        method: "POST",
        signal: AbortSignal.timeout(15000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "menuItems" }],
            select: { fields: [{ fieldPath: "status" }] },
            where: {
              fieldFilter: {
                field: { fieldPath: "status" },
                op: "EQUAL",
                value: { stringValue: "published" },
              },
            },
            limit: 1,
          },
        }),
      },
    );
    if (!response.ok) throw Error("HTTP " + response.status);
    const result = await response.json();
    if (
      !Array.isArray(result) ||
      !result.length ||
      result.some((r) => r.error || (!r.readTime && !r.document))
    )
      throw Error("Invalid menu query response");
  },
};
async function get(url, headers = {}) {
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error("HTTP " + response.status);
  return response;
}
await Promise.all(
  Object.entries(checks).map(async ([name, check]) => {
    for (let n = 1; n <= 3; n++) {
      try {
        await check();
        console.log(name + " OK");
        return;
      } catch (error) {
        if (n === 3) {
          process.exitCode = 1;
          console.error(name + " failed: " + error.message);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, n * 5000));
      }
    }
  }),
);
