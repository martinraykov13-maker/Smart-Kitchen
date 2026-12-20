import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getDefaultZone, getIngredient } from '../data/ingredients';
import { GOAL_CALORIE_TARGETS, getRecipe } from '../data/recipes';
import { STORE_BY_ID, buildOrderOnlineUrl } from '../data/stores';
import type {
  AllergySafetyConfig,
  CanonicalUnit,
  FitnessGoal,
  FridgeItem,
  HouseholdMember,
  InputUnit,
  MealPlan,
  PracticalPreferences,
  Recipe,
  ShoppingDraft,
  ShoppingItem,
  SponsoredCard,
  StorageZone,
  TabId,
  Tier,
  ToastMessage,
  UserProfile,
} from '../types';
import {
  addCustomExclusion as addExclusionToSafety,
  getIngredientSafety,
  isIngredientSafe,
  toggleCondition,
} from '../lib/safety';
import {
  createSponsoredShoppingItem,
  getMissingDraftsForPlan,
  getMissingDraftsForRecipe,
  mergeDraftsIntoShopping,
} from '../lib/shopping';
import { deductFromFridge } from '../lib/fridge';
import { FREE_FRIDGE_LIMIT, FREE_GENERATION_LIMIT, TIER_PLANS, featureAvailable } from '../lib/tiers';
import { dateOffset, getWeekKey, normaliseText, roundQuantity, toCanonical, uid } from '../lib/format';

/* --------------------------- Initial data -------------------------- */

function seedFridgeItem(ingredientId: string, quantity: number, expiryInDays: number, index: number): FridgeItem {
  const ingredient = getIngredient(ingredientId);
  if (!ingredient) throw new Error(`Unknown seed ingredient: ${ingredientId}`);
  const zone: StorageZone = getDefaultZone(ingredientId);
  return {
    id: `seed_${ingredientId}_${index}`,
    ingredientId,
    quantity,
    unit: ingredient.unit,
    zone,
    expiryDate: dateOffset(expiryInDays),
    addedAt: new Date(Date.now() - index * 3_600_000).toISOString(),
  };
}

function createSeedFridge(): FridgeItem[] {
  const seed: [string, number, number][] = [
    /* Fridge */
    ['chicken_breast', 500, 2],
    ['salmon_fillet', 400, 1],
    ['cod_fillet', 300, 3],
    ['tofu', 400, 4],
    ['eggs', 8, 10],
    ['greek_yogurt', 500, 4],
    ['milk', 1000, 3],
    ['feta', 150, 6],
    ['cheddar', 200, 12],
    ['zucchini', 2, 3],
    ['carrots', 500, 9],
    ['broccoli', 400, 3],
    ['spinach', 200, 1],
    ['bell_pepper', 2, 5],
    ['cherry_tomatoes', 250, 2],
    ['red_cabbage', 300, 12],
    ['parsley', 30, 2],
    ['lemon', 4, 8],
    ['avocado', 2, 2],
    ['banana', 4, 2],
    ['sourdough_bread', 6, 2],
    ['tomatoes', 350, 4],
    ['oat_milk', 1000, 7],
    /* Freezer */
    ['shrimp', 300, 28],
    ['mixed_berries', 300, 90],
    /* Pantry */
    ['chickpeas', 480, 180],
    ['white_beans', 480, 200],
    ['quinoa', 500, 200],
    ['rice', 1000, 300],
    ['linguine', 500, 280],
    ['rolled_oats', 500, 120],
    ['onion', 4, 18],
    ['garlic', 10, 30],
    ['ginger', 100, 10],
    ['baby_potatoes', 750, 14],
    ['olive_oil', 750, 300],
    ['tahini', 270, 180],
    ['peanut_butter', 350, 90],
    ['soy_sauce', 150, 240],
    ['honey', 250, 365],
    ['chia_seeds', 200, 200],
    ['coconut_milk', 400, 90],
    ['vegetable_stock', 1000, 90],
    ['canned_tomatoes', 400, 250],
  ];
  return seed.map(([id, quantity, days], index) => seedFridgeItem(id, quantity, days, index));
}

