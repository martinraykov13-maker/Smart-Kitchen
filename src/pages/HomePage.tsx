import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  ChefHat,
  Clock,
  Crown,
  Leaf,
  Plus,
  Refrigerator,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Users,
} from 'lucide-react';
import { GOAL_LABELS, RECIPES } from '../data/recipes';
import { getIngredient } from '../data/ingredients';
import { buildDiscoveryFeed } from '../lib/feed';
import { formatEuro, formatLongDate, formatQuantity, getFreshness, getWeekKey, initials } from '../lib/format';
import { getExpiringItems, getZoneCounts } from '../lib/fridge';
import { checkPlanSafety } from '../lib/planner';
import { getBlockedRecipes, rankRecipes } from '../lib/recipes';
import { combineHouseholdSafety, getConditionNames } from '../lib/safety';
import { getDraftsCost, getMissingDraftsForPlan, resolveStore } from '../lib/shopping';
import { FREE_GENERATION_LIMIT, TIER_PLANS, featureAvailable, upsellCopy } from '../lib/tiers';
import { useAppStore } from '../store/useAppStore';
import { useUiStore } from '../store/useUiStore';
import { RecipeCard } from '../components/recipes/RecipeCard';
import { SponsoredFeedCard } from '../components/recipes/SponsoredFeedCard';
import { MedicalDisclaimer } from '../components/ui/MedicalDisclaimer';
import { RecipeImage } from '../components/ui/RecipeImage';

