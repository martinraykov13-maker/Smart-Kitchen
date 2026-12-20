import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Crown,
  Minus,
  Package,
  Plus,
  Refrigerator,
  Search,
  ShieldCheck,
  Snowflake,
  Trash2,
  X,
} from 'lucide-react';
import { getIngredient } from '../data/ingredients';
import { formatQuantity, getFreshness, normaliseText, roundQuantity } from '../lib/format';
import { freshnessRank, getZoneCounts, sortFridgeByUrgency } from '../lib/fridge';
import { getIngredientSafety } from '../lib/safety';
import { FREE_FRIDGE_LIMIT, upsellCopy } from '../lib/tiers';
import { useAppStore } from '../store/useAppStore';
import { useUiStore } from '../store/useUiStore';
import type { FreshnessLevel, FridgeItem, StorageZone } from '../types';

const ZONE_META: Record<StorageZone, { label: string; shortLabel: string; emoji: string; description: string; Icon: typeof Refrigerator }> = {
  fridge: {
    label: 'Fridge',
    shortLabel: 'Fridge',
    emoji: '🧊',
    description: 'Fresh food that needs cooling',
    Icon: Refrigerator,
  },
  freezer: {
    label: 'Freezer',
    shortLabel: 'Freezer',
    emoji: '❄️',
    description: 'Frozen staples with longer timelines',
    Icon: Snowflake,
  },
  pantry: {
    label: 'Pantry & spices',
    shortLabel: 'Pantry',
    emoji: '🫙',
    description: 'Shelf-stable grains, oils and spices',
    Icon: Package,
  },
};

const ZONE_ORDER: StorageZone[] = ['fridge', 'freezer', 'pantry'];

const FRESHNESS_BADGE: Record<FreshnessLevel, string> = {
  fresh: 'border-sage-200 bg-sage-50 text-sage-700',
  soon: 'border-amber-200 bg-amber-50 text-amber-800',
  urgent: 'border-coral-200 bg-coral-50 text-coral-700',
  expired: 'border-coral-200 bg-coral-50 text-coral-700',
  none: 'border-slate-200 bg-slate-50 text-slate-500',
};

const FRESHNESS_DOT: Record<FreshnessLevel, string> = {
  fresh: 'bg-sage-500',
  soon: 'bg-amber-500',
  urgent: 'bg-coral-500',
  expired: 'bg-coral-500',
  none: 'bg-slate-300',
};

function stepForItem(item: FridgeItem): number {
  if (item.unit === 'pcs') return 1;
  if (item.quantity >= 1000) return 100;
  if (item.quantity >= 250) return 50;
  if (item.quantity >= 100) return 25;
  return 10;
}

