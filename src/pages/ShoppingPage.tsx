import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Crown,
  ExternalLink,
  Lock,
  Plus,
  ShoppingBasket,
  Sparkles,
  Store as StoreIcon,
  Trash2,
  Trophy,
} from 'lucide-react';
import { SPONSORED_CARDS } from '../data/sponsored';
import { STORES, buildOrderOnlineUrl } from '../data/stores';
import { formatEuro, formatQuantity } from '../lib/format';
import { getIngredientSafety } from '../lib/safety';
import {
  compareStoresForBasket,
  getBasketTotal,
  getShoppingItemPrice,
  groupShoppingByAisle,
  resolveStore,
} from '../lib/shopping';
import { featureAvailable, upsellCopy } from '../lib/tiers';
import { useAppStore } from '../store/useAppStore';
import { useUiStore } from '../store/useUiStore';
import { AISLE_ORDER, type ShoppingItem } from '../types';

const AISLE_EMOJI: Record<string, string> = {
  'Fresh Produce': '🥬',
  'Meat & Poultry': '🍗',
  'Fish & Seafood': '🐟',
  'Dairy & Eggs': '🥚',
  Bakery: '🥖',
  Frozen: '❄️',
  'Grains & Canned Goods': '🥫',
  'Spices & Oils': '🫒',
  'Plant-Based': '🌱',
};

const SOURCE_LABEL: Record<ShoppingItem['source'], string> = {
  manual: 'Manual',
  recipe: 'From recipe',
  plan: 'Meal plan',
  sponsored: 'Sponsored',
};

const SOURCE_STYLE: Record<ShoppingItem['source'], string> = {
  manual: 'bg-slate-100 text-slate-600',
  recipe: 'bg-sage-50 text-sage-700',
  plan: 'bg-sky-50 text-sky-700',
  sponsored: 'bg-amber-100 text-amber-800',
};

