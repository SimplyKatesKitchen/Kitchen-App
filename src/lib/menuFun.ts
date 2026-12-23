import { DEFAULT_SHOP_STARTING_QTY } from './importedShopMenu';
import { getRewardsTier } from './validation';
import type {
  CustomerOrder,
  MenuItem,
  OrderLineItem,
  RewardsAccount,
  UserProfile,
} from '../types';

export type MacroQuickFilterId =
  | 'high_protein'
  | 'under_500'
  | 'low_carb'
  | 'gluten_free'
  | 'dairy_free'
  | 'nut_free'
  | 'in_stock';

export interface MacroQuickFilterDef {
  id: MacroQuickFilterId;
  label: string;
  shortLabel: string;
  description: string;
}

export const MACRO_QUICK_FILTERS: MacroQuickFilterDef[] = [
  {
    id: 'high_protein',
    label: 'High Protein (35g+)',
    shortLabel: '35g+ Protein',
    description: 'Verified 35g+ protein per serving',
  },
  {
    id: 'under_500',
    label: 'Under 500 cal',
    shortLabel: '≤ 500 cal',
    description: 'Verified 500 calories or less',
  },
  {
    id: 'low_carb',
    label: 'Low Carb (≤30g)',
    shortLabel: '≤ 30g Carbs',
    description: 'Verified ≤30g carbs or tagged Low-Carb',
  },
  {
    id: 'gluten_free',
    label: 'Gluten-Free',
    shortLabel: 'Gluten-Free',
    description: 'Tagged Gluten-Free by Kate',
  },
  {
    id: 'dairy_free',
    label: 'Dairy-Free',
    shortLabel: 'Dairy-Free',
    description: 'Tagged Dairy-Free by Kate',
  },
  {
    id: 'nut_free',
    label: 'Nut-Free',
    shortLabel: 'Nut-Free',
    description: 'Tagged Nut-Free by Kate',
  },
  {
    id: 'in_stock',
    label: 'In Stock Now',
    shortLabel: 'In Stock',
    description: 'Available to order right now',
  },
];

export function resolveLiveStock(
  item: MenuItem,
  stockMap?: Record<string, number>
): number | null {
  if (stockMap && Object.hasOwn(stockMap, item.id)) {
    return stockMap[item.id];
  }
  if (item.id.startsWith('shop_')) {
    return DEFAULT_SHOP_STARTING_QTY;
  }
  return null;
}

export function isItemInStock(
  item: MenuItem,
  stockMap?: Record<string, number>
): boolean {
  if (item.availability === 'sold_out') return false;
  const stock = resolveLiveStock(item, stockMap);
  return stock !== 0;
}

export function matchesMacroFilter(
  item: MenuItem,
  filterId: MacroQuickFilterId,
  stockMap?: Record<string, number>
): boolean {
  const n = item.nutrition;
  const tags = item.dietaryTags ?? [];
  switch (filterId) {
    case 'high_protein':
      return typeof n?.proteinGrams === 'number' && n.proteinGrams >= 35;
    case 'under_500':
      return typeof n?.calories === 'number' && n.calories <= 500;
    case 'low_carb':
      return (
        (typeof n?.carbsGrams === 'number' && n.carbsGrams <= 30) ||
        tags.includes('Low-Carb')
      );
    case 'gluten_free':
      return tags.includes('Gluten-Free');
    case 'dairy_free':
      return tags.includes('Dairy-Free');
    case 'nut_free':
      return tags.includes('Nut-Free');
    case 'in_stock':
      return isItemInStock(item, stockMap);
    default:
      return true;
  }
}

export function matchesAllMacroFilters(
  item: MenuItem,
  activeFilters: MacroQuickFilterId[],
  stockMap?: Record<string, number>
): boolean {
  if (activeFilters.length === 0) return true;
  return activeFilters.every((filterId) =>
    matchesMacroFilter(item, filterId, stockMap)
  );
}

export function countMacroFilterMatches(
  items: MenuItem[],
  activeFilters: MacroQuickFilterId[],
  stockMap?: Record<string, number>
): Record<MacroQuickFilterId, number> {
  const counts = {} as Record<MacroQuickFilterId, number>;
  for (const def of MACRO_QUICK_FILTERS) {
    const others = activeFilters.filter((id) => id !== def.id);
    counts[def.id] = items.filter(
      (item) =>
        matchesAllMacroFilters(item, others, stockMap) &&
        matchesMacroFilter(item, def.id, stockMap)
    ).length;
  }
  return counts;
}

export function pickSurpriseMenuItem(
  candidates: MenuItem[],
  lastPickedId?: string | null,
  randomFn: () => number = Math.random
): MenuItem | null {
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];
  const pool = lastPickedId
    ? candidates.filter((item) => item.id !== lastPickedId)
    : candidates;
  const source = pool.length > 0 ? pool : candidates;
  const index = Math.min(
    source.length - 1,
    Math.max(0, Math.floor(randomFn() * source.length))
  );
  return source[index];
}

