import type { CustomerOrder as Order } from '../types';
import { dated, paid } from './finance';
import { today } from './fulfillment';
import { round, shopping, type Part, type Recipes } from './kitchenMath';

const MASS_TO_OZ: Record<string, number> = {
  oz: 1,
  lb: 16,
  lbs: 16,
};

const METRIC_MASS_TO_G: Record<string, number> = {
  g: 1,
  kg: 1000,
};

const VOLUME_TO_TSP: Record<string, number> = {
  tsp: 1,
  tbsp: 3,
  cup: 48,
  cups: 48,
};

function unitGroup(unit: string): { family: string; factor: number; canonical: string } | null {
  const u = unit.trim().toLowerCase();
  if (Object.hasOwn(MASS_TO_OZ, u)) return { family: 'imperial_mass', factor: MASS_TO_OZ[u], canonical: 'oz' };
  if (Object.hasOwn(METRIC_MASS_TO_G, u)) return { family: 'metric_mass', factor: METRIC_MASS_TO_G[u], canonical: 'g' };
  if (Object.hasOwn(VOLUME_TO_TSP, u)) return { family: 'volume', factor: VOLUME_TO_TSP[u], canonical: 'tsp' };
  return null;
}

export function consolidateSupplies(list: Part[]): {
  list: Part[];
  unitConflicts: string[];
} {
  const byName = new Map<string, Part[]>();
  for (const row of list) {
    const key = row.name.trim().toLowerCase();
    const bucket = byName.get(key) || [];
    bucket.push(row);
    byName.set(key, bucket);
  }

  const merged: Part[] = [];
  const conflicts: string[] = [];

  for (const rows of byName.values()) {
    if (rows.length === 1) {
      merged.push(rows[0]);
      continue;
    }

    const families = new Map<string, Part[]>();
    const rawUnits = new Set<string>();

    for (const row of rows) {
      const grp = unitGroup(row.unit);
      const bucketKey = grp ? `family:${grp.family}` : `raw:${row.unit.trim().toLowerCase()}`;
      rawUnits.add(bucketKey);
      const listForKey = families.get(bucketKey) || [];
      listForKey.push(row);
      families.set(bucketKey, listForKey);
    }

    if (rawUnits.size > 1) {
      conflicts.push(
        `${rows[0].name} (${rows.map((r) => r.unit).join(' vs ')})`
      );
    }

    for (const [bucketKey, groupRows] of families) {
      if (groupRows.length === 1) {
        merged.push(groupRows[0]);
        continue;
      }
      if (bucketKey.startsWith('family:')) {
        const firstGrp = unitGroup(groupRows[0].unit)!;
        let totalCanonical = 0;
        let totalCost: number | null = 0;
        for (const r of groupRows) {
          const g = unitGroup(r.unit)!;
          totalCanonical += r.qty * g.factor;
          if (r.cost === null || totalCost === null) {
            totalCost = null;
          } else {
            totalCost += r.cost;
          }
        }
        // Keep friendly larger unit when cleanly >= 16 oz (lb) or >= 1000 g (kg)
        let outUnit = firstGrp.canonical;
        let outQty = totalCanonical;
        if (firstGrp.family === 'imperial_mass' && totalCanonical >= 16) {
          outUnit = 'lb';
          outQty = totalCanonical / 16;
        } else if (firstGrp.family === 'metric_mass' && totalCanonical >= 1000) {
          outUnit = 'kg';
          outQty = totalCanonical / 1000;
        }
        merged.push({
          name: groupRows[0].name,
          qty: round(outQty),
          unit: outUnit,
          cost: totalCost === null ? null : round(totalCost),
        });
      } else {
        for (const r of groupRows) merged.push(r);
      }
    }
  }

  merged.sort((a, b) => a.name.localeCompare(b.name) || a.unit.localeCompare(b.unit));
  return { list: merged, unitConflicts: conflicts.sort() };
}

