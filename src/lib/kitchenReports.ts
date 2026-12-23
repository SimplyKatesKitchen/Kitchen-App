import {
  collection,
  doc,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { entry, logRef } from "./operations";
import {
  report,
  shopping,
  round,
  topic,
  type Recipes,
  type Part,
} from "./kitchenMath";
import type { CustomerOrder } from "../types";
import { formatCurrencyCents as money } from "./validation";
export async function recipes() {
  const out: Recipes = Object.create(null);
  const docs = await getDocsFromServer(
    query(collection(db, "activity"), where("action", "==", "Recipe version")),
  );
  docs.forEach((d) => {
    const { target, version, parts } = d.data();
    if (version > (out[target]?.version || 0)) out[target] = { version, parts };
  });
  return out;
}
export function saveRecipe(id: string, version: number, parts: Part[]) {
  return setDoc(doc(db, "activity", "recipe_" + id + "_" + version), {
    ...entry("Recipe version", id),
    version,
    parts,
  });
}
export function recordGuide(q: string, engine: string) {
  void setDoc(logRef(), entry("Admin Guide", topic(q) + "_" + engine)).catch(
    () => {},
  );
}
export async function localReport(
  q: string,
  orders: CustomerOrder[],
  partial: boolean,
) {
  if (
    /campaign|marketing channel/i.test(q) &&
    /order|convert|conversion|perform|best/i.test(q)
  ) {
    const docs = await getDocsFromServer(
      query(collection(db, "traffic"), orderBy("at", "desc"), limit(2000)),
    );
    const tally = new Map<string, number>();
    docs.forEach((d) => {
      const x = d.data();
      if (x.kind === "order") {
        const k = x.campaign || "Untagged";
        tally.set(k, (tally.get(k) || 0) + 1);
      }
    });
    return (
      "Tracked order submissions by campaign across the latest " +
      docs.size +
      " visitor events (all dates, not verified payments): " +
      ([...tally]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([k, n]) => k + " × " + n)
        .join(", ") || "none")
    );
  }
  const prefix = partial ? "Partial order history. " : "";
  if (
    /grocery|shopping list|ingredients?.*(need|require|prep)|need.*ingredients?/i.test(
      q,
    )
  ) {
    const prep = orders.filter(
      (o) =>
        ["confirmed", "preparing"].includes(o.status) &&
        (o.paymentStatus.startsWith("paid_") ||
          (!o.hasUnpricedItems &&
            o.subtotalCents === 0 &&
            !!o.promoId &&
            o.paymentStatus === "unpaid")),
    );
    const r = shopping(prep, await recipes());
    return (
      prefix +
      "Current confirmed and preparing orders across all events (" +
      prep.length +
      "): " +
      (r.list
        .map((x) => x.name + " " + round(x.qty) + " " + x.unit)
        .join(", ") || "no quantities") +
      ". " +
      (r.partial ? "Incomplete cost. " : "") +
      "Known cost: " +
      money(r.cents) +
      (r.missing.length ? " · Missing recipes: " + r.missing.join(", ") : "")
    );
  }
  const result = report(q, orders);
  return result ? prefix + result : undefined;
}
