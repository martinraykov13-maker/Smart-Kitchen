import type { Tier, TierFeature } from '../types';

export const TIER_ORDER: Tier[] = ['free', 'pro', 'ultra'];

export const FREE_FRIDGE_LIMIT = 30;
export const FREE_GENERATION_LIMIT = 3;

export interface TierPlan {
  id: Tier;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  monthlyEquivalentYearly: number;
  tagline: string;
  audience: string;
  ads: boolean;
  highlight?: boolean;
  features: string[];
  notIncluded?: string[];
  cta: string;
}

export const TIER_PLANS: Record<Tier, TierPlan> = {
  free: {
    id: 'free',
    name: 'Free',
    priceMonthly: 0,
    priceYearly: 0,
    monthlyEquivalentYearly: 0,
    tagline: 'Safe, simple and free forever.',
    audience: 'For every kitchen that needs reliable allergy safety.',
    ads: true,
    features: [
      '100% of allergies, intolerances, medical diets and custom exclusions — always free',
      'Strict safety filtering on every recipe and sponsored card',
      'Manual Virtual Fridge for up to 30 active items',
      '3 AI recipe or meal generations per week',
      'Fridge-first recipes with match scores and missing ingredients',
      'Categorized shopping list with one-tap missing ingredients',
      'Native sponsored recommendations — no pop-ups, no interstitials',
    ],
    notIncluded: [
      'Calorie & macro tracking',
      '7-day automated meal planner',
      'Expiration alerts & zero-waste prioritization',
      'AI fridge & receipt scanner',
      'Household sharing',
    ],
    cta: 'Switch to Free',
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceMonthly: 9.99,
    priceYearly: 89.99,
    monthlyEquivalentYearly: 7.5,
    tagline: 'Complete personal nutrition, ad-free.',
    audience: 'For one person or one kitchen with fitness goals.',
    ads: false,
    highlight: true,
    features: [
      'Everything in Free, with 100% of safety features still included',
      '100% ad-free experience',
      'Unlimited AI recipes and full 7-day meal plans (breakfast, lunch, dinner, snacks)',
      'Full nutrition: calories, protein, carbs, fats, fibre, sugar and sodium',
      'Goal-based planning: weight loss, muscle gain, keto, high-protein and more',
      'Unlimited Virtual Fridge + expiration priority engine',
      'Weekly EUR budget optimization and "use soon" alerts',
    ],
    cta: 'Switch to Pro',
  },
  ultra: {
    id: 'ultra',
    name: 'Family & Ultra',
    priceMonthly: 19.99,
    priceYearly: 179.99,
    monthlyEquivalentYearly: 15,
    tagline: 'One safe kitchen for the whole household.',
    audience: 'For families and shared kitchens with different needs.',
    ads: false,
    features: [
      'Everything in Pro, 100% ad-free',
      'Shared household sync for up to 5 members',
      'Real-time shared Virtual Fridge and collaborative shopping list (simulated in this demo)',
      'Multi-profile meal planning: combines every member’s allergies, medical needs and goals',
      'AI fridge & receipt scanner flow',
      'Side-by-side basket price comparison across all stores',
      'Cheapest-store recommendation for the full basket',
    ],
    cta: 'Switch to Family & Ultra',
  },
};

const RANK: Record<Tier, number> = { free: 0, pro: 1, ultra: 2 };

export function tierAtLeast(tier: Tier, required: Tier): boolean {
  return RANK[tier] >= RANK[required];
}

export const FEATURE_TIER: Record<TierFeature, Tier> = {
  ad_free: 'pro',
  unlimited_generations: 'pro',
  macros: 'pro',
  planner: 'pro',
  expiration_alerts: 'pro',
  unlimited_fridge: 'pro',
  budget: 'pro',
  household: 'ultra',
  scanner: 'ultra',
  store_comparison: 'ultra',
};

export const FEATURE_LABEL: Record<TierFeature, string> = {
  ad_free: 'An ad-free experience',
  unlimited_generations: 'Unlimited AI generations',
  macros: 'Calorie & macro tracking',
  planner: 'The 7-day automated meal planner',
  expiration_alerts: 'Expiration alerts & zero-waste prioritization',
  unlimited_fridge: 'Unlimited Virtual Fridge items',
  budget: 'Smart budget optimization',
  household: 'Household sync & shared lists',
  scanner: 'The AI fridge & receipt scanner',
  store_comparison: 'Multi-store basket comparison',
};

export function featureAvailable(tier: Tier, feature: TierFeature): boolean {
  return tierAtLeast(tier, FEATURE_TIER[feature]);
}

export function upsellCopy(feature: TierFeature): string {
  const plan = TIER_PLANS[FEATURE_TIER[feature]].name;
  return `${FEATURE_LABEL[feature]} is part of ${plan}.`;
}
