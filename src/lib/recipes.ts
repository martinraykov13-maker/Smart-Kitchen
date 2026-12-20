import { RECIPES, getTotalTime } from '../data/recipes';
import type {
  AllergySafetyConfig,
  Equipment,
  FitnessGoal,
  FridgeItem,
  IngredientAvailability,
  Recipe,
  SafetyResult,
} from '../types';
import { canonicalStock, getExpiringIngredientIds } from './fridge';
import { evaluateRecipeSafety } from './safety';

export type QuickFilter = 'all' | 'expiring' | 'under30' | 'high-protein' | 'saved';

export interface RecipeEntry {
  recipe: Recipe;
  availability: IngredientAvailability;
  safety: SafetyResult;
  score: number;
}

export interface BlockedRecipeEntry {
  recipe: Recipe;
  safety: SafetyResult;
}

/** Compare recipe quantities (scaled to target servings) with fridge stock. */
export function getRecipeAvailability(
  recipe: Recipe,
  fridge: FridgeItem[],
  servingsScale = 1,
): IngredientAvailability {
  const stock = canonicalStock(fridge);
  const expiring = new Set(getExpiringIngredientIds(fridge));
  const inFridge: Recipe['ingredients'] = [];
  const missing: Recipe['ingredients'] = [];
  const expiringUsed = new Set<string>();

  for (const recipeIngredient of recipe.ingredients) {
    const have = stock[recipeIngredient.ingredientId] ?? 0;
    const needed = recipeIngredient.quantity * servingsScale;
    if (have + 0.001 >= needed) {
      inFridge.push(recipeIngredient);
      if (expiring.has(recipeIngredient.ingredientId)) expiringUsed.add(recipeIngredient.ingredientId);
    } else {
      missing.push(recipeIngredient);
    }
  }

  const totalCount = recipe.ingredients.length;
  const haveCount = inFridge.length;
  return {
    inFridge,
    missing,
    haveCount,
    totalCount,
    matchPercent: totalCount === 0 ? 0 : Math.round((haveCount / totalCount) * 100),
    expiringUsed: Array.from(expiringUsed),
  };
}

export function recipeFitsEquipment(recipe: Recipe, equipment: Equipment[]): boolean {
  if (recipe.equipment.length === 0) return true;
  return recipe.equipment.every((item) => equipment.includes(item));
}

/** 60 means "60+ minutes", so it never filters. */
export function recipeFitsTime(recipe: Recipe, maxCookTime: number): boolean {
  if (maxCookTime >= 60) return true;
  return getTotalTime(recipe) <= maxCookTime;
}

export function isRecipeSafe(recipe: Recipe, safety: AllergySafetyConfig): boolean {
  return evaluateRecipeSafety(recipe, safety).safe;
}

/** Deterministic pseudo-random value in [0, 1) for repeatable AI-style variety. */
export function seededValue(key: string): number {
  let hash = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 100000) / 100000;
}

export interface RankRecipesInput {
  fridge: FridgeItem[];
  safety: AllergySafetyConfig;
  goal: FitnessGoal;
  equipment: Equipment[];
  maxCookTime: number;
  seed?: number;
  /** Optional pre-filtered recipe subset. */
  source?: Recipe[];
}

/**
 * Strict funnel: safety first, then time and equipment, then a match score
 * that rewards fridge coverage, expiring items and goal fit.
 */
export function rankRecipes({
  fridge,
  safety,
  goal,
  equipment,
  maxCookTime,
  seed = 0,
  source = RECIPES,
}: RankRecipesInput): RecipeEntry[] {
  const entries: RecipeEntry[] = [];

  for (const recipe of source) {
    const safetyResult = evaluateRecipeSafety(recipe, safety);
    if (!safetyResult.safe) continue;
    if (!recipeFitsEquipment(recipe, equipment)) continue;
    if (!recipeFitsTime(recipe, maxCookTime)) continue;

    const availability = getRecipeAvailability(recipe, fridge);
    let score = availability.matchPercent * 0.6;
    score += availability.expiringUsed.length * 9;
    if (recipe.goalTags.includes(goal)) score += 14;
    if (recipe.nutrition.protein >= 30) score += 4;
    if (seed > 0) score += seededValue(`${recipe.id}:${seed}`) * 4;
    entries.push({ recipe, availability, safety: safetyResult, score });
  }

  entries.sort((a, b) => b.score - a.score || a.recipe.title.localeCompare(b.recipe.title));
  return entries;
}

/** Recipes that fail the safety profile (never shown in generated results). */
export function getBlockedRecipes(
  safety: AllergySafetyConfig,
  source: Recipe[] = RECIPES,
): BlockedRecipeEntry[] {
  const blocked: BlockedRecipeEntry[] = [];
  for (const recipe of source) {
    const safetyResult = evaluateRecipeSafety(recipe, safety);
    if (!safetyResult.safe) blocked.push({ recipe, safety: safetyResult });
  }
  return blocked;
}

export function filterRecipeEntries(
  entries: RecipeEntry[],
  filter: QuickFilter,
  savedRecipeIds: string[],
): RecipeEntry[] {
  switch (filter) {
    case 'expiring':
      return entries.filter((entry) => entry.availability.expiringUsed.length > 0);
    case 'under30':
      return entries.filter((entry) => getTotalTime(entry.recipe) <= 30);
    case 'high-protein':
      return entries.filter(
        (entry) => entry.recipe.nutrition.protein >= 30 || entry.recipe.goalTags.includes('high-protein'),
      );
    case 'saved':
      return entries.filter((entry) => savedRecipeIds.includes(entry.recipe.id));
    case 'all':
    default:
      return entries;
  }
}

export function searchRecipeEntries(entries: RecipeEntry[], query: string): RecipeEntry[] {
  const term = query.trim().toLowerCase();
  if (!term) return entries;
  return entries.filter(
    (entry) =>
      entry.recipe.title.toLowerCase().includes(term) ||
      entry.recipe.subtitle.toLowerCase().includes(term) ||
      entry.recipe.cuisine.toLowerCase().includes(term) ||
      entry.recipe.ingredients.some((item) => item.ingredientId.replace(/_/g, ' ').includes(term)),
  );
}
