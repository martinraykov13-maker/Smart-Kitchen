/* ------------------------------------------------------------------ */
/*  Core domain types. These map cleanly to a future Supabase schema.  */
/* ------------------------------------------------------------------ */

export type Tier = 'free' | 'pro' | 'ultra';

export type TierFeature =
  | 'ad_free'
  | 'unlimited_generations'
  | 'macros'
  | 'planner'
  | 'expiration_alerts'
  | 'unlimited_fridge'
  | 'budget'
  | 'household'
  | 'scanner'
  | 'store_comparison';

export type TabId = 'home' | 'fridge' | 'recipes' | 'shopping' | 'profile';

export type StorageZone = 'fridge' | 'freezer' | 'pantry';

export type CanonicalUnit = 'g' | 'ml' | 'pcs';
export type InputUnit = 'g' | 'kg' | 'ml' | 'L' | 'pcs';

export type Aisle =
  | 'Fresh Produce'
  | 'Meat & Poultry'
  | 'Fish & Seafood'
  | 'Dairy & Eggs'
  | 'Bakery'
  | 'Frozen'
  | 'Grains & Canned Goods'
  | 'Spices & Oils'
  | 'Plant-Based';

export const AISLE_ORDER: Aisle[] = [
  'Fresh Produce',
  'Meat & Poultry',
  'Fish & Seafood',
  'Dairy & Eggs',
  'Bakery',
  'Frozen',
  'Grains & Canned Goods',
  'Spices & Oils',
  'Plant-Based',
];

/* ----------------------------- Safety ----------------------------- */

export type AllergyGroup = 'major' | 'intolerance' | 'medical' | 'ethical' | 'other';

export interface AllergyCondition {
  id: string;
  name: string;
  group: AllergyGroup;
  description: string;
  /** Ingredient tags blocked by this condition. Safety is always free. */
  avoidTags: string[];
}

export interface AllergySafetyConfig {
  conditionIds: string[];
  customExclusions: string[];
}

export interface SafetyConflict {
  ingredientId: string;
  ingredientName: string;
  reasons: string[];
}

export interface SafetyResult {
  safe: boolean;
  conflicts: SafetyConflict[];
  /** Lower-case reasons useful in the "Why is this hidden?" panel. */
  summary: string[];
}

/* ----------------------------- Profile ---------------------------- */

export type FitnessGoal =
  | 'maintain'
  | 'weight-loss'
  | 'muscle-gain'
  | 'recomp'
  | 'endurance'
  | 'keto'
  | 'high-protein'
  | 'low-carb'
  | 'mediterranean';

export type CookingSkill = 'beginner' | 'home-cook' | 'advanced';
export type Equipment = 'oven' | 'air-fryer' | 'blender' | 'slow-cooker' | 'stove';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type Difficulty = 'Easy' | 'Medium' | 'Advanced';

export interface PracticalPreferences {
  weeklyBudget: number;
  maxCookTime: 15 | 30 | 45 | 60;
  skill: CookingSkill;
  equipment: Equipment[];
  servings: number;
}

export interface HouseholdMember {
  id: string;
  name: string;
  conditionIds: string[];
  customExclusions: string[];
  goal: FitnessGoal;
}

export interface UserProfile {
  name: string;
  safety: AllergySafetyConfig;
  goal: FitnessGoal;
  dailyCalorieTarget: number;
  preferences: PracticalPreferences;
  household: HouseholdMember[];
  householdSharing: boolean;
}

/* ----------------------------- Fridge ----------------------------- */

export interface Ingredient {
  id: string;
  name: string;
  aisle: Aisle;
  emoji: string;
  /** Canonical unit used by recipes, fridge stock and shopping lists. */
  unit: CanonicalUnit;
  /** Typical retail pack size in the canonical unit. */
  packageSize: number;
  /** Typical retail price in EUR for one pack. */
  basePrice: number;
  tags: string[];
  aliases?: string[];
  staple?: boolean;
}

export interface FridgeItem {
  id: string;
  ingredientId: string;
  quantity: number;
  unit: CanonicalUnit;
  zone: StorageZone;
  expiryDate?: string;
  addedAt: string;
}

export type FreshnessLevel = 'fresh' | 'soon' | 'urgent' | 'expired' | 'none';

export interface FreshnessInfo {
  level: FreshnessLevel;
  days: number | null;
  label: string;
  detail: string;
}

/* ----------------------------- Recipes ---------------------------- */

export interface NutritionMacros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
}

export interface RecipeIngredient {
  ingredientId: string;
  quantity: number;
  unit: CanonicalUnit;
  note?: string;
}

export interface RecipeStep {
  id: string;
  title: string;
  instruction: string;
  timerSeconds?: number;
  tip?: string;
}

export interface Recipe {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  fallbackEmoji: string;
  gradient: string;
  mealTypes: MealType[];
  cuisine: string;
  prepMinutes: number;
  cookMinutes: number;
  difficulty: Difficulty;
  equipment: Equipment[];
  servings: number;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  /** Nutrition per base serving. */
  nutrition: NutritionMacros;
  goalTags: FitnessGoal[];
  costPerServing: number;
  tips: string[];
}

export interface IngredientAvailability {
  inFridge: RecipeIngredient[];
  missing: RecipeIngredient[];
  haveCount: number;
  totalCount: number;
  matchPercent: number;
  expiringUsed: string[];
}

export interface ShoppingDraft {
  ingredientId: string;
  name: string;
  emoji: string;
  aisle: Aisle;
  quantity: number;
  unit: CanonicalUnit;
  source: ShoppingItem['source'];
  scale?: number;
}

/* ----------------------------- Planner ---------------------------- */

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface PlannedMeal {
  recipeId: string;
  slot: MealSlot;
  servings: number;
}

export interface DayPlan {
  dayIndex: number;
  label: string;
  meals: PlannedMeal[];
}

export interface MealPlan {
  id: string;
  createdAt: string;
  days: DayPlan[];
  targetCalories: number;
  avgDailyNutrition: NutritionMacros;
  reusePercent: number;
  uniqueIngredientCount: number;
  totalIngredientUses: number;
  householdNames: string[];
  safetySignature: string;
  servings: number;
}

/* ----------------------------- Shopping --------------------------- */

export interface ShoppingItem {
  id: string;
  ingredientId: string;
  name: string;
  emoji: string;
  aisle: Aisle;
  quantity: number;
  unit: CanonicalUnit;
  checked: boolean;
  source: 'manual' | 'recipe' | 'plan' | 'sponsored';
  brand?: string;
  sponsored?: boolean;
  /** Sponsored partner price is fixed and does not follow store multipliers. */
  fixedPrice?: number;
}

export interface Store {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  color: string;
  priceMultiplier: number;
  onlineUrl: string;
  deliveryNote: string;
}

export interface StorePrice {
  ingredientId: string;
  storeId: string;
  price: number;
}

export interface SponsoredCard {
  id: string;
  brand: string;
  title: string;
  body: string;
  ctaLabel: string;
  ingredientId: string;
  productName: string;
  packLabel: string;
  price: number;
  emoji: string;
  theme: string;
}

/* ----------------------------- UI --------------------------------- */

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}