/** Smart shopping list: aisle grouping, live totals, store comparison and order hook. */
export function ShoppingPage() {
  const shopping = useAppStore((state) => state.shopping);
  const tier = useAppStore((state) => state.tier);
  const profile = useAppStore((state) => state.profile);
  const selectedStoreId = useAppStore((state) => state.selectedStoreId);
  const toggleShoppingItem = useAppStore((state) => state.toggleShoppingItem);
  const removeShoppingItem = useAppStore((state) => state.removeShoppingItem);
  const clearCheckedShopping = useAppStore((state) => state.clearCheckedShopping);
  const setSelectedStore = useAppStore((state) => state.setSelectedStore);
  const addSponsoredProduct = useAppStore((state) => state.addSponsoredProduct);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  const openShoppingAdd = useUiStore((state) => state.openShoppingAdd);
  const openPricing = useUiStore((state) => state.openPricing);

  const [partnerAddedId, setPartnerAddedId] = useState<string | null>(null);

  const store = resolveStore(selectedStoreId);
  const total = useMemo(() => getBasketTotal(shopping, store), [shopping, store]);
  const checkedItems = useMemo(() => shopping.filter((item) => item.checked), [shopping]);
  const uncheckedItems = useMemo(() => shopping.filter((item) => !item.checked), [shopping]);
  const checkedCount = checkedItems.length;
  const uncheckedCount = uncheckedItems.length;

  const sortedItems = useMemo(
    () =>
      [...shopping].sort((a, b) => {
        const aisleDiff = AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle);
        if (aisleDiff !== 0) return aisleDiff;
        if (a.checked !== b.checked) return Number(a.checked) - Number(b.checked);
        return a.name.localeCompare(b.name);
      }),
    [shopping],
  );
  const groups = useMemo(() => groupShoppingByAisle(sortedItems), [sortedItems]);

  const budgetUnlocked = featureAvailable(tier, 'budget');
  const comparisonUnlocked = featureAvailable(tier, 'store_comparison');
  const budget = profile.preferences.weeklyBudget;
  const overBudget = total > budget;

  const comparison = useMemo(
    () => (comparisonUnlocked ? compareStoresForBasket(shopping) : []),
    [comparisonUnlocked, shopping],
  );
  const cheapestRow = comparison[0];
  const orderUrl = useMemo(
    () => buildOrderOnlineUrl(store, uncheckedItems.map((item) => item.name)),
    [store, uncheckedItems],
  );

  const partnerCard = useMemo(() => {
    const safeCards = SPONSORED_CARDS.filter((card) => getIngredientSafety(card.ingredientId, profile.safety).safe);
    return safeCards.find((card) => !shopping.some((item) => item.sponsored && item.ingredientId === card.ingredientId)) ?? null;
  }, [shopping, profile.safety]);

  function handlePartnerAdd() {
    if (!partnerCard) return;
    const ok = addSponsoredProduct(partnerCard);
    if (ok) setPartnerAddedId(partnerCard.id);
  }

  const partnerBlock = (position: 'start' | 'end') => {
    if (tier !== 'free' || !partnerCard) return null;
    const added = partnerAddedId === partnerCard.id;
    return (
      <div
        key={`partner-${position}`}
        className={`flex flex-col gap-3 rounded-2xl border border-dashed border-sage-200 bg-gradient-to-r from-sage-50/80 via-white to-amber-50/60 p-3.5 sm:flex-row sm:items-center ${position === 'end' ? 'mt-4' : ''}`}
      >
        <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-2xl ${partnerCard.theme}`} aria-hidden="true">
          {partnerCard.emoji}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            Sponsored · Featured brand partner · {partnerCard.brand}
          </p>
          <p className="mt-0.5 text-sm font-bold leading-snug text-slate-900">{partnerCard.productName}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {partnerCard.packLabel} · <strong className="font-bold text-slate-700">{formatEuro(partnerCard.price)}</strong> ·
            safety-checked against your profile
          </p>
        </div>
        <button
          type="button"
          onClick={handlePartnerAdd}
          disabled={added}
          className={`shrink-0 justify-center py-2.5 text-xs ${added ? 'btn-soft' : 'btn-secondary'}`}
        >
          {added ? (
            <>
              <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
              Added to list
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add to list
            </>
          )}
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex items-end justify-between gap-3">
        <div className="lg:hidden">
          <p className="eyebrow">Smart grocery assistant</p>
          <h1 className="mt-1 font-display text-[26px] font-extrabold leading-tight tracking-tight text-slate-900">
            Shopping List
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {shopping.length} item{shopping.length === 1 ? '' : 's'} · {uncheckedCount} still to buy
          </p>
        </div>
        <div className="hidden lg:block">
          <p className="text-sm text-slate-500">
            <strong className="font-bold text-slate-800">{shopping.length}</strong> items · {uncheckedCount} still to buy ·{' '}
            {checkedCount} checked
          </p>
        </div>
        <button type="button" onClick={openShoppingAdd} className="btn-secondary shrink-0 px-4 py-2.5">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add item
        </button>
      </div>

      {shopping.length === 0 ? (
        <div className="surface flex flex-col items-center px-5 py-14 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-3xl bg-sage-50 text-sage-600">
            <ShoppingBasket className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-extrabold tracking-tight text-slate-900">Your list is ready for recipes.</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            Add missing ingredients from any safe recipe or meal plan. They land here grouped by supermarket aisle with an
            estimated basket total.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => setActiveTab('recipes')}
              className="btn-primary px-5 py-3"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Browse safe recipes
            </button>
            <button type="button" onClick={openShoppingAdd} className="btn-secondary px-5 py-3">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add an item manually
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Store selector + basket estimate */}
          <section className="surface p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0 flex-1">
                <label htmlFor="store-select" className="label">
                  <span className="inline-flex items-center gap-1.5">
                    <StoreIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    Choose your supermarket
                  </span>
                </label>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative sm:max-w-xs sm:flex-1">
                    <span
                      className="pointer-events-none absolute left-3 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full"
                      style={{ backgroundColor: store.color }}
                      aria-hidden="true"
                    />
                    <select
                      id="store-select"
                      value={selectedStoreId}
                      onChange={(event) => setSelectedStore(event.target.value)}
                      className="input appearance-none pl-7 pr-9 font-semibold"
                    >
                      {STORES.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.name} · {option.tagline}
                        </option>
                      ))}
                    </select>
                    <StoreIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  </div>
                  <p className="text-xs leading-relaxed text-slate-500">
                    {store.deliveryNote}. Prices are estimates based on the normalized catalog.
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-end justify-between gap-6 rounded-2xl bg-slate-50 px-4 py-3 sm:justify-start">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Estimated basket</p>
                  <p className="mt-0.5 font-display text-[28px] font-extrabold leading-none tracking-tight text-slate-900">
                    {formatEuro(total)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold text-slate-500">{shopping.length} item{shopping.length === 1 ? '' : 's'}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">at {store.name}</p>
                </div>
              </div>
            </div>

            {!comparisonUnlocked && (
              <div className="mt-4 flex flex-col gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs leading-relaxed text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                <span className="flex items-start gap-2">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-slate-700">Compare all 6 stores side by side</strong> and find the
                    cheapest place for your full basket with Family &amp; Ultra.
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => openPricing(upsellCopy('store_comparison'))}
                  className="btn-secondary shrink-0 py-2 text-xs"
                >
                  <Crown className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  Compare stores
                </button>
              </div>
            )}
          </section>

          {/* Ultra store comparison */}
          {comparisonUnlocked && comparison.length > 0 && (
            <section className="surface p-4 sm:p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-50 text-amber-600">
                    <Trophy className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-extrabold tracking-tight text-slate-900">
                      Cheapest store for this basket
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      Same items, same pack assumptions, six store price indexes. Tap a store to switch your list.
                    </p>
                  </div>
                </div>
                {cheapestRow && (
                  <span className="chip shrink-0 border border-sage-200 bg-sage-50 text-[11px] font-bold text-sage-800">
                    Best price: {cheapestRow.store.name} · {formatEuro(cheapestRow.total)}
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {comparison.map((row) => {
                  const selected = row.store.id === selectedStoreId;
                  return (
                    <button
                      key={row.store.id}
                      type="button"
                      onClick={() => setSelectedStore(row.store.id)}
                      aria-pressed={selected}
                      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                        selected
                          ? 'border-sage-500 bg-sage-50/70 ring-2 ring-sage-500/10'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-extrabold text-white"
                        style={{ backgroundColor: row.store.color }}
                        aria-hidden="true"
                      >
                        {row.store.shortName}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-slate-900">{row.store.name}</span>
                          {row.isCheapest && (
                            <span className="rounded-full bg-sage-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
                              Cheapest
                            </span>
                          )}
                          {selected && <Check className="h-3.5 w-3.5 shrink-0 text-sage-600" strokeWidth={3} aria-hidden="true" />}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-slate-400">{row.store.tagline}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-sm font-extrabold text-slate-900">{formatEuro(row.total)}</span>
                        <span className="block text-[10px] font-medium text-slate-400">
                          {selected ? 'Selected' : row.total > total ? `+${formatEuro(row.total - total)}` : formatEuro(total - row.total)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* List + summary */}
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4">
              {groups.map((group, index) => {
                const groupTotal = group.items.reduce((sum, item) => sum + getShoppingItemPrice(item, store), 0);
                const insertAfterIndex = groups.length > 1 ? 1 : 0;
                return (
                  <div key={group.aisle}>
                    <section className="surface overflow-hidden">
                      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-3">
                        <h2 className="flex min-w-0 items-center gap-2.5 text-sm font-extrabold text-slate-900">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-base shadow-sm" aria-hidden="true">
                            {AISLE_EMOJI[group.aisle] ?? '🛒'}
                          </span>
                          <span className="truncate">{group.aisle}</span>
                          <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">
                            {group.items.length}
                          </span>
                        </h2>
                        <span className="shrink-0 text-xs font-bold text-slate-600">{formatEuro(groupTotal)}</span>
                      </div>
                      <ul className="divide-y divide-slate-100">
                        {group.items.map((item) => {
                          const itemPrice = getShoppingItemPrice(item, store);
                          return (
                            <li
                              key={item.id}
                              className={`flex items-center gap-3 px-3.5 py-3 transition sm:px-4 ${
                                item.checked ? 'bg-slate-50/70' : 'hover:bg-slate-50/50'
                              }`}
                            >
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={item.checked}
                                onClick={() => toggleShoppingItem(item.id)}
                                className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg border transition active:scale-90 ${
                                  item.checked
                                    ? 'border-sage-600 bg-sage-600 text-white'
                                    : 'border-slate-300 bg-white text-transparent hover:border-sage-500'
                                }`}
                                aria-label={item.checked ? `Mark ${item.name} as not bought` : `Mark ${item.name} as bought`}
                              >
                                <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                              </button>

                              <span
                                className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-50 text-xl transition ${
                                  item.checked ? 'opacity-45 grayscale' : ''
                                }`}
                                aria-hidden="true"
                              >
                                {item.emoji}
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <button
                                    type="button"
                                    onClick={() => toggleShoppingItem(item.id)}
                                    className={`text-left text-sm font-bold leading-snug transition ${
                                      item.checked ? 'text-slate-400 line-through' : 'text-slate-900 hover:text-sage-800'
                                    }`}
                                  >
                                    {item.name}
                                  </button>
                                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${SOURCE_STYLE[item.source]}`}>
                                    {SOURCE_LABEL[item.source]}
                                    {item.sponsored && item.brand ? ` · ${item.brand}` : ''}
                                  </span>
                                </div>
                                <p className={`mt-0.5 text-[11px] ${item.checked ? 'text-slate-400' : 'text-slate-500'}`}>
                                  {formatQuantity(item.quantity, item.unit)}
                                  {item.sponsored ? ' · partner price' : ' · retail pack estimate'}
                                </p>
                              </div>

                              <span className={`w-14 shrink-0 text-right text-sm font-extrabold ${item.checked ? 'text-slate-400' : 'text-slate-800'}`}>
                                {formatEuro(itemPrice)}
                              </span>

                              <button
                                type="button"
                                onClick={() => removeShoppingItem(item.id)}
                                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-300 transition hover:bg-coral-50 hover:text-coral-600"
                                aria-label={`Remove ${item.name} from shopping list`}
                                title="Remove item"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                    {index === insertAfterIndex && partnerBlock('start')}
                  </div>
                );
              })}

              <p className="px-1 text-[11px] leading-relaxed text-slate-400">
                Prices are estimate-based and use whole retail packs. Sponsored partner items keep their fixed partner price.
                Always check shelf prices and product labels in store.
              </p>
            </div>

            {/* Sticky summary */}
            <aside className="surface xl:sticky xl:top-24">
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-extrabold tracking-tight text-slate-900">Basket summary</h2>
                  <span className="chip bg-slate-100 text-[11px] font-semibold text-slate-600">{store.name}</span>
                </div>

                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Items on list</dt>
                    <dd className="font-bold text-slate-800">{shopping.length}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Still to buy</dt>
                    <dd className="font-bold text-slate-800">{uncheckedCount}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Checked off</dt>
                    <dd className="font-bold text-sage-700">{checkedCount}</dd>
                  </div>
                  <div className="flex items-end justify-between gap-2 border-t border-slate-100 pt-3">
                    <dt className="text-sm font-bold text-slate-900">Estimated total</dt>
                    <dd className="font-display text-2xl font-extrabold leading-none tracking-tight text-slate-900">
                      {formatEuro(total)}
                    </dd>
                  </div>
                </dl>

                {/* Budget */}
                {budgetUnlocked ? (
                  <div className={`mt-4 rounded-2xl border p-3.5 ${overBudget ? 'border-amber-200 bg-amber-50' : 'border-sage-200 bg-sage-50/60'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                        <AlertTriangle className={`h-3.5 w-3.5 ${overBudget ? 'text-amber-600' : 'text-sage-600'}`} aria-hidden="true" />
                        Weekly budget
                      </p>
                      <span className={`text-xs font-extrabold ${overBudget ? 'text-amber-800' : 'text-sage-800'}`}>{formatEuro(budget)}</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/80" aria-hidden="true">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${overBudget ? 'bg-amber-500' : 'bg-sage-500'}`}
                        style={{ width: `${Math.min(100, (total / budget) * 100)}%` }}
                      />
                    </div>
                    <p className={`mt-2 text-[11px] font-medium leading-relaxed ${overBudget ? 'text-amber-900' : 'text-sage-900/80'}`}>
                      {overBudget
                        ? `${formatEuro(total - budget)} over budget.`
                        : `${formatEuro(budget - total)} left this week.`}
                      {overBudget && comparisonUnlocked && cheapestRow && cheapestRow.store.id !== selectedStoreId && cheapestRow.total < total
                        ? ` Cheapest at ${cheapestRow.store.name}: ${formatEuro(cheapestRow.total)}.`
                        : ''}
                      {overBudget && !comparisonUnlocked
                        ? ' Try a cheaper store or adjust your budget in Profile & Plan.'
                        : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('profile')}
                      className="mt-1.5 text-[11px] font-bold text-slate-600 underline-offset-2 hover:underline"
                    >
                      Change budget in Profile
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => openPricing(upsellCopy('budget'))}
                    className="mt-4 flex w-full items-center justify-between gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-3 text-left transition hover:border-sage-300 hover:bg-sage-50"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                      <Lock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      Weekly budget tracking
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sage-700">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Pro
                    </span>
                  </button>
                )}

                <a
                  href={orderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary mt-4 w-full py-3"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Order online at {store.name}
                </a>
                <p className="mt-2 text-center text-[10px] leading-relaxed text-slate-400">
                  Opens the store&apos;s online shop in a new tab. Affiliate tracking can be attached to this hook later.
                </p>

                {checkedCount > 0 && (
                  <button type="button" onClick={clearCheckedShopping} className="btn-secondary mt-3 w-full py-2.5 text-xs">
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear {checkedCount} checked item{checkedCount === 1 ? '' : 's'}
                  </button>
                )}
                <button type="button" onClick={openShoppingAdd} className="btn-ghost mt-1.5 w-full py-2.5 text-xs">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add another item
                </button>
              </div>
            </aside>
          </div>

          {tier === 'free' && partnerCard && groups.length === 0 && partnerBlock('end')}
        </>
      )}
    </div>
  );
}
