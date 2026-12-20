import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Clock,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { getIngredient } from '../../data/ingredients';
import { getRecipe } from '../../data/recipes';
import { formatQuantity, formatTimer, timerLabel } from '../../lib/format';
import { useAppStore } from '../../store/useAppStore';
import { useUiStore } from '../../store/useUiStore';

/**
 * Distraction-free cooking view: large text, tickable ingredients, serving
 * scaler, built-in step timers and automatic fridge deduction on finish.
 */
export function CookingMode() {
  const cookingRecipeId = useUiStore((state) => state.cookingRecipeId);
  const cookingServings = useUiStore((state) => state.cookingServings);
  const stopCooking = useUiStore((state) => state.stopCooking);
  const cookRecipe = useAppStore((state) => state.cookRecipe);

  const recipe = cookingRecipeId ? getRecipe(cookingRecipeId) : undefined;
  const steps = recipe?.steps ?? [];
  const safeStepIndex = Math.min(Math.max(0, 0), Math.max(0, steps.length - 1));

  const [stepIndex, setStepIndex] = useState(0);
  const [servings, setServings] = useState(cookingServings);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [ingredientsOpen, setIngredientsOpen] = useState(true);
  const [remaining, setRemaining] = useState(0);
  const [running, setRunning] = useState(false);
  const [timerDone, setTimerDone] = useState(false);

  const currentStep = steps[stepIndex];
  const stepSeconds = currentStep?.timerSeconds ?? 0;
  const totalSteps = steps.length;

  // Reset everything when a new recipe opens.
  useEffect(() => {
    if (!cookingRecipeId) return;
    setStepIndex(0);
    setServings(cookingServings);
    setChecked(new Set());
    setIngredientsOpen(true);
    setTimerDone(false);
    setRunning(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cookingRecipeId]);

  // Load the timer for the current step.
  useEffect(() => {
    setRemaining(stepSeconds);
    setRunning(false);
    setTimerDone(false);
  }, [stepIndex, stepSeconds, cookingRecipeId]);

  // Countdown.
  useEffect(() => {
    if (!running) return undefined;
    if (remaining <= 0) {
      setRunning(false);
      setTimerDone(true);
      return undefined;
    }
    const timeout = window.setTimeout(() => {
      setRemaining((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [running, remaining]);

  // Lock page scroll and close on Escape.
  useEffect(() => {
    if (!cookingRecipeId) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stopCooking();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [cookingRecipeId, stopCooking]);

  if (!recipe || !currentStep || safeStepIndex > totalSteps) return null;

  const scale = servings / recipe.servings;
  const isLastStep = stepIndex >= totalSteps - 1;
  const checkedCount = checked.size;

  function toggleIngredient(ingredientId: string) {
    setChecked((previous) => {
      const next = new Set(previous);
      if (next.has(ingredientId)) next.delete(ingredientId);
      else next.add(ingredientId);
      return next;
    });
  }

  function goToStep(index: number) {
    setStepIndex(Math.max(0, Math.min(totalSteps - 1, index)));
  }

  function startOrResumeTimer() {
    if (remaining <= 0 || timerDone) {
      setRemaining(stepSeconds);
      setTimerDone(false);
    }
    setRunning(true);
  }

  function resetTimer() {
    setRunning(false);
    setRemaining(stepSeconds);
    setTimerDone(false);
  }

  function finishCooking() {
    if (!recipe) return;
    cookRecipe(recipe.id, servings);
    stopCooking();
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-alabaster"
      role="dialog"
      aria-modal="true"
      aria-label={`Cooking mode: ${recipe.title}`}
    >
      <header className="pt-safe shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
          <button type="button" onClick={stopCooking} className="btn-ghost -ml-2 shrink-0 px-2.5" aria-label="Exit cooking mode">
            <X className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs sm:text-sm">Exit</span>
          </button>

          <div className="min-w-0 flex-1 text-center">
            <p className="truncate font-display text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
              {recipe.title}
            </p>
            <p className="text-[11px] font-medium text-slate-400">
              Step {stepIndex + 1} of {totalSteps} · Cooking mode
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setServings((value) => Math.max(1, value - 1))}
              disabled={servings <= 1}
              className="grid h-8 w-8 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 disabled:opacity-30"
              aria-label="Decrease servings"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-7 text-center text-sm font-extrabold text-slate-900" aria-live="polite" title="Servings">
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
        <div className="h-1 w-full bg-slate-100" aria-hidden="true">
          <div
            className="h-full rounded-r-full bg-sage-500 transition-all duration-300"
            style={{ width: `${((stepIndex + 1) / totalSteps) * 100}%` }}
          />
        </div>
      </header>

      <div className="thin-scrollbar flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-6xl gap-5 px-4 py-5 sm:px-6 sm:py-7 lg:grid-cols-[330px_minmax(0,1fr)] lg:gap-7">
          {/* Ingredients sidebar (below the step on mobile) */}
          <aside className="order-2 lg:order-1">
            <div className="surface overflow-hidden lg:sticky lg:top-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5">
                <div>
                  <h2 className="font-display text-base font-extrabold tracking-tight text-slate-900">Mise en place</h2>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {checkedCount} of {recipe.ingredients.length} ticked · {servings} serving{servings === 1 ? '' : 's'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIngredientsOpen((value) => !value)}
                  className="icon-btn h-9 w-9"
                  aria-expanded={ingredientsOpen}
                  aria-label={ingredientsOpen ? 'Hide ingredients' : 'Show ingredients'}
                >
                  {ingredientsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </div>

              {ingredientsOpen && (
                <>
                  <div className="h-1.5 w-full bg-slate-100" aria-hidden="true">
                    <div
                      className="h-full bg-sage-500 transition-all duration-300"
                      style={{ width: `${recipe.ingredients.length === 0 ? 0 : (checkedCount / recipe.ingredients.length) * 100}%` }}
                    />
                  </div>
                  <ul className="thin-scrollbar max-h-[360px] divide-y divide-slate-100 overflow-y-auto lg:max-h-[58vh]">
                    {recipe.ingredients.map((recipeIngredient) => {
                      const ingredient = getIngredient(recipeIngredient.ingredientId);
                      if (!ingredient) return null;
                      const isChecked = checked.has(recipeIngredient.ingredientId);
                      return (
                        <li key={recipeIngredient.ingredientId}>
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isChecked}
                            onClick={() => toggleIngredient(recipeIngredient.ingredientId)}
                            className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
                              isChecked ? 'bg-sage-50/60' : 'hover:bg-slate-50'
                            }`}
                          >
                            <span
                              className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${
                                isChecked ? 'border-sage-600 bg-sage-600 text-white' : 'border-slate-300 bg-white text-transparent'
                              }`}
                              aria-hidden="true"
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className={`block text-sm font-semibold leading-snug ${isChecked ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                                {ingredient.name}
                              </span>
                              {recipeIngredient.note && (
                                <span className="mt-0.5 block text-[11px] text-slate-400">{recipeIngredient.note}</span>
                              )}
                            </span>
                            <span className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold ${isChecked ? 'bg-slate-100 text-slate-400' : 'bg-slate-50 text-slate-700'}`}>
                              {formatQuantity(recipeIngredient.quantity * scale, recipeIngredient.unit)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="border-t border-slate-100 px-4 py-3 text-[11px] leading-relaxed text-slate-400">
                    Quantities scale with the servings control above. Tick items off as you add them.
                  </p>
                </>
              )}
            </div>
          </aside>

          {/* Step card */}
          <section className="order-1 lg:order-2">
            <div className="surface p-5 sm:p-7 lg:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="chip bg-sage-50 px-3 py-1.5 font-bold text-sage-700">
                  <ChefHat className="h-3.5 w-3.5" aria-hidden="true" />
                  Step {stepIndex + 1} of {totalSteps}
                </span>
                <div className="flex items-center gap-1.5" role="tablist" aria-label="Recipe steps">
                  {steps.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={index === stepIndex}
                      aria-label={`Go to step ${index + 1}: ${item.title}`}
                      onClick={() => goToStep(index)}
                      className={`h-2.5 rounded-full transition-all duration-200 ${
                        index === stepIndex
                          ? 'w-7 bg-sage-600'
                          : index < stepIndex
                            ? 'w-2.5 bg-sage-300 hover:bg-sage-400'
                            : 'w-2.5 bg-slate-200 hover:bg-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="eyebrow mt-7">{recipe.title}</p>
              <h2 className="mt-2 font-display text-[26px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[32px]">
                {currentStep.title}
              </h2>
              <p className="mt-4 text-[19px] leading-[1.65] text-slate-700 sm:text-[22px] sm:leading-[1.65]">
                {currentStep.instruction}
              </p>

              {currentStep.tip && (
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-sage-50 px-4 py-3.5 text-sm leading-relaxed text-sage-900">
                  <span className="mt-0.5 shrink-0 text-base" aria-hidden="true">
                    💡
                  </span>
                  <p>
                    <strong className="font-bold">Tip:</strong> {currentStep.tip}
                  </p>
                </div>
              )}

              {currentStep.timerSeconds && currentStep.timerSeconds > 0 && (
                <div
                  className={`mt-6 rounded-2xl border p-4 transition-colors sm:p-5 ${
                    timerDone ? 'border-sage-300 bg-sage-50' : 'border-amber-200 bg-amber-50/70'
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white shadow-sm ${
                          timerDone ? 'text-sage-700' : 'text-amber-600'
                        }`}
                      >
                        <Clock className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Step timer · {timerLabel(currentStep.timerSeconds)}
                        </p>
                        <p
                          className={`font-display text-[34px] font-extrabold leading-none tracking-tight tabular-nums ${
                            timerDone ? 'text-sage-800' : 'text-slate-900'
                          }`}
                          aria-live="polite"
                          aria-label={`${remaining} seconds remaining`}
                        >
                          {formatTimer(remaining)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {running ? (
                        <button type="button" onClick={() => setRunning(false)} className="btn-secondary flex-1 py-3 sm:flex-none">
                          <Pause className="h-4 w-4" aria-hidden="true" />
                          Pause
                        </button>
                      ) : (
                        <button type="button" onClick={startOrResumeTimer} className="btn-primary flex-1 py-3 sm:flex-none">
                          {timerDone || remaining <= 0 ? (
                            <>
                              <RotateCcw className="h-4 w-4" aria-hidden="true" />
                              Restart timer
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4" aria-hidden="true" />
                              {remaining < stepSeconds ? 'Resume' : 'Start timer'}
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={resetTimer}
                        className="btn-secondary px-3 py-3"
                        aria-label="Reset timer"
                        title="Reset timer"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {timerDone && (
                    <p className="mt-3 text-sm font-bold text-sage-800" role="status">
                      Timer finished. Check your food, then continue when you are ready.
                    </p>
                  )}
                </div>
              )}

              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => goToStep(stepIndex - 1)}
                  disabled={stepIndex === 0}
                  className="btn-ghost justify-center sm:justify-start"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Previous step
                </button>

                {!isLastStep ? (
                  <button type="button" onClick={() => goToStep(stepIndex + 1)} className="btn-primary px-6 py-3.5 text-[15px]">
                    Next step
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" onClick={finishCooking} className="btn-primary px-6 py-3.5 text-[15px]">
                    <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    I cooked this · deduct from fridge
                  </button>
                )}
              </div>

              {!isLastStep && (
                <div className="mt-4 text-center sm:text-right">
                  <button
                    type="button"
                    onClick={finishCooking}
                    className="text-xs font-semibold text-slate-400 underline-offset-2 transition hover:text-sage-700 hover:underline"
                  >
                    Finished early? I cooked this and deduct the ingredients
                  </button>
                </div>
              )}
            </div>

            <p className="mt-3 px-2 text-center text-[11px] leading-relaxed text-slate-400 lg:text-left">
              Smart deduction uses the ingredients closest to expiry first. Always check that meat, fish and eggs are
              cooked thoroughly.
            </p>
          </section>
        </div>
      </div>
    </div>,
    document.body,
  );
}
