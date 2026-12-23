import React, { useEffect, useRef } from "react";
import { funnel } from "../../lib/growth";
export function Campaigns({
  rows,
  link,
  name,
}: {
  rows: Record<string, any>[];
  link: string;
  name: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const valid = /^[a-z][a-z0-9_-]{0,39}$/.test(name);
  const [ready, set] = React.useState("");
  useEffect(() => {
    if (!valid) return;
    let active = true;
    import("../../vendor/qrcode.mjs")
      .then(({ default: qr }) => {
        if (!active || !canvas.current) return;
        const node = canvas.current;
        const code = qr(0, "M");
        code.addData(link);
        code.make();
        const n = code.getModuleCount(),
          size = 16;
        node.width = node.height = (n + 8) * size;
        const ctx = node.getContext("2d")!;
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, node.width, node.height);
        ctx.fillStyle = "#000";
        for (let y = 0; y < n; y++)
          for (let x = 0; x < n; x++)
            if (code.isDark(y, x))
              ctx.fillRect((x + 4) * size, (y + 4) * size, size, size);
        set(link);
      })
      .catch(() => set("error"));
    return () => {
      active = false;
    };
  }, [link, valid]);
  const grouped = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = (r.campaign || "Untagged") + " · " + r.source;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(r);
  }
  const summary = funnel(rows);
  return (
    <div className="space-y-4 text-sm text-white">
      <p>
        Give each gym or pop-up a distinct campaign name, such as
        gym_east_january. Choose QR for printed signs. A visit counts when the
        link opens and tracking is enabled.
      </p>
      {valid ? (
        <>
          <canvas
            ref={canvas}
            className="w-52 max-w-full"
            aria-label="QR code for campaign link"
            hidden={ready !== link}
          />
          <button
            className="underline"
            disabled={ready !== link}
            onClick={() => {
              const a = document.createElement("a");
              a.download = name + ".png";
              a.href = canvas.current!.toDataURL("image/png");
              a.click();
            }}
          >
            {ready === "error" ? "QR unavailable" : "Download QR PNG"}
          </button>
        </>
      ) : (
        <p>Enter a campaign name starting with a letter.</p>
      )}
      <h4 className="font-bold">
        Campaign sessions · {summary.starts} checkout starts ·{" "}
        {summary.abandoned} possible abandonments
      </h4>
      <p>
        Abandoned means checkout interaction followed by 30 minutes without
        tracked activity or an order request in that session. Estimates use the
        current report filters and loaded events. Orders are requests, not
        verified payments.
      </p>
      <div className="overflow-auto max-h-96">
        <table className="whitespace-nowrap text-left [&_th]:p-2 [&_td]:p-2">
          <thead>
            <tr>
              {[
                "Campaign · source",
                "Visits",
                "Signups",
                "Starts",
                "Orders",
                "Abandoned",
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...grouped].map(([label, list]) => {
              const f = funnel(list);
              return (
                <tr key={label}>
                  <td>{label}</td>
                  <td>{f.visits}</td>
                  <td>{f.signups}</td>
                  <td>{f.starts}</td>
                  <td>{f.orders}</td>
                  <td>{f.abandoned}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
