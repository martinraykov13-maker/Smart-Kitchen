import { ALLERGY_BY_ID, ALLERGY_CONDITIONS } from '../data/allergies';
import { INGREDIENT_BY_ID } from '../data/ingredients';
import type { AllergySafetyConfig, HouseholdMember, Ingredient, Recipe, SafetyConflict, SafetyResult } from '../types';
import { normaliseText } from './format';

/**
 * Extra keyword aliases so a free-text custom exclusion can catch additives
 * and common names that do not appear literally in an ingredient name.
 */
const CUSTOM_KEYWORD_TAGS: Record<string, string[]> = {
  msg: ['msg'],
  'monosodium glutamate': ['msg'],
  'yeast extract': ['msg'],
  e621: ['msg'],
  sulfite: ['sulfite'],
  sulfites: ['sulfite'],
  sulphite: ['sulfite'],
  sulphites: ['sulfite'],
  e220: ['sulfite'],
  e221: ['sulfite'],
  e222: ['sulfite'],
  e223: ['sulfite'],
  e224: ['sulfite'],
  e225: ['sulfite'],
  e226: ['sulfite'],
  e227: ['sulfite'],
  e228: ['sulfite'],
  benzoate: ['benzoate'],
  benzoates: ['benzoate'],
  e210: ['benzoate'],
  e211: ['benzoate'],
  e212: ['benzoate'],
  e213: ['benzoate'],
  e214: ['benzoate'],
  e215: ['benzoate'],
  e216: ['benzoate'],
  e217: ['benzoate'],
  e218: ['benzoate'],
  e219: ['benzoate'],
  peanut: ['peanut'],
  peanuts: ['peanut'],
  groundnut: ['peanut'],
  'tree nut': ['tree-nut'],
  'tree nuts': ['tree-nut'],
  nuts: ['tree-nut'],
  dairy: ['dairy'],
  milk: ['dairy'],
  gluten: ['gluten'],
  wheat: ['wheat'],
  egg: ['egg'],
  eggs: ['egg'],
  soy: ['soy'],
  soya: ['soy'],
  sesame: ['sesame'],
  fish: ['fish'],
  shellfish: ['shellfish'],
  crustacean: ['crustacean'],
  crustaceans: ['crustacean'],
  mollusc: ['mollusk'],
  molluscs: ['mollusk'],
  mollusk: ['mollusk'],
  mollusks: ['mollusk'],
  celery: ['celery'],
  mustard: ['mustard'],
  lupin: ['lupin'],
  coconut: ['coconut'],
  corn: ['corn'],
  maize: ['corn'],
  garlic: ['garlic'],
  onion: ['onion'],
  onions: ['onion'],
  alcohol: ['alcohol'],
  pork: ['pork'],
  beef: ['beef'],
  honey: ['honey'],
  caffeine: ['caffeine'],
};

function unique<T>(values: T[]): T[] {
  return Array.from(new Set(values));
}

/** Returns the matched condition IDs for one ingredient. */
export function getIngredientConditionMatches(ingredient: Ingredient, conditionIds: string[]): string[] {
  const matched: string[] = [];
  for (const conditionId of conditionIds) {
    const condition = ALLERGY_BY_ID[conditionId];
    if (!condition) continue;
    if (condition.avoidTags.some((tag) => ingredient.tags.includes(tag))) {
      matched.push(conditionId);
    }
  }
  return matched;
}

/** Returns the custom exclusion text that matched, if any. */
export function getCustomExclusionMatch(ingredient: Ingredient, customExclusions: string[]): string | null {
  const name = normaliseText(ingredient.name);
  const aliases = (ingredient.aliases ?? []).map(normaliseText);
  for (const raw of customExclusions) {
    const term = normaliseText(raw);
    if (term.length < 2) continue;

    const keywordTags = CUSTOM_KEYWORD_TAGS[term] ?? [];
    if (keywordTags.some((tag) => ingredient.tags.includes(tag))) return raw;

    if (ingredient.tags.includes(term)) return raw;
    const compactTerm = term.replace(/[\s-]+/g, '');
    if (ingredient.tags.some((tag) => tag.replace(/-/g, '') === compactTerm)) return raw;

    if (name.includes(term) || term.includes(name)) return raw;
    if (aliases.some((alias) => alias.length >= 2 && (alias.includes(term) || term.includes(alias)))) return raw;
  }
  return null;
}

export interface IngredientSafety {
  safe: boolean;
  reasons: string[];
  conditionIds: string[];
  customMatches: string[];
}

