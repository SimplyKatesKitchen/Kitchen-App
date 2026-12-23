import React, { useMemo, useState } from 'react';
import {
  collection,
  getDocsFromServer,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { entry, logRef } from '../../lib/operations';
import { recipes } from '../../lib/kitchenReports';
import { round, type Recipes } from '../../lib/kitchenMath';
import { formatCurrencyCents as money } from '../../lib/validation';
import { today } from '../../lib/fulfillment';
import { plan } from '../../lib/planning';
import { useAppData } from '../../context/AppDataContext';

type Supply = {
  name: string;
  unit: string;
  onHand: number;
  waste: number;
  vendor: string;
  day: string;
};

const field =
  'rounded-xl border border-[#EBC8D3] p-2.5 w-full bg-[#FCF9F7] text-sm text-[#1B1718] min-h-[42px]';

function daysSince(isoDay: string, refDay: string): number {
  const diff = (Date.parse(refDay) - Date.parse(isoDay)) / 86400000;
  return Number.isFinite(diff) ? Math.floor(diff) : 0;
}

export default function KitchenPlan() {
  const { orders, adminHealth } = useAppData();
  const [parts, setParts] = useState<Recipes>();
  const [stock, setStock] = useState<Supply[]>([]);
  const [status, say] = useState('');
  const [busy, lock] = useState(false);
  const [clock, tick] = useState(Date.now);
  const report = useMemo(() => plan(orders, parts, clock), [orders, parts, clock]);
  const [filter, search] = useState('');
  const [page, move] = useState(0);
  const shown = report.items.filter((i) =>
    i.name.toLowerCase().includes(filter.toLowerCase())
  );
  const todayIso = today(new Date(clock));

  async function reload() {
    const [book, logs] = await Promise.all([
      recipes(),
      getDocsFromServer(
        query(collection(db, 'activity'), where('action', '==', 'Stock check'))
      ),
    ]);
    setParts(book);
    setStock(
      logs.docs
        .map((d) => d.data())
        .filter((d) => d.supply && typeof d.supply.name === 'string')
        .sort((a, b) => (b.at?.toMillis?.() ?? 0) - (a.at?.toMillis?.() ?? 0))
        .map((d) => d.supply as Supply)
    );
    tick(Date.now());
  }

  async function run(supply?: Supply) {
    if (busy) return;
    lock(true);
    say('');
    let saved = false;
    try {
      if (supply) {
        await setDoc(logRef(), { ...entry('Stock check', supply.name), supply });
        saved = true;
      }
      await reload();
      say(saved ? 'Stock check saved.' : 'Recipes and stock refreshed.');
    } catch {
      say(
        saved
          ? 'Saved. Refresh before recording more waste.'
          : 'Check your connection and refresh before retrying.'
      );
    } finally {
      lock(false);
    }
  }

  return (
    <section className="rounded-3xl border border-[#EBC8D3] bg-white text-[#301923] p-5 sm:p-6 space-y-4 text-sm">
      <div className="space-y-1">
        <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#1B1718]">
          Weekly kitchen plan
        </h2>
        <p className="text-[#4E4649] leading-relaxed">
          Based on <strong>{orders.length}</strong> loaded orders. Paid sales for
          the last 7 complete Eastern days were{' '}
          <strong>{money(report.current)}</strong>, compared with{' '}
          <strong>{money(report.previous)}</strong> the week before.{' '}
          <strong>{report.units}</strong> portions sold over 28 days.
        </p>
      </div>

      {(adminHealth.orders.truncated || adminHealth.orders.error) && (
        <p
          role="alert"
          className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs font-medium text-[#A51141]"
        >
          Partial history loaded. Load more in Orders before relying on
          4-week estimates.
        </p>
      )}

      {report.incompleteHistory && (
        <p
          role="status"
          className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] px-4 py-3 text-xs text-[#625A5C]"
        >
          Sparse history notice: paid orders appear in{' '}
          <strong>{report.activeWeeks} of 4</strong> recent weeks. Empty weeks
          count as zero so quantities are never invented.
        </p>
      )}

      <p className="text-xs sm:text-sm text-[#4E4649]">
        <strong>{report.returning}</strong> repeat accounts ·{' '}
        <strong>{report.inactive}</strong> accounts with no paid purchase in 30
        days. Guests excluded.
      </p>

      <details className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-4">
        <summary className="cursor-pointer font-semibold text-[#1B1718]">
          Payment review ({report.reviews.length})
        </summary>
        <p className="mt-2 text-xs text-[#625A5C]">
          Check the reference and amount in Square or Venmo before updating
          Orders. This list never cancels orders or releases stock.
        </p>
        <div className="mt-2 space-y-1">
          {report.reviews.length ? (
            report.reviews.map((r, i) => (
              <p key={i} className="text-xs font-medium text-[#982043]">
                {r.number} · {money(r.cents)} · {r.reason}
              </p>
            ))
          ) : (
            <p className="text-xs text-[#3C4D20]">No payment exceptions flagged.</p>
          )}
        </div>
      </details>

      <details className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-4">
        <summary className="cursor-pointer font-semibold text-[#1B1718]">
          Pop-up &amp; marketing summary ({report.venues.length} events ·{' '}
          {report.promos.length} promos)
        </summary>
        <div className="mt-2 space-y-2 text-xs">
          <div>
            <p className="font-semibold text-[#1B1718]">Pop-up sales by event (28 days)</p>
            {report.venues.length ? (
              report.venues.map(([k, v]) => (
                <p key={k}>
                  {k} · {money(v)}
                </p>
              ))
            ) : (
              <p className="text-[#625A5C]">No paid event orders in this period.</p>
            )}
          </div>
          <div>
            <p className="font-semibold text-[#1B1718]">Promo code performance (28 days)</p>
            {report.promos.length ? (
              report.promos.map(([code, data]) => (
                <p key={code}>
                  {code} · {data.count} paid order{data.count === 1 ? '' : 's'} ·{' '}
                  {money(data.cents)}
                </p>
              ))
            ) : (
              <p className="text-[#625A5C]">No promo-attributed paid orders in this period.</p>
            )}
          </div>
        </div>
      </details>

      <details className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-4">
        <summary className="cursor-pointer font-semibold text-[#1B1718]">
          Demand by dish ({report.items.length})
        </summary>
        <p className="mt-2 text-xs text-[#625A5C]">
          Four-week average, rounded up. Weeks with no orders count as zero. Open
          paid portions are separate and may overlap the forecast. Prepare from
          the Prep Sheet.
        </p>
        <input
          className={`${field} mt-2`}
          placeholder="Find a dish"
          aria-label="Find a dish"
          value={filter}
          onChange={(e) => {
            search(e.target.value);
            move(0);
          }}
        />
        <div className="mt-2 divide-y divide-[#E8DFE0]">
          {shown.slice(page * 10, page * 10 + 10).map((p) => (
            <p className="py-1.5 text-xs sm:text-sm" key={p.menuItemId}>
              <strong>{p.name}</strong> · {p.quantity}/week · {p.committed} open
            </p>
          ))}
        </div>
        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            disabled={!page}
            className="min-h-[38px] px-3.5 rounded-full border border-[#E8DFE0] bg-white text-xs font-semibold disabled:opacity-40"
            onClick={() => move(page - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            disabled={shown.length <= (page + 1) * 10}
            className="min-h-[38px] px-3.5 rounded-full border border-[#E8DFE0] bg-white text-xs font-semibold disabled:opacity-40"
            onClick={() => move(page + 1)}
          >
            Next
          </button>
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => run()}
          className="min-h-[42px] px-5 rounded-full bg-[#C91852] hover:bg-[#A51141] text-white text-xs font-semibold transition-colors disabled:opacity-50"
        >
          {busy
            ? 'Updating…'
            : 'Load forecast grocery list and supplier records'}
        </button>
        {status && (
          <p role="status" className="text-xs font-semibold text-[#3C4D20]">
            {status}
          </p>
        )}
      </div>

      {parts && (
        <div className="space-y-3 pt-2 border-t border-[#E8DFE0]">
          <p className="text-xs text-[#4E4649]">
            Forecast ingredients use saved recipes. Missing recipes:{' '}
            <strong>{report.supplies.missing.join(', ') || 'none'}</strong>.
            Check stock dates before ordering.
          </p>
          {report.supplies.unitConflicts.length > 0 && (
            <p
              role="alert"
              className="rounded-xl bg-[#FDF3F5] border border-[#EBC8D3] px-3.5 py-2.5 text-xs text-[#A51141]"
            >
              Mixed incompatible units detected (shown separately, never guessed):{' '}
              {report.supplies.unitConflicts.join('; ')}.
            </p>
          )}
          {report.supplies.list.map((p) => {
            const rows = stock.filter(
              (r) =>
                r.name.toLowerCase() === p.name.toLowerCase() &&
                r.unit.toLowerCase() === p.unit.toLowerCase()
            );
            const last = rows[0];
            const staleStock =
              last && daysSince(last.day, todayIso) > 7;
            const wasteToday = round(
              rows
                .filter((r) => r.day === todayIso)
                .reduce((n, r) => n + (Number(r.waste) || 0), 0)
            );
            const waste7d = round(
              rows
                .filter((r) => {
                  const age = daysSince(r.day, todayIso);
                  return age >= 0 && age < 7;
                })
                .reduce((n, r) => n + (Number(r.waste) || 0), 0)
            );

            return (
              <details
                key={JSON.stringify([p.name, p.unit])}
                className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-3.5"
              >
                <summary className="cursor-pointer font-medium text-[#1B1718]">
                  <strong>{p.name}</strong> ·{' '}
                  {last
                    ? 'Buy ' + round(Math.max(0, p.qty - last.onHand))
                    : 'Need ' + round(p.qty)}{' '}
                  {p.unit}
                  {last?.vendor ? ` · ${last.vendor}` : ''}
                  {!last ? ' · Stock unknown' : staleStock ? ' · Check stale stock' : ''}
                </summary>
                <p className="mt-2 text-xs text-[#625A5C]">
                  Weekly forecast {round(p.qty)} {p.unit}.{' '}
                  {last
                    ? `Stock as of ${last.day}: ${last.onHand} ${p.unit}`
                    : 'Stock unknown — log on-hand count before ordering'}
                  . Waste today: {wasteToday} {p.unit} · 7-day waste: {waste7d}{' '}
                  {p.unit}.
                </p>
                <form
                  key={rows.length}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void run({
                      name: p.name,
                      unit: p.unit,
                      onHand: Number(f.get('stock')),
                      waste: Number(f.get('waste')),
                      vendor: String(f.get('vendor')).trim(),
                      day: today(),
                    });
                  }}
                >
                  <label className="text-xs font-semibold text-[#1B1718] space-y-1">
                    <span>Supplier</span>
                    <input
                      name="vendor"
                      maxLength={90}
                      defaultValue={last?.vendor}
                      className={field}
                    />
                  </label>
                  <label className="text-xs font-semibold text-[#1B1718] space-y-1">
                    <span>Usable stock after waste</span>
                    <input
                      type="number"
                      name="stock"
                      step="any"
                      min="0"
                      max="1000000"
                      required
                      className={field}
                    />
                  </label>
                  <label className="text-xs font-semibold text-[#1B1718] space-y-1">
                    <span>New waste only</span>
                    <input
                      type="number"
                      name="waste"
                      step="any"
                      min="0"
                      max="1000000"
                      defaultValue="0"
                      required
                      className={field}
                    />
                  </label>
                  <div className="sm:col-span-3">
                    <button
                      type="submit"
                      disabled={busy}
                      className="min-h-[40px] px-4 rounded-full bg-[#1B1718] hover:bg-[#C91852] text-white text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                      Save stock check
                    </button>
                  </div>
                </form>
              </details>
            );
          })}
        </div>
      )}
    </section>
  );
}
