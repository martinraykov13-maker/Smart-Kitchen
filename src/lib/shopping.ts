import { getIngredient, INGREDIENT_BY_ID } from '../data/ingredients';
import { getRecipe } from '../data/recipes';
import { DEFAULT_STORE_ID, STORES, STORE_BY_ID } from '../data/stores';
import type {
  FridgeItem,
  MealPlan,
  Recipe,
  ShoppingDraft,
  ShoppingItem,
  SponsoredCard,
  Store,
  StorePrice,
} from '../types';
import { roundMoney, roundQuantity, uid } from './format';
import { canonicalStock } from './fridge';

/* ---------------------------- Store prices ------------------------- */

export function resolveStore(storeId: string): Store {
  return STORE_BY_ID[storeId] ?? STORE_BY_ID[DEFAULT_STORE_ID];
}

/** StorePrice for one ingredient in one store. */
export function getStorePrice(ingredientId: string, storeId: string): StorePrice {
  const ingredient = INGREDIENT_BY_ID[ingredientId];
  const store = resolveStore(storeId);
  return {
    ingredientId,
    storeId: store.id,
    price: ingredient ? roundMoney(ingredient.basePrice * store.priceMultiplier) : 0,
  };
}

/** Full price vector for one ingredient across every store. */
export function getStorePricesForIngredient(ingredientId: string): StorePrice[] {
  return STORES.map((store) => ({
    ingredientId,
    storeId: store.id,
    price: getStorePrice(ingredientId, store.id).price,
  }));
}

/**
 * Price for a shopping line. Normalized items are priced by whole retail packs
 * (because you cannot buy 30 g of flour from a 500 g bag), then adjusted by the
 * store index. Sponsored partner items keep their fixed partner price.
 */
export function getShoppingItemPrice(item: ShoppingItem, store: Store): number {
  if (item.fixedPrice !== undefined) return roundMoney(item.fixedPrice);
  const ingredient = getIngredient(item.ingredientId);
  if (!ingredient) return 0;
  const packs = Math.max(1, Math.ceil(item.quantity / ingredient.packageSize - 1e-9));
  return roundMoney(packs * ingredient.basePrice * store.priceMultiplier);
}

export function getBasketTotal(items: ShoppingItem[], store: Store): number {
  return roundMoney(items.reduce((total, item) => total + getShoppingItemPrice(item, store), 0));
}

export interface StoreComparisonRow {
  store: Store;
  total: number;
  isCheapest: boolean;
}

/** Side-by-side basket comparison, cheapest first. */
export function compareStoresForBasket(items: ShoppingItem[]): StoreComparisonRow[] {
  const rows = STORES.map((store) => ({ store, total: getBasketTotal(items, store) }));
  rows.sort((a, b) => a.total - b.total);
  const cheapest = rows[0]?.total ?? 0;
  return rows.map((row) => ({ ...row, isCheapest: Math.abs(row.total - cheapest) < 0.005 }));
}

/* --------------------------- Missing items ------------------------- */

export function getMissingDraftsForRecipe(
  recipe: Recipe,
  fridge: FridgeItem[],
  servings = recipe.servings,
  source: ShoppingDraft['source'] = 'recipe',
): ShoppingDraft[] {
  const stock = canonicalStock(fridge);
  const scale = servings / recipe.servings;
  const drafts: ShoppingDraft[] = [];

  for (const recipeIngredient of recipe.ingredients) {
    const ingredient = getIngredient(recipeIngredient.ingredientId);
    if (!ingredient) continue;
    const needed = recipeIngredient.quantity * scale;
    const shortfall = roundQuantity(needed - (stock[recipeIngredient.ingredientId] ?? 0));
    if (shortfall > 0.001) {
      drafts.push({
        ingredientId: ingredient.id,
        name: ingredient.name,
        emoji: ingredient.emoji,
        aisle: ingredient.aisle,
        quantity: shortfall,
        unit: ingredient.unit,
        source,
      });
    }
  }
  return drafts;
}

/** Sum every ingredient needed across a full meal plan (respecting plan servings). */
export function getPlanNeeds(plan: MealPlan): Map<string, number> {
  const needs = new Map<string, number>();
  for (const day of plan.days) {
    for (const meal of day.meals) {
      const recipe = getRecipe(meal.recipeId);
      if (!recipe) continue;
      const scale = meal.servings / recipe.servings;
      for (const recipeIngredient of recipe.ingredients) {
        needs.set(
          recipeIngredient.ingredientId,
          (needs.get(recipeIngredient.ingredientId) ?? 0) + recipeIngredient.quantity * scale,
        );
      }
    }
  }
  return needs;
}

