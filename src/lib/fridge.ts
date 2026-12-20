import { getIngredient } from '../data/ingredients';
import type { CanonicalUnit, FridgeItem, StorageZone } from '../types';
import { daysUntil, roundQuantity } from './format';

/** Total canonical quantity per ingredient across all storage zones. */
export function canonicalStock(fridge: FridgeItem[]): Record<string, number> {
  const stock: Record<string, number> = {};
  for (const item of fridge) {
    stock[item.ingredientId] = (stock[item.ingredientId] ?? 0) + item.quantity;
  }
  return stock;
}

export function getZoneCounts(fridge: FridgeItem[]): Record<StorageZone, number> {
  return fridge.reduce(
    (counts, item) => {
      counts[item.zone] += 1;
      return counts;
    },
    { fridge: 0, freezer: 0, pantry: 0 } as Record<StorageZone, number>,
  );
}

function expiryRank(item: FridgeItem): number {
  if (!item.expiryDate) return Number.POSITIVE_INFINITY;
  const days = daysUntil(item.expiryDate);
  return days === null ? Number.POSITIVE_INFINITY : days;
}

/** Items expiring within the window (includes already expired items, most urgent first). */
export function getExpiringItems(fridge: FridgeItem[], withinDays = 3): FridgeItem[] {
  return fridge
    .filter((item) => {
      if (!item.expiryDate) return false;
      const days = daysUntil(item.expiryDate);
      return days !== null && days <= withinDays;
    })
    .sort((a, b) => expiryRank(a) - expiryRank(b));
}

export function getExpiringIngredientIds(fridge: FridgeItem[], withinDays = 3): string[] {
  return Array.from(new Set(getExpiringItems(fridge, withinDays).map((item) => item.ingredientId)));
}

export function freshnessRank(item: FridgeItem): number {
  if (!item.expiryDate) return 5;
  const days = daysUntil(item.expiryDate);
  if (days === null) return 5;
  if (days < 0) return 0;
  if (days <= 1) return 1;
  if (days <= 3) return 2;
  return 3;
}

export function sortFridgeByUrgency(fridge: FridgeItem[]): FridgeItem[] {
  return [...fridge].sort((a, b) => {
    const rank = freshnessRank(a) - freshnessRank(b);
    if (rank !== 0) return rank;
    const aExpiry = expiryRank(a);
    const bExpiry = expiryRank(b);
    if (aExpiry !== bExpiry) return aExpiry - bExpiry;
    return a.addedAt.localeCompare(b.addedAt);
  });
}

export interface DeductionNeed {
  ingredientId: string;
  quantity: number;
  unit?: CanonicalUnit;
}

export interface DeductionResult {
  fridge: FridgeItem[];
  deductedCount: number;
  removedCount: number;
  deductedIngredientIds: string[];
  shortfallIngredientIds: string[];
}

/**
 * Smart deduction: subtracts cooked quantities from the fridge, using the
 * soonest-expiring stock first so the freshest food stays fresh.
 */
export function deductFromFridge(fridge: FridgeItem[], needs: DeductionNeed[]): DeductionResult {
  const next = fridge.map((item) => ({ ...item }));
  const deductedIds = new Set<string>();
  const shortfallIds = new Set<string>();

  for (const need of needs) {
    let remaining = need.quantity;
    const candidateIndexes = next
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.ingredientId === need.ingredientId && item.quantity > 0)
      .sort((a, b) => expiryRank(a.item) - expiryRank(b.item))
      .map(({ index }) => index);

    for (const index of candidateIndexes) {
      if (remaining <= 0.0001) break;
      const item = next[index];
      const take = Math.min(item.quantity, remaining);
      item.quantity = roundQuantity(item.quantity - take);
      remaining = roundQuantity(remaining - take);
      if (take > 0) deductedIds.add(need.ingredientId);
    }

    if (remaining > 0.001) shortfallIds.add(need.ingredientId);
  }

  const cleaned = next.filter((item) => item.quantity > 0.0001);

  return {
    fridge: cleaned,
    deductedCount: deductedIds.size,
    removedCount: fridge.length - cleaned.length,
    deductedIngredientIds: Array.from(deductedIds),
    shortfallIngredientIds: Array.from(shortfallIds),
  };
}

export function describeFridgeItem(item: FridgeItem): string {
  const ingredient = getIngredient(item.ingredientId);
  return ingredient?.name ?? item.ingredientId;
}
