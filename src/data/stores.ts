import type { Store } from '../types';

/**
 * Store catalog for the universal price model.
 * The app does not depend on private supermarket APIs. Each store applies a
 * simple price index to the normalized catalog. Replace this adapter with a
 * live price feed later without changing the UI.
 */
export const STORES: Store[] = [
  {
    id: 'lidl',
    name: 'Lidl',
    shortName: 'Li',
    tagline: 'Discounter · best value',
    color: '#0050AA',
    priceMultiplier: 0.9,
    onlineUrl: 'https://www.lidl.at/',
    deliveryNote: 'Online offers vary by region',
  },
  {
    id: 'aldi',
    name: 'Aldi',
    shortName: 'Al',
    tagline: 'Discounter · everyday low prices',
    color: '#1B4CA1',
    priceMultiplier: 0.88,
    onlineUrl: 'https://www.aldi.at/',
    deliveryNote: 'Click & Collect where available',
  },
  {
    id: 'kaufland',
    name: 'Kaufland',
    shortName: 'Ka',
    tagline: 'Full-range supermarket',
    color: '#E10915',
    priceMultiplier: 0.97,
    onlineUrl: 'https://www.kaufland.de/',
    deliveryNote: 'Click & Collect or partner delivery',
  },
  {
    id: 'carrefour',
    name: 'Carrefour',
    shortName: 'Ca',
    tagline: 'Hypermarket · wide range',
    color: '#004E9F',
    priceMultiplier: 1.04,
    onlineUrl: 'https://www.carrefour.com/',
    deliveryNote: 'Delivery options vary by country',
  },
  {
    id: 'billa',
    name: 'Billa',
    shortName: 'Bi',
    tagline: 'Neighbourhood supermarket',
    color: '#E30613',
    priceMultiplier: 1.08,
    onlineUrl: 'https://www.billa.at/',
    deliveryNote: 'Home delivery in selected areas',
  },
  {
    id: 'fantastico',
    name: 'Fantastico',
    shortName: 'Fa',
    tagline: 'Local supermarket · premium',
    color: '#D81E2C',
    priceMultiplier: 1.12,
    onlineUrl: 'https://www.fantastico.bg/',
    deliveryNote: 'Store pickup and local delivery',
  },
];

export const STORE_BY_ID: Record<string, Store> = Object.fromEntries(STORES.map((store) => [store.id, store]));

/** The reference store used when no store can be resolved. */
export const DEFAULT_STORE_ID = 'kaufland';

/** Affiliate / outbound hook. Add partner tracking parameters here later. */
export function buildOrderOnlineUrl(store: Store, items: string[] = []): string {
  const url = new URL(store.onlineUrl);
  url.searchParams.set('utm_source', 'app_placeholder');
  url.searchParams.set('utm_medium', 'shopping_list');
  if (items.length > 0) {
    url.searchParams.set('utm_content', `basket_${items.length}_items`);
  }
  return url.toString();
}