export function getMissingDraftsForPlan(plan: MealPlan, fridge: FridgeItem[]): ShoppingDraft[] {
  const stock = canonicalStock(fridge);
  const needs = getPlanNeeds(plan);
  const drafts: ShoppingDraft[] = [];

  needs.forEach((needed, ingredientId) => {
    const ingredient = getIngredient(ingredientId);
    if (!ingredient) return;
    const shortfall = roundQuantity(needed - (stock[ingredientId] ?? 0));
    if (shortfall > 0.001) {
      drafts.push({
        ingredientId,
        name: ingredient.name,
        emoji: ingredient.emoji,
        aisle: ingredient.aisle,
        quantity: shortfall,
        unit: ingredient.unit,
        source: 'plan',
      });
    }
  });

  return drafts;
}

/** Estimate the store-adjusted cost of a batch of missing-ingredient drafts. */
export function getDraftsCost(drafts: ShoppingDraft[], storeId: string): number {
  const store = resolveStore(storeId);
  return roundMoney(
    drafts.reduce((total, draft) => {
      const ingredient = getIngredient(draft.ingredientId);
      if (!ingredient) return total;
      const packs = Math.max(1, Math.ceil(draft.quantity / ingredient.packageSize - 1e-9));
      return total + packs * ingredient.basePrice * store.priceMultiplier;
    }, 0),
  );
}

/** Merge drafts into the shopping list, combining generic lines for the same ingredient. */
export function mergeDraftsIntoShopping(items: ShoppingItem[], drafts: ShoppingDraft[]): ShoppingItem[] {
  let next = items.map((item) => ({ ...item }));

  for (const draft of drafts) {
    const existingIndex = next.findIndex((item) => item.ingredientId === draft.ingredientId && !item.sponsored);
    if (existingIndex >= 0) {
      const existing = next[existingIndex];
      next[existingIndex] = {
        ...existing,
        quantity: roundQuantity(existing.quantity + draft.quantity),
        source: draft.source === 'plan' ? 'plan' : existing.source,
        checked: false,
      };
    } else {
      next = [
        ...next,
        {
          id: uid('shop'),
          ingredientId: draft.ingredientId,
          name: draft.name,
          emoji: draft.emoji,
          aisle: draft.aisle,
          quantity: roundQuantity(draft.quantity),
          unit: draft.unit,
          checked: false,
          source: draft.source,
        },
      ];
    }
  }

  return next;
}

/** Add a sponsored partner product to the shopping list. */
export function createSponsoredShoppingItem(card: SponsoredCard): ShoppingItem | null {
  const ingredient = getIngredient(card.ingredientId);
  if (!ingredient) return null;
  // The partner pack quantities are expressed in the ingredient's canonical unit.
  const quantityByCard: Record<string, number> = {
    'sp-terra-verde-olive-oil': 500,
    'sp-nordoat-oat-milk': 1000,
    'sp-suncrest-chickpeas': 800,
    'sp-golden-spoon-curry': 40,
    'sp-alpine-orchard-berries': 300,
  };
  return {
    id: uid('shop'),
    ingredientId: ingredient.id,
    name: card.productName,
    emoji: card.emoji,
    aisle: ingredient.aisle,
    quantity: quantityByCard[card.id] ?? ingredient.packageSize,
    unit: ingredient.unit,
    checked: false,
    source: 'sponsored',
    brand: card.brand,
    sponsored: true,
    fixedPrice: card.price,
  };
}

/** Group shopping items by aisle in a familiar supermarket walk order. */
export function groupShoppingByAisle(items: ShoppingItem[]): { aisle: ShoppingItem['aisle']; items: ShoppingItem[] }[] {
  const groups = new Map<string, ShoppingItem[]>();
  for (const item of items) {
    const list = groups.get(item.aisle) ?? [];
    list.push(item);
    groups.set(item.aisle, list);
  }
  return Array.from(groups.entries()).map(([aisle, aisleItems]) => ({
    aisle: aisle as ShoppingItem['aisle'],
    items: aisleItems,
  }));
}