export interface WeeklyBoxSlot {
  dayLabel: string;
  filled: boolean;
  dishName?: string;
  imageUrl?: string;
  calories?: number | null;
  proteinGrams?: number | null;
}

export interface WeeklyBoxSummary {
  totalUnits: number;
  targetDays: 5 | 7;
  slots: WeeklyBoxSlot[];
  extraMeals: number;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  verifiedUnits: number;
  allVerified: boolean;
  totalPriceCents: number;
  uniqueDishes: Array<{ name: string; quantity: number; imageUrl?: string }>;
}

const DAY_LABELS_7 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function computeWeeklyBoxSummary(
  lines: OrderLineItem[],
  menuItems: MenuItem[],
  preferredDays?: 5 | 7
): WeeklyBoxSummary {
  const byId = new Map(menuItems.map((m) => [m.id, m]));
  const expanded: Array<{
    name: string;
    imageUrl?: string;
    calories: number | null;
    proteinGrams: number | null;
  }> = [];

  let totalUnits = 0;
  let totalCalories = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  let verifiedUnits = 0;
  let totalPriceCents = 0;
  const uniqueDishes: Array<{ name: string; quantity: number; imageUrl?: string }> = [];

  for (const line of lines) {
    const qty = Math.max(0, Math.floor(line.quantity || 0));
    if (qty === 0) continue;
    totalUnits += qty;
    if (typeof line.unitPriceCents === 'number') {
      totalPriceCents += line.unitPriceCents * qty;
    }
    const dish = byId.get(line.menuItemId);
    const n = dish?.nutrition;
    const hasCal = typeof n?.calories === 'number';
    const hasProt = typeof n?.proteinGrams === 'number';
    if (hasCal && hasProt) {
      verifiedUnits += qty;
    }
    if (hasCal) totalCalories += (n!.calories as number) * qty;
    if (hasProt) totalProtein += (n!.proteinGrams as number) * qty;
    if (typeof n?.carbsGrams === 'number') totalCarbs += n.carbsGrams * qty;
    if (typeof n?.fatGrams === 'number') totalFat += n.fatGrams * qty;

    const safeImageUrl = dish?.imageUrl ?? undefined;
    uniqueDishes.push({
      name: line.name,
      quantity: qty,
      imageUrl: safeImageUrl,
    });

    for (let i = 0; i < qty && expanded.length < 14; i++) {
      expanded.push({
        name: line.name,
        imageUrl: safeImageUrl,
        calories: hasCal ? (n!.calories as number) : null,
        proteinGrams: hasProt ? (n!.proteinGrams as number) : null,
      });
    }
  }

  const targetDays: 5 | 7 = preferredDays ?? (totalUnits > 5 ? 7 : 5);
  const slots: WeeklyBoxSlot[] = DAY_LABELS_7.slice(0, targetDays).map(
    (dayLabel, idx) => {
      const meal = expanded[idx];
      if (!meal) return { dayLabel, filled: false };
      return {
        dayLabel,
        filled: true,
        dishName: meal.name,
        imageUrl: meal.imageUrl,
        calories: meal.calories,
        proteinGrams: meal.proteinGrams,
      };
    }
  );

  return {
    totalUnits,
    targetDays,
    slots,
    extraMeals: Math.max(0, totalUnits - targetDays),
    totalCalories: Math.round(totalCalories),
    totalProtein: Math.round(totalProtein),
    totalCarbs: Math.round(totalCarbs),
    totalFat: Math.round(totalFat),
    verifiedUnits,
    allVerified: totalUnits > 0 && verifiedUnits === totalUnits,
    totalPriceCents,
    uniqueDishes,
  };
}

export interface PassportBadge {
  id: string;
  title: string;
  subtitle: string;
  unlocked: boolean;
  progressLabel: string;
}

export interface KitchenPassportData {
  completedOrdersCount: number;
  stampsOnCurrentCard: number;
  stampsPerCard: number;
  completedCardsCount: number;
  tierName: string;
  nextTierName: string | null;
  pointsToNextTier: number;
  tierProgressPct: number;
  lifetimePoints: number;
  availablePoints: number;
  totalMealsOrdered: number;
  unlockedCount: number;
  badges: PassportBadge[];
}

const TIER_MILESTONES = [
  { name: 'Member', min: 0 },
  { name: 'Fresh Friend', min: 150 },
  { name: 'Rose Regular', min: 500 },
  { name: 'Gold Kitchen VIP', min: 1200 },
];

