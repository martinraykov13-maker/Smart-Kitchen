import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChefHat,
  Clock,
  Crown,
  Flame,
  Leaf,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Target,
  Users,
  Wallet,
} from 'lucide-react';
import { GOAL_LABELS, MEAL_SLOT_META, getRecipe } from '../../data/recipes';
import { STORES } from '../../data/stores';
import { getExpiringIngredientIds } from '../../lib/fridge';
import { formatEuro, initials } from '../../lib/format';
import { checkPlanSafety, generateMealPlan, getDayNutrition, getPlanAverageNutrition } from '../../lib/planner';
import { combineHouseholdSafety, getConditionNames } from '../../lib/safety';
import { getDraftsCost, getMissingDraftsForPlan, resolveStore } from '../../lib/shopping';
import { featureAvailable, upsellCopy } from '../../lib/tiers';
import { useAppStore } from '../../store/useAppStore';
import { useUiStore } from '../../store/useUiStore';
import type { DayPlan, MealPlan, PlannedMeal } from '../../types';
import { MedicalDisclaimer } from '../ui/MedicalDisclaimer';
import { RecipeImage } from '../ui/RecipeImage';

const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function MacroPill({ label, value, tone = 'slate' }: { label: string; value: string; tone?: 'slate' | 'sage' }) {
  return (
    <div className={`rounded-xl px-2.5 py-2 text-center ${tone === 'sage' ? 'bg-sage-50' : 'bg-slate-50'}`}>
      <p className="text-xs font-extrabold leading-none text-slate-800">{value}</p>
      <p className="mt-1 text-[9px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
    </div>
  );
}