/** Strict, tier-independent ingredient safety check. */
export function getIngredientSafety(
  ingredientId: string,
  safety: AllergySafetyConfig,
): IngredientSafety {
  const ingredient = INGREDIENT_BY_ID[ingredientId];
  if (!ingredient) {
    return { safe: false, reasons: ['Unknown ingredient'], conditionIds: [], customMatches: [] };
  }

  const conditionIds = getIngredientConditionMatches(ingredient, safety.conditionIds);
  const reasons: string[] = conditionIds
    .map((id) => ALLERGY_BY_ID[id]?.name)
    .filter((name): name is string => Boolean(name));

  const customMatch = getCustomExclusionMatch(ingredient, safety.customExclusions);
  if (customMatch) {
    reasons.push(`Custom exclusion: "${customMatch}"`);
  }

  return {
    safe: reasons.length === 0,
    reasons,
    conditionIds,
    customMatches: customMatch ? [customMatch] : [],
  };
}

export function isIngredientSafe(ingredientId: string, safety: AllergySafetyConfig): boolean {
  return getIngredientSafety(ingredientId, safety).safe;
}

/**
 * Evaluate a recipe against a safety profile. Every required ingredient is
 * checked against every selected condition and every custom exclusion.
 */
export function evaluateRecipeSafety(recipe: Recipe, safety: AllergySafetyConfig): SafetyResult {
  const conflicts: SafetyConflict[] = [];

  for (const recipeIngredient of recipe.ingredients) {
    const ingredient = INGREDIENT_BY_ID[recipeIngredient.ingredientId];
    if (!ingredient) {
      conflicts.push({
        ingredientId: recipeIngredient.ingredientId,
        ingredientName: recipeIngredient.ingredientId,
        reasons: ['Ingredient not found in catalog'],
      });
      continue;
    }
    const result = getIngredientSafety(ingredient.id, safety);
    if (!result.safe) {
      conflicts.push({
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        reasons: result.reasons,
      });
    }
  }

  const summary = unique(conflicts.flatMap((conflict) => conflict.reasons));
  return { safe: conflicts.length === 0, conflicts, summary };
}

/** Combine the primary profile with household members (Ultra family planning). */
export function combineHouseholdSafety(
  primary: AllergySafetyConfig,
  members: HouseholdMember[],
  includeHousehold: boolean,
): AllergySafetyConfig {
  if (!includeHousehold) return primary;
  const conditionIds = new Set(primary.conditionIds);
  const customExclusions: string[] = [...primary.customExclusions];

  for (const member of members) {
    for (const id of member.conditionIds) conditionIds.add(id);
    for (const exclusion of member.customExclusions) {
      if (!customExclusions.some((item) => normaliseText(item) === normaliseText(exclusion))) {
        customExclusions.push(exclusion);
      }
    }
  }

  return { conditionIds: Array.from(conditionIds), customExclusions };
}

/** Stable signature of a combined safety configuration. */
export function getSafetySignature(safety: AllergySafetyConfig): string {
  const conditions = [...safety.conditionIds].sort().join(',');
  const custom = safety.customExclusions.map(normaliseText).filter(Boolean).sort().join(',');
  return `${conditions}|${custom}`;
}

export function getConditionNames(conditionIds: string[]): string[] {
  return conditionIds.map((id) => ALLERGY_BY_ID[id]?.name).filter((name): name is string => Boolean(name));
}

export function toggleCondition(safety: AllergySafetyConfig, conditionId: string): AllergySafetyConfig {
  const exists = safety.conditionIds.includes(conditionId);
  return {
    ...safety,
    conditionIds: exists
      ? safety.conditionIds.filter((id) => id !== conditionId)
      : [...safety.conditionIds, conditionId],
  };
}

/** Add a custom exclusion after trimming and de-duplicating. Returns null for invalid input. */
export function addCustomExclusion(safety: AllergySafetyConfig, raw: string): AllergySafetyConfig | null {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2) return null;
  const exists = safety.customExclusions.some((item) => normaliseText(item) === normaliseText(trimmed));
  if (exists) return null;
  return { ...safety, customExclusions: [...safety.customExclusions, trimmed] };
}

/** Filter the searchable database by name, description or group label. */
export function searchConditions(query: string, group?: string): typeof ALLERGY_CONDITIONS {
  const term = normaliseText(query);
  return ALLERGY_CONDITIONS.filter((condition) => {
    if (group && condition.group !== group) return false;
    if (!term) return true;
    return (
      normaliseText(condition.name).includes(term) ||
      normaliseText(condition.description).includes(term) ||
      normaliseText(condition.group).includes(term) ||
      condition.avoidTags.some((tag) => normaliseText(tag).includes(term))
    );
  });
}
