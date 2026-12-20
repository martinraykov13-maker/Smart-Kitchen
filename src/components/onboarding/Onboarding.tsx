import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChefHat,
  Clock,
  Leaf,
  Minus,
  Plus,
  Refrigerator,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Wallet,
} from 'lucide-react';
import { ALLERGY_BY_ID } from '../../data/allergies';
import { EQUIPMENT_OPTIONS, GOAL_CALORIE_TARGETS, GOAL_OPTIONS } from '../../data/recipes';
import { featureAvailable, TIER_PLANS } from '../../lib/tiers';
import { normaliseText } from '../../lib/format';
import type { CookingSkill, Equipment, FitnessGoal, UserProfile } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { MedicalDisclaimer } from '../ui/MedicalDisclaimer';
import { SafetyProfilePicker, applyConditionToggle, applyCustomExclusion } from '../ui/SafetyProfilePicker';

const STEPS = [
  { n: 1, label: 'Welcome', hint: 'What this kitchen does' },
  { n: 2, label: 'Safety profile', hint: 'Always free, always strict' },
  { n: 3, label: 'Goals & kitchen', hint: 'Make it work for you' },
  { n: 4, label: 'Ready', hint: 'Review and enter' },
];

const SKILL_OPTIONS: { id: CookingSkill; label: string }[] = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'home-cook', label: 'Home cook' },
  { id: 'advanced', label: 'Advanced' },
];

const TIME_OPTIONS: { value: 15 | 30 | 45 | 60; label: string }[] = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '60+ min' },
];

function cloneProfile(profile: UserProfile): UserProfile {
  return {
    ...profile,
    safety: {
      conditionIds: [...profile.safety.conditionIds],
      customExclusions: [...profile.safety.customExclusions],
    },
    preferences: { ...profile.preferences, equipment: [...profile.preferences.equipment] },
    household: profile.household.map((member) => ({
      ...member,
      conditionIds: [...member.conditionIds],
      customExclusions: [...member.customExclusions],
    })),
  };
}