function PlannerSkeleton() {
  return (
    <div className="space-y-4">
      <div className="surface flex items-center gap-3 p-5">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sage-50 text-sage-700">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-bold text-slate-900">Building a safe 7-day plan…</p>
          <p className="mt-0.5 text-xs text-slate-500">Checking every member, every ingredient, every meal.</p>
        </div>
      </div>
      <div className="flex gap-2 overflow-hidden">
        {DAY_SHORT.map((day) => (
          <div key={day} className="skeleton h-16 w-20 shrink-0 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="surface overflow-hidden">
            <div className="skeleton h-28 w-full rounded-none" />
            <div className="space-y-2.5 p-4">
              <div className="skeleton h-3 w-20" />
              <div className="skeleton h-5 w-4/5" />
              <div className="skeleton h-3.5 w-2/5" />
              <div className="grid grid-cols-4 gap-1.5">
                {[0, 1, 2, 3].map((cell) => (
                  <div key={cell} className="skeleton h-10" />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Mode 2: structured 7-day meal planner with combined household safety. */
export function PlannerView() {
  const tier = useAppStore((state) => state.tier);
  const profile = useAppStore((state) => state.profile);
  const fridge = useAppStore((state) => state.fridge);
  const plan = useAppStore((state) => state.plan);
  const generationBatch = useAppStore((state) => state.generationBatch);
  const selectedStoreId = useAppStore((state) => state.selectedStoreId);
  const setPlan = useAppStore((state) => state.setPlan);
  const consumeGeneration = useAppStore((state) => state.consumeGeneration);
  const addPlanGroceries = useAppStore((state) => state.addPlanGroceries);
  const addToast = useAppStore((state) => state.addToast);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  const openRecipe = useUiStore((state) => state.openRecipe);
  const openPricing = useUiStore((state) => state.openPricing);

  const [activeDay, setActiveDay] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const plannerUnlocked = featureAvailable(tier, 'planner');
  const hasHousehold = featureAvailable(tier, 'household');

  const householdNames = useMemo(
    () => [profile.name.trim() || 'You', ...(hasHousehold ? profile.household.map((member) => member.name) : [])],
    [profile.name, profile.household, hasHousehold],
  );

  const safety = useMemo(
    () => combineHouseholdSafety(profile.safety, profile.household, hasHousehold),
    [profile.safety, profile.household, hasHousehold],
  );

  const restrictionNames = useMemo(() => getConditionNames(safety.conditionIds), [safety.conditionIds]);
  const expiringIds = useMemo(() => getExpiringIngredientIds(fridge), [fridge]);

  const drafts = useMemo(() => (plan ? getMissingDraftsForPlan(plan, fridge) : []), [plan, fridge]);
  const selectedStore = resolveStore(selectedStoreId);
  const estimatedCost = useMemo(() => getDraftsCost(drafts, selectedStoreId), [drafts, selectedStoreId]);
  const cheapestStore = useMemo(() => {
    if (drafts.length === 0) return null;
    let best: { id: string; name: string; cost: number } | null = null;
    for (const store of STORES) {
      const cost = getDraftsCost(drafts, store.id);
      if (!best || cost < best.cost) best = { id: store.id, name: store.name, cost };
    }
    return best;
  }, [drafts]);

  const planCheck = useMemo(
    () => (plan ? checkPlanSafety(plan, safety) : { safe: true, issues: [] }),
    [plan, safety],
  );
  const planIsSafe = planCheck.safe;
  const budget = profile.preferences.weeklyBudget;
  const overBudget = estimatedCost > budget;
  const portionsChanged = plan ? plan.servings !== profile.preferences.servings : false;
  const membersWithNeeds = [
    {
      id: 'primary',
      name: profile.name.trim() || 'You',
      conditionIds: profile.safety.conditionIds,
      customCount: profile.safety.customExclusions.length,
      goal: profile.goal,
      primary: true,
    },
    ...(hasHousehold
      ? profile.household.map((member) => ({
          id: member.id,
          name: member.name,
          conditionIds: member.conditionIds,
          customCount: member.customExclusions.length,
          goal: member.goal,
          primary: false,
        }))
      : []),
  ];

  async function handleGenerate() {
    if (generating) return;
    setError(null);
    setGenerating(true);
    // Small, honest delay so the local generation feels intentional.
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    const allowed = consumeGeneration();
    if (!allowed) {
      setGenerating(false);
      openPricing(upsellCopy('planner'));
      return;
    }
    const result = generateMealPlan({
      profile,
      safety,
      householdNames,
      expiringIngredientIds: expiringIds,
      seed: generationBatch + 1,
      fridge,
      storeId: selectedStoreId,
      weeklyBudget: budget,
    });
    setGenerating(false);
    if (!result.plan) {
      setError(result.error ?? 'The planner could not build a safe plan with these settings.');
      return;
    }
    setPlan(result.plan);
    setActiveDay(0);
    addToast(
      `Your 7-day plan is ready and safe for ${householdNames.length} profile${householdNames.length === 1 ? '' : 's'}.`,
      'success',
    );
  }

  function handleAddGroceries() {
    addPlanGroceries();
  }

  /* ------------------------- Locked on Free ------------------------- */
  if (!plannerUnlocked) {
    return (
      <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="surface relative overflow-hidden p-5 sm:p-7">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-sage-100/70 blur-2xl" aria-hidden="true" />
          <div className="relative">
            <span className="chip bg-sage-50 font-bold text-sage-700">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Pro meal planner
            </span>
            <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">
              A safe week, planned in one tap.
            </h2>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600">
              Get breakfast, lunch, dinner and snacks for all seven days. Every meal respects 100% of your safety
              profile, reuses ingredients to cut waste and stays close to your budget.
            </p>

            <ul className="mt-5 space-y-3">
              {[
                ['Full 7-day plan', '28 meals built from safe recipes only.', CalendarDays],
                ['Zero-waste ingredient reuse', 'One shopping trip covers the week.', RefreshCw],
                ['Calorie & macro targets', 'Aligned to your goal and daily target.', Target],
                ['Budget-aware baskets', 'See estimated grocery cost before you shop.', Wallet],
              ].map(([title, text, Icon]) => {
                const IconComponent = Icon as typeof CalendarDays;
                return (
                  <li key={title as string} className="flex items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sage-50 text-sage-700">
                      <IconComponent className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{title as string}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{text as string}</p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              onClick={() => openPricing(upsellCopy('planner'))}
              className="btn-primary mt-6 w-full px-5 py-3 sm:w-auto"
            >
              <Crown className="h-4 w-4" aria-hidden="true" />
              Unlock the 7-day planner with Pro
            </button>
            <p className="mt-2.5 text-xs text-slate-400">
              Safety filtering stays free. The planner is a convenience feature.
            </p>
          </div>
        </div>

        <div className="surface relative overflow-hidden bg-gradient-to-br from-sage-50 via-white to-amber-50/60 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-sage-700 shadow-sm">
                <CalendarDays className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">Your week, once unlocked</p>
                <p className="text-[11px] text-slate-500">Preview of the planner layout</p>
              </div>
            </div>
            <span className="chip bg-white text-[10px] font-bold text-sage-700 ring-1 ring-sage-200">Pro</span>
          </div>

          <div className="mt-5 flex gap-2 overflow-hidden" aria-hidden="true">
            {DAY_SHORT.map((day, index) => (
              <div
                key={day}
                className={`flex h-14 flex-1 flex-col items-center justify-center rounded-xl text-[11px] font-bold ${
                  index === 0 ? 'bg-sage-600 text-white shadow-sm' : 'bg-white/80 text-slate-400 ring-1 ring-slate-100'
                }`}
              >
                {day}
                <span className={`mt-1 h-1.5 w-6 rounded-full ${index === 0 ? 'bg-white/50' : 'bg-slate-200'}`} />
              </div>
            ))}
          </div>

          <div className="relative mt-4 space-y-2.5">
            {['Breakfast', 'Lunch', 'Dinner', 'Snack'].map((slot, index) => (
              <div key={slot} className="flex items-center gap-3 rounded-2xl bg-white/85 p-3 ring-1 ring-slate-100" aria-hidden="true">
                <div className="skeleton h-12 w-12 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="skeleton h-2.5 w-16" />
                  <div className="skeleton h-3.5" style={{ width: `${72 - index * 8}%` }} />
                  <div className="skeleton h-2.5 w-24" />
                </div>
                <div className="skeleton h-4 w-4 rounded" />
              </div>
            ))}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-white/35 text-center backdrop-blur-[1.5px]">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-sage-700 shadow-card">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-sm font-bold text-slate-900">28 safe meals · 7 days · 1 list</p>
              <p className="text-xs text-slate-500">Included in Pro and Family &amp; Ultra</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------- Loading state -------------------------- */
  if (generating) return <PlannerSkeleton />;

  /* --------------------------- Safe setup --------------------------- */
  if (!plan) {
    return (
      <div className="space-y-4">
        <div className="surface relative overflow-hidden p-5 sm:p-7">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-sage-100/60 blur-2xl" aria-hidden="true" />
          <div className="relative">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="chip bg-sage-50 font-bold text-sage-700">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  7-day smart meal plan
                </span>
                <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[28px]">
                  Plan your week around your fridge.
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                  Breakfast, lunch, dinner and snacks for seven days. Every recipe passes your safety filters first,
                  then the planner favours ingredients you already have, items expiring soon and low-cost meals.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  icon: Users,
                  label: 'Cooking for',
                  value: householdNames.join(', '),
                  hint: hasHousehold ? 'Combined household safety' : 'Switch to Family & Ultra to add members',
                },
                { icon: Target, label: 'Daily target', value: `${profile.dailyCalorieTarget} kcal`, hint: `${GOAL_LABELS[profile.goal]} goal` },
                { icon: Wallet, label: 'Weekly budget', value: formatEuro(profile.preferences.weeklyBudget), hint: `Prices at ${selectedStore.name}` },
                {
                  icon: Clock,
                  label: 'Kitchen limits',
                  value: profile.preferences.maxCookTime >= 60 ? '60+ min' : `${profile.preferences.maxCookTime} min max`,
                  hint: `${profile.preferences.equipment.length} tools · ${profile.preferences.servings} serving${profile.preferences.servings === 1 ? '' : 's'}`,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-2xl border border-slate-200 bg-white/80 p-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.label}
                    </p>
                    <p className="mt-1.5 line-clamp-2 text-sm font-bold text-slate-900">{item.value}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{item.hint}</p>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sage-800">
                <ShieldCheck className="h-4 w-4 text-sage-600" aria-hidden="true" />
                Strict filters applied:
              </span>
              {restrictionNames.length === 0 && safety.customExclusions.length === 0 ? (
                <span className="chip bg-slate-100 text-[11px] font-semibold text-slate-500">No restrictions selected</span>
              ) : (
                <>
                  {restrictionNames.slice(0, 6).map((name) => (
                    <span key={name} className="chip border border-sage-200 bg-sage-50 text-[11px] font-semibold text-sage-800">
                      {name}
                    </span>
                  ))}
                  {restrictionNames.length > 6 && (
                    <span className="chip bg-sage-50 text-[11px] font-semibold text-sage-700">+{restrictionNames.length - 6} more</span>
                  )}
                  {safety.customExclusions.map((exclusion) => (
                    <span key={exclusion} className="chip border border-coral-200 bg-coral-50 text-[11px] font-semibold text-coral-700">
                      {exclusion}
                    </span>
                  ))}
                </>
              )}
            </div>

            {error && (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4" role="alert">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-amber-900">No safe plan can be built yet</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-amber-900/80">{error}</p>
                  <button type="button" onClick={() => setActiveTab('profile')} className="btn-secondary mt-3 py-2 text-xs">
                    Open kitchen preferences
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button type="button" onClick={handleGenerate} className="btn-primary px-5 py-3.5 text-[15px]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Generate my 7-day plan
              </button>
              <p className="text-xs leading-relaxed text-slate-400">
                Runs locally in this demo. Uses your fridge: {expiringIds.length} item{expiringIds.length === 1 ? '' : 's'} expiring soon will be prioritised.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: 'Safety first, always', text: 'Recipes that conflict with any selected condition, custom exclusion or household member are removed before planning.' },
            { icon: Leaf, title: 'Zero-waste reuse', text: 'The planner deliberately repeats a small set of ingredients across the week so groceries get used up.' },
            { icon: Wallet, title: 'Budget-aware choices', text: 'When two meals are equally good, the cheaper one wins. Missing groceries are estimated at your selected store.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="surface-flat p-4">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-sage-50 text-sage-700">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* ----------------------- Plan needs a refresh --------------------- */
  if (!planIsSafe) {
    return (
      <div className="surface p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-coral-50 text-coral-600">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="eyebrow text-coral-500">Plan hidden for safety</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-900">Your safety profile changed.</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              This saved plan may contain ingredients that now conflict with your safety profile or a household member.
              It stays hidden and cannot be added to your shopping list until you generate a new safe plan.
            </p>
            <ul className="mt-4 space-y-2">
              {planCheck.issues.slice(0, 4).map((issue) => (
                <li key={`${issue.dayIndex}-${issue.slot}`} className="flex items-start gap-2 rounded-xl border border-coral-100 bg-coral-50/60 px-3.5 py-2.5 text-xs leading-relaxed text-coral-800">
                  <span className="font-bold">
                    {issue.dayLabel} · {MEAL_SLOT_META[issue.slot].label}:
                  </span>
                  <span>
                    {issue.recipeTitle} — {issue.reasons.join(', ')}
                  </span>
                </li>
              ))}
            </ul>
            {planCheck.issues.length > 4 && (
              <p className="mt-2 text-xs text-slate-500">+{planCheck.issues.length - 4} more conflicts hidden.</p>
            )}
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={handleGenerate} className="btn-primary px-5 py-3">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Generate a new safe plan
              </button>
              <button type="button" onClick={() => setActiveTab('profile')} className="btn-secondary px-4 py-3">
                Review profile
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* --------------------------- Active plan -------------------------- */
  const safePlan: MealPlan = plan;
  const dayIndex = Math.min(activeDay, safePlan.days.length - 1);
  const day: DayPlan = safePlan.days[dayIndex] ?? safePlan.days[0];
  const dayNutrition = getDayNutrition(day);
  const avgNutrition = safePlan.avgDailyNutrition.calories > 0 ? safePlan.avgDailyNutrition : getPlanAverageNutrition(safePlan.days);
  const calorieDelta = avgNutrition.calories - safePlan.targetCalories;
  const calorieStatus =
    Math.abs(calorieDelta) <= 150
      ? { label: 'On target', tone: 'bg-sage-50 text-sage-700' }
      : calorieDelta > 0
        ? { label: `${calorieDelta} kcal over target`, tone: 'bg-amber-50 text-amber-800' }
        : { label: `${Math.abs(calorieDelta)} kcal under target`, tone: 'bg-slate-100 text-slate-600' };
  const addedMealsCount = safePlan.days.reduce((count, planDay) => count + planDay.meals.length, 0);

  return (
    <div className="space-y-4">
      {/* Plan header */}
      <div className="surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip bg-sage-50 font-bold text-sage-700">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                This week&apos;s plan
              </span>
              <span className="chip border border-sage-200 bg-white text-[11px] font-semibold text-sage-800">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Safe for {householdNames.length} profile{householdNames.length === 1 ? '' : 's'}
              </span>
              <span className="chip bg-slate-100 text-[11px] font-semibold text-slate-500">{addedMealsCount} meals</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight tracking-tight text-slate-900">
              Seven days, zero safety compromise.
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
              Built from safe recipes for {householdNames.join(', ')}. Every meal is checked against all selected
              conditions and custom exclusions.
            </p>
            {restrictionNames.length > 0 || safety.customExclusions.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {restrictionNames.slice(0, 5).map((name) => (
                  <span key={name} className="chip border border-sage-200 bg-sage-50 text-[11px] font-semibold text-sage-800">
                    {name}
                  </span>
                ))}
                {restrictionNames.length > 5 && (
                  <span className="chip bg-sage-50 text-[11px] font-semibold text-sage-700">+{restrictionNames.length - 5} more</span>
                )}
                {safety.customExclusions.map((exclusion) => (
                  <span key={exclusion} className="chip border border-coral-200 bg-coral-50 text-[11px] font-semibold text-coral-700">
                    No {exclusion}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
            <button type="button" onClick={handleGenerate} className="btn-secondary py-2.5">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Regenerate
            </button>
            <button
              type="button"
              onClick={() => openPricing(hasHousehold ? undefined : upsellCopy('household'))}
              className="btn-secondary py-2.5 lg:hidden xl:inline-flex"
            >
              <Crown className="h-4 w-4 text-amber-500" aria-hidden="true" />
              {hasHousehold ? 'Manage plan' : 'Family & Ultra'}
            </button>
          </div>
        </div>

        {portionsChanged && (
          <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Portions changed from {safePlan.servings} to {profile.preferences.servings}. Regenerate to update groceries
              and serving quantities.
            </span>
            <button type="button" onClick={handleGenerate} className="btn-secondary shrink-0 py-2 text-xs">
              Update plan
            </button>
          </div>
        )}
      </div>

      {/* Summary metrics */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
              <Flame className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              Daily energy
            </span>
            <span className={`chip text-[10px] font-bold ${calorieStatus.tone}`}>{calorieStatus.label}</span>
          </div>
          <p className="mt-2 font-display text-[28px] font-extrabold leading-none tracking-tight text-slate-900">
            {avgNutrition.calories}
            <span className="ml-1 text-xs font-bold text-slate-400">kcal / day</span>
          </p>
          <p className="mt-2 text-[11px] text-slate-500">
            Average per person · target {safePlan.targetCalories} kcal
          </p>
        </div>

        <div className="surface p-4">
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
            <Target className="h-3.5 w-3.5 text-sage-600" aria-hidden="true" />
            Macros per day
          </span>
          <p className="mt-2 font-display text-[28px] font-extrabold leading-none tracking-tight text-slate-900">
            {avgNutrition.protein}
            <span className="ml-1 text-xs font-bold text-slate-400">g protein</span>
          </p>
          <p className="mt-2 text-[11px] text-slate-500">
            {avgNutrition.carbs} g carbs · {avgNutrition.fat} g fat · {avgNutrition.fiber} g fibre
          </p>
          <p className="mt-1 text-[11px] text-slate-400">{GOAL_LABELS[profile.goal]} goal · {profile.dailyCalorieTarget} kcal target</p>
        </div>

        <div className="surface p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
              <ShoppingBasket className="h-3.5 w-3.5 text-sage-600" aria-hidden="true" />
              Missing groceries
            </span>
            <span className={`chip text-[10px] font-bold ${overBudget ? 'bg-amber-100 text-amber-800' : 'bg-sage-50 text-sage-700'}`}>
              {drafts.length === 0 ? 'Nothing to buy' : overBudget ? `${formatEuro(estimatedCost - budget)} over` : `${formatEuro(budget - estimatedCost)} left`}
            </span>
          </div>
          <p className="mt-2 font-display text-[28px] font-extrabold leading-none tracking-tight text-slate-900">
            {formatEuro(estimatedCost)}
          </p>
          <p className="mt-2 text-[11px] text-slate-500">
            Estimated at {selectedStore.name} · weekly budget {formatEuro(budget)}
          </p>
        </div>

        <div className="surface p-4">
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
            <RefreshCw className="h-3.5 w-3.5 text-sage-600" aria-hidden="true" />
            Ingredient reuse
          </span>
          <p className="mt-2 font-display text-[28px] font-extrabold leading-none tracking-tight text-slate-900">
            {safePlan.reusePercent}
            <span className="ml-0.5 text-base font-bold text-slate-400">%</span>
          </p>
          <p className="mt-2 text-[11px] text-slate-500">
            {safePlan.uniqueIngredientCount} unique ingredients across {safePlan.totalIngredientUses} uses
          </p>
        </div>
      </div>

      {overBudget && (
        <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-xs leading-relaxed text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <span>
              <strong className="font-bold">Over budget by {formatEuro(estimatedCost - budget)}.</strong> This plan needs{' '}
              {formatEuro(estimatedCost)} of groceries at {selectedStore.name}.
              {hasHousehold && cheapestStore && cheapestStore.id !== selectedStoreId && cheapestStore.cost < estimatedCost
                ? ` The cheapest basket is at ${cheapestStore.name} for ${formatEuro(cheapestStore.cost)}.`
                : ' Switch store in Shopping List or raise your weekly budget in Profile.'}
            </span>
          </span>
        </div>
      )}

      {/* Household panel */}
      {hasHousehold ? (
        <div className="surface-flat p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-sage-600" aria-hidden="true" />
              One dinner, {membersWithNeeds.length} set{membersWithNeeds.length === 1 ? '' : 's'} of needs
            </h3>
            <button type="button" onClick={() => setActiveTab('profile')} className="text-xs font-bold text-sage-700 underline-offset-2 hover:underline">
              Manage household
            </button>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {membersWithNeeds.map((member) => (
              <div key={member.id} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-xs font-extrabold text-sage-800 shadow-sm">
                  {initials(member.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900">
                    <span className="truncate">{member.name}</span>
                    {member.primary && <span className="chip bg-sage-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-sage-700">You</span>}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{GOAL_LABELS[member.goal]} goal</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {member.conditionIds.length === 0 && member.customCount === 0 ? (
                      <span className="text-[11px] text-slate-400">No restrictions</span>
                    ) : (
                      <>
                        {getConditionNames(member.conditionIds).slice(0, 3).map((name) => (
                          <span key={name} className="chip bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                            {name}
                          </span>
                        ))}
                        {member.conditionIds.length > 3 && (
                          <span className="chip bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
                            +{member.conditionIds.length - 3}
                          </span>
                        )}
                        {member.customCount > 0 && (
                          <span className="chip bg-coral-50 px-2 py-0.5 text-[10px] font-semibold text-coral-700 ring-1 ring-coral-100">
                            {member.customCount} custom
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-xs leading-relaxed text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-start gap-2">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-slate-700">Planning for one profile.</strong> Family &amp; Ultra combines
              up to 5 members&apos; allergies, medical needs and goals into shared meals.
            </span>
          </span>
          <button type="button" onClick={() => openPricing(upsellCopy('household'))} className="btn-secondary shrink-0 py-2 text-xs">
            <Crown className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            See Family &amp; Ultra
          </button>
        </div>
      )}

      {/* Day selector */}
      <div>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {safePlan.days.map((planDay, index) => {
            const nutritionForDay = getDayNutrition(planDay);
            const selected = index === dayIndex;
            return (
              <button
                key={planDay.dayIndex}
                type="button"
                onClick={() => setActiveDay(index)}
                aria-pressed={selected}
                className={`flex min-w-[92px] flex-1 flex-col items-start gap-1 rounded-2xl border px-3.5 py-3 text-left transition ${
                  selected
                    ? 'border-sage-600 bg-sage-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-sage-300 hover:bg-sage-50/40'
                }`}
              >
                <span className={`text-[10px] font-bold uppercase tracking-wider ${selected ? 'text-sage-100' : 'text-slate-400'}`}>
                  {DAY_SHORT[index] ?? planDay.label.slice(0, 3)}
                </span>
                <span className="text-sm font-extrabold">{planDay.label}</span>
                <span className={`text-[11px] font-semibold ${selected ? 'text-sage-100' : 'text-slate-500'}`}>
                  {nutritionForDay.calories} kcal
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Meals for the selected day */}
      <div className="grid gap-4 md:grid-cols-2">
        {day.meals.map((meal) => (
          <PlannedMealCard key={`${day.dayIndex}-${meal.slot}`} meal={meal} onOpen={() => openRecipe(meal.recipeId)} />
        ))}
      </div>

      {/* Day totals */}
      <div className="surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p className="eyebrow">{day.label} · per person</p>
          <p className="mt-1 font-display text-lg font-extrabold tracking-tight text-slate-900">
            {dayNutrition.calories} kcal
            <span className="ml-2 text-xs font-semibold text-slate-400">target {safePlan.targetCalories} kcal</span>
          </p>
        </div>
        <div className="grid grid-cols-4 gap-1.5 sm:w-[340px]">
          <MacroPill label="Protein" value={`${dayNutrition.protein} g`} tone="sage" />
          <MacroPill label="Carbs" value={`${dayNutrition.carbs} g`} />
          <MacroPill label="Fat" value={`${dayNutrition.fat} g`} />
          <MacroPill label="Fibre" value={`${dayNutrition.fiber} g`} />
        </div>
      </div>

      {/* Plan actions */}
      <div className="surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p className="text-sm font-bold text-slate-900">
            {drafts.length === 0 ? 'Your fridge covers every ingredient in this plan.' : `${drafts.length} ingredient${drafts.length === 1 ? '' : 's'} still missing for the week.`}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            {drafts.length === 0
              ? 'Nothing to add to your shopping list right now.'
              : `Estimated ${formatEuro(estimatedCost)} at ${selectedStore.name}. Already in your fridge is subtracted automatically.`}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={handleAddGroceries}
            disabled={drafts.length === 0}
            className="btn-primary whitespace-nowrap py-3"
          >
            <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
            {drafts.length === 0 ? 'Nothing missing' : `Add ${drafts.length} to shopping list`}
          </button>
          <button type="button" onClick={() => setActiveTab('shopping')} className="btn-secondary whitespace-nowrap py-3">
            Open list
          </button>
        </div>
      </div>

      <MedicalDisclaimer compact />
    </div>
  );
}

function PlannedMealCard({ meal, onOpen }: { meal: PlannedMeal; onOpen: () => void }) {
  const recipe = getRecipe(meal.recipeId);
  if (!recipe) return null;
  const slot = MEAL_SLOT_META[meal.slot];

  return (
    <article className="surface-flat group flex flex-col overflow-hidden transition hover:shadow-card">
      <button type="button" onClick={onOpen} className="relative block w-full text-left" aria-label={`Open recipe ${recipe.title}`}>
        <RecipeImage
          src={recipe.image}
          alt={recipe.title}
          emoji={recipe.fallbackEmoji}
          gradient={recipe.gradient}
          className="h-28 w-full transition-transform duration-500 group-hover:scale-[1.02]"
          emojiClassName="text-4xl"
          sizeHint="(min-width: 768px) 40vw, 100vw"
        />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-slate-700 shadow-sm backdrop-blur">
          <span aria-hidden="true">{slot.emoji}</span>
          {slot.label}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-slate-600 shadow-sm backdrop-blur">
          {meal.servings} serving{meal.servings === 1 ? '' : 's'}
        </span>
      </button>

      <div className="flex flex-1 flex-col p-4">
        <button type="button" onClick={onOpen} className="text-left">
          <h3 className="font-display text-base font-extrabold leading-snug tracking-tight text-slate-900 transition group-hover:text-sage-800">
            {recipe.title}
          </h3>
        </button>
        <p className="mt-1 line-clamp-1 text-xs text-slate-500">{recipe.subtitle}</p>

        <div className="mt-3 grid grid-cols-4 gap-1.5">
          <MacroPill label="kcal" value={`${recipe.nutrition.calories}`} tone="sage" />
          <MacroPill label="Protein" value={`${recipe.nutrition.protein} g`} />
          <MacroPill label="Carbs" value={`${recipe.nutrition.carbs} g`} />
          <MacroPill label="Fat" value={`${recipe.nutrition.fat} g`} />
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sage-700">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Passed safety filters
          </span>
          <button type="button" onClick={onOpen} className="btn-soft px-3 py-2 text-xs">
            <ChefHat className="h-3.5 w-3.5" aria-hidden="true" />
            View recipe
          </button>
        </div>
      </div>
    </article>
  );
}
