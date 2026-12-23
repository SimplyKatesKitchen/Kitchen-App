import { pacificStart, capacity } from "../../lib/capacity";
import { query, where } from "firebase/firestore";
import React, { useState } from "react";
import {
  getCountFromServer,
  collection,
  doc,
  getDocFromServer,
} from "firebase/firestore";
import { auth, db, firebaseConfig } from "../../lib/firebase";
import {
  capture,
  collections,
  openBackup,
  seal,
  singles,
} from "../../lib/recovery";
import { ASK_KATE_CONFIG } from "../../lib/askKateAdapter";
import { useAppData } from "../../context/AppDataContext";
const btn =
  "min-h-[42px] px-4 py-2 rounded-full bg-[#C91852] hover:bg-[#A51141] transition-colors text-white text-xs font-semibold disabled:opacity-50";
const field =
  "w-full min-h-[42px] border border-[#EBC8D3] bg-[#FCF7F6] rounded-xl px-3 py-2 text-sm text-[#1B1718]";
const { projectId, firestoreDatabaseId } = firebaseConfig;
export default function Recovery() {
  const { adminHealth } = useAppData();
  const [busy, lock] = useState(false),
    [result, say] = useState(""),
    [key, password] = useState(""),
    [again, repeat] = useState(""),
    [file, choose] = useState<File>(),
    [usage, setUsage] = useState("");
  const [volume, measure] = useState<number | null>(null);
  const [failed, fail] = useState(false);
  React.useEffect(() => {
    let active = true;
    async function sample() {
      if (document.hidden) return;
      const since = pacificStart();
      try {
        const counts = await Promise.all(
          ["traffic", "activity", "receipts", "orders"].map((name) =>
            getCountFromServer(
              query(
                collection(db, name),
                where(name === "orders" ? "createdAt" : "at", ">=", since),
              ),
            ),
          ),
        );
        if (active) {
          measure(counts.reduce((n, x) => n + x.data().count, 0));
          fail(false);
        }
      } catch {
        if (active) fail(true);
      }
    }
    void sample();
    const timer = setInterval(sample, 15 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  const high = volume !== null && capacity(volume, 20000).warning;
  const warnings = Object.entries(adminHealth)
    .filter(([, x]) => x.error || x.truncated)
    .map(([k]) => k);
  const health = async () => {
    const check = async (url: URL, worker = false) => {
      const r = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) throw Error();
      if (worker) {
        const x = await r.json();
        if (!x.configured || !x.adminAi) throw Error();
      }
    };
    const services = ["Firestore", "AI Worker", "Site"];
    const results = await Promise.allSettled([
      getDocFromServer(doc(db, "siteConfig", "business")),
      ASK_KATE_CONFIG.endpoint
        ? check(new URL("/api/health", ASK_KATE_CONFIG.endpoint), true)
        : Promise.reject(),
      check(new URL("index.html", document.baseURI)),
    ]);
    return results
      .map(
        (v, i) =>
          services[i] +
          (v.status === "fulfilled" ? " reachable" : " check failed"),
      )
      .join(" · ");
  };
  async function run(mode: "check" | "export" | "verify" | "size") {
    const uid = auth.currentUser?.uid;
    const check = () => {
      if (!uid || auth.currentUser?.uid !== uid) throw Error();
    };
    lock(true);
    say("Working…");
    try {
      check();
      if (mode === "check") return say(await health());
      if (mode === "size") {
        let documents = singles.length;
        for (const c of collections) {
          check();
          documents += Math.max(
            1,
            (await getCountFromServer(collection(db, c))).data().count,
          );
        }
        return say(
          "One backup would use roughly " +
            documents.toLocaleString() +
            " document reads (" +
            (documents / 500).toFixed(1) +
            "% of a 50,000-read reference day). Excludes index and rule reads. This is not remaining quota.",
        );
      }
      if (mode === "verify") {
        if (!file) return say("Choose your encrypted file first.");
        const data = await openBackup(
          file,
          key,
          projectId,
          firestoreDatabaseId,
        );
        check();
        say(
          "Verified " +
            data.records.length +
            " records from " +
            data.created +
            ". No records changed.",
        );
      } else {
        if (key.length < 16 || key !== again)
          return say("Use matching passphrases of at least 16 characters.");
        const data = await capture(db, projectId, firestoreDatabaseId, check);
        const blob = await seal(data, key);
        const restored = await openBackup(
          blob,
          key,
          projectId,
          firestoreDatabaseId,
        );
        check();
        if (restored.records.length !== data.records.length) throw Error();
        const a = document.createElement("a");
        a.download = "kitchen-" + data.created.replace(/:/g, "-") + ".skbk";
        a.href = URL.createObjectURL(blob);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        say(
          "Download requested for " +
            data.records.length +
            " encrypted records. Verify the saved file below.",
        );
      }
    } catch {
      say(
        mode === "verify"
          ? "Verification failed. Check the file, project and passphrase."
          : "Action failed. Check access, quota and connectivity. No partial backup was issued.",
      );
    } finally {
      lock(false);
      if (mode === "export" || mode === "verify") {
        password("");
        repeat("");
      }
    }
  }
  return (
    <details className="bg-white border border-[#EBC8D3] rounded-3xl p-5 sm:p-6 text-sm text-[#1B1718] space-y-4">
      <summary className="cursor-pointer text-2xl font-display font-semibold">
        System health & recovery{" "}
        {high ? " · High volume" : failed ? " · Usage unavailable" : ""}
      </summary>
      <p role={high ? "alert" : "status"}>
        {failed
          ? "Usage unavailable. Check Firebase."
          : volume === null
            ? "Checking activity…"
            : volume.toLocaleString() +
              " new traffic, activity, receipt and order records since midnight Pacific. " +
              capacity(volume, 20000).percent +
              "% of a 20,000-write reference day. Updates every 15 minutes while this page is visible. Excludes edits and other collections. Check Firebase for actual use."}
      </p>
      {high && (
        <p role="alert">
          High volume. Check provider limits before additional writes.
        </p>
      )}
      {warnings.length > 0 && (
        <p role="alert">
          Incomplete dashboard data · {warnings.join(", ")}. Verify before
          fulfillment.
        </p>
      )}
      <p>
        Checks use live requests. An AI configuration check does not send a
        chat.
      </p>
      <button className={btn} disabled={busy} onClick={() => run("check")}>
        Check services
      </button>{" "}
      <button className={btn} disabled={busy} onClick={() => run("size")}>
        Estimate backup reads
      </button>
      <p>
        <a
          className="underline"
          target="_blank"
          rel="noreferrer"
          href={
            "https://console.firebase.google.com/project/" +
            projectId +
            "/firestore/usage"
          }
        >
          Firebase usage
        </a>{" "}
        ·{" "}
        <a
          className="underline"
          target="_blank"
          rel="noreferrer"
          href="https://dash.cloudflare.com/"
        >
          Cloudflare usage
        </a>{" "}
        ·{" "}
        <a
          className="underline"
          target="_blank"
          rel="noreferrer"
          href="https://github.com/SimplyKatesKitchen/Kitchen-App/actions"
        >
          Uptime checks
        </a>
      </p>
      <label>
        Enter today’s Firestore reads from Firebase (manual check)
        <input
          className={field}
          type="number"
          min="0"
          value={usage}
          onChange={(e) => setUsage(e.target.value)}
        />
      </label>
      {usage && (
        <p role="status">
          {(+usage / 500).toFixed(1)}% of the 50,000 free daily read allowance
          if applicable.{" "}
          {+usage >= 40000
            ? "High usage. Defer large reports and backups."
            : ""}
        </p>
      )}
      <h3 className="font-bold">Encrypted business backup</h3>
      <p>
        Run during a quiet period. Reads full business collections including
        private notes, orders and customer data in sequence. Excludes
        authentication, admin access, traffic and external files. Keep the
        download private and store the passphrase separately. Lost passphrases
        cannot be reset.
      </p>
      <input
        className={field}
        aria-label="Backup passphrase"
        type="password"
        autoComplete="new-password"
        placeholder="Passphrase · 16+ characters"
        value={key}
        onChange={(e) => password(e.target.value)}
      />
      <input
        className={field}
        aria-label="Repeat backup passphrase"
        type="password"
        autoComplete="new-password"
        placeholder="Repeat for export only"
        value={again}
        onChange={(e) => repeat(e.target.value)}
      />
      <button disabled={busy} className={btn} onClick={() => run("export")}>
        Download encrypted backup
      </button>
      <p>
        Verify locally by entering the passphrase above and selecting a saved
        file. Verification does not restore or upload records.
      </p>
      <input
        type="file"
        aria-label="Saved encrypted backup"
        className="max-w-full"
        accept=".skbk"
        onChange={(e) => choose(e.target.files?.[0])}
      />
      <button className={btn} disabled={busy} onClick={() => run("verify")}>
        Verify file
      </button>
      <p role="status" className="font-semibold">
        {result}
      </p>
    </details>
  );
}
