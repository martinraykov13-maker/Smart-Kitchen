import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  ChefHat,
  ChevronDown,
  Clock,
  Crown,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { GOAL_LABELS, RECIPES, getTotalTime } from '../data/recipes';
import { getIngredient } from '../data/ingredients';
import { buildDiscoveryFeed } from '../lib/feed';
import { getWeekKey } from '../lib/format';
import { getExpiringItems } from '../lib/fridge';
import {
  filterRecipeEntries,
  getBlockedRecipes,
  rankRecipes,
  searchRecipeEntries,
  type QuickFilter,
} from '../lib/recipes';
import { FREE_GENERATION_LIMIT, TIER_PLANS, featureAvailable, upsellCopy } from '../lib/tiers';
import { useAppStore } from '../store/useAppStore';
import { useUiStore } from '../store/useUiStore';
import { PlannerView } from '../components/recipes/PlannerView';
import { RecipeCard, RecipeCardSkeleton } from '../components/recipes/RecipeCard';
import { SponsoredFeedCard } from '../components/recipes/SponsoredFeedCard';

const QUICK_FILTERS: { id: QuickFilter; label: string }[] = [
  { id: 'all', label: 'All safe' },
  { id: 'expiring', label: 'Use soon' },
  { id: 'under30', label: 'Under 30 min' },
  { id: 'high-protein', label: 'High protein' },
  { id: 'saved', label: 'Saved' },
];