export function plan(orders: Order[], recipes: Recipes = {}, now = Date.now()) {
  const day = today(new Date(now));
  const products = new Map<string, { name: string; weeks: number[]; committed: number }>();
  const venues = new Map<string, number>();
  const promos = new Map<string, { count: number; cents: number }>();
  const repeat = new Map<string, { count: number; last: number }>();
  const reviews: { number: string; reason: string; cents: number }[] = [];
  const seenOrderIds = new Set<string>();
  const weekHasSales = [false, false, false, false];
  let current = 0,
    previous = 0,
    units = 0;

  for (const order of orders) {
    // Prevent double-counting if duplicate order records appear
    if (order.id) {
      if (seenOrderIds.has(order.id)) continue;
      seenOrderIds.add(order.id);
    }

    const age = now - (order.createdAt?.toMillis() ?? now);
    if (order.status === 'cancelled' && order.paymentStatus.startsWith('paid_')) {
      reviews.push({
        number: order.orderNumber,
        reason: 'Cancelled with payment · check refund',
        cents: order.subtotalCents,
      });
    }
    if (
      order.status !== 'cancelled' &&
      order.paymentStatus === 'unpaid' &&
      order.subtotalCents > 0 &&
      age >= 3600000
    ) {
      reviews.push({
        number: order.orderNumber,
        reason: 'Unverified for ' + Math.floor(age / 3600000) + 'h',
        cents: order.subtotalCents,
      });
    }
    if (!paid(order)) continue;

    const date = dated(order);
    const days = (Date.parse(day) - Date.parse(date)) / 86400000;
    if (!Number.isFinite(days)) continue;

    if (order.userId && days >= 0) {
      const r = repeat.get(order.userId) || { count: 0, last: Infinity };
      repeat.set(order.userId, { count: r.count + 1, last: Math.min(r.last, days) });
    }

    const history = days >= 1 && days <= 28;
    const open = ['confirmed', 'preparing', 'ready'].includes(order.status);
    if (!history && !open) continue;

    if (history) {
      const weekBucket = Math.floor((days - 1) / 7);
      if (weekBucket >= 0 && weekBucket < 4) weekHasSales[weekBucket] = true;
      if (days <= 7) current += order.subtotalCents;
      else if (days <= 14) previous += order.subtotalCents;
      if (order.eventId) {
        const venue = order.eventTitle || order.eventId;
        venues.set(venue, (venues.get(venue) || 0) + order.subtotalCents);
      }
      if (order.promoCode) {
        const code = order.promoCode.toUpperCase();
        const prevPromo = promos.get(code) || { count: 0, cents: 0 };
        promos.set(code, {
          count: prevPromo.count + 1,
          cents: prevPromo.cents + order.subtotalCents,
        });
      }
    }

    for (const item of order.items) {
      if (!Number.isFinite(item.quantity) || item.quantity <= 0) continue;
      const p = products.get(item.menuItemId) || {
        name: item.name,
        weeks: [0, 0, 0, 0],
        committed: 0,
      };
      if (history) {
        p.weeks[Math.floor((days - 1) / 7)] += item.quantity;
        units += item.quantity;
      }
      if (open) p.committed += item.quantity;
      products.set(item.menuItemId, p);
    }
  }

  const items = [...products]
    .map(([menuItemId, p]) => ({
      ...p,
      menuItemId,
      unitPriceCents: null,
      quantity: Math.ceil(p.weeks.reduce((sum, v) => sum + v, 0) / 4),
    }))
    .sort((a, b) => b.quantity - a.quantity);

  const rawSupplies = shopping(
    [{ items: items.filter((i) => i.quantity > 0) }],
    recipes
  );
  const consolidated = consolidateSupplies(rawSupplies.list);
  const supplies = {
    ...rawSupplies,
    list: consolidated.list,
    unitConflicts: consolidated.unitConflicts,
  };

  const customers = [...repeat.values()];
  const activeWeeks = weekHasSales.filter(Boolean).length;

  return {
    items,
    supplies,
    current,
    previous,
    units,
    reviews,
    venues: [...venues].sort((a, b) => b[1] - a[1]),
    promos: [...promos].sort((a, b) => b[1].cents - a[1].cents),
    activeWeeks,
    incompleteHistory: activeWeeks < 4,
    returning: customers.filter((r) => r.count > 1).length,
    inactive: customers.filter((r) => r.last >= 30).length,
  };
}
