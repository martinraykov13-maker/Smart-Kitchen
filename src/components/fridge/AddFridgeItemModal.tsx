import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Plus, Refrigerator, Search, X } from 'lucide-react';
import { INGREDIENTS, getIngredient } from '../../data/ingredients';
import { formatQuantity, getFreshness, normaliseText, trimNumber, unitsForIngredient } from '../../lib/format';
import { getIngredientSafety } from '../../lib/safety';
import { FREE_FRIDGE_LIMIT, upsellCopy } from '../../lib/tiers';
import { useAppStore } from '../../store/useAppStore';
import { useUiStore } from '../../store/useUiStore';
import type { FreshnessLevel, InputUnit, StorageZone } from '../../types';
import { Modal } from '../ui/Modal';

const ZONES: { id: StorageZone; label: string; emoji: string }[] = [
  { id: 'fridge', label: 'Fridge', emoji: '🧊' },
  { id: 'freezer', label: 'Freezer', emoji: '❄️' },
  { id: 'pantry', label: 'Pantry', emoji: '🫙' },
];

const FRESHNESS_TONE: Record<FreshnessLevel, string> = {
  fresh: 'bg-sage-50 text-sage-700 border-sage-200',
  soon: 'bg-amber-50 text-amber-800 border-amber-200',
  urgent: 'bg-coral-50 text-coral-700 border-coral-200',
  expired: 'bg-coral-50 text-coral-700 border-coral-200',
  none: 'bg-slate-50 text-slate-500 border-slate-200',
};

function defaultUnitAndQuantity(packageSize: number, unit: 'g' | 'ml' | 'pcs'): { unit: InputUnit; quantity: string } {
  if (unit === 'g' && packageSize >= 1000) return { unit: 'kg', quantity: trimNumber(packageSize / 1000) };
  if (unit === 'ml' && packageSize >= 1000) return { unit: 'L', quantity: trimNumber(packageSize / 1000) };
  return { unit, quantity: trimNumber(packageSize) };
}