/** Full-screen first-run flow. Safety database is fully available here on every tier. */
export function Onboarding() {
  const storedProfile = useAppStore((state) => state.profile);
  const tier = useAppStore((state) => state.tier);
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const addToast = useAppStore((state) => state.addToast);

  const [draft, setDraft] = useState<UserProfile>(() => cloneProfile(storedProfile));
  const [step, setStep] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const goalsUnlocked = featureAvailable(tier, 'macros');

  function goTo(next: number) {
    setStep(Math.max(0, Math.min(STEPS.length - 1, next)));
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  function loadSampleProfile() {
    setDraft((previous) => ({
      ...previous,
      safety: { conditionIds: ['peanut_allergy', 'lactose_intolerance'], customExclusions: [] },
      goal: goalsUnlocked ? 'high-protein' : 'maintain',
      dailyCalorieTarget: GOAL_CALORIE_TARGETS[goalsUnlocked ? 'high-protein' : 'maintain'],
    }));
    addToast('Sample profile loaded: peanut allergy, lactose intolerance and high-protein goal. Review and edit anything.', 'info');
    goTo(3);
  }

  function finish() {
    completeOnboarding(draft);
  }

  function toggleEquipment(equipment: Equipment) {
    setDraft((previous) => {
      const exists = previous.preferences.equipment.includes(equipment);
      if (exists && previous.preferences.equipment.length === 1) {
        addToast('Keep at least one kitchen tool available so recipes can be cooked.', 'info');
        return previous;
      }
      return {
        ...previous,
        preferences: {
          ...previous.preferences,
          equipment: exists
            ? previous.preferences.equipment.filter((item) => item !== equipment)
            : [...previous.preferences.equipment, equipment],
        },
      };
    });
  }

  const selectedConditions = draft.safety.conditionIds
    .map((id) => ALLERGY_BY_ID[id])
    .filter((condition): condition is NonNullable<typeof condition> => Boolean(condition));
  const goalOption = GOAL_OPTIONS.find((goal) => goal.id === draft.goal) ?? GOAL_OPTIONS[0];
  const plan = TIER_PLANS[tier];

  return (
    <div ref={scrollRef} className="fixed inset-0 z-[70] overflow-y-auto bg-canvas">
      <div className="min-h-full lg:grid lg:grid-cols-[minmax(340px,0.82fr)_minmax(0,1.5fr)]">
        {/* Brand-side panel on desktop */}
        <aside className="relative hidden h-screen flex-col justify-between overflow-hidden bg-sage-900 p-10 text-white lg:sticky lg:top-0 lg:flex xl:p-12">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sage-500/25 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" aria-hidden="true" />
          <div className="grain pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />

          <div className="relative">
            <div className="flex items-center gap-3">
              <span
                className="grid h-11 w-11 place-items-center rounded-2xl border border-dashed border-white/40 bg-white/10 text-[8px] font-bold uppercase leading-[1.1] tracking-wider text-white"
                aria-label="[Logo Placeholder]"
              >
                Logo
              </span>
              <div>
                <p className="font-display text-base font-extrabold tracking-tight">[App Name]</p>
                <p className="text-[11px] font-medium text-sage-200">Smart kitchen</p>
              </div>
            </div>

            <div className="mt-12">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sage-300">Safety first. Always free.</p>
              <h1 className="mt-3 font-display text-[34px] font-extrabold leading-[1.12] tracking-tight xl:text-[40px]">
                Cook what you have.
                <br />
                <span className="text-sage-300">Stay safe, every time.</span>
              </h1>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-sage-100/80">
                A virtual fridge, allergy-safe recipes, a weekly meal planner and a smarter shopping list — in one calm
                place.
              </p>
            </div>

            <ul className="mt-8 space-y-3.5">
              {[
                ['Allergies, medical diets and custom exclusions are always free', ShieldCheck],
                ['Strict filtering is never relaxed for an upgrade', Leaf],
                ['Fridge-first recipes use what is closest to expiring', Refrigerator],
                ['Plans and lists adapt to your goals, budget and household', ChefHat],
              ].map(([text, Icon]) => {
                const IconComponent = Icon as typeof ShieldCheck;
                return (
                  <li key={text as string} className="flex items-start gap-3 text-sm leading-snug text-sage-50">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white/10 text-sage-200">
                      <IconComponent className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>{text as string}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="relative mt-10">
            <ol className="space-y-2.5">
              {STEPS.map((item, index) => {
                const active = index === step;
                const done = index < step;
                return (
                  <li key={item.n} className="flex items-center gap-3">
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[11px] font-bold transition ${
                        active
                          ? 'border-white bg-white text-sage-900'
                          : done
                            ? 'border-sage-400/50 bg-sage-400/20 text-sage-100'
                            : 'border-white/20 text-sage-200/60'
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" /> : item.n}
                    </span>
                    <div className="min-w-0">
                      <p className={`text-xs font-bold ${active ? 'text-white' : done ? 'text-sage-100' : 'text-sage-200/60'}`}>
                        {item.label}
                      </p>
                      <p className="truncate text-[11px] text-sage-200/60">{item.hint}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="mt-6 text-[11px] leading-relaxed text-sage-200/60">
              AI-generated content is for information only and is not medical advice. Always check product labels.
            </p>
          </div>
        </aside>

        {/* Main flow */}
        <section className="flex min-h-[100dvh] flex-col px-4 pb-10 pt-5 sm:px-8 lg:px-12 lg:py-10 xl:px-16">
          {/* Mobile brand + progress */}
          <div className="lg:hidden">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="grid h-9 w-9 place-items-center rounded-xl border border-dashed border-sage-300 bg-sage-50 text-[7px] font-bold uppercase leading-[1.1] tracking-wider text-sage-700"
                  aria-label="[Logo Placeholder]"
                >
                  Logo
                </span>
                <span className="font-display text-[15px] font-extrabold tracking-tight text-slate-900">[App Name]</span>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-500 shadow-sm ring-1 ring-slate-200">
                Step {step + 1} of {STEPS.length}
              </span>
            </div>
            <div className="mt-4 flex gap-1.5" aria-hidden="true">
              {STEPS.map((item, index) => (
                <span
                  key={item.n}
                  className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                    index <= step ? 'bg-sage-600' : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col pt-6 lg:pt-0">
            {/* Step 1 — Welcome */}
            {step === 0 && (
              <div className="animate-fade-in">
                <span className="chip border border-sage-200 bg-white font-semibold text-sage-700 shadow-sm">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Set up in about 2 minutes
                </span>
                <h1 className="mt-4 font-display text-[32px] font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-[42px]">
                  Your kitchen, but{' '}
                  <span className="text-sage-700">safer and smarter.</span>
                </h1>
                <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-600 sm:text-base">
                  Tell us what is in your kitchen and what must stay out of your food. We turn that into fridge-first
                  recipes, weekly plans and a shopping list that respects every allergy — without ever charging for
                  safety.
                </p>

                <div className="mt-7 grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      icon: ShieldCheck,
                      title: 'Safety is always free',
                      text: 'Every allergy, intolerance, medical diet and custom exclusion is unlocked on every plan.',
                      tone: 'bg-sage-50 text-sage-700',
                    },
                    {
                      icon: Refrigerator,
                      title: 'Cook what you have',
                      text: 'See match scores, use expiring food first and deduct ingredients when you cook.',
                      tone: 'bg-amber-50 text-amber-700',
                    },
                    {
                      icon: ChefHat,
                      title: 'Plan, shop, waste less',
                      text: 'Turn safe recipes into a 7-day plan and an aisle-grouped list with store prices.',
                      tone: 'bg-sky-50 text-sky-700',
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="surface-flat p-4">
                        <span className={`grid h-10 w-10 place-items-center rounded-2xl ${item.tone}`}>
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <h2 className="mt-3 text-sm font-bold text-slate-900">{item.title}</h2>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.text}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-sage-200 bg-sage-50/70 p-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-sage-700 shadow-sm">
                    <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-sage-900">Our safety promise</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-sage-900/75">
                      You do not choose your allergies or medical conditions, so safety is never a paid feature. Free,
                      Pro and Family &amp; Ultra all use the same strict filter. Sponsored picks are hidden if they
                      conflict with your profile.
                    </p>
                  </div>
                </div>

                <MedicalDisclaimer className="mt-3.5" compact />

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <button type="button" onClick={() => goTo(1)} className="btn-primary px-5 py-3.5 text-[15px]">
                    Build my safety profile
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={loadSampleProfile} className="btn-secondary px-5 py-3.5 text-[15px]">
                    Try a sample profile
                  </button>
                </div>
                <p className="mt-3 text-xs text-slate-400">
                  No account is needed for this preview. You can edit every choice later in Profile &amp; Plan.
                </p>
              </div>
            )}

            {/* Step 2 — Safety profile */}
            {step === 1 && (
              <div className="animate-fade-in">
                <p className="eyebrow">Step 2 of 4 · Always free</p>
                <h1 className="mt-2 font-display text-[28px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[34px]">
                  What should stay out of your kitchen?
                </h1>
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                  Select every allergy, intolerance, medical diet or religious/ethical preference that applies. Search
                  the full database or add a rare ingredient of your own. There is no limit on any plan.
                </p>
                <div className="mt-5">
                  <SafetyProfilePicker
                    safety={draft.safety}
                    onToggle={(conditionId) =>
                      setDraft((previous) => ({
                        ...previous,
                        safety: applyConditionToggle(previous.safety, conditionId),
                      }))
                    }
                    onAddCustom={(raw) => {
                      const next = applyCustomExclusion(draft.safety, raw);
                      if (!next) {
                        addToast('Type at least 2 characters, or that exclusion is already listed.', 'info');
                        return false;
                      }
                      setDraft((previous) => ({ ...previous, safety: next }));
                      return true;
                    }}
                    onRemoveCustom={(raw) =>
                      setDraft((previous) => ({
                        ...previous,
                        safety: {
                          ...previous.safety,
                          customExclusions: previous.safety.customExclusions.filter(
                            (item) => normaliseText(item) !== normaliseText(raw),
                          ),
                        },
                      }))
                    }
                    maxListHeightClass="max-h-[420px] lg:max-h-[480px]"
                  />
                </div>

                <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <button type="button" onClick={() => goTo(0)} className="btn-ghost justify-center sm:justify-start">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back
                  </button>
                  <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                    {draft.safety.conditionIds.length === 0 && draft.safety.customExclusions.length === 0 && (
                      <span className="text-center text-xs text-slate-400 sm:mr-2">No restrictions? Continue as is.</span>
                    )}
                    <button type="button" onClick={() => goTo(2)} className="btn-primary px-5 py-3">
                      Continue
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3 — Goals & practical preferences */}
            {step === 2 && (
              <div className="animate-fade-in">
                <p className="eyebrow">Step 3 of 4</p>
                <h1 className="mt-2 font-display text-[28px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[34px]">
                  Goals and kitchen realities.
                </h1>
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                  These choices shape recipes, nutrition summaries and weekly plans. You can fine-tune them at any time.
                </p>

                <section className="mt-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                        <Target className="h-4 w-4 text-sage-600" aria-hidden="true" />
                        Lifestyle &amp; fitness goal
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">Used for recipe ranking and calorie targets.</p>
                    </div>
                    <span className={`chip font-bold ${goalsUnlocked ? 'bg-sage-100 text-sage-800' : 'bg-amber-100 text-amber-800'}`}>
                      {goalsUnlocked ? 'Included in your demo tier' : 'Pro feature'}
                    </span>
                  </div>

                  {!goalsUnlocked && (
                    <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                      Fitness goals and calorie targets are locked on Free. Your safety profile is unaffected. Switch to
                      Pro in the demo tier switcher after setup to unlock them.
                    </div>
                  )}

                  <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3" role="radiogroup" aria-label="Fitness goal">
                    {GOAL_OPTIONS.map((goal) => {
                      const selected = draft.goal === goal.id;
                      return (
                        <button
                          key={goal.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={!goalsUnlocked}
                          onClick={() => {
                            if (!goalsUnlocked) return;
                            setDraft((previous) => ({
                              ...previous,
                              goal: goal.id as FitnessGoal,
                              dailyCalorieTarget: GOAL_CALORIE_TARGETS[goal.id],
                            }));
                          }}
                          className={`relative rounded-2xl border p-3.5 text-left transition ${
                            selected
                              ? 'border-sage-500 bg-sage-50/80 ring-2 ring-sage-500/15'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                          } ${!goalsUnlocked ? 'cursor-not-allowed opacity-60' : ''}`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white text-lg shadow-sm" aria-hidden="true">
                              {goal.emoji}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className={`text-sm font-bold ${selected ? 'text-sage-900' : 'text-slate-800'}`}>{goal.label}</p>
                              <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{goal.description}</p>
                              <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                {goal.kcal} kcal · {goal.macroHint}
                              </p>
                            </div>
                            {selected && (
                              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sage-600 text-white">
                                <Check className="h-3 w-3" strokeWidth={3.5} aria-hidden="true" />
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="surface mt-6 p-4 sm:p-5">
                  <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                    <ChefHat className="h-4 w-4 text-sage-600" aria-hidden="true" />
                    Kitchen preferences
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">Recipes outside these limits will not be suggested.</p>

                  <div className="mt-5 space-y-5">
                    <div>
                      <div className="mb-2 flex items-end justify-between gap-3">
                        <label htmlFor="onboarding-budget" className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                          <Wallet className="h-4 w-4 text-slate-400" aria-hidden="true" />
                          Weekly grocery budget
                        </label>
                        <span className="font-display text-xl font-extrabold text-sage-700">€{draft.preferences.weeklyBudget}</span>
                      </div>
                      <input
                        id="onboarding-budget"
                        type="range"
                        min={25}
                        max={200}
                        step={5}
                        value={draft.preferences.weeklyBudget}
                        onChange={(event) =>
                          setDraft((previous) => ({
                            ...previous,
                            preferences: { ...previous.preferences, weeklyBudget: Number(event.target.value) },
                          }))
                        }
                        className="w-full accent-sage-600"
                      />
                      <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                        <span>€25</span>
                        <span>€200</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                        Budget optimization and plan cost tracking are Pro features. Safety filters are never limited by
                        budget.
                      </p>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                          <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                          Max cooking time per meal
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {TIME_OPTIONS.map((option) => {
                            const selected = draft.preferences.maxCookTime === option.value;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                aria-pressed={selected}
                                onClick={() =>
                                  setDraft((previous) => ({
                                    ...previous,
                                    preferences: { ...previous.preferences, maxCookTime: option.value },
                                  }))
                                }
                                className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                                  selected
                                    ? 'border-sage-600 bg-sage-600 text-white shadow-sm'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                                }`}
                              >
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <p className="mb-2 text-sm font-semibold text-slate-800">Cooking skill</p>
                        <div className="inline-flex w-full rounded-xl border border-slate-200 bg-slate-50 p-1">
                          {SKILL_OPTIONS.map((option) => {
                            const selected = draft.preferences.skill === option.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() =>
                                  setDraft((previous) => ({
                                    ...previous,
                                    preferences: { ...previous.preferences, skill: option.id },
                                  }))
                                }
                                className={`flex-1 rounded-lg px-2 py-2 text-xs font-bold transition ${
                                  selected ? 'bg-white text-sage-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                                }`}
                              >
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-sm font-semibold text-slate-800">Kitchen equipment available</p>
                      <div className="flex flex-wrap gap-2">
                        {EQUIPMENT_OPTIONS.map((option) => {
                          const selected = draft.preferences.equipment.includes(option.id);
                          return (
                            <button
                              key={option.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => toggleEquipment(option.id)}
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                                selected
                                  ? 'border-sage-500 bg-sage-50 text-sage-800'
                                  : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                              }`}
                            >
                              <span aria-hidden="true">{option.emoji}</span>
                              {option.label}
                              {selected && <Check className="h-3.5 w-3.5 text-sage-600" strokeWidth={3} aria-hidden="true" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3.5 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-slate-500 shadow-sm">
                          <Users className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-slate-800">Household serving size</p>
                          <p className="text-[11px] text-slate-500">How many people are you cooking for?</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((previous) => ({
                              ...previous,
                              preferences: {
                                ...previous.preferences,
                                servings: Math.max(1, previous.preferences.servings - 1),
                              },
                            }))
                          }
                          disabled={draft.preferences.servings <= 1}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 disabled:opacity-30"
                          aria-label="Decrease servings"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-10 text-center text-sm font-extrabold text-slate-900" aria-live="polite">
                          {draft.preferences.servings}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((previous) => ({
                              ...previous,
                              preferences: {
                                ...previous.preferences,
                                servings: Math.min(8, previous.preferences.servings + 1),
                              },
                            }))
                          }
                          disabled={draft.preferences.servings >= 8}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 disabled:opacity-30"
                          aria-label="Increase servings"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <button type="button" onClick={() => goTo(1)} className="btn-ghost justify-center sm:justify-start">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back
                  </button>
                  <button type="button" onClick={() => goTo(3)} className="btn-primary px-5 py-3">
                    Review my kitchen
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 4 — Review */}
            {step === 3 && (
              <div className="animate-fade-in">
                <p className="eyebrow">Step 4 of 4</p>
                <h1 className="mt-2 font-display text-[28px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[34px]">
                  Your safe kitchen is ready.
                </h1>
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                  Check the summary below, then step inside. Everything here can be changed later, and your safety
                  filters stay free forever.
                </p>

                <div className="surface mt-5 p-4 sm:p-5">
                  <label htmlFor="onboarding-name" className="label">
                    What should we call you? <span className="font-normal normal-case tracking-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="onboarding-name"
                    type="text"
                    value={draft.name}
                    onChange={(event) => setDraft((previous) => ({ ...previous, name: event.target.value.slice(0, 40) }))}
                    className="input"
                    placeholder="Your first name"
                    autoComplete="given-name"
                    maxLength={40}
                  />
                </div>

                <div className="mt-3.5 grid gap-3.5 sm:grid-cols-2">
                  <div className="surface-flat p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <ShieldCheck className="h-4 w-4 text-sage-600" aria-hidden="true" />
                        Safety profile
                      </h2>
                      <span className="chip bg-sage-50 text-[10px] font-bold text-sage-700">Always free</span>
                    </div>
                    {selectedConditions.length === 0 && draft.safety.customExclusions.length === 0 ? (
                      <p className="mt-3 text-sm leading-relaxed text-slate-500">
                        No restrictions selected yet. You can add allergies, medical diets or custom exclusions at any
                        time from Profile &amp; Plan.
                      </p>
                    ) : (
                      <>
                        <p className="mt-3 text-sm font-semibold text-slate-800">
                          {selectedConditions.length} condition{selectedConditions.length === 1 ? '' : 's'}
                          {draft.safety.customExclusions.length > 0 &&
                            ` · ${draft.safety.customExclusions.length} custom exclusion${draft.safety.customExclusions.length === 1 ? '' : 's'}`}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {selectedConditions.slice(0, 8).map((condition) => (
                            <span key={condition.id} className="chip border border-sage-200 bg-sage-50 text-[11px] font-semibold text-sage-800">
                              {condition.name}
                            </span>
                          ))}
                          {selectedConditions.length > 8 && (
                            <span className="chip bg-slate-100 text-[11px] font-semibold text-slate-600">
                              +{selectedConditions.length - 8} more
                            </span>
                          )}
                          {draft.safety.customExclusions.map((exclusion) => (
                            <span key={exclusion} className="chip border border-coral-200 bg-coral-50 text-[11px] font-semibold text-coral-700">
                              {exclusion}
                            </span>
                          ))}
                        </div>
                      </>
                    )}
                    <button type="button" onClick={() => goTo(1)} className="mt-3.5 text-xs font-bold text-sage-700 underline-offset-2 hover:underline">
                      Edit safety profile
                    </button>
                  </div>

                  <div className="surface-flat p-4 sm:p-5">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <ChefHat className="h-4 w-4 text-sage-600" aria-hidden="true" />
                      Goals &amp; kitchen
                    </h2>
                    <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
                      <div>
                        <dt className="text-slate-400">Goal</dt>
                        <dd className="mt-0.5 font-bold text-slate-800">
                          {goalOption.emoji} {goalOption.label}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Calorie target</dt>
                        <dd className="mt-0.5 font-bold text-slate-800">{draft.dailyCalorieTarget} kcal / day</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Weekly budget</dt>
                        <dd className="mt-0.5 font-bold text-slate-800">€{draft.preferences.weeklyBudget}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Max cooking time</dt>
                        <dd className="mt-0.5 font-bold text-slate-800">
                          {draft.preferences.maxCookTime >= 60 ? '60+ min' : `${draft.preferences.maxCookTime} min`}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Skill</dt>
                        <dd className="mt-0.5 font-bold capitalize text-slate-800">{draft.preferences.skill.replace('-', ' ')}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Servings</dt>
                        <dd className="mt-0.5 font-bold text-slate-800">
                          {draft.preferences.servings} {draft.preferences.servings === 1 ? 'person' : 'people'}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-slate-400">Equipment</dt>
                        <dd className="mt-1 flex flex-wrap gap-1.5">
                          {draft.preferences.equipment.map((equipment) => (
                            <span key={equipment} className="chip bg-slate-100 text-[11px] font-semibold capitalize text-slate-600">
                              {EQUIPMENT_OPTIONS.find((option) => option.id === equipment)?.label ?? equipment}
                            </span>
                          ))}
                        </dd>
                      </div>
                    </dl>
                    <button type="button" onClick={() => goTo(2)} className="mt-3.5 text-xs font-bold text-sage-700 underline-offset-2 hover:underline">
                      Edit goals &amp; kitchen
                    </button>
                  </div>
                </div>

                <div className="mt-3.5 flex items-start gap-3 rounded-2xl border border-sage-200 bg-sage-50/70 p-4">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sage-700" aria-hidden="true" />
                  <p className="text-[13px] leading-relaxed text-sage-900/80">
                    <strong className="font-bold">You are previewing the {plan.name} tier.</strong> After setup, use the{' '}
                    <strong className="font-bold">Demo tier</strong> pill in the top bar to preview Free, Pro and Family
                    &amp; Ultra instantly. Your safety profile stays the same on every tier.
                  </p>
                </div>

                <MedicalDisclaimer className="mt-3.5" compact />

                <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <button type="button" onClick={() => goTo(2)} className="btn-ghost justify-center sm:justify-start">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back
                  </button>
                  <button type="button" onClick={finish} className="btn-primary px-5 py-3">
                    <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    Enter my kitchen
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
