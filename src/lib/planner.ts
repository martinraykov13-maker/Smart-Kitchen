import { getIngredient } from '../data/ingredients';
import { RECIPES, getRecipe } from '../data/recipes';
import { DEFAULT_STORE_ID } from '../data/stores';
import type {
  AllergySafetyConfig,
  DayPlan,
  FridgeItem,
  MealPlan,
  MealSlot,
  NutritionMacros,
  Recipe,
  UserProfile,
} from '../types';
import { uid } from './format';
import { canonicalStock } from './fridge';
import { recipeFitsEquipment, recipeFitsTime, seededValue } from './recipes';
import { evaluateRecipeSafety, getSafetySignature } from './safety';
import { resolveStore } from './shopping';

export const DAY_LABELS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const MEAL_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export interface PlannerInput {
  profile: UserProfile;
  /** Combined safety for the primary profile and, on Ultra, every household member. */
  safety: AllergySafetyConfig;
  householdNames: string[];
  expiringIngredientIds?: string[];
  seed?: number;
  /** Current fridge stock and store, used to price missing groceries while planning. */
  fridge?: FridgeItem[];
  storeId?: string;
  weeklyBudget?: number;
}

export interface PlannerResult {
  plan: MealPlan | null;
  error?: string;
}

export function emptyNutrition(): NutritionMacros {
  return { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 };
}

export function addNutrition(a: NutritionMacros, b: NutritionMacros): NutritionMacros {
  return {
    calories: a.calories + b.calories,
    protein: a.protein + b.protein,
    carbs: a.carbs + b.carbs,
    fat: a.fat + b.fat,
    fiber: a.fiber + b.fiber,
    sugar: a.sugar + b.sugar,
    sodium: a.sodium + b.sodium,
  };
}

export function scaleNutrition(nutrition: NutritionMacros, factor: number): NutritionMacros {
  return {
    calories: nutrition.calories * factor,
    protein: nutrition.protein * factor,
    carbs: nutrition.carbs * factor,
    fat: nutrition.fat * factor,
    fiber: nutrition.fiber * factor,
    sugar: nutrition.sugar * factor,
    sodium: nutrition.sodium * factor,
  };
}

function roundNutrition(nutrition: NutritionMacros): NutritionMacros {
  return {
    calories: Math.round(nutrition.calories),
    protein: Math.round(nutrition.protein),
    carbs: Math.round(nutrition.carbs),
    fat: Math.round(nutrition.fat),
    fiber: Math.round(nutrition.fiber),
    sugar: Math.round(nutrition.sugar),
    sodium: Math.round(nutrition.sodium),
  };
}

/** Per-person nutrition for one planned day (all meals use one shared household recipe). */
export function getDayNutrition(day: DayPlan): NutritionMacros {
  let total = emptyNutrition();
  for (const meal of day.meals) {
    const recipe = getRecipe(meal.recipeId);
    if (recipe) total = addNutrition(total, recipe.nutrition);
  }
  return roundNutrition(total);
}

/** Per-person average across the plan. */
export function getPlanAverageNutrition(days: DayPlan[]): NutritionMacros {
  if (days.length === 0) return emptyNutrition();
  let total = emptyNutrition();
  for (const day of days) {
    total = addNutrition(total, getDayNutrition(day));
  }
  return roundNutrition(scaleNutrition(total, 1 / days.length));
}

/** Build safe slot pools, with gentle fallbacks when a profile is very restrictive. */
function getSlotPool(slot: MealSlot, candidates: Recipe[], mainPool: Recipe[]): Recipe[] {
  if (slot === 'lunch' || slot === 'dinner') return mainPool;

  if (slot === 'breakfast') {
    const breakfast = candidates.filter((recipe) => recipe.mealTypes.includes('breakfast'));
    if (breakfast.length > 0) return breakfast;
    // No safe breakfast recipe: offer the five lightest safe dishes instead of a
    // tiny pool, so one expensive dish is never forced by same-day constraints.
    return [...candidates].sort((a, b) => a.nutrition.calories - b.nutrition.calories).slice(0, 5);
  }

  const snacks = candidates.filter((recipe) => recipe.mealTypes.includes('snack'));
  const lighter = candidates.filter((recipe) => recipe.nutrition.calories <= 430);
  const combined = Array.from(new Map([...snacks, ...lighter].map((recipe) => [recipe.id, recipe])).values());
  if (combined.length >= 4) return combined;
  const lightest = [...candidates].sort((a, b) => a.nutrition.calories - b.nutrition.calories).slice(0, 5);
  return Array.from(new Map([...combined, ...lightest].map((recipe) => [recipe.id, recipe])).values());
}