export function computeKitchenPassport(input: {
  orders: CustomerOrder[];
  rewards: RewardsAccount | null;
  profile: UserProfile | null;
  rsvpCount: number;
  reviewCount: number;
}): KitchenPassportData {
  const { orders, rewards, profile, rsvpCount, reviewCount } = input;
  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const completedOrders = activeOrders.filter(
    (o) =>
      o.status === 'completed' ||
      o.status === 'ready' ||
      o.paymentStatus === 'paid_square' ||
      o.paymentStatus === 'paid_stripe' ||
      o.paymentStatus === 'paid_venmo' ||
      o.paymentStatus === 'paid_cash'
  );

  const completedOrdersCount = completedOrders.length;
  const stampsPerCard = 8;
  const completedCardsCount = Math.floor(completedOrdersCount / stampsPerCard);
  const remainder = completedOrdersCount % stampsPerCard;
  const stampsOnCurrentCard =
    completedOrdersCount > 0 && remainder === 0 ? stampsPerCard : remainder;

  const totalMealsOrdered = completedOrders.reduce(
    (sum, o) =>
      sum + o.items.reduce((s: number, item: OrderLineItem) => s + (item.quantity || 0), 0),
    0
  );
  const popupOrdersCount = activeOrders.filter(
    (o) => o.orderType === 'popup_preorder'
  ).length;
  const favoritesCount = Array.isArray(profile?.favoriteMenuIds)
    ? profile.favoriteMenuIds.length
    : 0;

  const lifetimePoints = rewards?.lifetimePoints ?? 0;
  const availablePoints = rewards?.pointsBalance ?? 0;
  const tierName = getRewardsTier(lifetimePoints);

  let nextTierName: string | null = null;
  let pointsToNextTier = 0;
  let tierProgressPct = 100;

  for (let i = 0; i < TIER_MILESTONES.length; i++) {
    const current = TIER_MILESTONES[i];
    const next = TIER_MILESTONES[i + 1];
    if (!next) {
      nextTierName = null;
      pointsToNextTier = 0;
      tierProgressPct = 100;
      break;
    }
    if (lifetimePoints < next.min) {
      nextTierName = next.name;
      pointsToNextTier = Math.max(0, next.min - lifetimePoints);
      const span = Math.max(1, next.min - current.min);
      tierProgressPct = Math.min(
        100,
        Math.max(0, Math.round(((lifetimePoints - current.min) / span) * 100))
      );
      break;
    }
  }

  const badges: PassportBadge[] = [
    {
      id: 'first_taste',
      title: 'First Taste',
      subtitle: 'Complete your first Simply Kate’s order',
      unlocked: completedOrdersCount >= 1,
      progressLabel:
        completedOrdersCount >= 1 ? 'Unlocked' : '0 / 1 order',
    },
    {
      id: 'weekly_regular',
      title: 'Weekly Regular',
      subtitle: 'Complete 3 paid or picked-up orders',
      unlocked: completedOrdersCount >= 3,
      progressLabel:
        completedOrdersCount >= 3
          ? `${completedOrdersCount} orders`
          : `${completedOrdersCount} / 3 orders`,
    },
    {
      id: 'macro_master',
      title: 'Meal Prep Pro',
      subtitle: 'Order 5 or more meals & bowls total',
      unlocked: totalMealsOrdered >= 5,
      progressLabel:
        totalMealsOrdered >= 5
          ? `${totalMealsOrdered} meals`
          : `${totalMealsOrdered} / 5 meals`,
    },
    {
      id: 'popup_regular',
      title: 'Pop-Up Regular',
      subtitle: 'Join a pop-up event RSVP or preorder',
      unlocked: rsvpCount >= 1 || popupOrdersCount >= 1,
      progressLabel:
        rsvpCount + popupOrdersCount >= 1
          ? 'Unlocked'
          : 'Join 1 pop-up',
    },
    {
      id: 'favorite_curator',
      title: 'Menu Curator',
      subtitle: 'Save 3+ favorite dishes or post a review',
      unlocked: favoritesCount >= 3 || reviewCount >= 1,
      progressLabel:
        favoritesCount >= 3 || reviewCount >= 1
          ? 'Unlocked'
          : `${favoritesCount} / 3 saved`,
    },
    {
      id: 'rose_vip',
      title: 'Rose Circle',
      subtitle: 'Reach Rose Regular tier (500+ lifetime pts)',
      unlocked: lifetimePoints >= 500,
      progressLabel:
        lifetimePoints >= 500
          ? `${lifetimePoints} pts`
          : `${lifetimePoints} / 500 pts`,
    },
  ];

  return {
    completedOrdersCount,
    stampsOnCurrentCard,
    stampsPerCard,
    completedCardsCount,
    tierName,
    nextTierName,
    pointsToNextTier,
    tierProgressPct,
    lifetimePoints,
    availablePoints,
    totalMealsOrdered,
    unlockedCount: badges.filter((b) => b.unlocked).length,
    badges,
  };
}
