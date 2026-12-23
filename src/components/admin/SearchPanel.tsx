import React, { useState } from "react";
import { GoogleAuthProvider, reauthenticateWithPopup } from "firebase/auth";
import { auth } from "../../lib/firebase";
const site = (import.meta.env?.VITE_KITCHEN_URL || 'https://simply-kates-kitchen.mynewline2025s.workers.dev/');
const property = encodeURIComponent(site);
type Result = {
  keys?: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};
export function SearchPanel({
  sources,
}: {
  sources: { label: string; count: number }[];
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<{
    total?: Result;
    queries: Result[];
    start: string;
    end: string;
  }>();
  async function connect() {
    const user = auth.currentUser;
    if (!user || busy) return;
    setBusy(true);
    setMessage("");
    setReport(undefined);
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope("https://www.googleapis.com/auth/webmasters.readonly");
      if (user.email) provider.setCustomParameters({ login_hint: user.email });
      const result = await reauthenticateWithPopup(user, provider);
      const token =
        GoogleAuthProvider.credentialFromResult(result)?.accessToken;
      if (!token || auth.currentUser?.uid !== user.uid) throw Error();
      const date = (offset: number) =>
        new Intl.DateTimeFormat("sv-SE", {
          timeZone: "America/Los_Angeles",
        }).format(Date.now() - offset * 86400000);
      const start = date(30),
        end = date(3);
      async function query(byTerm: boolean): Promise<Result[]> {
        const response = await fetch(
          "https://www.googleapis.com/webmasters/v3/sites/" +
            property +
            "/searchAnalytics/query",
          {
            method: "POST",
            cache: "no-store",
            signal: AbortSignal.timeout(15000),
            headers: {
              Authorization: "Bearer " + token,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              startDate: start,
              endDate: end,
              dimensions: byTerm ? ["query"] : [],
              rowLimit: byTerm ? 10 : 1,
            }),
          },
        );
        if (!response.ok) throw Error(String(response.status));
        return (await response.json()).rows || [];
      }
      const [totals, queries] = await Promise.all([query(false), query(true)]);
      if (auth.currentUser?.uid === user.uid)
        setReport({ total: totals[0], queries, start, end });
    } catch (e) {
      setMessage(
        e instanceof Error && e.message === "403"
          ? "Access denied. Check property verification, account permissions and Search Console API activation."
          : "Could not load Search Console. Allow pop-ups and approve read-only access with your signed-in Google account.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="bg-white/10 rounded-xl p-4 space-y-3">
      <summary className="cursor-pointer font-semibold">
        Search performance
      </summary>
      <p>Tracked visits under the current filters, including tagged links</p>
      <div className="flex flex-wrap gap-4">
        {["Google", "Bing", "DuckDuckGo"].map((name) => (
          <span key={name}>
            {name} ·{" "}
            {sources
              .filter((s) => s.label.toLowerCase() === name.toLowerCase())
              .reduce((n, v) => n + v.count, 0)}
          </span>
        ))}
      </div>
      <p>
        Google Search Console · Entire site, 28 days ending three days ago.
        Requires separate read-only consent and property access.
      </p>
      <button
        type="button"
        className="rounded-full bg-white text-black px-4 py-2"
        disabled={busy}
        onClick={connect}
      >
        {busy ? "Connecting…" : "Load Google search data"}
      </button>
      <p role="status">{message}</p>
      {report && (
        <>
          <p>
            {report.start} – {report.end}
          </p>
          {report.total ? (
            <>
              <p>
                {report.total.clicks} clicks · {report.total.impressions}{" "}
                impressions · {(report.total.ctr * 100).toFixed(1)}% CTR ·{" "}
                {report.total.position.toFixed(1)} average position
              </p>
              <h3>Top reported queries by clicks</h3>
              {report.queries.map((r, i) => (
                <p className="break-words" key={i}>
                  {r.keys?.[0]} · {r.clicks} clicks · {r.impressions}{" "}
                  impressions
                </p>
              ))}
            </>
          ) : (
            <p>No data returned for this period.</p>
          )}
        </>
      )}
      <div className="flex gap-4 flex-wrap underline">
        <a
          target="_blank"
          rel="noreferrer"
          href={
            "https://search.google.com/search-console?resource_id=" + property
          }
        >
          Search Console
        </a>
        <a
          target="_blank"
          rel="noreferrer"
          href="https://www.bing.com/webmasters/"
        >
          Bing Webmaster Tools
        </a>
        <a href={site + "sitemap.xml"} target="_blank" rel="noreferrer">
          Sitemap
        </a>
      </div>
    </details>
  );
}