/**
 * Price the missing groceries for a set of weekly ingredient needs, using the
 * same whole-pack retail model as the shopping list.
 */
export function estimatePlanGroceryCost(
  needs: Map<string, number>,
  stock: Record<string, number>,
  storeId: string,
): number {
  const store = resolveStore(storeId);
  let total = 0;
  needs.forEach((needed, ingredientId) => {
    const ingredient = getIngredient(ingredientId);
    if (!ingredient) return;
    const shortfall = needed - (stock[ingredientId] ?? 0);
    if (shortfall > 0.001) {
      const packs = Math.max(1, Math.ceil(shortfall / ingredient.packageSize - 1e-9));
      total += packs * ingredient.basePrice * store.priceMultiplier;
    }
  });
  return Math.round(total * 100) / 100;
}

/**
 * Deterministic, local planner heuristic.
 * - Strictly uses only recipes that pass safety, time and equipment filters.
 * - Reuses ingredients across the week to reduce waste and shopping cost.
 * - Steers each choice toward the weekly budget using real pack prices and fridge stock.
 */
export function generateMealPlan(input: PlannerInput): PlannerResult {
  const { profile, safety } = input;
  const seed = input.seed ?? 0;
  const expiring = new Set(input.expiringIngredientIds ?? []);

  const safeCandidates = RECIPES.filter((recipe) => {
    if (!evaluateRecipeSafety(recipe, safety).safe) return false;
    if (!recipeFitsEquipment(recipe, profile.preferences.equipment)) return false;
    if (!recipeFitsTime(recipe, profile.preferences.maxCookTime)) return false;
    return true;
  });

  if (safeCandidates.length === 0) {
    return {
      plan: null,
      error:
        'No recipe passes all of your safety, time and equipment filters. Raise your max cooking time or add kitchen equipment. Safety filters are never relaxed.',
    };
  }

  const mainPool = safeCandidates.filter(
    (recipe) => recipe.mealTypes.includes('lunch') || recipe.mealTypes.includes('dinner'),
  );
  if (mainPool.length === 0) {
    return {
      plan: null,
      error:
        'No lunch or dinner recipe fits your current time, equipment and safety filters. Raise your max cooking time or add kitchen equipment.',
    };
  }

  const weekUse: Record<string, number> = {};
  const usedIngredients = new Set<string>();
  const days: DayPlan[] = [];
  const stock = canonicalStock(input.fridge ?? []);
  const storeId = input.storeId ?? DEFAULT_STORE_ID;
  const weeklyBudget = input.weeklyBudget ?? profile.preferences.weeklyBudget;
  const plannedNeeds = new Map<string, number>();
  let plannedCost = 0;

  for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
    const dayUsed = new Set<string>();
    const meals: DayPlan['meals'] = [];
    let dayCalories = 0;

    for (const slot of MEAL_SLOTS) {
      const pool = getSlotPool(slot, safeCandidates, mainPool);
      if (pool.length === 0) continue;

      let best: Recipe | null = null;
      let bestScore = Number.NEGATIVE_INFINITY;
      let bestNeeds: Map<string, number> | null = null;
      let bestCost = plannedCost;

      for (const recipe of pool) {
        let score = 0;
        if (dayUsed.has(recipe.id)) score -= 1000;
        score -= (weekUse[recipe.id] ?? 0) * 11;

        const shared = recipe.ingredients.filter((item) => usedIngredients.has(item.ingredientId)).length;
        score += shared * 1.8;
        score += recipe.ingredients.filter((item) => expiring.has(item.ingredientId)).length * 2.4;
        score += seededValue(`${recipe.id}:${dayIndex}:${slot}:${seed}`) * 0.8;

        // Budget steering uses real retail packs and current fridge stock. It
        // prefers recipes that reuse what is already in the kitchen and keeps the
        // weekly basket inside the budget whenever the safe catalog allows it.
        const scale = profile.preferences.servings / recipe.servings;
        const trialNeeds = new Map(plannedNeeds);
        for (const item of recipe.ingredients) {
          trialNeeds.set(item.ingredientId, (trialNeeds.get(item.ingredientId) ?? 0) + item.quantity * scale);
        }
        const trialCost = estimatePlanGroceryCost(trialNeeds, stock, storeId);
        const addedCost = Math.max(0, trialCost - plannedCost);
        score -= addedCost * 1.15;
        // Price pressure starts on day one. Otherwise the planner can buy expensive
        // proteins early, then keep reusing them only because the cost is already sunk.
        if (weeklyBudget > 0) {
          score -= trialCost * 8;
          const overBudget = trialCost - weeklyBudget;
          if (overBudget > 0) score -= 400 + overBudget * 15;
        }

        // Gentle calorie steering: lighter breakfasts and snacks, satisfying mains.
        if (slot === 'breakfast') score -= Math.max(0, recipe.nutrition.calories - 430) * 0.02;
        if (slot === 'snack') score -= Math.max(0, recipe.nutrition.calories - 360) * 0.025;
        if (slot === 'lunch') score -= Math.abs(recipe.nutrition.calories - 520) * 0.008;
        if (slot === 'dinner') score -= Math.abs(recipe.nutrition.calories - 560) * 0.008;

        // If the day is already far over target before dinner, nudge toward a lighter option.
        if (slot === 'dinner' && dayCalories > profile.dailyCalorieTarget * 0.6) {
          score -= Math.max(0, recipe.nutrition.calories - 450) * 0.03;
        }

        if (score > bestScore) {
          bestScore = score;
          best = recipe;
          bestNeeds = trialNeeds;
          bestCost = trialCost;
        }
      }

      if (!best) continue;
      meals.push({ recipeId: best.id, slot, servings: profile.preferences.servings });
      dayUsed.add(best.id);
      weekUse[best.id] = (weekUse[best.id] ?? 0) + 1;
      dayCalories += best.nutrition.calories;
      for (const item of best.ingredients) usedIngredients.add(item.ingredientId);
      if (bestNeeds) {
        plannedNeeds.clear();
        bestNeeds.forEach((quantity, ingredientId) => plannedNeeds.set(ingredientId, quantity));
        plannedCost = bestCost;
      }
    }

    days.push({ dayIndex, label: DAY_LABELS[dayIndex], meals });
  }

  let totalIngredientUses = 0;
  const uniqueIngredients = new Set<string>();
  for (const day of days) {
    for (const meal of day.meals) {
      const recipe = getRecipe(meal.recipeId);
      if (!recipe) continue;
      totalIngredientUses += recipe.ingredients.length;
      for (const item of recipe.ingredients) uniqueIngredients.add(item.ingredientId);
    }
  }

  const reusePercent =
    totalIngredientUses > 0
      ? Math.max(0, Math.min(99, Math.round((1 - uniqueIngredients.size / totalIngredientUses) * 100)))
      : 0;

  const plan: MealPlan = {
    id: uid('plan'),
    createdAt: new Date().toISOString(),
    days,
    targetCalories: profile.dailyCalorieTarget,
    avgDailyNutrition: getPlanAverageNutrition(days),
    reusePercent,
    uniqueIngredientCount: uniqueIngredients.size,
    totalIngredientUses,
    householdNames: input.householdNames,
    safetySignature: getSafetySignature(safety),
    servings: profile.preferences.servings,
  };

  return { plan };
}

export interface PlanSafetyIssue {
  dayIndex: number;
  dayLabel: string;
  slot: MealSlot;
  recipeId: string;
  recipeTitle: string;
  reasons: string[];
}

/** Re-check a saved plan against the *current* combined safety profile. */
export function checkPlanSafety(plan: MealPlan, safety: AllergySafetyConfig): { safe: boolean; issues: PlanSafetyIssue[] } {
  const issues: PlanSafetyIssue[] = [];
  for (const day of plan.days) {
    for (const meal of day.meals) {
      const recipe = getRecipe(meal.recipeId);
      if (!recipe) {
        issues.push({
          dayIndex: day.dayIndex,
          dayLabel: day.label,
          slot: meal.slot,
          recipeId: meal.recipeId,
          recipeTitle: 'Unknown recipe',
          reasons: ['Recipe is no longer in the catalog'],
        });
        continue;
      }
      const result = evaluateRecipeSafety(recipe, safety);
      if (!result.safe) {
        issues.push({
          dayIndex: day.dayIndex,
          dayLabel: day.label,
          slot: meal.slot,
          recipeId: recipe.id,
          recipeTitle: recipe.title,
          reasons: result.summary,
        });
      }
    }
  }
  return { safe: issues.length === 0, issues };
}

