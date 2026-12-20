import type { SponsoredCard } from '../types';

/**
 * Native sponsored recommendations (Free tier only).
 * Every partner product is tied to a catalog ingredient so the safety engine
 * can hide any ad that conflicts with the user's allergy profile.
 */
export const SPONSORED_CARDS: SponsoredCard[] = [
  {
    id: 'sp-terra-verde-olive-oil',
    brand: 'Terra Verde',
    title: 'Cold-pressed olive oil for everyday cooking',
    body: 'Peppery, fresh and bottled in dark glass. A kitchen staple for roasting, dressings and finishing.',
    ctaLabel: 'Add olive oil',
    ingredientId: 'olive_oil',
    productName: 'Terra Verde Extra Virgin Olive Oil',
    packLabel: '500 ml',
    price: 8.49,
    emoji: '🫒',
    theme: 'from-lime-100 via-emerald-50 to-teal-100',
  },
  {
    id: 'sp-nordoat-oat-milk',
    brand: 'NordOat',
    title: 'Barista-style oat milk that foams beautifully',
    body: 'Made from whole oats with a creamy texture. Works in smoothies, porridge and your morning coffee.',
    ctaLabel: 'Add oat milk',
    ingredientId: 'oat_milk',
    productName: 'NordOat Barista Oat Milk',
    packLabel: '1 L',
    price: 2.29,
    emoji: '🥛',
    theme: 'from-sky-100 via-slate-50 to-emerald-50',
  },
  {
    id: 'sp-suncrest-chickpeas',
    brand: 'Suncrest',
    title: 'Ready-to-use chickpeas for quick bowls and curries',
    body: 'Firm, creamy chickpeas in a recyclable carton. Drain, rinse and add to your next grain bowl.',
    ctaLabel: 'Add chickpeas',
    ingredientId: 'chickpeas',
    productName: 'Suncrest Chickpeas',
    packLabel: '2 × 400 g',
    price: 2.49,
    emoji: '🫘',
    theme: 'from-amber-100 via-orange-50 to-yellow-50',
  },
  {
    id: 'sp-golden-spoon-curry',
    brand: 'Golden Spoon',
    title: 'A gentle curry blend ground in small batches',
    body: 'Coriander, cumin, turmeric and sweet paprika. A little goes a long way in soups and stews.',
    ctaLabel: 'Add curry powder',
    ingredientId: 'curry_powder',
    productName: 'Golden Spoon Medium Curry Powder',
    packLabel: '40 g',
    price: 1.99,
    emoji: '🥘',
    theme: 'from-yellow-100 via-amber-50 to-orange-100',
  },
  {
    id: 'sp-alpine-orchard-berries',
    brand: 'Alpine Orchard',
    title: 'Flash-frozen berry mix for busy mornings',
    body: 'Strawberries, blueberries and raspberries picked ripe and frozen within hours. Perfect for overnight oats.',
    ctaLabel: 'Add frozen berries',
    ingredientId: 'mixed_berries',
    productName: 'Alpine Orchard Frozen Berry Mix',
    packLabel: '300 g',
    price: 3.49,
    emoji: '🫐',
    theme: 'from-violet-100 via-rose-50 to-indigo-50',
  },
];