/** Home dashboard: safety status, fridge-first hero, use-soon items, picks and plan snapshot. */
export function HomePage() {
  const tier = useAppStore((state) => state.tier);
  const profile = useAppStore((state) => state.profile);
  const fridge = useAppStore((state) => state.fridge);
  const shopping = useAppStore((state) => state.shopping);
  const plan = useAppStore((state) => state.plan);
  const generationBatch = useAppStore((state) => state.generationBatch);
  const generationsUsed = useAppStore((state) => state.generationsUsed);
  const generationWeek = useAppStore((state) => state.generationWeek);
  const selectedStoreId = useAppStore((state) => state.selectedStoreId);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  const openRecipe = useUiStore((state) => state.openRecipe);
  const openPricing = useUiStore((state) => state.openPricing);
  const setRecipesTab = useUiStore((state) => state.setRecipesTab);
  const setRecipeQuickFilter = useUiStore((state) => state.setRecipeQuickFilter);

  const planTier = TIER_PLANS[tier];
  const plannerUnlocked = featureAvailable(tier, 'planner');
  const hasHousehold = featureAvailable(tier, 'household');
  const macrosUnlocked = featureAvailable(tier, 'macros');

  const entries = useMemo(
    () =>
      rankRecipes({
        fridge,
        safety: profile.safety,
        goal: profile.goal,
        equipment: profile.preferences.equipment,
        maxCookTime: profile.preferences.maxCookTime,
        seed: generationBatch,
        source: RECIPES,
      }),
    [fridge, profile.safety, profile.goal, profile.preferences.equipment, profile.preferences.maxCookTime, generationBatch],
  );

  const blocked = useMemo(() => getBlockedRecipes(profile.safety), [profile.safety]);
  const expiringItems = useMemo(() => getExpiringItems(fridge), [fridge]);
  const zoneCounts = useMemo(() => getZoneCounts(fridge), [fridge]);
  const uncheckedShopping = useMemo(() => shopping.filter((item) => !item.checked).length, [shopping]);
  const topPick = entries[0];

  const pickLimit = tier === 'free' ? 3 : 4;
  const feedItems = useMemo(
    () => buildDiscoveryFeed(entries, { tier, safety: profile.safety, limit: pickLimit }),
    [entries, tier, profile.safety, pickLimit],
  );

  const usedThisWeek = generationWeek === getWeekKey() ? generationsUsed : 0;
  const remaining = tier === 'free' ? Math.max(0, FREE_GENERATION_LIMIT - usedThisWeek) : Number.POSITIVE_INFINITY;

  const safetyCount = profile.safety.conditionIds.length + profile.safety.customExclusions.length;
  const hasSafety = safetyCount > 0;

  const planningSafety = useMemo(
    () => combineHouseholdSafety(profile.safety, profile.household, hasHousehold),
    [profile.safety, profile.household, hasHousehold],
  );
  const planCheck = useMemo(() => (plan ? checkPlanSafety(plan, planningSafety) : { safe: true, issues: [] }), [plan, planningSafety]);
  const planIsSafe = planCheck.safe;
  const store = resolveStore(selectedStoreId);
  const planDrafts = useMemo(() => (plan && planIsSafe ? getMissingDraftsForPlan(plan, fridge) : []), [plan, planIsSafe, fridge]);
  const planCost = useMemo(() => getDraftsCost(planDrafts, selectedStoreId), [planDrafts, selectedStoreId]);
  const planOverBudget = planCost > profile.preferences.weeklyBudget;

  const hour = new Date().getHours();
  const greeting = `${hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}${
    profile.name.trim() ? `, ${profile.name.trim()}` : ''
  }`;

  function goToRecipes(tab: 'cook' | 'planner', filter: 'all' | 'expiring' = 'all') {
    setRecipesTab(tab);
    setRecipeQuickFilter(filter);
    setActiveTab('recipes');
  }

  function handleGenerationsCard() {
    if (tier === 'free' && remaining === 0) {
      openPricing('You have used all 3 free generations this week. Pro gives you unlimited AI recipes and meal plans.');
    } else {
      goToRecipes('cook');
    }
  }

  const statCards = [
    {
      id: 'fridge',
      label: 'Items in your kitchen',
      value: String(fridge.length),
      hint: `${zoneCounts.fridge} fridge · ${zoneCounts.freezer} freezer · ${zoneCounts.pantry} pantry`,
      icon: Refrigerator,
      tone: 'bg-sky-50 text-sky-700',
      onClick: () => setActiveTab('fridge'),
      ariaLabel: 'Open My Fridge',
    },
    {
      id: 'expiring',
      label: 'Need using soon',
      value: String(expiringItems.length),
      hint: expiringItems.length > 0 ? 'Prioritised in recipes and plans' : 'Nothing urgent right now',
      icon: Clock,
      tone: expiringItems.length > 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500',
      onClick: () => goToRecipes('cook', 'expiring'),
      ariaLabel: 'Show recipes that use expiring items',
    },
    {
      id: 'recipes',
      label: 'Safe recipes ready',
      value: String(entries.length),
      hint: `of ${RECIPES.length} total${blocked.length > 0 ? ` · ${blocked.length} hidden for safety` : ' · all safe for you'}`,
      icon: ShieldCheck,
      tone: 'bg-sage-50 text-sage-700',
      onClick: () => goToRecipes('cook', 'all'),
      ariaLabel: 'Show safe recipes',
    },
    {
      id: 'generations',
      label: tier === 'free' ? 'Free generations left' : 'AI generations',
      value: tier === 'free' ? `${remaining}/${FREE_GENERATION_LIMIT}` : '∞',
      hint: tier === 'free' ? 'Resets each week · sponsored on Free' : `Unlimited · ad-free on ${planTier.name}`,
      icon: Sparkles,
      tone: 'bg-violet-50 text-violet-700',
      onClick: handleGenerationsCard,
      ariaLabel: 'Open recipe generator',
    },
  ] as const;

  return (
    <div className="space-y-5">
      {/* Greeting */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">{formatLongDate()}</p>
          <h1 className="mt-1 font-display text-[26px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[32px]">
            {greeting}
          </h1>
          <p className="mt-1 text-sm text-slate-500">Here is your kitchen at a glance.</p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('shopping')}
          className="btn-secondary hidden shrink-0 px-4 py-2.5 text-xs sm:inline-flex"
        >
          <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
          Shopping list
          {uncheckedShopping > 0 && (
            <span className="rounded-full bg-sage-100 px-1.5 py-0.5 text-[10px] font-extrabold text-sage-800">{uncheckedShopping}</span>
          )}
        </button>
      </div>

      {/* Safety strip */}
      <div
        className={`flex flex-col gap-3 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
          hasSafety ? 'border-sage-200 bg-sage-50/70' : 'border-amber-200 bg-amber-50/70'
        }`}
      >
        <div className="flex items-start gap-3">
          <span
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
              hasSafety ? 'bg-white text-sage-700 shadow-sm' : 'bg-white text-amber-600 shadow-sm'
            }`}
          >
            <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div>
            <p className={`text-sm font-bold ${hasSafety ? 'text-sage-900' : 'text-amber-900'}`}>
              {hasSafety
                ? `Safety shield active · ${profile.safety.conditionIds.length} condition${profile.safety.conditionIds.length === 1 ? '' : 's'}${
                    profile.safety.customExclusions.length > 0 ? ` + ${profile.safety.customExclusions.length} custom` : ''
                  } · always free`
                : 'Set up your free safety profile'}
            </p>
            <p className={`mt-0.5 text-xs leading-relaxed ${hasSafety ? 'text-sage-900/70' : 'text-amber-900/80'}`}>
              {hasSafety
                ? 'Every recipe, meal plan and partner pick is filtered against your profile. The same filters work on Free, Pro and Ultra.'
                : 'Add allergies, intolerances, medical diets or custom exclusions once. Every recipe, plan and partner pick will respect them, on every plan.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className="btn-secondary shrink-0 justify-center py-2.5 text-xs"
        >
          {hasSafety ? 'Edit safety profile' : 'Set up safety profile'}
        </button>
      </div>

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-sage-900 shadow-card">
        <div className="grid lg:grid-cols-[1.06fr_0.94fr]">
          <div className="relative z-10 flex flex-col justify-center p-6 text-white sm:p-8 lg:p-10">
            <div className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-sage-500/25 blur-3xl" aria-hidden="true" />
            <div className="grain pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
            <div className="relative">
              <span className="chip bg-white/10 font-semibold text-sage-50 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-sage-200" aria-hidden="true" />
                Fridge-first · safety first
              </span>
              <h2 className="mt-4 max-w-xl font-display text-[30px] font-extrabold leading-[1.08] tracking-tight sm:text-[38px] xl:text-[42px]">
                What&apos;s cooking this week?
                <br />
                <span className="text-sage-300">Let&apos;s use what you have.</span>
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-sage-50/80 sm:text-[15px]">
                {topPick
                  ? `We checked your fridge, the items expiring soon and every one of your safety filters. Tonight's best match is ${topPick.recipe.title} at ${topPick.availability.matchPercent}% ready.`
                  : 'No recipe passes every filter right now. Add kitchen tools or more cooking time in Profile & Plan. Your safety filters stay strict.'}
              </p>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => goToRecipes('cook', 'all')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-sage-900 shadow-sm transition hover:bg-sage-50 active:scale-[0.98]"
                >
                  <ChefHat className="h-4 w-4" aria-hidden="true" />
                  Cook with what you have
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('fridge')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/15 active:scale-[0.98]"
                >
                  <Refrigerator className="h-4 w-4" aria-hidden="true" />
                  Open my fridge
                </button>
              </div>

              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-sage-100/80">
                <span className="inline-flex items-center gap-1.5">
                  <Refrigerator className="h-3.5 w-3.5 text-sage-300" aria-hidden="true" />
                  {fridge.length} items in stock
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  {expiringItems.length} expiring within 3 days
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-sage-300" aria-hidden="true" />
                  {entries.length} safe recipes ready
                </span>
              </div>
            </div>
          </div>

          <div className="relative min-h-[220px] lg:min-h-[380px]">
            {topPick ? (
              <>
                <RecipeImage
                  src={topPick.recipe.image}
                  alt={topPick.recipe.title}
                  emoji={topPick.recipe.fallbackEmoji}
                  gradient={topPick.recipe.gradient}
                  className="absolute inset-0 h-full w-full"
                  emojiClassName="text-8xl"
                  eager
                  sizeHint="(min-width: 1024px) 48vw, 100vw"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-sage-950/80 via-sage-950/10 to-transparent lg:bg-gradient-to-r lg:from-sage-900 lg:via-sage-900/15 lg:to-transparent"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => openRecipe(topPick.recipe.id)}
                  className="absolute inset-x-4 bottom-4 z-10 rounded-2xl bg-white/95 p-3.5 text-left shadow-lift backdrop-blur transition hover:bg-white lg:inset-x-auto lg:bottom-5 lg:right-5 lg:w-[255px]"
                  aria-label={`Open top match: ${topPick.recipe.title}`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-sage-600">Top match tonight</p>
                  <p className="mt-1 font-display text-sm font-extrabold leading-snug tracking-tight text-slate-900">
                    {topPick.recipe.title}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-slate-500">
                    {topPick.availability.matchPercent}% match · {topPick.availability.haveCount} of {topPick.availability.totalCount}{' '}
                    ingredients in stock
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-sage-700">
                    View recipe
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-sage-800 via-sage-700 to-emerald-900 p-6 text-center text-white">
                <span className="text-5xl" aria-hidden="true">
                  🍽️
                </span>
                <p className="mt-3 font-display text-lg font-extrabold">No safe match yet</p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-sage-100/80">
                  Your safety filters were not relaxed. Try a longer cooking time or add a kitchen tool.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="mt-4 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-sage-900 transition hover:bg-sage-50"
                >
                  Adjust kitchen preferences
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              className="surface group flex flex-col p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card"
              aria-label={card.ariaLabel}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`grid h-9 w-9 place-items-center rounded-xl ${card.tone}`}>
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-sage-600" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-[26px] font-extrabold leading-none tracking-tight text-slate-900">{card.value}</p>
              <p className="mt-1.5 text-xs font-bold text-slate-700">{card.label}</p>
              <p className="mt-1 text-[11px] leading-snug text-slate-500">{card.hint}</p>
            </button>
          );
        })}
      </div>

      {/* Main grid */}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Smart picks */}
        <section className="min-w-0">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="section-title">Smart picks from your kitchen</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {topPick
                  ? `Ranked by fridge match, expiring items and your ${GOAL_LABELS[profile.goal]} goal.`
                  : 'Recipes that pass every safety, time and equipment filter will appear here.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => goToRecipes('cook', 'all')}
              className="inline-flex items-center gap-1 text-xs font-bold text-sage-700 underline-offset-2 hover:underline"
            >
              All safe recipes
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {entries.length === 0 ? (
            <div className="surface flex flex-col items-center px-5 py-10 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-sage-50 text-sage-700">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-3 font-display text-lg font-extrabold tracking-tight text-slate-900">
                No recipe passes every filter right now
              </h3>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
                Safety filters are never relaxed. Try raising the max cooking time or adding a kitchen tool in Profile &amp;
                Plan.
              </p>
              <button type="button" onClick={() => setActiveTab('profile')} className="btn-primary mt-4 px-5 py-3">
                Open kitchen preferences
              </button>
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                {feedItems.map((item) =>
                  item.kind === 'recipe' ? (
                    <RecipeCard key={item.key} entry={item.entry} onOpen={() => openRecipe(item.entry.recipe.id)} />
                  ) : (
                    <SponsoredFeedCard key={item.key} card={item.card} />
                  ),
                )}
              </div>
              {tier === 'free' && (
                <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                  Free plan includes native sponsored picks. They are always labeled and checked against your safety
                  profile. No pop-ups or interstitials, ever.
                </p>
              )}
            </>
          )}
        </section>

        {/* Side column */}
        <div className="space-y-4">
          {/* Use soon */}
          <section className="surface p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold tracking-tight text-slate-900">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-50 text-amber-600">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </span>
                Use soon
              </h2>
              <span className={`chip text-[11px] font-bold ${expiringItems.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-sage-50 text-sage-700'}`}>
                {expiringItems.length > 0 ? `${expiringItems.length} item${expiringItems.length === 1 ? '' : 's'}` : 'All fresh'}
              </span>
            </div>

            {expiringItems.length === 0 ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-sage-50/70 px-3.5 py-3 text-xs leading-relaxed text-sage-900/80">
                <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" aria-hidden="true" />
                <span>Nothing expires within 3 days. Your fridge is in good shape.</span>
              </div>
            ) : (
              <>
                <ul className="mt-3 divide-y divide-slate-100">
                  {expiringItems.slice(0, 5).map((item) => {
                    const ingredient = getIngredient(item.ingredientId);
                    if (!ingredient) return null;
                    const freshness = getFreshness(item.expiryDate);
                    return (
                      <li key={item.id} className="flex items-center gap-3 py-2.5 first:pt-1 last:pb-0">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-50 text-xl" aria-hidden="true">
                          {ingredient.emoji}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold leading-snug text-slate-800">{ingredient.name}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">{formatQuantity(item.quantity, item.unit)}</p>
                        </div>
                        <span
                          className={`chip shrink-0 border text-[10px] font-bold ${
                            freshness.level === 'soon'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-coral-200 bg-coral-50 text-coral-700'
                          }`}
                        >
                          {freshness.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {expiringItems.length > 5 && (
                  <p className="mt-2 text-[11px] text-slate-400">+{expiringItems.length - 5} more expiring soon</p>
                )}
                <button
                  type="button"
                  onClick={() => goToRecipes('cook', 'expiring')}
                  className="btn-soft mt-3 w-full py-2.5 text-xs"
                >
                  Cook with expiring items
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            )}
          </section>

          {/* Plan snapshot */}
          {!plannerUnlocked ? (
            <section className="surface relative overflow-hidden p-4 sm:p-5">
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-sage-100/70 blur-2xl" aria-hidden="true" />
              <div className="relative">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-display text-base font-extrabold tracking-tight text-slate-900">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-sage-50 text-sage-700">
                      <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    </span>
                    Your week, planned
                  </h2>
                  <span className="chip bg-amber-100 text-[10px] font-bold uppercase tracking-wide text-amber-800">Pro</span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
                  Seven days of safe breakfasts, lunches, dinners and snacks with macros, budget tracking and zero-waste
                  ingredient reuse.
                </p>
                <div className="mt-3 flex gap-1.5" aria-hidden="true">
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
                    <span
                      key={`${day}-${index}`}
                      className={`grid h-8 flex-1 place-items-center rounded-lg text-[10px] font-bold ${
                        index === 0 ? 'bg-sage-600 text-white' : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {day}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => openPricing(upsellCopy('planner'))}
                  className="btn-secondary mt-3 w-full py-2.5 text-xs"
                >
                  <Crown className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  Unlock the 7-day planner
                </button>
              </div>
            </section>
          ) : (
            <section className="surface p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-base font-extrabold tracking-tight text-slate-900">
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-sage-50 text-sage-700">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  </span>
                  This week&apos;s plan
                </h2>
                {plan && planIsSafe ? (
                  <span className="chip bg-sage-50 text-[10px] font-bold text-sage-700">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    Safe
                  </span>
                ) : (
                  <span className="chip bg-slate-100 text-[10px] font-bold text-slate-500">{planTier.name}</span>
                )}
              </div>

              {plan && planIsSafe ? (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Avg / day</p>
                      <p className="mt-1 text-sm font-extrabold text-slate-900">{plan.avgDailyNutrition.calories} kcal</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">target {plan.targetCalories}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Groceries</p>
                      <p className="mt-1 text-sm font-extrabold text-slate-900">{formatEuro(planCost)}</p>
                      <p className={`mt-0.5 text-[10px] font-semibold ${planOverBudget ? 'text-amber-700' : 'text-sage-700'}`}>
                        {planOverBudget ? `${formatEuro(planCost - profile.preferences.weeklyBudget)} over budget` : 'Within budget'}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
                    {plan.servings} serving{plan.servings === 1 ? '' : 's'} · {plan.reusePercent}% ingredient reuse · estimates at{' '}
                    {store.name}.
                  </p>
                  <button type="button" onClick={() => goToRecipes('planner')} className="btn-primary mt-3 w-full py-2.5 text-xs">
                    Open meal plan
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : plan && !planIsSafe ? (
                <>
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                    <span>
                      <strong className="font-bold">Your plan needs a refresh.</strong> Your safety settings changed, so the
                      saved plan is hidden until you regenerate it.
                    </span>
                  </div>
                  <button type="button" onClick={() => goToRecipes('planner')} className="btn-primary mt-3 w-full py-2.5 text-xs">
                    Review and regenerate plan
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
                    Turn your safe recipes into a 7-day plan with macros, budget tracking and one smart grocery list for the
                    week.
                  </p>
                  <div className="mt-3 flex gap-1.5" aria-hidden="true">
                    {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
                      <span
                        key={`${day}-${index}`}
                        className={`grid h-8 flex-1 place-items-center rounded-lg text-[10px] font-bold ${
                          index === 0 ? 'bg-sage-600 text-white' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {day}
                      </span>
                    ))}
                  </div>
                  <button type="button" onClick={() => goToRecipes('planner')} className="btn-primary mt-3 w-full py-2.5 text-xs">
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Open meal planner
                  </button>
                </>
              )}
            </section>
          )}

          {/* Household */}
          {hasHousehold ? (
            <section className="surface p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-base font-extrabold tracking-tight text-slate-900">
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-sage-50 text-sage-700">
                    <Users className="h-4 w-4" aria-hidden="true" />
                  </span>
                  Household
                </h2>
                <span className="chip bg-sage-50 text-[10px] font-bold text-sage-700">
                  {1 + profile.household.length} of 5 slots
                </span>
              </div>
              <ul className="mt-3 space-y-2.5">
                {[
                  {
                    id: 'primary',
                    name: profile.name.trim() || 'You',
                    conditionIds: profile.safety.conditionIds,
                    primary: true,
                  },
                  ...profile.household.map((member) => ({
                    id: member.id,
                    name: member.name,
                    conditionIds: member.conditionIds,
                    primary: false,
                  })),
                ]
                  .slice(0, 4)
                  .map((member) => {
                    const needs = getConditionNames(member.conditionIds);
                    return (
                      <li key={member.id} className="flex items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sage-50 text-[11px] font-extrabold text-sage-800">
                          {initials(member.name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 truncate text-xs font-bold text-slate-800">
                            {member.name}
                            {member.primary && <span className="chip bg-sage-100 px-1.5 py-0 text-[9px] font-bold uppercase text-sage-700">You</span>}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-400">
                            {needs.length > 0 ? needs.slice(0, 2).join(' · ') : 'No restrictions'}
                            {needs.length > 2 ? ` +${needs.length - 2}` : ''}
                          </p>
                        </div>
                      </li>
                    );
                  })}
              </ul>
              <button type="button" onClick={() => setActiveTab('profile')} className="btn-secondary mt-3 w-full py-2.5 text-xs">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Manage household
              </button>
            </section>
          ) : (
            tier !== 'free' && (
              <section className="surface p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
                    <Users className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">Cooking for a household?</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      Family &amp; Ultra combines up to 5 members&apos; allergies, medical needs and goals into one safe
                      dinner, with a shared fridge and live shopping list.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openPricing(upsellCopy('household'))}
                  className="btn-secondary mt-3 w-full py-2.5 text-xs"
                >
                  <Crown className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  Explore Family &amp; Ultra
                </button>
              </section>
            )
          )}

          {/* Macro lock hint on Free */}
          {!macrosUnlocked && tier === 'free' && (
            <button
              type="button"
              onClick={() => openPricing(upsellCopy('macros'))}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-3.5 text-left transition hover:border-sage-300 hover:bg-sage-50/60"
            >
              <span className="text-xs leading-relaxed text-slate-500">
                <strong className="font-bold text-slate-700">Calorie &amp; macro tracking</strong> is part of Pro.
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-sage-700">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                See Pro
              </span>
            </button>
          )}
        </div>
      </div>

      <MedicalDisclaimer compact />
    </div>
  );
}
