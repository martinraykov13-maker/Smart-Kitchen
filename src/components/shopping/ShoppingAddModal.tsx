import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { INGREDIENTS, getIngredient } from '../../data/ingredients';
import { formatQuantity, normaliseText, trimNumber, unitsForIngredient } from '../../lib/format';
import { useAppStore } from '../../store/useAppStore';
import { useUiStore } from '../../store/useUiStore';
import type { InputUnit } from '../../types';
import { Modal } from '../ui/Modal';

/** Manual shopping-list input using the same normalized catalog as the fridge. */
export function ShoppingAddModal() {
  const open = useUiStore((state) => state.shoppingAddOpen);
  const close = useUiStore((state) => state.closeShoppingAdd);
  const addManualShoppingItem = useAppStore((state) => state.addManualShoppingItem);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState<InputUnit>('pcs');

  useEffect(() => {
    if (!open) return;
    setSelectedId(null);
    setQuery('');
    setQuantity('1');
    setUnit('pcs');
  }, [open]);

  const selected = selectedId ? getIngredient(selectedId) : undefined;

  const results = useMemo(() => {
    const term = normaliseText(query);
    if (!term) return [];
    return INGREDIENTS.filter((ingredient) =>
      [ingredient.name, ingredient.aisle, ...(ingredient.aliases ?? [])].map(normaliseText).some((value) => value.includes(term)),
    ).slice(0, 8);
  }, [query]);

  function choose(ingredientId: string) {
    const ingredient = getIngredient(ingredientId);
    if (!ingredient) return;
    const defaultUnit: InputUnit =
      ingredient.unit === 'g' && ingredient.packageSize >= 1000
        ? 'kg'
        : ingredient.unit === 'ml' && ingredient.packageSize >= 1000
          ? 'L'
          : ingredient.unit;
    const value = defaultUnit === 'kg' || defaultUnit === 'L' ? ingredient.packageSize / 1000 : ingredient.packageSize;
    setSelectedId(ingredient.id);
    setQuery('');
    setUnit(defaultUnit);
    setQuantity(trimNumber(value));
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

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    const ok = addManualShoppingItem({ ingredientId: selected.id, quantity: Number.parseFloat(quantity), unit });
    if (ok) close();
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Add to shopping list"
      description="Pick anything from the catalog. It will slot into the right supermarket aisle automatically."
      size="md"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={close} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" form="add-shopping-form" disabled={!selected} className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {selected ? 'Add to list' : 'Add item'}
          </button>
        </div>
      }
    >
      <form id="add-shopping-form" onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
        <div>
          <label htmlFor="shopping-search" className="label">
            Ingredient
          </label>
          {selected ? (
            <div className="flex items-center gap-3 rounded-2xl border border-sage-200 bg-sage-50/60 p-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-2xl shadow-sm" aria-hidden="true">
                {selected.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900">{selected.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">{selected.aisle}</p>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} className="btn-secondary shrink-0 px-3 py-2 text-xs">
                Change
              </button>
            </div>
          ) : (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="shopping-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="input pl-10 pr-9"
                placeholder="Search the catalog…"
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              {query.trim().length > 0 && (
                <div className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lift">
                  {results.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-slate-500">No catalog match. Try a simpler name.</p>
                  ) : (
                    results.map((ingredient) => (
                      <button
                        key={ingredient.id}
                        type="button"
                        onClick={() => choose(ingredient.id)}
                        className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-sage-50"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 text-xl" aria-hidden="true">
                          {ingredient.emoji}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-slate-800">{ingredient.name}</span>
                          <span className="block truncate text-[11px] text-slate-400">
                            {ingredient.aisle} · pack {formatQuantity(ingredient.packageSize, ingredient.unit)}
                          </span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
          <div>
            <label htmlFor="shopping-quantity" className="label">
              Quantity
            </label>
            <input
              id="shopping-quantity"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="input"
              required
            />
          </div>
          <div>
            <label htmlFor="shopping-unit" className="label">
              Unit
            </label>
            <select
              id="shopping-unit"
              value={unit}
              disabled={!selected}
              onChange={(event) => handleUnitChange(event.target.value as InputUnit)}
              className="input disabled:bg-slate-50 disabled:text-slate-400"
            >
              {(selected ? unitsForIngredient(selected.unit) : (['pcs'] as InputUnit[])).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selected && (
          <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-500">
            Store prices use whole retail packs ({formatQuantity(selected.packageSize, selected.unit)} per pack), so a
            small need still estimates the price of one pack.
          </p>
        )}
      </form>
    </Modal>
  );
}