function createSeedShopping(): ShoppingItem[] {
  const seed: { ingredientId: string; quantity: number; aisleSource: 'recipe' | 'manual' }[] = [
    { ingredientId: 'oregano', quantity: 4, aisleSource: 'recipe' },
    { ingredientId: 'butter', quantity: 30, aisleSource: 'recipe' },
    { ingredientId: 'chili_flakes', quantity: 2, aisleSource: 'recipe' },
    { ingredientId: 'basil', quantity: 20, aisleSource: 'recipe' },
    { ingredientId: 'curry_powder', quantity: 12, aisleSource: 'recipe' },
  ];
  return seed.flatMap((entry, index) => {
    const ingredient = getIngredient(entry.ingredientId);
    if (!ingredient) return [];
    return [
      {
        id: `seed_shop_${index}`,
        ingredientId: ingredient.id,
        name: ingredient.name,
        emoji: ingredient.emoji,
        aisle: ingredient.aisle,
        quantity: entry.quantity,
        unit: ingredient.unit,
        checked: false,
        source: entry.aisleSource,
      },
    ];
  });
}

function createDefaultProfile(): UserProfile {
  return {
    name: '',
    safety: { conditionIds: [], customExclusions: [] },
    goal: 'maintain',
    dailyCalorieTarget: GOAL_CALORIE_TARGETS.maintain,
    preferences: {
      weeklyBudget: 100,
      maxCookTime: 45,
      skill: 'home-cook',
      equipment: ['stove', 'oven', 'blender'],
      servings: 2,
    },
    household: [
      {
        id: 'member-2',
        name: 'Household member 2',
        conditionIds: ['celiac_disease'],
        customExclusions: [],
        goal: 'muscle-gain',
      },
      {
        id: 'member-3',
        name: 'Household member 3',
        conditionIds: ['peanut_allergy'],
        customExclusions: [],
        goal: 'maintain',
      },
    ],
    householdSharing: true,
  };
}

interface AppData {
  tier: Tier;
  isOnboarded: boolean;
  profile: UserProfile;
  fridge: FridgeItem[];
  shopping: ShoppingItem[];
  plan: MealPlan | null;
  generationsUsed: number;
  generationWeek: string;
  generationBatch: number;
  lastGeneratedAt: string | null;
  savedRecipeIds: string[];
  selectedStoreId: string;
  sidebarCollapsed: boolean;
  activeTab: TabId;
  toasts: ToastMessage[];
}

function createInitialData(): AppData {
  return {
    tier: 'pro',
    isOnboarded: false,
    profile: createDefaultProfile(),
    fridge: createSeedFridge(),
    shopping: createSeedShopping(),
    plan: null,
    generationsUsed: 0,
    generationWeek: getWeekKey(),
    generationBatch: 0,
    lastGeneratedAt: null,
    savedRecipeIds: [],
    selectedStoreId: 'kaufland',
    sidebarCollapsed: false,
    activeTab: 'home',
    toasts: [],
  };
}

/* ----------------------------- Actions ----------------------------- */

export interface AddFridgeInput {
  ingredientId: string;
  quantity: number;
  unit: InputUnit;
  zone: StorageZone;
  expiryDate?: string;
}

export interface AddFridgeResult {
  ok: boolean;
  reason?: 'limit' | 'invalid';
}

