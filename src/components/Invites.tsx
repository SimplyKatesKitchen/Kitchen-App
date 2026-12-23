import React, { useEffect, useState } from "react";
import { inviteCode, validCode } from "../lib/growth";
export function incoming() {
  const value =
    new URLSearchParams(location.search).get("invite")?.toUpperCase() || "";
  return validCode(value) ? value : "";
}
export function Invites({ uid }: { uid: string }) {
  const [code, set] = useState(""),
    [msg, say] = useState("");
  useEffect(() => {
    let active = true;
    inviteCode(uid)
      .then((c) => {
        if (active) set(c);
      })
      .catch(() => say("Invite link unavailable."));
    return () => {
      active = false;
    };
  }, [uid]);
  const url =
    location.origin +
    location.pathname +
    "?utm_source=referral&utm_campaign=friends&invite=" +
    code +
    "#/menu";
  return (
    <details className="mt-5 text-sm space-y-3">
      <summary className="cursor-pointer font-bold">
        Invite a friend · Birthday rewards
      </summary>
      <p>
        Friends can enter your code at checkout on their first signed-in paid
        order. Kate reviews referrals before awarding points.
      </p>
      {code && (
        <>
          <b>{code}</b>
          <input
            readOnly
            aria-label="Your invitation link"
            value={url}
            onFocus={(e) => e.target.select()}
            className="rounded-lg bg-white text-black w-full p-2"
          />
          <button
            className="underline mr-4"
            onClick={() =>
              navigator.clipboard
                ?.writeText(url)
                .then(() => say("Copied."))
                .catch(() => say("Select the link to copy."))
            }
          >
            Copy invite
          </button>
          {navigator.share && (
            <button
              className="underline"
              onClick={() =>
                navigator.share({ title: "Simply Kate’s", url }).catch(() => {})
              }
            >
              Share
            </button>
          )}
        </>
      )}
      <span role="status">{msg}</span>
      <p>
        Ordering during your birthday month? Request a birthday review at
        checkout. One approved birthday reward per calendar year. No birth date
        required in the app.
      </p>
    </details>
  );
}
