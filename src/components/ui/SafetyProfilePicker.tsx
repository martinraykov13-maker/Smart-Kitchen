import { useMemo, useState, type FormEvent } from 'react';
import { Check, ChevronDown, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { ALLERGY_BY_ID, ALLERGY_CONDITIONS, ALLERGY_GROUPS } from '../../data/allergies';
import { addCustomExclusion, searchConditions, toggleCondition } from '../../lib/safety';
import type { AllergyGroup, AllergySafetyConfig } from '../../types';

interface SafetyProfilePickerProps {
  safety: AllergySafetyConfig;
  onToggle: (conditionId: string) => void;
  onAddCustom: (raw: string) => boolean;
  onRemoveCustom: (raw: string) => void;
  maxListHeightClass?: string;
}

type OpenGroups = Record<AllergyGroup, boolean>;

const INITIAL_OPEN: OpenGroups = {
  major: true,
  intolerance: true,
  medical: true,
  ethical: true,
  other: true,
};

/**
 * Searchable universal allergy, intolerance and medical diet database.
 * There is intentionally no tier check anywhere in this component.
 */
export function SafetyProfilePicker({
  safety,
  onToggle,
  onAddCustom,
  onRemoveCustom,
  maxListHeightClass = 'max-h-[440px]',
}: SafetyProfilePickerProps) {
  const [query, setQuery] = useState('');
  const [customText, setCustomText] = useState('');
  const [openGroups, setOpenGroups] = useState<OpenGroups>(INITIAL_OPEN);

  const selectedSet = useMemo(() => new Set(safety.conditionIds), [safety.conditionIds]);
  const selectedConditions = useMemo(
    () =>
      safety.conditionIds
        .map((id) => ALLERGY_BY_ID[id])
        .filter((condition): condition is NonNullable<typeof condition> => Boolean(condition)),
    [safety.conditionIds],
  );

  const resultsByGroup = useMemo(() => {
    const map = new Map<AllergyGroup, ReturnType<typeof searchConditions>>();
    for (const group of ALLERGY_GROUPS) {
      map.set(group.id, searchConditions(query, group.id));
    }
    return map;
  }, [query]);

  const isSearching = query.trim().length > 0;

  function handleAddCustom(event: FormEvent) {
    event.preventDefault();
    if (onAddCustom(customText)) setCustomText('');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {safety.conditionIds.length} condition{safety.conditionIds.length === 1 ? '' : 's'} selected
            {safety.customExclusions.length > 0 && (
              <span className="font-normal text-slate-500">
                {' '}
                · {safety.customExclusions.length} custom
              </span>
            )}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Changes apply immediately to recipes, plans and partner picks.</p>
        </div>
        <span className="chip border border-sage-200 bg-sage-50 font-semibold text-sage-700">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Always free · every plan
        </span>
      </div>

      {selectedConditions.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Selected conditions">
          {selectedConditions.map((condition) => (
            <button
              key={condition.id}
              type="button"
              onClick={() => onToggle(condition.id)}
              className="group inline-flex items-center gap-1.5 rounded-full border border-sage-200 bg-sage-50 py-1 pl-2.5 pr-2 text-xs font-semibold text-sage-800 transition hover:border-sage-300 hover:bg-sage-100"
              aria-label={`Remove ${condition.name}`}
            >
              {condition.name}
              <X className="h-3.5 w-3.5 text-sage-500 transition group-hover:text-sage-800" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="input pl-10"
          placeholder="Search 44 allergies, intolerances and medical diets…"
          aria-label="Search allergies and medical conditions"
        />
      </div>

      <div className={`thin-scrollbar space-y-2.5 overflow-y-auto pr-1 ${maxListHeightClass}`}>
        {ALLERGY_GROUPS.map((group) => {
          const conditions = resultsByGroup.get(group.id) ?? [];
          if (conditions.length === 0) return null;
          const isOpen = isSearching || openGroups[group.id];
          const selectedInGroup = conditions.filter((condition) => selectedSet.has(condition.id)).length;
          const sorted = [...conditions].sort((a, b) => {
            const aSelected = selectedSet.has(a.id) ? 0 : 1;
            const bSelected = selectedSet.has(b.id) ? 0 : 1;
            return aSelected - bSelected;
          });

          return (
            <section key={group.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <button
                type="button"
                onClick={() => setOpenGroups((previous) => ({ ...previous, [group.id]: !previous[group.id] }))}
                className="flex w-full items-center gap-3 bg-slate-50/70 px-3.5 py-3 text-left transition hover:bg-slate-50"
                aria-expanded={isOpen}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-lg shadow-sm" aria-hidden="true">
                  {group.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-sm font-bold text-slate-900">{group.label}</span>
                    <span className="text-[11px] font-medium text-slate-400">
                      {selectedInGroup > 0 ? `${selectedInGroup} selected · ` : ''}
                      {conditions.length}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-xs leading-snug text-slate-500">{group.description}</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {isOpen && (
                <ul className="divide-y divide-slate-100 border-t border-slate-100">
                  {sorted.map((condition) => {
                    const selected = selectedSet.has(condition.id);
                    return (
                      <li key={condition.id}>
                        <button
                          type="button"
                          onClick={() => onToggle(condition.id)}
                          aria-pressed={selected}
                          className={`flex w-full items-start gap-3 px-3.5 py-3 text-left transition ${
                            selected ? 'bg-sage-50/70 hover:bg-sage-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${
                              selected
                                ? 'border-sage-600 bg-sage-600 text-white'
                                : 'border-slate-300 bg-white text-transparent'
                            }`}
                            aria-hidden="true"
                          >
                            <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`block text-sm font-semibold leading-snug ${selected ? 'text-sage-900' : 'text-slate-800'}`}>
                              {condition.name}
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{condition.description}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}

        {ALLERGY_CONDITIONS.length > 0 &&
          ALLERGY_GROUPS.every((group) => (resultsByGroup.get(group.id) ?? []).length === 0) && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
              <p className="text-sm font-semibold text-slate-700">No match in the standard database.</p>
              <p className="mt-1 text-xs text-slate-500">
                Add it below as a custom exclusion. It will be blocked from every recipe, plan and partner pick, for free.
              </p>
            </div>
          )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 sm:p-4">
        <label htmlFor="custom-exclusion-input" className="label mb-2">
          Custom exclusion · rare allergy, ingredient, spice or additive
        </label>
        <form onSubmit={handleAddCustom} className="flex flex-col gap-2 sm:flex-row">
          <input
            id="custom-exclusion-input"
            type="text"
            value={customText}
            onChange={(event) => setCustomText(event.target.value)}
            className="input flex-1"
            placeholder="e.g. coriander, saffron, E621, lupin flour…"
            maxLength={40}
            autoComplete="off"
          />
          <button type="submit" className="btn-secondary shrink-0" disabled={customText.trim().length < 2}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add exclusion
          </button>
        </form>
        {safety.customExclusions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {safety.customExclusions.map((exclusion) => (
              <button
                key={exclusion}
                type="button"
                onClick={() => onRemoveCustom(exclusion)}
                className="group inline-flex items-center gap-1.5 rounded-full border border-coral-200 bg-white py-1 pl-2.5 pr-2 text-xs font-semibold text-coral-700 transition hover:bg-coral-50"
                aria-label={`Remove custom exclusion ${exclusion}`}
              >
                {exclusion}
                <X className="h-3.5 w-3.5 text-coral-400 transition group-hover:text-coral-700" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
          Custom exclusions are matched against ingredient names, aliases and additive codes (E numbers) in the catalog.
        </p>
      </div>
    </div>
  );
}

/** Pure helper so onboarding can reuse the same update logic without the store. */
export function applyConditionToggle(safety: AllergySafetyConfig, conditionId: string): AllergySafetyConfig {
  return toggleCondition(safety, conditionId);
}

/** Pure helper for custom exclusions in onboarding. */
export function applyCustomExclusion(safety: AllergySafetyConfig, raw: string): AllergySafetyConfig | null {
  return addCustomExclusion(safety, raw);
}