/** Virtual Fridge & Pantry: zones, freshness, quantity control and strict safety warnings. */
export function FridgePage() {
  const fridge = useAppStore((state) => state.fridge);
  const tier = useAppStore((state) => state.tier);
  const safety = useAppStore((state) => state.profile.safety);
  const removeFridgeItem = useAppStore((state) => state.removeFridgeItem);
  const updateFridgeQuantity = useAppStore((state) => state.updateFridgeQuantity);

  const openAddItem = useUiStore((state) => state.openAddItem);
  const openPricing = useUiStore((state) => state.openPricing);

  const [zone, setZone] = useState<StorageZone>('fridge');
  const [search, setSearch] = useState('');
  const [urgentOnly, setUrgentOnly] = useState(false);

  const zoneCounts = useMemo(() => getZoneCounts(fridge), [fridge]);
  const sorted = useMemo(() => sortFridgeByUrgency(fridge), [fridge]);
  const expiringItems = useMemo(() => fridge.filter((item) => freshnessRank(item) <= 2), [fridge]);
  const expiringIngredientIds = useMemo(() => new Set(expiringItems.map((item) => item.ingredientId)), [expiringItems]);

  const unsafeItems = useMemo(
    () =>
      fridge
        .map((item) => ({ item, safety: getIngredientSafety(item.ingredientId, safety) }))
        .filter((entry) => !entry.safety.safe),
    [fridge, safety],
  );

  const zoneItems = useMemo(() => {
    const term = normaliseText(search);
    return sorted.filter((item) => {
      if (item.zone !== zone) return false;
      if (urgentOnly && !expiringIngredientIds.has(item.ingredientId)) return false;
      if (!term) return true;
      const ingredient = getIngredient(item.ingredientId);
      if (!ingredient) return false;
      return [ingredient.name, ingredient.aisle, ...(ingredient.aliases ?? [])].map(normaliseText).some((value) => value.includes(term));
    });
  }, [sorted, zone, search, urgentOnly, expiringIngredientIds]);

  const limitReached = tier === 'free' && fridge.length >= FREE_FRIDGE_LIMIT;
  const hasActiveFilter = search.trim().length > 0 || urgentOnly;
  const activeZoneMeta = ZONE_META[zone];

  function changeQuantity(item: FridgeItem, direction: 1 | -1) {
    const step = stepForItem(item);
    const next = roundQuantity(Math.max(0, item.quantity + direction * step));
    updateFridgeQuantity(item.id, next);
  }

  function clearFilters() {
    setSearch('');
    setUrgentOnly(false);
  }

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex items-end justify-between gap-3">
        <div className="lg:hidden">
          <p className="eyebrow">Virtual fridge</p>
          <h1 className="mt-1 font-display text-[26px] font-extrabold leading-tight tracking-tight text-slate-900">My Fridge</h1>
          <p className="mt-1 text-sm text-slate-500">
            {fridge.length} active items · {expiringItems.length} need attention
          </p>
        </div>
        <div className="hidden lg:block">
          <p className="text-sm text-slate-500">
            <strong className="font-bold text-slate-800">{fridge.length}</strong> active items
            {expiringItems.length > 0 ? ` · ${expiringItems.length} need attention` : ' · nothing urgent'}
          </p>
        </div>
        <button type="button" onClick={() => openAddItem(zone)} className="btn-primary shrink-0 px-4 py-3">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add item
        </button>
      </div>

      {/* Free limit banner */}
      {tier === 'free' && (
        <div
          className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            limitReached ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-start gap-3">
            <span
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${
                limitReached ? 'bg-white text-amber-600' : 'bg-sage-50 text-sage-700'
              }`}
            >
              {limitReached ? <AlertTriangle className="h-5 w-5" aria-hidden="true" /> : <Refrigerator className="h-5 w-5" aria-hidden="true" />}
            </span>
            <div>
              <p className={`text-sm font-bold ${limitReached ? 'text-amber-900' : 'text-slate-900'}`}>
                Free plan · {fridge.length} of {FREE_FRIDGE_LIMIT} active fridge items
              </p>
              <p className={`mt-0.5 text-xs leading-relaxed ${limitReached ? 'text-amber-900/80' : 'text-slate-500'}`}>
                {limitReached
                  ? 'Your sample kitchen starts above the Free limit, so adding is paused until you remove items or switch to Pro. Everything you have stays usable and safe.'
                  : 'Manual tracking up to 30 items is included on Free. Pro makes your fridge unlimited and adds expiration alerts.'}
              </p>
              <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/80" aria-hidden="true">
                <div
                  className={`h-full rounded-full ${limitReached ? 'bg-amber-500' : 'bg-sage-500'}`}
                  style={{ width: `${Math.min(100, (fridge.length / FREE_FRIDGE_LIMIT) * 100)}%` }}
                />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openPricing(upsellCopy('unlimited_fridge'))}
            className="btn-secondary shrink-0 justify-center py-2.5 text-xs"
          >
            <Crown className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            See Pro
          </button>
        </div>
      )}

      {/* Safety conflict banner */}
      {unsafeItems.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-coral-200 bg-coral-50/70 px-4 py-3.5">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-coral-600" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-coral-800 sm:text-[13px]">
            <strong className="font-bold">
              {unsafeItems.length} item{unsafeItems.length === 1 ? '' : 's'} in your fridge conflict{unsafeItems.length === 1 ? 's' : ''} with your safety profile
            </strong>{' '}
            ({Array.from(new Set(unsafeItems.flatMap((entry) => entry.safety.reasons))).slice(0, 3).join(', ')}
            {Array.from(new Set(unsafeItems.flatMap((entry) => entry.safety.reasons))).length > 3 ? ', …' : ''}). They stay
            available for other household members but are never used in your recipes or plans.
          </p>
        </div>
      )}

      {/* Zone tabs */}
      <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Storage zones">
        {ZONE_ORDER.map((zoneId) => {
          const meta = ZONE_META[zoneId];
          const Icon = meta.Icon;
          const active = zone === zoneId;
          const zoneExpiring = expiringItems.filter((item) => item.zone === zoneId).length;
          return (
            <button
              key={zoneId}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setZone(zoneId)}
              className={`relative flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition sm:flex-row sm:items-center sm:gap-3 sm:p-3.5 ${
                active
                  ? 'border-sage-500 bg-sage-50/80 shadow-sm ring-2 ring-sage-500/10'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                  active ? 'bg-sage-600 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-sm font-bold ${active ? 'text-sage-900' : 'text-slate-800'}`}>
                  {meta.label}
                </span>
                <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
                  {zoneCounts[zoneId]} item{zoneCounts[zoneId] === 1 ? '' : 's'}
                  {zoneExpiring > 0 ? ` · ${zoneExpiring} urgent` : ''}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Search and urgent filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="input bg-white pl-10 pr-9"
            placeholder={`Search in ${activeZoneMeta.shortLabel.toLowerCase()}…`}
            aria-label="Search fridge items"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Clear fridge search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUrgentOnly((value) => !value)}
            aria-pressed={urgentOnly}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold transition ${
              urgentOnly
                ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:text-amber-800'
            }`}
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Use within 3 days
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${urgentOnly ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'}`}>
              {expiringItems.length}
            </span>
          </button>
          <span className="hidden items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-medium text-slate-500 ring-1 ring-slate-200 sm:inline-flex">
            <span className={`h-2 w-2 rounded-full ${FRESHNESS_DOT.fresh}`} aria-hidden="true" /> Fresh
            <span className={`ml-1.5 h-2 w-2 rounded-full ${FRESHNESS_DOT.soon}`} aria-hidden="true" /> ≤ 3 days
            <span className={`ml-1.5 h-2 w-2 rounded-full ${FRESHNESS_DOT.urgent}`} aria-hidden="true" /> Today / tomorrow
          </span>
        </div>
      </div>

      {/* Items */}
      {zoneItems.length === 0 ? (
        <div className="surface flex flex-col items-center px-5 py-12 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-2xl" aria-hidden="true">
            {activeZoneMeta.emoji}
          </span>
          <h3 className="mt-4 font-display text-lg font-extrabold tracking-tight text-slate-900">
            {hasActiveFilter ? 'No items match this view' : `Your ${activeZoneMeta.shortLabel.toLowerCase()} is empty`}
          </h3>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
            {hasActiveFilter
              ? 'Try another search or clear the “use within 3 days” filter.'
              : `${activeZoneMeta.description}. Add what you have so recipes can match your kitchen.`}
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {hasActiveFilter && (
              <button type="button" onClick={clearFilters} className="btn-secondary px-5 py-3">
                Clear filters
              </button>
            )}
            <button type="button" onClick={() => openAddItem(zone)} className="btn-primary px-5 py-3">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add to {activeZoneMeta.shortLabel.toLowerCase()}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {zoneItems.map((item) => {
              const ingredient = getIngredient(item.ingredientId);
              if (!ingredient) return null;
              const freshness = getFreshness(item.expiryDate);
              const itemSafety = getIngredientSafety(item.ingredientId, safety);
              return (
                <article key={item.id} className="surface-flat flex flex-col p-3.5 transition hover:shadow-card">
                  <div className="flex items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-50 text-2xl" aria-hidden="true">
                      {ingredient.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold leading-snug text-slate-900">{ingredient.name}</h3>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">{ingredient.aisle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFridgeItem(item.id)}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-300 transition hover:bg-coral-50 hover:text-coral-600"
                      aria-label={`Remove ${ingredient.name} from fridge`}
                      title="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className={`chip border text-[11px] font-bold ${FRESHNESS_BADGE[freshness.level]}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${FRESHNESS_DOT[freshness.level]}`} aria-hidden="true" />
                      {freshness.label}
                    </span>
                    <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => changeQuantity(item, -1)}
                        className="grid h-7 w-7 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                        aria-label={`Decrease ${ingredient.name} quantity`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[52px] px-1 text-center text-xs font-extrabold text-slate-800">
                        {formatQuantity(item.quantity, item.unit)}
                      </span>
                      <button
                        type="button"
                        onClick={() => changeQuantity(item, 1)}
                        className="grid h-7 w-7 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                        aria-label={`Increase ${ingredient.name} quantity`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-2 text-[11px] text-slate-400">{freshness.detail}</p>

                  {!itemSafety.safe && (
                    <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-coral-100 bg-coral-50 px-2.5 py-2 text-[11px] font-semibold leading-snug text-coral-700">
                      <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Conflicts with {itemSafety.reasons.join(', ')} · never used in your recipes</span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <p className="text-center text-[11px] text-slate-400">
            Showing {zoneItems.length} of {zoneCounts[zone]} items in {activeZoneMeta.label}. Quantities adjust in small steps;
            use − to zero to remove an item.
          </p>
        </>
      )}
    </div>
  );
}
