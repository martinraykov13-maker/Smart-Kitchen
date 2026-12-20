import { SPONSORED_CARDS } from '../data/sponsored';
import type { AllergySafetyConfig, SponsoredCard, Tier } from '../types';
import type { RecipeEntry } from './recipes';
import { isIngredientSafe } from './safety';

export type DiscoveryFeedItem =
  | { kind: 'recipe'; key: string; entry: RecipeEntry }
  | { kind: 'sponsored'; key: string; card: SponsoredCard };

interface FeedOptions {
  tier: Tier;
  safety: AllergySafetyConfig;
  /** Maximum number of recipe cards to include (ads are extra). */
  limit?: number;
}

/**
 * Build the discovery feed. On Free, a native sponsored card is placed in the
 * 4th card slot (after every 3 recipes). Sponsored cards are always filtered by
 * the same allergy engine as recipes. Paid tiers get a clean, ad-free feed.
 */
export function buildDiscoveryFeed(entries: RecipeEntry[], { tier, safety, limit = entries.length }: FeedOptions): DiscoveryFeedItem[] {
  const recipeItems: DiscoveryFeedItem[] = entries
    .slice(0, Math.max(0, limit))
    .map((entry) => ({ kind: 'recipe', key: `recipe:${entry.recipe.id}`, entry }));

  if (tier !== 'free') return recipeItems;

  const safeCards = SPONSORED_CARDS.filter((card) => isIngredientSafe(card.ingredientId, safety));
  if (safeCards.length === 0) return recipeItems;

  const feed: DiscoveryFeedItem[] = [];
  let cardIndex = 0;
  recipeItems.forEach((item, index) => {
    feed.push(item);
    if ((index + 1) % 3 === 0) {
      const card = safeCards[cardIndex % safeCards.length];
      feed.push({ kind: 'sponsored', key: `sponsored:${card.id}:${cardIndex}`, card });
      cardIndex += 1;
    }
  });

  return feed;
}