interface AppActions {
  setActiveTab: (tab: TabId) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setTier: (tier: Tier) => void;
  completeOnboarding: (profile: UserProfile) => void;
  updateName: (name: string) => void;
  setGoal: (goal: FitnessGoal) => void;
  setDailyCalorieTarget: (calories: number) => void;
  updatePreferences: (patch: Partial<PracticalPreferences>) => void;
  toggleSafetyCondition: (conditionId: string) => void;
  addCustomExclusion: (raw: string) => boolean;
  removeCustomExclusion: (raw: string) => void;
  addFridgeItem: (input: AddFridgeInput) => AddFridgeResult;
  quickAddStaple: (ingredientId: string, zone?: StorageZone) => AddFridgeResult;
  updateFridgeQuantity: (itemId: string, quantity: number) => void;
  removeFridgeItem: (itemId: string) => void;
  cookRecipe: (recipeId: string, servings: number) => { deductedCount: number; removedCount: number; missingCount: number } | null;
  consumeGeneration: () => boolean;
  setPlan: (plan: MealPlan | null) => void;
  addDraftsToShopping: (drafts: ShoppingDraft[]) => number;
  addMissingForRecipe: (recipeId: string, servings?: number) => number;
  addPlanGroceries: () => number;
  toggleShoppingItem: (itemId: string) => void;
  removeShoppingItem: (itemId: string) => void;
  clearCheckedShopping: () => void;
  addManualShoppingItem: (input: { ingredientId: string; quantity: number; unit: InputUnit }) => boolean;
  addSponsoredProduct: (card: SponsoredCard) => boolean;
  setSelectedStore: (storeId: string) => void;
  addHouseholdMember: (member: Omit<HouseholdMember, 'id'>) => { ok: boolean; reason?: 'tier' | 'max' };
  updateHouseholdMember: (member: HouseholdMember) => { ok: boolean; reason?: 'tier' };
  removeHouseholdMember: (memberId: string) => void;
  setHouseholdSharing: (enabled: boolean) => void;
  toggleSavedRecipe: (recipeId: string) => void;
  syncWeek: () => void;
  resetDemo: () => void;
  addToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (toastId: string) => void;
  getOrderUrl: (storeId: string) => string | null;
}

export type AppState = AppData & AppActions;