/** Fast manual fridge input: autocomplete, quantity/unit, zone, expiry and one-tap staples. */
export function AddFridgeItemModal() {
  const open = useUiStore((state) => state.addItemOpen);
  const initialZone = useUiStore((state) => state.addItemZone);
  const closeAddItem = useUiStore((state) => state.closeAddItem);
  const openPricing = useUiStore((state) => state.openPricing);

  const tier = useAppStore((state) => state.tier);
  const fridge = useAppStore((state) => state.fridge);
  const safety = useAppStore((state) => state.profile.safety);
  const addFridgeItem = useAppStore((state) => state.addFridgeItem);
  const quickAddStaple = useAppStore((state) => state.quickAddStaple);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<InputUnit>('g');
  const [zone, setZone] = useState<StorageZone>('fridge');
  const [expiry, setExpiry] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectedId(null);
    setQuery('');
    setQuantity('');
    setUnit('g');
    setZone(initialZone);
    setExpiry('');
  }, [open, initialZone]);

  const selected = selectedId ? getIngredient(selectedId) : undefined;

  const results = useMemo(() => {
    const term = normaliseText(query);
    if (term.length === 0) return [];
    return INGREDIENTS.filter((ingredient) => {
      const haystack = [ingredient.name, ingredient.aisle, ...(ingredient.aliases ?? [])].map(normaliseText);
      return haystack.some((value) => value.includes(term));
    }).slice(0, 8);
  }, [query]);

  const staples = useMemo(
    () => INGREDIENTS.filter((ingredient) => ingredient.staple && getIngredientSafety(ingredient.id, safety).safe),
    [safety],
  );

  const limitReached = tier === 'free' && fridge.length >= FREE_FRIDGE_LIMIT;
  const selectedSafety = selected ? getIngredientSafety(selected.id, safety) : null;
  const freshness = expiry ? getFreshness(expiry) : null;

  function chooseIngredient(ingredientId: string) {
    const ingredient = getIngredient(ingredientId);
    if (!ingredient) return;
    const defaults = defaultUnitAndQuantity(ingredient.packageSize, ingredient.unit);
    setSelectedId(ingredient.id);
    setQuery('');
    setUnit(defaults.unit);
    setQuantity(defaults.quantity);
  }

  function handleUnitChange(nextUnit: InputUnit) {
    if (nextUnit === unit) return;
    const value = Number.parseFloat(quantity);
    let factor = 1;
    if (unit === 'g' && nextUnit === 'kg') factor = 1 / 1000;
    if (unit === 'kg' && nextUnit === 'g') factor = 1000;
    if (unit === 'ml' && nextUnit === 'L') factor = 1 / 1000;
    if (unit === 'L' && nextUnit === 'ml') factor = 1000;
    if (Number.isFinite(value)) setQuantity(trimNumber(value * factor, 3));
    setUnit(nextUnit);
  }

  function handleLimit() {
    closeAddItem();
    openPricing(
      `The Free plan includes up to ${FREE_FRIDGE_LIMIT} active fridge items. Pro removes the limit and unlocks expiration alerts.`,
    );
  }

  function handleQuickAdd(ingredientId: string) {
    const result = quickAddStaple(ingredientId, zone);
    if (!result.ok && result.reason === 'limit') handleLimit();
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    const value = Number.parseFloat(quantity);
    const result = addFridgeItem({
      ingredientId: selected.id,
      quantity: value,
      unit,
      zone,
      expiryDate: expiry || undefined,
    });
    if (result.ok) {
      closeAddItem();
    } else if (result.reason === 'limit') {
      handleLimit();
    }
  }

  return (
    <Modal
      open={open}
      onClose={closeAddItem}
      title="Add to your kitchen"
      description="Search the catalog or pick a staple. We keep the quantity, zone and freshness in one place."
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={closeAddItem} className="btn-secondary sm:w-auto">
            Cancel
          </button>
          <button type="submit" form="add-fridge-form" disabled={!selected} className="btn-primary sm:w-auto">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {selected ? `Add ${selected.name}` : 'Add item'}
          </button>
        </div>
      }
    >
      <form id="add-fridge-form" onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
        {tier === 'free' && (
          <div
            className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-xs leading-relaxed ${
              limitReached ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            <Refrigerator className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {limitReached ? (
                <>
                  <strong className="font-bold">Free limit reached: {fridge.length} active items.</strong> Your sample
                  kitchen starts above {FREE_FRIDGE_LIMIT}, so adding is paused on Free until you remove items or switch to
                  Pro.
                </>
              ) : (
                <>
                  <strong className="font-bold">{fridge.length} of {FREE_FRIDGE_LIMIT}</strong> Free active items used. Pro
                  makes your fridge unlimited.
                </>
              )}
            </span>
          </div>
        )}

        {/* Search and select */}
        <div>
          <label htmlFor="fridge-search" className="label">
            1 · Find an ingredient
          </label>
          {selected ? (
            <div className="flex items-center gap-3 rounded-2xl border border-sage-200 bg-sage-50/60 p-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-2xl shadow-sm" aria-hidden="true">
                {selected.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900">{selected.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selected.aisle} · sold as {formatQuantity(selected.packageSize, selected.unit)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="btn-secondary shrink-0 px-3 py-2 text-xs"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="fridge-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="input pl-10 pr-9"
                placeholder="Start typing: chickpeas, salmon, oat milk…"
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Clear ingredient search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              {query.trim().length > 0 && (
                <div className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lift">
                  {results.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs leading-relaxed text-slate-500">
                      No catalog match for “{query.trim()}”. Try a simpler name, like “milk” or “beans”.
                    </p>
                  ) : (
                    results.map((ingredient) => {
                      const ingredientSafety = getIngredientSafety(ingredient.id, safety);
                      return (
                        <button
                          key={ingredient.id}
                          type="button"
                          onClick={() => chooseIngredient(ingredient.id)}
                          className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-sage-50"
                        >
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 text-xl" aria-hidden="true">
                            {ingredient.emoji}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-800">{ingredient.name}</span>
                            <span className="block truncate text-[11px] text-slate-400">
                              {ingredient.aisle}
                              {!ingredientSafety.safe ? ` · conflicts with ${ingredientSafety.reasons[0]}` : ''}
                            </span>
                          </span>
                          <span className="shrink-0 text-[11px] font-bold text-sage-700">Select</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {selected && selectedSafety && !selectedSafety.safe && (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-xs leading-relaxed text-coral-800" role="alert">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-coral-600" aria-hidden="true" />
              <span>
                <strong className="font-bold">Safety check: conflicts with {selectedSafety.reasons.join(', ')}.</strong> You
                can still store it for someone else, but it will never be used in your recipes, plans or partner picks.
              </span>
            </div>
          )}
        </div>

        {/* Quantity, unit, zone, expiry */}
        {selected && (
          <div className="animate-fade-in space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_150px_1fr]">
              <div>
                <label htmlFor="fridge-quantity" className="label">
                  2 · Quantity
                </label>
                <input
                  id="fridge-quantity"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  className="input"
                  placeholder="0"
                  required
                />
              </div>
              <div>
                <label htmlFor="fridge-unit" className="label">
                  Unit
                </label>
                <select
                  id="fridge-unit"
                  value={unit}
                  onChange={(event) => handleUnitChange(event.target.value as InputUnit)}
                  className="input"
                >
                  {unitsForIngredient(selected.unit).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="fridge-expiry" className="label">
                  Expiration date <span className="font-normal normal-case tracking-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="fridge-expiry"
                  type="date"
                  value={expiry}
                  onChange={(event) => setExpiry(event.target.value)}
                  className="input"
                />
              </div>
            </div>

            <div>
              <p className="label">3 · Storage zone</p>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Storage zone">
                {ZONES.map((option) => {
                  const active = zone === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setZone(option.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                        active
                          ? 'border-sage-600 bg-sage-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span aria-hidden="true">{option.emoji}</span>
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {freshness && (
              <div className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${FRESHNESS_TONE[freshness.level]}`}>
                <span>
                  Freshness preview: <strong className="font-bold">{freshness.label}</strong>
                </span>
                <span className="font-normal opacity-80">{freshness.detail}</span>
              </div>
            )}
          </div>
        )}

        {/* One-tap staples */}
        <div>
          <div className="mb-2 flex items-end justify-between gap-2">
            <div>
              <p className="label mb-0">One-tap staples</p>
              <p className="mt-1 text-xs text-slate-500">
                Adds one typical pack to the <strong className="font-semibold text-slate-700">{zone === 'pantry' ? 'pantry' : zone}</strong>.
              </p>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">Safe for your profile</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {staples.map((ingredient) => (
              <button
                key={ingredient.id}
                type="button"
                onClick={() => handleQuickAdd(ingredient.id)}
                className="group flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-left transition hover:border-sage-300 hover:bg-sage-50/60 active:scale-[0.98]"
                aria-label={`Quick add ${ingredient.name}`}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-50 text-lg" aria-hidden="true">
                  {ingredient.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-bold leading-tight text-slate-700">{ingredient.name}</span>
                  <span className="block text-[10px] text-slate-400">{formatQuantity(ingredient.packageSize, ingredient.unit)}</span>
                </span>
                <Plus className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:text-sage-600" aria-hidden="true" />
              </button>
            ))}
          </div>
          {staples.length === 0 && (
            <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs text-slate-500">
              Every one-tap staple conflicts with your safety profile, so none are shown here. Search above to add food for
              other household members.
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
