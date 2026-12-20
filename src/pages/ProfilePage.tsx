import { useState } from 'react';
import {
  Check,
  ChefHat,
  Clock,
  Crown,
  Leaf,
  Lock,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { ALLERGY_BY_ID } from '../data/allergies';
import { EQUIPMENT_OPTIONS, GOAL_CALORIE_TARGETS, GOAL_LABELS, GOAL_OPTIONS } from '../data/recipes';
import { formatEuro, initials } from '../lib/format';
import { getConditionNames } from '../lib/safety';
import { FREE_FRIDGE_LIMIT, TIER_PLANS, featureAvailable, upsellCopy } from '../lib/tiers';
import { useAppStore } from '../store/useAppStore';
import { useUiStore } from '../store/useUiStore';
import type { CookingSkill, Equipment, FitnessGoal } from '../types';
import { tierBadgeClass } from '../components/layout/TierSwitcher';
import { MedicalDisclaimer } from '../components/ui/MedicalDisclaimer';
import { SafetyProfilePicker } from '../components/ui/SafetyProfilePicker';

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

/** Profile & Plan: free safety editor, goals, kitchen prefs, household and subscription. */
export function ProfilePage() {
  const tier = useAppStore((state) => state.tier);
  const profile = useAppStore((state) => state.profile);
  const updateName = useAppStore((state) => state.updateName);
  const setGoal = useAppStore((state) => state.setGoal);
  const setDailyCalorieTarget = useAppStore((state) => state.setDailyCalorieTarget);
  const updatePreferences = useAppStore((state) => state.updatePreferences);
  const toggleSafetyCondition = useAppStore((state) => state.toggleSafetyCondition);
  const addCustomExclusion = useAppStore((state) => state.addCustomExclusion);
  const removeCustomExclusion = useAppStore((state) => state.removeCustomExclusion);
  const updateHouseholdMember = useAppStore((state) => state.updateHouseholdMember);
  const removeHouseholdMember = useAppStore((state) => state.removeHouseholdMember);
  const setHouseholdSharing = useAppStore((state) => state.setHouseholdSharing);
  const resetDemo = useAppStore((state) => state.resetDemo);
  const addToast = useAppStore((state) => state.addToast);

  const openPricing = useUiStore((state) => state.openPricing);
  const openMemberEditor = useUiStore((state) => state.openMemberEditor);
  const openScanner = useUiStore((state) => state.openScanner);
  const openAddItem = useUiStore((state) => state.openAddItem);
  const resetUi = useUiStore((state) => state.resetUi);

  const [confirmReset, setConfirmReset] = useState(false);

  const plan = TIER_PLANS[tier];
  const macrosUnlocked = featureAvailable(tier, 'macros');
  const householdUnlocked = featureAvailable(tier, 'household');
  const adFree = featureAvailable(tier, 'ad_free');
  const goalOption = GOAL_OPTIONS.find((option) => option.id === profile.goal) ?? GOAL_OPTIONS[0];
  const selectedConditions = profile.safety.conditionIds
    .map((id) => ALLERGY_BY_ID[id])
    .filter((condition): condition is NonNullable<typeof condition> => Boolean(condition));

  function toggleEquipment(equipment: Equipment) {
    const exists = profile.preferences.equipment.includes(equipment);
    if (exists && profile.preferences.equipment.length === 1) {
      addToast('Keep at least one kitchen tool available so recipes can be cooked.', 'info');
      return;
    }
    updatePreferences({
      equipment: exists
        ? profile.preferences.equipment.filter((item) => item !== equipment)
        : [...profile.preferences.equipment, equipment],
    });
  }

  function handleSelectGoal(goal: FitnessGoal) {
    if (!macrosUnlocked) {
      openPricing(upsellCopy('macros'));
      return;
    }
    setGoal(goal);
  }

  function handleRemoveMember(memberId: string, name: string) {
    removeHouseholdMember(memberId);
    addToast(`${name} was removed from your household.`, 'info');
  }

  function handleReset() {
    resetUi();
    resetDemo();
  }

  return (
    <div className="space-y-5">
      {/* Mobile heading */}
      <div className="lg:hidden">
        <p className="eyebrow">Your account</p>
        <h1 className="mt-1 font-display text-[26px] font-extrabold leading-tight tracking-tight text-slate-900">Profile &amp; Plan</h1>
        <p className="mt-1 text-sm text-slate-500">Safety, goals, kitchen preferences and subscription.</p>
      </div>

      {/* Name strip */}
      <section className="surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-sage-100 font-display text-sm font-extrabold text-sage-800">
            {initials(profile.name || 'Guest')}
          </span>
          <div className="min-w-0 flex-1">
            <label htmlFor="profile-name" className="label">
              Your name
            </label>
            <input
              id="profile-name"
              type="text"
              value={profile.name}
              onChange={(event) => updateName(event.target.value)}
              className="input max-w-sm"
              placeholder="Add your name"
              maxLength={40}
              autoComplete="given-name"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 sm:max-w-[45%] sm:justify-end">
          <span className="chip border border-sage-200 bg-sage-50 font-semibold text-sage-800">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {selectedConditions.length} condition{selectedConditions.length === 1 ? '' : 's'}
            {profile.safety.customExclusions.length > 0 ? ` + ${profile.safety.customExclusions.length} custom` : ''} · free
          </span>
          <span className="chip border border-slate-200 bg-white font-semibold text-slate-500">Goal: {GOAL_LABELS[profile.goal]}</span>
          <span className="chip border border-slate-200 bg-white font-semibold text-slate-500">
            {profile.preferences.servings} serving{profile.preferences.servings === 1 ? '' : 's'}
          </span>
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
        {/* LEFT COLUMN */}
        <div className="min-w-0 space-y-5">
          {/* Safety */}
          <section className="surface p-4 sm:p-5" aria-labelledby="safety-profile-heading">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sage-50 text-sage-700">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="safety-profile-heading" className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                    Health &amp; safety profile
                  </h2>
                  <span className="chip border border-sage-200 bg-sage-50 text-[10px] font-bold uppercase tracking-wide text-sage-800">
                    Always free
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
                  Every allergy, intolerance, medical diet and custom exclusion is included on every plan. There are no
                  limits here and no upsells.
                </p>
              </div>
            </div>

            <div className="mt-5">
              <SafetyProfilePicker
                safety={profile.safety}
                onToggle={toggleSafetyCondition}
                onAddCustom={addCustomExclusion}
                onRemoveCustom={removeCustomExclusion}
                maxListHeightClass="max-h-[440px]"
              />
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-3 text-[11px] leading-relaxed text-slate-500">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage-600" aria-hidden="true" />
              <span>
                Recipes, plans and sponsored picks update immediately when you change this profile. If a saved meal plan now
                conflicts, it is hidden until you regenerate it. Safety is never relaxed for an upgrade.
              </span>
            </div>
          </section>

          {/* Household */}
          <section className="surface p-4 sm:p-5" aria-labelledby="household-heading">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-50 text-amber-600">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="household-heading" className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                    Household &amp; sharing
                  </h2>
                  <span className={`chip text-[10px] font-bold uppercase tracking-wide ${householdUnlocked ? 'bg-sage-100 text-sage-800' : 'bg-amber-100 text-amber-800'}`}>
                    Family &amp; Ultra
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
                  Share one fridge and one live shopping list, and plan meals that are safe for everyone at the table.
                </p>
              </div>
            </div>

            {!householdUnlocked ? (
              <div className="mt-4 rounded-2xl border border-dashed border-amber-200 bg-gradient-to-br from-amber-50/70 via-white to-sage-50/50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">Example family</span>
                  {[
                    ['You', 'High-protein'],
                    ['Partner', 'Gluten-free'],
                    ['Child', 'Peanut allergy'],
                  ].map(([name, need]) => (
                    <span key={name} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-sage-50 text-[9px] font-extrabold text-sage-700">{initials(name)}</span>
                      {name} · {need}
                    </span>
                  ))}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
                  One dinner, every need respected. The planner combines each member&apos;s allergies, medical diets and
                  goals, then chooses recipes that pass all of them.
                </p>
                <ul className="mt-3 space-y-2">
                  {[
                    'Shared Virtual Fridge for up to 5 members',
                    'Collaborative shopping list with live check-offs',
                    'Multi-profile family meal planning',
                    'AI fridge & receipt scanner',
                  ].map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-xs leading-snug text-slate-600">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => openPricing(upsellCopy('household'))}
                  className="btn-amber mt-4 w-full py-3 sm:w-auto sm:px-5"
                >
                  <Crown className="h-4 w-4" aria-hidden="true" />
                  Unlock Family &amp; Ultra
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 px-3.5 py-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">Shared household sync</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                      Simulated on this device in the demo. This switch controls the shared fridge and list state.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={profile.householdSharing}
                    aria-label="Shared household sync"
                    onClick={() => setHouseholdSharing(!profile.householdSharing)}
                    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                      profile.householdSharing ? 'bg-sage-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                        profile.householdSharing ? 'translate-x-6' : 'translate-x-1'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <ul className="space-y-2">
                  {/* Primary profile */}
                  <li className="flex items-start gap-3 rounded-2xl border border-sage-200 bg-sage-50/50 p-3.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-xs font-extrabold text-sage-800 shadow-sm">
                      {initials(profile.name || 'You')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900">
                        {profile.name.trim() || 'You'}
                        <span className="chip bg-sage-100 px-1.5 py-0 text-[9px] font-bold uppercase tracking-wide text-sage-700">You · primary</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{GOAL_LABELS[profile.goal]} goal</p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {profile.safety.conditionIds.length === 0 && profile.safety.customExclusions.length === 0 ? (
                          <span className="text-[11px] text-slate-400">No restrictions</span>
                        ) : (
                          <>
                            {getConditionNames(profile.safety.conditionIds).slice(0, 4).map((name) => (
                              <span key={name} className="chip bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                                {name}
                              </span>
                            ))}
                            {profile.safety.conditionIds.length > 4 && (
                              <span className="chip bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
                                +{profile.safety.conditionIds.length - 4}
                              </span>
                            )}
                            {profile.safety.customExclusions.map((exclusion) => (
                              <span key={exclusion} className="chip bg-coral-50 px-2 py-0.5 text-[10px] font-semibold text-coral-700 ring-1 ring-coral-100">
                                No {exclusion}
                              </span>
                            ))}
                          </>
                        )}
                      </div>
                    </div>
                  </li>

                  {profile.household.map((member) => {
                    const needs = getConditionNames(member.conditionIds);
                    return (
                      <li key={member.id} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-extrabold text-slate-700">
                          {initials(member.name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-900">{member.name}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{GOAL_LABELS[member.goal]} goal</p>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {needs.length === 0 && member.customExclusions.length === 0 ? (
                              <span className="text-[11px] text-slate-400">No restrictions</span>
                            ) : (
                              <>
                                {needs.slice(0, 4).map((name) => (
                                  <span key={name} className="chip bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                                    {name}
                                  </span>
                                ))}
                                {needs.length > 4 && (
                                  <span className="chip bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
                                    +{needs.length - 4}
                                  </span>
                                )}
                                {member.customExclusions.map((exclusion) => (
                                  <span key={exclusion} className="chip bg-coral-50 px-2 py-0.5 text-[10px] font-semibold text-coral-700 ring-1 ring-coral-100">
                                    No {exclusion}
                                  </span>
                                ))}
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => openMemberEditor(member.id)}
                            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-sage-50 hover:text-sage-700"
                            aria-label={`Edit ${member.name}`}
                            title="Edit member"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(member.id, member.name)}
                            className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 transition hover:bg-coral-50 hover:text-coral-600"
                            aria-label={`Remove ${member.name}`}
                            title="Remove member"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => openMemberEditor()}
                    disabled={profile.household.length >= 4}
                    className="btn-secondary justify-center py-2.5 text-xs"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    {profile.household.length >= 4 ? 'Household full (5 of 5)' : 'Add household member'}
                  </button>
                  <p className="text-[11px] leading-relaxed text-slate-400 sm:max-w-[55%] sm:text-right">
                    {1 + profile.household.length} of 5 slots used, including you. Their needs are combined with yours when
                    you generate a family meal plan.
                  </p>
                </div>

                <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white text-amber-600 shadow-sm">
                      <ScanLine className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-800">AI Fridge &amp; Receipt Scanner</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">Available on Family &amp; Ultra. Try the simulated scan flow.</p>
                    </div>
                  </div>
                  <button type="button" onClick={openScanner} className="btn-secondary shrink-0 justify-center py-2 text-xs">
                    Open scanner
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="min-w-0 space-y-5">
          {/* Current plan */}
          <section className="surface relative overflow-hidden p-4 sm:p-5" aria-labelledby="current-plan-heading">
            <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-sage-100/60 blur-2xl" aria-hidden="true" />
            <div className="relative">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sage-600 text-white shadow-glow">
                    <Crown className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="eyebrow">Your plan</p>
                    <h2 id="current-plan-heading" className="mt-0.5 flex flex-wrap items-center gap-2 font-display text-xl font-extrabold tracking-tight text-slate-900">
                      {plan.name}
                      <span className={`chip text-[10px] font-bold uppercase tracking-wide ${tierBadgeClass(tier)}`}>Current</span>
                    </h2>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl font-extrabold leading-none tracking-tight text-slate-900">
                    {plan.priceMonthly === 0 ? '€0' : `€${plan.priceMonthly.toFixed(2)}`}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-slate-400">
                    {plan.priceMonthly === 0 ? 'free forever' : 'per month'}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">{plan.tagline}</p>
              {plan.priceMonthly > 0 && (
                <p className="mt-1 text-xs text-slate-400">
                  Or {formatEuro(plan.priceYearly)} per year (€{plan.monthlyEquivalentYearly.toFixed(2)}/mo equivalent).
                </p>
              )}

              <div className="mt-4 space-y-2 rounded-2xl border border-slate-200 bg-white/80 p-3.5">
                {[
                  ['Allergy & medical safety', 'All conditions + unlimited custom exclusions', ShieldCheck],
                  ['Ads', adFree ? '100% ad-free' : 'Native sponsored cards only, never pop-ups', adFree ? Leaf : Sparkles],
                  [
                    'AI generations',
                    tier === 'free' ? 'Up to 3 per week' : 'Unlimited recipes and 7-day plans',
                    Sparkles,
                  ],
                  ['Virtual Fridge', tier === 'free' ? `Up to ${FREE_FRIDGE_LIMIT} active items` : 'Unlimited items + expiry alerts', Leaf],
                ].map(([label, value, Icon]) => {
                  const IconComponent = Icon as typeof ShieldCheck;
                  return (
                    <div key={label as string} className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sage-50 text-sage-700">
                        <IconComponent className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
                        <span className="text-xs font-semibold text-slate-700">{label as string}</span>
                        <span className="text-[11px] text-slate-500">{value as string}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => openPricing()}
                className={`mt-4 w-full py-3 ${tier === 'free' ? 'btn-primary' : tier === 'pro' ? 'btn-amber' : 'btn-secondary'}`}
              >
                {tier === 'free' ? (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    See plans &amp; upgrade
                  </>
                ) : tier === 'pro' ? (
                  <>
                    <Crown className="h-4 w-4" aria-hidden="true" />
                    Explore Family &amp; Ultra
                  </>
                ) : (
                  <>
                    <Crown className="h-4 w-4" aria-hidden="true" />
                    Compare all plans
                  </>
                )}
              </button>
              <p className="mt-2 text-center text-[10px] leading-relaxed text-slate-400">
                Demo preview only · no payment or subscription is created. Your safety profile never changes with your plan.
              </p>
            </div>
          </section>

          {/* Goals & nutrition */}
          <section className="surface p-4 sm:p-5" aria-labelledby="goals-heading">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sage-50 text-sage-700">
                  <Target className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="goals-heading" className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                    Fitness goal &amp; daily target
                  </h2>
                  <p className="mt-0.5 text-[13px] text-slate-500">Drives recipe ranking, macros and meal plans.</p>
                </div>
              </div>
              <span className={`chip shrink-0 text-[10px] font-bold uppercase tracking-wide ${macrosUnlocked ? 'bg-sage-100 text-sage-800' : 'bg-amber-100 text-amber-800'}`}>
                {macrosUnlocked ? 'Unlocked' : 'Pro'}
              </span>
            </div>

            {!macrosUnlocked ? (
              <div className="mt-4">
                <div className="grid gap-2 sm:grid-cols-3" aria-hidden="true">
                  {GOAL_OPTIONS.slice(1, 4).map((option) => (
                    <div key={option.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-center opacity-70">
                      <span className="text-xl">{option.emoji}</span>
                      <p className="mt-1 text-xs font-bold text-slate-600">{option.label}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">{option.kcal} kcal</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
                  <span className="mx-auto grid h-9 w-9 place-items-center rounded-xl bg-white text-sage-700 shadow-sm">
                    <Lock className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <p className="mt-2 text-sm font-bold text-slate-900">Personal nutrition is part of Pro</p>
                  <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                    Choose from 9 goals, set a daily calorie target and see calories, protein, carbs, fats, fibre, sugar and
                    sodium on every recipe.
                  </p>
                  <button
                    type="button"
                    onClick={() => openPricing(upsellCopy('macros'))}
                    className="btn-primary mt-3 px-4 py-2.5 text-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Unlock with Pro
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Fitness goal">
                  {GOAL_OPTIONS.map((option) => {
                    const selected = profile.goal === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => handleSelectGoal(option.id)}
                        className={`relative rounded-2xl border p-3 text-left transition ${
                          selected
                            ? 'border-sage-500 bg-sage-50/80 ring-2 ring-sage-500/10'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-lg" aria-hidden="true">
                            {option.emoji}
                          </span>
                          <span className={`min-w-0 flex-1 truncate text-xs font-bold ${selected ? 'text-sage-900' : 'text-slate-800'}`}>
                            {option.label}
                          </span>
                          {selected && (
                            <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-sage-600 text-white">
                              <Check className="h-2.5 w-2.5" strokeWidth={3.5} aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          {option.kcal} kcal · {option.macroHint}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <label htmlFor="calorie-target" className="label mb-0">
                        Daily calorie target
                      </label>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                        {goalOption.label} · suggested {GOAL_CALORIE_TARGETS[profile.goal]} kcal
                      </p>
                    </div>
                    <span className="font-display text-2xl font-extrabold leading-none tracking-tight text-sage-700">
                      {profile.dailyCalorieTarget.toLocaleString('en-GB')}
                      <span className="ml-1 text-[11px] font-bold text-slate-400">kcal</span>
                    </span>
                  </div>
                  <input
                    id="calorie-target"
                    type="range"
                    min={1200}
                    max={4000}
                    step={50}
                    value={profile.dailyCalorieTarget}
                    onChange={(event) => setDailyCalorieTarget(Number(event.target.value))}
                    className="mt-3 w-full accent-sage-600"
                  />
                  <div className="mt-1 flex justify-between text-[10px] font-medium text-slate-400">
                    <span>1,200</span>
                    <span>4,000</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                    An estimate for planning only, not medical or dietetic advice. Adjust with your clinician if needed.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Kitchen preferences */}
          <section className="surface p-4 sm:p-5" aria-labelledby="kitchen-prefs-heading">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sage-50 text-sage-700">
                <ChefHat className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="kitchen-prefs-heading" className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                  Kitchen &amp; budget preferences
                </h2>
                <p className="mt-0.5 text-[13px] text-slate-500">Recipes outside these limits are not suggested. Safety is never limited here.</p>
              </div>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <div className="mb-2 flex items-end justify-between gap-3">
                  <label htmlFor="profile-budget" className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <Wallet className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    Weekly grocery budget
                  </label>
                  <span className="font-display text-xl font-extrabold text-sage-700">{formatEuro(profile.preferences.weeklyBudget)}</span>
                </div>
                <input
                  id="profile-budget"
                  type="range"
                  min={25}
                  max={200}
                  step={5}
                  value={profile.preferences.weeklyBudget}
                  onChange={(event) => updatePreferences({ weeklyBudget: Number(event.target.value) })}
                  className="w-full accent-sage-600"
                />
                <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                  <span>€25</span>
                  <span>€200</span>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    Max cooking time per meal
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {TIME_OPTIONS.map((option) => {
                      const selected = profile.preferences.maxCookTime === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => updatePreferences({ maxCookTime: option.value })}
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
                      const selected = profile.preferences.skill === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => updatePreferences({ skill: option.id })}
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
                    const selected = profile.preferences.equipment.includes(option.id);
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
                    <p className="text-[11px] text-slate-500">Used for recipes, plans and grocery quantities.</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => updatePreferences({ servings: profile.preferences.servings - 1 })}
                    disabled={profile.preferences.servings <= 1}
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 disabled:opacity-30"
                    aria-label="Decrease servings"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-extrabold text-slate-900" aria-live="polite">
                    {profile.preferences.servings}
                  </span>
                  <button
                    type="button"
                    onClick={() => updatePreferences({ servings: profile.preferences.servings + 1 })}
                    disabled={profile.preferences.servings >= 8}
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 disabled:opacity-30"
                    aria-label="Increase servings"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Legal & data */}
          <section className="surface p-4 sm:p-5" aria-labelledby="legal-heading">
            <h2 id="legal-heading" className="font-display text-lg font-extrabold tracking-tight text-slate-900">
              Legal &amp; demo data
            </h2>
            <MedicalDisclaimer className="mt-3" compact />
            <div className="mt-3.5 flex flex-col gap-2 rounded-2xl bg-slate-50 px-3.5 py-3 text-[11px] leading-relaxed text-slate-500">
              <p>
                <strong className="font-semibold text-slate-700">Where your data lives:</strong> this preview stores your
                profile, fridge, list and plan locally in this browser. Nothing is sent to a server.
              </p>
              <p>
                <strong className="font-semibold text-slate-700">Simulated services:</strong> AI generation, the scanner,
                household sync and plan switching run locally for demonstration. They are structured to connect to an LLM
                API, Supabase and Stripe/RevenueCat.
              </p>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="btn-secondary mt-3.5 w-full py-2.5 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset demo data
              </button>
            ) : (
              <div className="mt-3.5 rounded-2xl border border-coral-200 bg-coral-50 p-3.5">
                <p className="text-xs font-bold text-coral-800">Reset everything?</p>
                <p className="mt-1 text-[11px] leading-relaxed text-coral-700">
                  This removes your profile edits, fridge changes, shopping items and saved plan on this device. The
                  onboarding flow will open again with the initial sample kitchen.
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <button type="button" onClick={handleReset} className="btn-secondary justify-center border-coral-200 py-2.5 text-xs text-coral-700 hover:bg-white">
                    Yes, reset everything
                  </button>
                  <button type="button" onClick={() => setConfirmReset(false)} className="btn-ghost justify-center py-2.5 text-xs">
                    Cancel
                  </button>
                </div>
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[10px] font-medium text-slate-400">
              <span>Preview build 1.0.0 · PWA + Capacitor ready</span>
              <button type="button" onClick={() => openAddItem('fridge')} className="font-bold text-sage-700 underline-offset-2 hover:underline">
                Quick add to fridge
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
