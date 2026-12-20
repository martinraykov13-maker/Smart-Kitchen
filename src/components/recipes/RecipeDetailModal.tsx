import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Circle,
  Clock,
  Lock,
  Minus,
  Plus,
  ShoppingBasket,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { getIngredient } from '../../data/ingredients';
import { GOAL_LABELS, MEAL_SLOT_META, getRecipe, getTotalTime } from '../../data/recipes';
import { formatQuantity, timerLabel } from '../../lib/format';
import { getRecipeAvailability } from '../../lib/recipes';
import { evaluateRecipeSafety } from '../../lib/safety';
import { featureAvailable, upsellCopy } from '../../lib/tiers';
import { useAppStore } from '../../store/useAppStore';
import { useUiStore } from '../../store/useUiStore';
import { MedicalDisclaimer } from '../ui/MedicalDisclaimer';
import { Modal } from '../ui/Modal';
import { RecipeImage } from '../ui/RecipeImage';

/** Full recipe view with safety status, fridge check, macros, ingredients and method. */
export function RecipeDetailModal() {
  const recipeId = useUiStore((state) => state.recipeId);
  const closeRecipe = useUiStore((state) => state.closeRecipe);
  const startCooking = useUiStore((state) => state.startCooking);
  const openPricing = useUiStore((state) => state.openPricing);

  const profile = useAppStore((state) => state.profile);
  const fridge = useAppStore((state) => state.fridge);
  const tier = useAppStore((state) => state.tier);
  const addMissingForRecipe = useAppStore((state) => state.addMissingForRecipe);

  const recipe = recipeId ? getRecipe(recipeId) : undefined;
  const [servings, setServings] = useState(profile.preferences.servings);

  useEffect(() => {
    if (recipeId) setServings(profile.preferences.servings);
    // Reset only when a different recipe opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipeId]);

  if (!recipe) return null;

  const safetyResult = evaluateRecipeSafety(recipe, profile.safety);
  const scale = servings / recipe.servings;
  const availability = getRecipeAvailability(recipe, fridge, scale);
  const macrosUnlocked = featureAvailable(tier, 'macros');
  const totalTime = getTotalTime(recipe);
  const missingCount = availability.missing.length;
  const goalLabel = GOAL_LABELS[profile.goal];

  function handleMissing() {
    if (!recipe) return;
    addMissingForRecipe(recipe.id, servings);
  }

  function handleStart() {
    if (!recipe) return;
    startCooking(recipe.id, servings);
  }

  function handleUnlockMacros() {
    closeRecipe();
    openPricing(upsellCopy('macros'));
  }

  return (
    <Modal
      open={Boolean(recipe)}
      onClose={closeRecipe}
      hideHeader
      size="xl"
      ariaLabel={recipe.title}
      footer={
        !safetyResult.safe ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-coral-700">
              This recipe is hidden from cooking actions because it conflicts with your current safety profile.
            </p>
            <button type="button" onClick={closeRecipe} className="btn-secondary w-full sm:w-auto">
              Close recipe
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center justify-between gap-3 lg:justify-start">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Servings
              </span>
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setServings((value) => Math.max(1, value - 1))}
                  disabled={servings <= 1}
                  className="grid h-8 w-8 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 disabled:opacity-30"
                  aria-label="Decrease servings"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center text-sm font-extrabold text-slate-900" aria-live="polite">
                  {servings}
                </span>
                <button
                  type="button"
                  onClick={() => setServings((value) => Math.min(12, value + 1))}
                  disabled={servings >= 12}
                  className="grid h-8 w-8 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 disabled:opacity-30"
                  aria-label="Increase servings"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={handleMissing}
                disabled={missingCount === 0}
                className="btn-secondary w-full py-3 sm:w-auto"
              >
                <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
                {missingCount === 0
                  ? 'All ingredients in your fridge'
                  : `Add ${missingCount} missing to list`}
              </button>
              <button type="button" onClick={handleStart} className="btn-primary w-full py-3 sm:w-auto">
                <ChefHat className="h-4 w-4" aria-hidden="true" />
                Start cooking
              </button>
            </div>
          </div>
        )
      }
    >
      {/* Hero */}
      <div className="relative">
        <RecipeImage
          src={recipe.image}
          alt={recipe.title}
          emoji={recipe.fallbackEmoji}
          gradient={recipe.gradient}
          className="h-56 w-full sm:h-72 md:h-80"
          emojiClassName="text-8xl"
          eager
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/25 to-slate-900/5" aria-hidden="true" />
        <button
          type="button"
          onClick={closeRecipe}
          className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/95 text-slate-700 shadow-sm backdrop-blur transition hover:bg-white active:scale-95"
          aria-label="Close recipe"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
          <div className="flex flex-wrap gap-1.5">
            <span className="chip bg-white/15 font-semibold text-white backdrop-blur">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {totalTime} min total
            </span>
            <span className="chip bg-white/15 font-semibold text-white backdrop-blur">{recipe.difficulty}</span>
            <span className="chip bg-white/15 font-semibold text-white backdrop-blur">{recipe.cuisine}</span>
            {recipe.mealTypes.map((mealType) => (
              <span key={mealType} className="chip bg-white/15 font-semibold text-white backdrop-blur">
                {MEAL_SLOT_META[mealType].emoji} {MEAL_SLOT_META[mealType].label}
              </span>
            ))}
          </div>
          <h2 className="mt-3 max-w-3xl font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
            {recipe.title}
          </h2>
          <p className="mt-1 text-sm text-white/80">{recipe.subtitle}</p>
        </div>
      </div>

      <div className="space-y-6 p-5 sm:p-6 lg:p-7">
        {!safetyResult.safe ? (
          <div className="rounded-2xl border border-coral-200 bg-coral-50 p-4 sm:p-5" role="alert">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-coral-600" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-bold text-coral-800">Not safe for your current profile</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-coral-700">
                  This recipe was removed from your generated results and plans. It contains ingredients that conflict
                  with:
                </p>
                <ul className="mt-2.5 space-y-1.5">
                  {safetyResult.conflicts.map((conflict) => (
                    <li key={conflict.ingredientId} className="text-[13px] leading-snug text-coral-800">
                      <strong className="font-bold">{conflict.ingredientName}</strong> — {conflict.reasons.join(', ')}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-[15px]">{recipe.description}</p>

            {/* Match + safety */}
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex items-center gap-4">
                <div
                  className="grid h-[64px] w-[64px] shrink-0 place-items-center rounded-full"
                  style={{
                    background: `conic-gradient(${availability.matchPercent >= 80 ? '#16A34A' : availability.matchPercent >= 50 ? '#F59E0B' : '#94A3B8'} ${
                      availability.matchPercent * 3.6
                    }deg, #E2E8F0 0deg)`,
                  }}
                  aria-hidden="true"
                >
                  <div className="grid h-[50px] w-[50px] place-items-center rounded-full bg-white text-sm font-extrabold text-slate-900">
                    {availability.matchPercent}%
                  </div>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {availability.matchPercent}% match — you have {availability.haveCount} of {availability.totalCount}{' '}
                    ingredients
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    For {servings} serving{servings === 1 ? '' : 's'} · scaled from the {recipe.servings}-serving recipe.
                    {availability.missing.length > 0
                      ? ` Add the ${missingCount} missing ingredient${missingCount === 1 ? '' : 's'} in one tap below.`
                      : ' Everything you need is already in your kitchen.'}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <span className="chip border border-sage-200 bg-white text-[11px] font-semibold text-sage-700">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Passed every safety filter
                    </span>
                    {availability.expiringUsed.length > 0 && (
                      <span className="chip border border-amber-200 bg-amber-50 text-[11px] font-semibold text-amber-800">
                        Uses {availability.expiringUsed.length} item{availability.expiringUsed.length === 1 ? '' : 's'} expiring soon
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-1.5 sm:max-w-[180px] sm:justify-end">
                <span className="chip bg-white font-semibold text-slate-600 ring-1 ring-slate-200">
                  <TargetIcon /> {goalLabel}
                </span>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
              {/* Ingredients */}
              <section aria-labelledby="recipe-ingredients-heading">
                <div className="mb-3 flex items-end justify-between gap-2">
                  <h3 id="recipe-ingredients-heading" className="section-title">
                    Ingredients
                  </h3>
                  <span className="text-xs font-medium text-slate-400">
                    {servings} serving{servings === 1 ? '' : 's'}
                  </span>
                </div>
                <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {recipe.ingredients.map((recipeIngredient) => {
                    const ingredient = getIngredient(recipeIngredient.ingredientId);
                    if (!ingredient) return null;
                    const inFridge = availability.inFridge.some((item) => item.ingredientId === recipeIngredient.ingredientId);
                    return (
                      <li key={recipeIngredient.ingredientId} className="flex items-center gap-3 px-3.5 py-3">
                        <span
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                            inFridge ? 'bg-sage-50 text-sage-600' : 'bg-amber-50 text-amber-600'
                          }`}
                          aria-hidden="true"
                        >
                          {inFridge ? <CheckCircle2 className="h-[18px] w-[18px]" /> : <Circle className="h-[18px] w-[18px]" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold leading-snug text-slate-800">
                            {ingredient.name}
                            {recipeIngredient.note && (
                              <span className="font-normal text-slate-400"> · {recipeIngredient.note}</span>
                            )}
                          </span>
                          <span className={`mt-0.5 block text-[11px] font-semibold ${inFridge ? 'text-sage-700' : 'text-amber-700'}`}>
                            {inFridge ? 'In your fridge' : 'Missing — add to shopping list'}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-lg bg-slate-50 px-2 py-1 text-xs font-bold text-slate-700">
                          {formatQuantity(recipeIngredient.quantity * scale, recipeIngredient.unit)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Nutrition + tips */}
              <div className="space-y-4">
                <section aria-labelledby="recipe-nutrition-heading">
                  <div className="mb-3 flex items-end justify-between gap-2">
                    <h3 id="recipe-nutrition-heading" className="section-title">
                      Nutrition
                    </h3>
                    <span className="text-xs font-medium text-slate-400">per serving</span>
                  </div>

                  {macrosUnlocked ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          ['Calories', `${recipe.nutrition.calories}`, 'kcal'],
                          ['Protein', `${recipe.nutrition.protein}`, 'g'],
                          ['Carbs', `${recipe.nutrition.carbs}`, 'g'],
                          ['Fat', `${recipe.nutrition.fat}`, 'g'],
                        ].map(([label, value, unit]) => (
                          <div key={label} className="rounded-xl bg-slate-50 px-2 py-3 text-center">
                            <p className="font-display text-xl font-extrabold leading-none tracking-tight text-slate-900">
                              {value}
                              <span className="ml-0.5 text-[10px] font-bold text-slate-400">{unit}</span>
                            </p>
                            <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
                        {[
                          ['Fibre', `${recipe.nutrition.fiber} g`],
                          ['Sugar', `${recipe.nutrition.sugar} g`],
                          ['Sodium', `${recipe.nutrition.sodium} mg`],
                        ].map(([label, value]) => (
                          <div key={label} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs">
                            <span className="text-slate-500">{label}</span>
                            <span className="font-bold text-slate-800">{value}</span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                        Estimated values for one serving. Actual values vary with brands and exact quantities.
                      </p>
                    </div>
                  ) : (
                    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="grid grid-cols-4 gap-2" aria-hidden="true">
                        {[0, 1, 2, 3].map((index) => (
                          <div key={index} className="rounded-xl bg-slate-50 px-2 py-3">
                            <div className="skeleton mx-auto h-5 w-10" />
                            <div className="skeleton mx-auto mt-2 h-2.5 w-12" />
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2" aria-hidden="true">
                        {[0, 1, 2].map((index) => (
                          <div key={index} className="skeleton h-8" />
                        ))}
                      </div>
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-white/70 p-5 text-center backdrop-blur-[2px]">
                        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-sage-50 text-sage-700">
                          <Lock className="h-[18px] w-[18px]" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-bold text-slate-900">Full nutrition is a Pro feature</p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-500">
                            Calories, protein, carbs, fats, fibre, sugar and sodium for every recipe and plan.
                          </p>
                        </div>
                        <button type="button" onClick={handleUnlockMacros} className="btn-primary px-4 py-2.5 text-xs">
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          Unlock with Pro
                        </button>
                      </div>
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-sage-200 bg-sage-50/60 p-4">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-sage-900">
                    <Sparkles className="h-4 w-4 text-sage-700" aria-hidden="true" />
                    Cook's notes
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {recipe.tips.map((tip) => (
                      <li key={tip} className="flex items-start gap-2 text-[13px] leading-relaxed text-sage-900/80">
                        <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-sage-500" aria-hidden="true" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {recipe.goalTags.map((goal) => (
                      <span key={goal} className="chip border border-sage-200 bg-white/80 text-[11px] font-semibold text-sage-700">
                        {GOAL_LABELS[goal]}
                      </span>
                    ))}
                  </div>
                </section>
              </div>
            </div>

            {/* Method */}
            <section aria-labelledby="recipe-method-heading">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <h3 id="recipe-method-heading" className="section-title">
                  Method at a glance
                </h3>
                <span className="text-xs font-medium text-slate-400">
                  {recipe.steps.length} steps · prep {recipe.prepMinutes} min · cook {recipe.cookMinutes} min
                </span>
              </div>
              <ol className="space-y-3">
                {recipe.steps.map((recipeStep, index) => (
                  <li key={recipeStep.id} className="flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-4">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sage-600 text-xs font-extrabold text-white">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900">{recipeStep.title}</h4>
                        {recipeStep.timerSeconds && (
                          <span className="chip border border-amber-200 bg-amber-50 text-[11px] font-semibold text-amber-800">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {timerLabel(recipeStep.timerSeconds)} timer
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600 sm:text-sm">{recipeStep.instruction}</p>
                      {recipeStep.tip && (
                        <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-500">
                          <strong className="font-semibold text-slate-700">Tip:</strong> {recipeStep.tip}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-4 rounded-2xl border border-dashed border-sage-300 bg-sage-50/60 px-4 py-3 text-center text-xs text-sage-800">
                <strong className="font-bold">Cooking mode</strong> has large step text, ingredient checkboxes, built-in
                timers and automatic fridge deduction when you finish.
              </div>
            </section>
          </>
        )}

        <MedicalDisclaimer />
      </div>
    </Modal>
  );
}

function TargetIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </svg>
  );
}