/** Insert one fridge line, merging identical ingredient + zone + expiry. */
function insertFridgeItem(fridge: FridgeItem[], tier: Tier, input: AddFridgeInput): { fridge: FridgeItem[]; result: AddFridgeResult } {
  const ingredient = getIngredient(input.ingredientId);
  if (!ingredient || !Number.isFinite(input.quantity) || input.quantity <= 0) {
    return { fridge, result: { ok: false, reason: 'invalid' } };
  }

  const canonicalQuantity = roundQuantity(toCanonical(input.quantity, input.unit, ingredient.unit));
  if (canonicalQuantity <= 0) return { fridge, result: { ok: false, reason: 'invalid' } };

  const expiry = input.expiryDate || undefined;
  const existingIndex = fridge.findIndex(
    (item) =>
      item.ingredientId === ingredient.id && item.zone === input.zone && (item.expiryDate || undefined) === expiry,
  );

  if (existingIndex >= 0) {
    const next = fridge.map((item, index) =>
      index === existingIndex
        ? { ...item, quantity: roundQuantity(item.quantity + canonicalQuantity) }
        : item,
    );
    return { fridge: next, result: { ok: true } };
  }

  if (tier === 'free' && fridge.length >= FREE_FRIDGE_LIMIT) {
    return { fridge, result: { ok: false, reason: 'limit' } };
  }

  const nextItem: FridgeItem = {
    id: uid('fridge'),
    ingredientId: ingredient.id,
    quantity: canonicalQuantity,
    unit: ingredient.unit,
    zone: input.zone,
    expiryDate: expiry,
    addedAt: new Date().toISOString(),
  };
  return { fridge: [...fridge, nextItem], result: { ok: true } };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...createInitialData(),

      setActiveTab: (tab) => set({ activeTab: tab }),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

      setTier: (tier) => {
        if (get().tier === tier) return;
        set({ tier });
        get().addToast(`Demo tier switched to ${TIER_PLANS[tier].name}. No payment was taken.`, 'info');
      },

      completeOnboarding: (profile) => {
        const safeProfile: UserProfile = {
          ...profile,
          name: profile.name.trim(),
          preferences: {
            ...profile.preferences,
            equipment: profile.preferences.equipment.length > 0 ? profile.preferences.equipment : ['stove'],
            servings: Math.min(8, Math.max(1, Math.round(profile.preferences.servings))),
            weeklyBudget: Math.min(250, Math.max(25, Math.round(profile.preferences.weeklyBudget))),
          },
        };
        set({ profile: safeProfile, isOnboarded: true, generationWeek: getWeekKey() });
        get().addToast('Your safety profile is active. Every filter is free, on every plan.', 'success');
      },

      updateName: (name) => set((state) => ({ profile: { ...state.profile, name: name.slice(0, 40) } })),

      setGoal: (goal) => {
        if (!featureAvailable(get().tier, 'macros')) return;
        set((state) => ({
          profile: {
            ...state.profile,
            goal,
            dailyCalorieTarget: GOAL_CALORIE_TARGETS[goal],
          },
        }));
      },

      setDailyCalorieTarget: (calories) => {
        if (!featureAvailable(get().tier, 'macros')) return;
        set((state) => ({
          profile: {
            ...state.profile,
            dailyCalorieTarget: Math.min(4000, Math.max(1200, Math.round(calories / 50) * 50)),
          },
        }));
      },

      updatePreferences: (patch) =>
        set((state) => {
          const nextPreferences: PracticalPreferences = { ...state.profile.preferences, ...patch };
          if (patch.equipment && patch.equipment.length === 0) {
            nextPreferences.equipment = state.profile.preferences.equipment;
          }
          nextPreferences.servings = Math.min(8, Math.max(1, Math.round(nextPreferences.servings)));
          nextPreferences.weeklyBudget = Math.min(250, Math.max(25, Math.round(nextPreferences.weeklyBudget)));
          return { profile: { ...state.profile, preferences: nextPreferences } };
        }),

      toggleSafetyCondition: (conditionId) =>
        set((state) => ({
          profile: {
            ...state.profile,
            safety: toggleCondition(state.profile.safety, conditionId),
          },
        })),

      addCustomExclusion: (raw) => {
        const current = get().profile.safety;
        const next = addExclusionToSafety(current, raw);
        if (!next) {
          get().addToast('Type at least 2 characters, or the exclusion is already listed.', 'info');
          return false;
        }
        set((state) => ({ profile: { ...state.profile, safety: next } }));
        return true;
      },

      removeCustomExclusion: (raw) =>
        set((state) => ({
          profile: {
            ...state.profile,
            safety: {
              ...state.profile.safety,
              customExclusions: state.profile.safety.customExclusions.filter(
                (item) => normaliseText(item) !== normaliseText(raw),
              ),
            },
          },
        })),

      addFridgeItem: (input) => {
        const state = get();
        const { fridge, result } = insertFridgeItem(state.fridge, state.tier, input);
        if (!result.ok) {
          if (result.reason === 'limit') {
            get().addToast(
              `The Free plan includes ${FREE_FRIDGE_LIMIT} active fridge items. Upgrade or remove an item to add more.`,
              'warning',
            );
          } else {
            get().addToast('Enter a valid quantity greater than zero.', 'warning');
          }
          return result;
        }
        set({ fridge });
        const ingredient = getIngredient(input.ingredientId);
        get().addToast(`${ingredient?.name ?? 'Item'} added to your ${input.zone === 'pantry' ? 'pantry' : input.zone}.`, 'success');
        return result;
      },

      quickAddStaple: (ingredientId, zone) => {
        const ingredient = getIngredient(ingredientId);
        if (!ingredient) return { ok: false, reason: 'invalid' };
        return get().addFridgeItem({
          ingredientId,
          quantity: ingredient.packageSize,
          unit: ingredient.unit,
          zone: zone ?? getDefaultZone(ingredientId),
        });
      },

      updateFridgeQuantity: (itemId, quantity) =>
        set((state) => ({
          fridge:
            quantity <= 0
              ? state.fridge.filter((item) => item.id !== itemId)
              : state.fridge.map((item) =>
                  item.id === itemId ? { ...item, quantity: roundQuantity(quantity) } : item,
                ),
        })),

      removeFridgeItem: (itemId) => {
        const item = get().fridge.find((entry) => entry.id === itemId);
        if (!item) return;
        set((state) => ({ fridge: state.fridge.filter((entry) => entry.id !== itemId) }));
        const ingredient = getIngredient(item.ingredientId);
        get().addToast(`${ingredient?.name ?? 'Item'} removed from your fridge.`, 'info');
      },

      cookRecipe: (recipeId, servings) => {
        const recipe: Recipe | undefined = getRecipe(recipeId);
        if (!recipe) return null;
        const scale = Math.max(0.25, servings) / recipe.servings;
        const needs = recipe.ingredients.map((item) => ({
          ingredientId: item.ingredientId,
          quantity: item.quantity * scale,
          unit: item.unit,
        }));
        const result = deductFromFridge(get().fridge, needs);
        set({ fridge: result.fridge });
        if (result.deductedCount > 0) {
          const removedText = result.removedCount > 0 ? ` ${result.removedCount} empty line${result.removedCount === 1 ? '' : 's'} cleared.` : '';
          get().addToast(
            `${recipe.title} cooked. ${result.deductedCount} ingredient${result.deductedCount === 1 ? '' : 's'} deducted from your fridge.${removedText}`,
            'success',
          );
        } else {
          get().addToast(`${recipe.title} cooked. Nothing was deducted because your fridge had no matching stock.`, 'info');
        }
        if (result.shortfallIngredientIds.length > 0 && result.deductedCount > 0) {
          const names = result.shortfallIngredientIds
            .map((id) => getIngredient(id)?.name)
            .filter(Boolean)
            .slice(0, 3)
            .join(', ');
          get().addToast(`Some stock ran short: ${names}. Add it to your shopping list next time.`, 'info');
        }
        return {
          deductedCount: result.deductedCount,
          removedCount: result.removedCount,
          missingCount: result.shortfallIngredientIds.length,
        };
      },

      consumeGeneration: () => {
        const state = get();
        const week = getWeekKey();
        const usedThisWeek = state.generationWeek === week ? state.generationsUsed : 0;

        if (state.tier === 'free' && usedThisWeek >= FREE_GENERATION_LIMIT) {
          return false;
        }

        set({
          generationsUsed: usedThisWeek + 1,
          generationWeek: week,
          generationBatch: state.generationBatch + 1,
          lastGeneratedAt: new Date().toISOString(),
        });
        return true;
      },

      setPlan: (plan) => set({ plan }),

      addDraftsToShopping: (drafts) => {
        if (drafts.length === 0) {
          get().addToast('Your fridge already covers every ingredient.', 'info');
          return 0;
        }
        set((state) => ({ shopping: mergeDraftsIntoShopping(state.shopping, drafts) }));
        get().addToast(
          `${drafts.length} ingredient${drafts.length === 1 ? '' : 's'} added to your shopping list.`,
          'success',
        );
        return drafts.length;
      },

      addMissingForRecipe: (recipeId, servings) => {
        const recipe = getRecipe(recipeId);
        if (!recipe) return 0;
        const targetServings = servings ?? get().profile.preferences.servings;
        const drafts = getMissingDraftsForRecipe(recipe, get().fridge, targetServings, 'recipe');
        return get().addDraftsToShopping(drafts);
      },

      addPlanGroceries: () => {
        const plan = get().plan;
        if (!plan) {
          get().addToast('Generate a meal plan first.', 'info');
          return 0;
        }
        const drafts = getMissingDraftsForPlan(plan, get().fridge);
        if (drafts.length === 0) {
          get().addToast('Your fridge already covers the whole plan. Nothing to add.', 'info');
          return 0;
        }
        set((state) => ({ shopping: mergeDraftsIntoShopping(state.shopping, drafts) }));
        get().addToast(
          `${drafts.length} missing plan ingredient${drafts.length === 1 ? '' : 's'} added to your shopping list.`,
          'success',
        );
        return drafts.length;
      },

      toggleShoppingItem: (itemId) =>
        set((state) => ({
          shopping: state.shopping.map((item) =>
            item.id === itemId ? { ...item, checked: !item.checked } : item,
          ),
        })),

      removeShoppingItem: (itemId) =>
        set((state) => ({ shopping: state.shopping.filter((item) => item.id !== itemId) })),

      clearCheckedShopping: () => {
        const before = get().shopping.length;
        const next = get().shopping.filter((item) => !item.checked);
        set({ shopping: next });
        if (next.length < before) get().addToast('Checked items cleared.', 'info');
      },

      addManualShoppingItem: ({ ingredientId, quantity, unit }) => {
        const ingredient = getIngredient(ingredientId);
        if (!ingredient || !Number.isFinite(quantity) || quantity <= 0) {
          get().addToast('Choose an ingredient and a valid quantity.', 'warning');
          return false;
        }
        const canonicalQuantity = roundQuantity(toCanonical(quantity, unit, ingredient.unit));
        const draft: ShoppingDraft = {
          ingredientId: ingredient.id,
          name: ingredient.name,
          emoji: ingredient.emoji,
          aisle: ingredient.aisle,
          quantity: canonicalQuantity,
          unit: ingredient.unit,
          source: 'manual',
        };
        set((state) => ({ shopping: mergeDraftsIntoShopping(state.shopping, [draft]) }));
        get().addToast(`${ingredient.name} added to your list.`, 'success');
        return true;
      },

      addSponsoredProduct: (card) => {
        if (!isIngredientSafe(card.ingredientId, get().profile.safety)) {
          get().addToast('This partner product conflicts with your safety profile, so it was not added.', 'warning');
          return false;
        }
        const item = createSponsoredShoppingItem(card);
        if (!item) return false;
        set((state) => ({ shopping: [...state.shopping, item] }));
        get().addToast(`${card.productName} added as a sponsored partner pick.`, 'success');
        return true;
      },

      setSelectedStore: (storeId) => {
        if (STORE_BY_ID[storeId]) set({ selectedStoreId: storeId });
      },

      addHouseholdMember: (member) => {
        const state = get();
        if (!featureAvailable(state.tier, 'household')) return { ok: false, reason: 'tier' };
        if (state.profile.household.length >= 4) return { ok: false, reason: 'max' };
        const nextMember: HouseholdMember = {
          ...member,
          id: uid('member'),
          name: member.name.trim().slice(0, 30) || `Household member ${state.profile.household.length + 2}`,
        };
        set({ profile: { ...state.profile, household: [...state.profile.household, nextMember] } });
        get().addToast(`${nextMember.name} added to your household.`, 'success');
        return { ok: true };
      },

      updateHouseholdMember: (member) => {
        const state = get();
        if (!featureAvailable(state.tier, 'household')) return { ok: false, reason: 'tier' };
        set({
          profile: {
            ...state.profile,
            household: state.profile.household.map((item) =>
              item.id === member.id ? { ...member, name: member.name.trim().slice(0, 30) || item.name } : item,
            ),
          },
        });
        return { ok: true };
      },

      removeHouseholdMember: (memberId) => {
        if (!featureAvailable(get().tier, 'household')) return;
        set((state) => ({
          profile: { ...state.profile, household: state.profile.household.filter((item) => item.id !== memberId) },
        }));
      },

      setHouseholdSharing: (enabled) => {
        if (!featureAvailable(get().tier, 'household')) return;
        set((state) => ({ profile: { ...state.profile, householdSharing: enabled } }));
      },

      toggleSavedRecipe: (recipeId) =>
        set((state) => ({
          savedRecipeIds: state.savedRecipeIds.includes(recipeId)
            ? state.savedRecipeIds.filter((id) => id !== recipeId)
            : [...state.savedRecipeIds, recipeId],
        })),

      syncWeek: () => {
        const week = getWeekKey();
        if (get().generationWeek !== week) {
          set({ generationWeek: week, generationsUsed: 0 });
        }
      },

      resetDemo: () => {
        const fresh = createInitialData();
        set({ ...fresh, toasts: [{ id: uid('toast'), message: 'Demo data reset. The onboarding flow will open.', tone: 'info' }] });
        globalThis.setTimeout(() => get().dismissToast(get().toasts[0]?.id ?? ''), 4200);
      },

      addToast: (message, tone = 'success') => {
        const id = uid('toast');
        set((state) => ({ toasts: [...state.toasts.slice(-2), { id, message, tone }] }));
        globalThis.setTimeout(() => get().dismissToast(id), 4500);
      },

      dismissToast: (toastId) =>
        set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== toastId) })),

      getOrderUrl: (storeId) => {
        const store = STORE_BY_ID[storeId];
        if (!store) return null;
        const itemNames = get()
          .shopping.filter((item) => !item.checked)
          .map((item) => item.name);
        return buildOrderOnlineUrl(store, itemNames);
      },
    }),
    {
      name: 'virtual-fridge-safe-kitchen-v1',
      version: 1,
      partialize: (state) => ({
        tier: state.tier,
        isOnboarded: state.isOnboarded,
        profile: state.profile,
        fridge: state.fridge,
        shopping: state.shopping,
        plan: state.plan,
        generationsUsed: state.generationsUsed,
        generationWeek: state.generationWeek,
        generationBatch: state.generationBatch,
        lastGeneratedAt: state.lastGeneratedAt,
        savedRecipeIds: state.savedRecipeIds,
        selectedStoreId: state.selectedStoreId,
        sidebarCollapsed: state.sidebarCollapsed,
        activeTab: state.activeTab,
      }),
    },
  ),
);