/** Recipes & Plan: fridge-first generator + structured weekly planner. */
export function RecipesPage() {
  const tier = useAppStore((state) => state.tier);
  const profile = useAppStore((state) => state.profile);
  const fridge = useAppStore((state) => state.fridge);
  const generationBatch = useAppStore((state) => state.generationBatch);
  const generationsUsed = useAppStore((state) => state.generationsUsed);
  const generationWeek = useAppStore((state) => state.generationWeek);
  const savedRecipeIds = useAppStore((state) => state.savedRecipeIds);
  const consumeGeneration = useAppStore((state) => state.consumeGeneration);
  const addToast = useAppStore((state) => state.addToast);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  const recipesTab = useUiStore((state) => state.recipesTab);
  const setRecipesTab = useUiStore((state) => state.setRecipesTab);
  const quickFilter = useUiStore((state) => state.recipeQuickFilter);
  const setQuickFilter = useUiStore((state) => state.setRecipeQuickFilter);
  const search = useUiStore((state) => state.recipesSearch);
  const setSearch = useUiStore((state) => state.setRecipesSearch);
  const openRecipe = useUiStore((state) => state.openRecipe);
  const openPricing = useUiStore((state) => state.openPricing);

  const [generating, setGenerating] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const plannerUnlocked = featureAvailable(tier, 'planner');
  const usedThisWeek = generationWeek === getWeekKey() ? generationsUsed : 0;
  const remaining = tier === 'free' ? Math.max(0, FREE_GENERATION_LIMIT - usedThisWeek) : Number.POSITIVE_INFINITY;
  const expiredFreeGenerations = tier === 'free' && remaining === 0;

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
    [
      fridge,
      profile.safety,
      profile.goal,
      profile.preferences.equipment,
      profile.preferences.maxCookTime,
      generationBatch,
    ],
  );

  const blocked = useMemo(() => getBlockedRecipes(profile.safety), [profile.safety]);
  const expiringItems = useMemo(() => getExpiringItems(fridge), [fridge]);
  const expiringNames = useMemo(
    () =>
      expiringItems
        .slice(0, 4)
        .map((item) => getIngredient(item.ingredientId)?.name)
        .filter((name): name is string => Boolean(name)),
    [expiringItems],
  );

  const searched = useMemo(() => searchRecipeEntries(entries, search), [entries, search]);
  const filtered = useMemo(
    () => filterRecipeEntries(searched, quickFilter, savedRecipeIds),
    [searched, quickFilter, savedRecipeIds],
  );

  const feedItems = useMemo(
    () => buildDiscoveryFeed(filtered, { tier, safety: profile.safety, limit: 9 }),
    [filtered, tier, profile.safety],
  );

  const filterCounts: Record<QuickFilter, number> = useMemo(
    () => ({
      all: entries.length,
      expiring: entries.filter((entry) => entry.availability.expiringUsed.length > 0).length,
      under30: entries.filter((entry) => getTotalTime(entry.recipe) <= 30).length,
      'high-protein': entries.filter(
        (entry) => entry.recipe.nutrition.protein >= 30 || entry.recipe.goalTags.includes('high-protein'),
      ).length,
      saved: entries.filter((entry) => savedRecipeIds.includes(entry.recipe.id)).length,
    }),
    [entries, savedRecipeIds],
  );

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  function handleGenerate() {
    if (generating) return;
    if (tier === 'free' && remaining <= 0) {
      openPricing(
        'You have used all 3 free generations this week. Pro gives you unlimited AI recipes and full 7-day meal plans.',
      );
      return;
    }
    setGenerating(true);
    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;
      setGenerating(false);
      const allowed = consumeGeneration();
      if (!allowed) {
        openPricing(
          'You have used all 3 free generations this week. Pro gives you unlimited AI recipes and full 7-day meal plans.',
        );
        return;
      }
      addToast('Fresh safe recipes generated for your fridge. Expiring items get priority.', 'success');
    }, 900);
  }

  function clearViewFilters() {
    setQuickFilter('all');
    setSearch('');
  }

  const hasViewFilters = quickFilter !== 'all' || search.trim().length > 0;
  const safetyCount = profile.safety.conditionIds.length + profile.safety.customExclusions.length;

  return (
    <div className="space-y-5">
      {/* Mobile page heading (desktop heading lives in the top bar) */}
      <div className="lg:hidden">
        <p className="eyebrow">Recipes &amp; plan</p>
        <h1 className="mt-1 font-display text-[26px] font-extrabold leading-tight tracking-tight text-slate-900">
          Cook safe. Waste less.
        </h1>
        <p className="mt-1 text-sm text-slate-500">Fridge-first recipes and a weekly plan that respects every filter.</p>
      </div>

      {/* Mode tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Recipe generator or meal planner"
          className="inline-flex w-full rounded-2xl border border-slate-200 bg-white p-1 shadow-sm sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={recipesTab === 'cook'}
            onClick={() => setRecipesTab('cook')}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition sm:flex-none ${
              recipesTab === 'cook' ? 'bg-sage-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <ChefHat className="h-4 w-4" aria-hidden="true" />
            Cook now
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={recipesTab === 'planner'}
            onClick={() => setRecipesTab('planner')}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition sm:flex-none ${
              recipesTab === 'planner' ? 'bg-sage-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Meal planner
            <span
              className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${
                recipesTab === 'planner'
                  ? 'bg-white/20 text-white'
                  : plannerUnlocked
                    ? 'bg-sage-100 text-sage-700'
                    : 'bg-amber-100 text-amber-800'
              }`}
            >
              {tier === 'ultra' ? 'Ultra' : 'Pro'}
            </span>
          </button>
        </div>

        {recipesTab === 'cook' && (
          <p className="hidden items-center gap-1.5 text-xs font-medium text-slate-400 sm:flex">
            <ShieldCheck className="h-4 w-4 text-sage-600" aria-hidden="true" />
            Safety filter active on every recipe{blocked.length > 0 ? ` · ${blocked.length} hidden` : ''}
          </p>
        )}
      </div>

      {recipesTab === 'planner' ? (
        <PlannerView />
      ) : (
        <div className="space-y-5">
          {/* Generator control card */}
          <section className="surface relative overflow-hidden p-4 sm:p-5">
            <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-sage-100/60 blur-2xl" aria-hidden="true" />
            <div className="relative flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="flex min-w-0 items-start gap-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sage-600 text-white shadow-glow">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                    Fridge-first recipe generator
                  </h2>
                  <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-slate-500">
                    Safety comes first. Then every dish is ranked by what you already have, what is expiring soon and
                    your goal.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="chip border border-slate-200 bg-white text-[11px] font-semibold text-slate-600">
                      Goal: {GOAL_LABELS[profile.goal]}
                    </span>
                    <span className="chip border border-slate-200 bg-white text-[11px] font-semibold text-slate-600">
                      <Clock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                      {profile.preferences.maxCookTime >= 60 ? '60+ min' : `≤ ${profile.preferences.maxCookTime} min`}
                    </span>
                    <span className="chip border border-slate-200 bg-white text-[11px] font-semibold text-slate-600">
                      {profile.preferences.equipment.length} kitchen tools
                    </span>
                    <span
                      className={`chip border text-[11px] font-semibold ${
                        safetyCount > 0
                          ? 'border-sage-200 bg-sage-50 text-sage-800'
                          : 'border-slate-200 bg-white text-slate-500'
                      }`}
                    >
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      {safetyCount > 0 ? `${safetyCount} safety filter${safetyCount === 1 ? '' : 's'} · free` : 'No filters selected yet'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center xl:flex-col xl:items-end">
                {tier === 'free' ? (
                  <div className="flex flex-col gap-1.5 sm:items-end xl:items-end">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1" aria-hidden="true">
                        {Array.from({ length: FREE_GENERATION_LIMIT }).map((_, index) => (
                          <span
                            key={index}
                            className={`h-1.5 w-5 rounded-full transition-colors ${
                              index < remaining ? 'bg-sage-500' : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <span className={`text-xs font-semibold ${expiredFreeGenerations ? 'text-amber-700' : 'text-slate-500'}`}>
                        {remaining} of {FREE_GENERATION_LIMIT} free generations remaining this week
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400">Resets every Monday · native sponsored picks on Free</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                    <span className="chip border border-sage-200 bg-sage-50 text-[11px] font-semibold text-sage-700">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Unlimited generations
                    </span>
                    <span className="chip border border-slate-200 bg-white text-[11px] font-semibold text-slate-500">
                      Ad-free · {TIER_PLANS[tier].name}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={generating}
                  className={`w-full whitespace-nowrap px-5 py-3 sm:w-auto ${expiredFreeGenerations ? 'btn-secondary' : 'btn-primary'}`}
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Generating…
                    </>
                  ) : expiredFreeGenerations ? (
                    <>
                      <Crown className="h-4 w-4 text-amber-500" aria-hidden="true" />
                      Get more generations
                    </>
                  ) : (
                    <>
                      {generationBatch > 0 ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
                      {generationBatch > 0 ? 'Generate again' : 'Generate recipes'}
                    </>
                  )}
                </button>
              </div>
            </div>

            {expiringItems.length > 0 && (
              <div className="relative mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                <span>
                  <strong className="font-bold">Use first:</strong> {expiringNames.join(', ')}
                  {expiringItems.length > expiringNames.length ? ` +${expiringItems.length - expiringNames.length} more` : ''} — expiring
                  within 3 days. Recipes that use them move to the top.
                </span>
              </div>
            )}
          </section>

          {/* Search + quick filters */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-xs">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="input bg-white pl-10 pr-9"
                  placeholder="Search recipes or ingredients…"
                  aria-label="Search recipes or ingredients"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5" role="group" aria-label="Quick recipe filters">
                {QUICK_FILTERS.map((filter) => {
                  const active = quickFilter === filter.id;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setQuickFilter(filter.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold transition ${
                        active
                          ? 'border-sage-600 bg-sage-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-sage-300 hover:text-sage-800'
                      }`}
                    >
                      {filter.label}
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        {filterCounts[filter.id]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                <strong className="font-bold text-slate-800">{filtered.length}</strong> safe recipe{filtered.length === 1 ? '' : 's'}
                {quickFilter !== 'all' ? ` in “${QUICK_FILTERS.find((filter) => filter.id === quickFilter)?.label}”` : ' match your kitchen'}
                {search ? ` for “${search.trim()}”` : ''}
              </p>
              {tier === 'free' && (
                <p className="text-[11px] text-slate-400">
                  Sponsored cards are always marked and checked against your safety profile.
                </p>
              )}
            </div>
          </div>

          {/* Feed */}
          {generating ? (
            <div>
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-sage-600" aria-hidden="true" />
                Checking safety, stock and expiry dates…
              </div>
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <RecipeCardSkeleton key={index} />
                ))}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="surface flex flex-col items-center px-5 py-12 text-center sm:px-8">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500">
                {entries.length === 0 ? <ShieldCheck className="h-6 w-6" aria-hidden="true" /> : <Search className="h-6 w-6" aria-hidden="true" />}
              </span>
              <h3 className="mt-4 font-display text-lg font-extrabold tracking-tight text-slate-900">
                {entries.length === 0
                  ? 'No recipe passes every filter right now'
                  : quickFilter === 'saved' && !search
                    ? 'No saved recipes yet'
                    : 'Nothing matches this view'}
              </h3>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
                {entries.length === 0
                  ? 'Your safety filters were not relaxed. Try raising the max cooking time or adding a kitchen tool in Profile & Plan.'
                  : quickFilter === 'saved' && !search
                    ? 'Tap the heart on any safe recipe to keep it here for later.'
                    : 'Try a different search or clear the quick filter.'}
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                {entries.length === 0 ? (
                  <button type="button" onClick={() => setActiveTab('profile')} className="btn-primary px-5 py-3">
                    Open kitchen preferences
                  </button>
                ) : (
                  hasViewFilters && (
                    <button type="button" onClick={clearViewFilters} className="btn-primary px-5 py-3">
                      Clear view filters
                    </button>
                  )
                )}
                {entries.length === 0 && hasViewFilters && (
                  <button type="button" onClick={clearViewFilters} className="btn-secondary px-5 py-3">
                    Clear search &amp; quick filter
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {feedItems.map((item) =>
                item.kind === 'recipe' ? (
                  <RecipeCard key={item.key} entry={item.entry} onOpen={() => openRecipe(item.entry.recipe.id)} />
                ) : (
                  <SponsoredFeedCard key={item.key} card={item.card} />
                ),
              )}
            </div>
          )}

          {/* Safety transparency */}
          {blocked.length > 0 && (
            <details className="surface-flat group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 sm:px-5">
                <span className="flex min-w-0 items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-coral-50 text-coral-600">
                    <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-900">
                      {blocked.length} recipe{blocked.length === 1 ? '' : 's'} hidden by your safety profile
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                      They never appear in generated results, meal plans or sponsored picks. Tap to see why.
                    </span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-slate-400">
                  <span className="hidden sm:inline">See why</span>
                  <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                </span>
              </summary>
              <div className="grid gap-2.5 border-t border-slate-100 p-4 sm:grid-cols-2 sm:p-5">
                {blocked.map((item) => (
                  <div key={item.recipe.id} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-coral-500" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-snug text-slate-800">{item.recipe.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          {item.safety.conflicts
                            .slice(0, 4)
                            .map((conflict) => `${conflict.ingredientName} (${conflict.reasons.join(', ')})`)
                            .join(' · ')}
                          {item.safety.conflicts.length > 4 ? ` · +${item.safety.conflicts.length - 4} more` : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