/* --------------------------- Selectors ----------------------------- */

/** Remaining Free generations this week (Infinity on paid tiers). */
export function selectGenerationsRemaining(state: AppState): number {
  if (state.tier !== 'free') return Number.POSITIVE_INFINITY;
  const used = state.generationWeek === getWeekKey() ? state.generationsUsed : 0;
  return Math.max(0, FREE_GENERATION_LIMIT - used);
}

/** Safety config used for single-recipe generation: the primary profile only. */
export function selectPrimarySafety(state: AppState): AllergySafetyConfig {
  return state.profile.safety;
}

/** Combined safety for household planning on Ultra, primary profile otherwise. */
export function selectPlanningSafety(state: AppState): AllergySafetyConfig {
  if (!featureAvailable(state.tier, 'household')) return state.profile.safety;
  const conditionIds = new Set(state.profile.safety.conditionIds);
  const customExclusions: string[] = [...state.profile.safety.customExclusions];

  for (const member of state.profile.household) {
    for (const id of member.conditionIds) conditionIds.add(id);
    for (const exclusion of member.customExclusions) {
      if (!customExclusions.some((item) => normaliseText(item) === normaliseText(exclusion))) {
        customExclusions.push(exclusion);
      }
    }
  }

  return { conditionIds: Array.from(conditionIds), customExclusions };
}

/** Names of the people a plan must be safe for. */
export function selectPlanHouseholdNames(state: AppState): string[] {
  const primary = state.profile.name.trim() || 'You';
  if (!featureAvailable(state.tier, 'household')) return [primary];
  return [primary, ...state.profile.household.map((member) => member.name)];
}

/** Count of fridge items that conflict with the primary safety profile. */
export function selectUnsafeFridgeCount(state: AppState): number {
  return state.fridge.filter((item) => !getIngredientSafety(item.ingredientId, state.profile.safety).safe).length;
}

/** Helper for a typed canonical unit without importing it just for a cast. */
export function asCanonicalUnit(unit: InputUnit): CanonicalUnit {
  if (unit === 'kg') return 'g';
  if (unit === 'L') return 'ml';
  return unit;
}
