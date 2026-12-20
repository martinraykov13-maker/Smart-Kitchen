import type { AllergyCondition, AllergyGroup } from '../types';

export const ALLERGY_GROUPS: {
  id: AllergyGroup;
  label: string;
  shortLabel: string;
  description: string;
  emoji: string;
}[] = [
  {
    id: 'major',
    label: 'Major allergens',
    shortLabel: 'Major allergens',
    description: 'The 14 major food allergens plus related staples.',
    emoji: '🥜',
  },
  {
    id: 'intolerance',
    label: 'Intolerances & sensitivities',
    shortLabel: 'Intolerances',
    description: 'Non-IgE reactions and food sensitivities.',
    emoji: '🌾',
  },
  {
    id: 'medical',
    label: 'Medical & health-driven diets',
    shortLabel: 'Medical diets',
    description: 'Conditions where food choices support treatment.',
    emoji: '🩺',
  },
  {
    id: 'ethical',
    label: 'Religious & ethical preferences',
    shortLabel: 'Religious & ethical',
    description: 'Faith-based and plant-forward eating patterns.',
    emoji: '🌱',
  },
  {
    id: 'other',
    label: 'Other allergies, additives & sensitivities',
    shortLabel: 'Other',
    description: 'Less common allergens and additive reactions.',
    emoji: '🔎',
  },
];

/**
 * Universal safety database. Every condition here is available on every tier.
 * Add new conditions by adding an entry and matching tags to ingredients.
 */
export const ALLERGY_CONDITIONS: AllergyCondition[] = [
  /* ------------------------- Major allergens ------------------------ */
  {
    id: 'peanut_allergy',
    name: 'Peanut allergy',
    group: 'major',
    description: 'Peanuts and peanut-derived ingredients such as peanut butter.',
    avoidTags: ['peanut'],
  },
  {
    id: 'tree_nut_allergy',
    name: 'Tree nut allergy',
    group: 'major',
    description: 'Almonds, walnuts, cashews, hazelnuts, pistachios, Brazil nuts and more.',
    avoidTags: ['tree-nut'],
  },
  {
    id: 'dairy_allergy',
    name: 'Milk / dairy allergy',
    group: 'major',
    description: 'Milk and all dairy ingredients, including butter, cheese and yogurt.',
    avoidTags: ['dairy'],
  },
  {
    id: 'egg_allergy',
    name: 'Egg allergy',
    group: 'major',
    description: 'Hen eggs and egg-derived ingredients.',
    avoidTags: ['egg'],
  },
  {
    id: 'fish_allergy',
    name: 'Fish allergy',
    group: 'major',
    description: 'All finned fish, including salmon, cod and tuna.',
    avoidTags: ['fish'],
  },
  {
    id: 'crustacean_allergy',
    name: 'Crustacean shellfish allergy',
    group: 'major',
    description: 'Shrimp, prawns, crab, lobster and crayfish.',
    avoidTags: ['shellfish', 'crustacean'],
  },
  {
    id: 'mollusk_allergy',
    name: 'Mollusk allergy',
    group: 'major',
    description: 'Mussels, clams, oysters, squid and octopus.',
    avoidTags: ['mollusk'],
  },
  {
    id: 'soy_allergy',
    name: 'Soy allergy',
    group: 'major',
    description: 'Soybeans, tofu, edamame, soy sauce and soy protein.',
    avoidTags: ['soy'],
  },
  {
    id: 'wheat_allergy',
    name: 'Wheat allergy',
    group: 'major',
    description: 'Wheat and wheat-containing foods such as bread and pasta.',
    avoidTags: ['wheat'],
  },
  {
    id: 'sesame_allergy',
    name: 'Sesame allergy',
    group: 'major',
    description: 'Sesame seeds, tahini, sesame oil and sesame paste.',
    avoidTags: ['sesame'],
  },
  {
    id: 'mustard_allergy',
    name: 'Mustard allergy',
    group: 'major',
    description: 'Mustard seed, mustard condiments and mustard powder.',
    avoidTags: ['mustard'],
  },
  {
    id: 'celery_allergy',
    name: 'Celery allergy',
    group: 'major',
    description: 'Celery stalks, celeriac, celery salt and celery in stocks.',
    avoidTags: ['celery'],
  },
  {
    id: 'lupin_allergy',
    name: 'Lupin allergy',
    group: 'major',
    description: 'Lupin flour and lupin-based bakery or pasta products.',
    avoidTags: ['lupin'],
  },
  {
    id: 'sulfite_sensitivity',
    name: 'Sulfite sensitivity',
    group: 'major',
    description: 'Sulfite preservatives (E220–E228) found in dried fruit and some jars.',
    avoidTags: ['sulfite'],
  },

  /* ---------------------- Intolerances & sensitivities -------------- */
  {
    id: 'lactose_intolerance',
    name: 'Lactose intolerance',
    group: 'intolerance',
    description: 'Strict filter: excludes all dairy because lactose levels vary by product.',
    avoidTags: ['dairy'],
  },
  {
    id: 'celiac_disease',
    name: 'Celiac disease / gluten sensitivity',
    group: 'intolerance',
    description: 'Excludes gluten and wheat, including oats without a certified gluten-free label.',
    avoidTags: ['gluten'],
  },
  {
    id: 'histamine_intolerance',
    name: 'Histamine intolerance',
    group: 'intolerance',
    description: 'Limits aged, fermented, smoked and histamine-releasing foods.',
    avoidTags: ['histamine'],
  },
  {
    id: 'fructose_malabsorption',
    name: 'Fructose malabsorption',
    group: 'intolerance',
    description: 'Excludes honey, high-fructose syrups and concentrated fruit sugars.',
    avoidTags: ['high-fructose'],
  },
  {
    id: 'fodmap_sensitivity',
    name: 'FODMAP sensitivity',
    group: 'intolerance',
    description: 'Excludes high-FODMAP staples such as onion, garlic, legumes and wheat.',
    avoidTags: ['fodmap'],
  },
  {
    id: 'nightshade_sensitivity',
    name: 'Nightshade sensitivity',
    group: 'intolerance',
    description: 'Tomatoes, peppers, potatoes, eggplant and chili.',
    avoidTags: ['nightshade'],
  },
  {
    id: 'caffeine_sensitivity',
    name: 'Caffeine sensitivity',
    group: 'intolerance',
    description: 'Coffee, strong tea, cocoa and caffeine-added products.',
    avoidTags: ['caffeine'],
  },
  {
    id: 'salicylate_sensitivity',
    name: 'Salicylate sensitivity',
    group: 'intolerance',
    description: 'Aspirin-like natural compounds in many herbs, spices and fruits.',
    avoidTags: ['salicylate'],
  },

  /* ----------------------- Medical & health diets ------------------- */
  {
    id: 'diabetes',
    name: 'Type 1 or Type 2 diabetes',
    group: 'medical',
    description: 'Low-glycemic filter: excludes added sugars and high-GI staples in this demo.',
    avoidTags: ['added-sugar', 'high-glycemic'],
  },
  {
    id: 'hypertension',
    name: 'Hypertension / low-sodium',
    group: 'medical',
    description: 'Excludes high-sodium ingredients and alcohol.',
    avoidTags: ['high-sodium', 'alcohol'],
  },
  {
    id: 'gout',
    name: 'Gout / low-purine',
    group: 'medical',
    description: 'Limits high-purine fish, shellfish and meat, plus alcohol.',
    avoidTags: ['high-purine', 'alcohol'],
  },
  {
    id: 'kidney_disease',
    name: 'Kidney disease / renal-friendly',
    group: 'medical',
    description: 'Strict filter for high-potassium, high-phosphorus and high-sodium foods.',
    avoidTags: ['high-potassium', 'high-phosphorus', 'high-sodium'],
  },
  {
    id: 'gut_sensitivity',
    name: "IBS / Crohn's / gastritis-friendly",
    group: 'medical',
    description: 'Excludes common gut irritants: high-FODMAP foods, chili, high fat, caffeine and alcohol.',
    avoidTags: ['fodmap', 'spicy', 'high-fat', 'caffeine', 'alcohol'],
  },
  {
    id: 'pregnancy',
    name: 'Pregnancy-safe',
    group: 'medical',
    description: 'Excludes raw or unpasteurized foods, high-mercury fish, caffeine and alcohol.',
    avoidTags: ['raw', 'unpasteurized', 'high-mercury', 'caffeine', 'alcohol', 'raw-egg'],
  },
  {
    id: 'heart_health',
    name: 'Heart-healthy / low-cholesterol',
    group: 'medical',
    description: 'Excludes high-saturated-fat, high-sodium, fried and added-sugar foods.',
    avoidTags: ['high-saturated-fat', 'high-sodium', 'added-sugar', 'fried', 'high-cholesterol'],
  },

  /* ---------------------- Religious & ethical ----------------------- */
  {
    id: 'halal',
    name: 'Halal',
    group: 'ethical',
    description: 'Excludes pork, alcohol and non-halal meat in this demo.',
    avoidTags: ['pork', 'alcohol', 'non-halal'],
  },
  {
    id: 'kosher',
    name: 'Kosher',
    group: 'ethical',
    description: 'Excludes pork, shellfish and mixed meat-dairy meals in this demo.',
    avoidTags: ['pork', 'shellfish', 'mollusk', 'meat-dairy', 'non-kosher'],
  },
  {
    id: 'vegan',
    name: 'Vegan',
    group: 'ethical',
    description: 'No meat, fish, dairy, eggs, honey or other animal products.',
    avoidTags: ['animal-product'],
  },
  {
    id: 'vegetarian',
    name: 'Vegetarian',
    group: 'ethical',
    description: 'No meat, fish or shellfish. Eggs and dairy are allowed.',
    avoidTags: ['meat', 'fish', 'shellfish', 'mollusk'],
  },
  {
    id: 'pescatarian',
    name: 'Pescatarian',
    group: 'ethical',
    description: 'No meat. Fish and seafood are allowed.',
    avoidTags: ['meat'],
  },
  {
    id: 'jain',
    name: 'Jain',
    group: 'ethical',
    description: 'No meat, fish, eggs, honey or underground root vegetables.',
    avoidTags: ['root-veg', 'meat', 'fish', 'shellfish', 'mollusk', 'egg', 'honey'],
  },
  {
    id: 'hindu_no_beef',
    name: 'Hindu (no beef)',
    group: 'ethical',
    description: 'Excludes beef and beef-derived ingredients.',
    avoidTags: ['beef'],
  },

  /* ----------------- Other allergies, additives & sensitivities ---- */
  {
    id: 'coconut_allergy',
    name: 'Coconut allergy',
    group: 'other',
    description: 'Coconut milk, coconut oil, desiccated coconut and coconut water.',
    avoidTags: ['coconut'],
  },
  {
    id: 'corn_allergy',
    name: 'Corn / maize allergy',
    group: 'other',
    description: 'Sweetcorn, cornmeal, cornstarch, popcorn and corn syrup.',
    avoidTags: ['corn'],
  },
  {
    id: 'garlic_allergy',
    name: 'Garlic allergy or sensitivity',
    group: 'other',
    description: 'Fresh garlic, garlic powder and garlic salt.',
    avoidTags: ['garlic'],
  },
  {
    id: 'onion_allergy',
    name: 'Onion allergy or sensitivity',
    group: 'other',
    description: 'All onion varieties and onion powder.',
    avoidTags: ['onion'],
  },
  {
    id: 'msg_sensitivity',
    name: 'MSG / yeast extract sensitivity',
    group: 'other',
    description: 'Added monosodium glutamate and yeast extract in stocks and sauces.',
    avoidTags: ['msg'],
  },
  {
    id: 'benzoate_sensitivity',
    name: 'Benzoate sensitivity',
    group: 'other',
    description: 'Benzoate preservatives (E210–E219) in some drinks and condiments.',
    avoidTags: ['benzoate'],
  },
  {
    id: 'nickel_allergy',
    name: 'Nickel allergy (systemic)',
    group: 'other',
    description: 'Nickel-rich foods such as legumes, oats, nuts and cocoa.',
    avoidTags: ['nickel'],
  },
  {
    id: 'latex_fruit_syndrome',
    name: 'Latex-fruit syndrome',
    group: 'other',
    description: 'Cross-reactive foods such as banana, avocado and chestnut.',
    avoidTags: ['latex-fruit'],
  },
];

export const ALLERGY_BY_ID: Record<string, AllergyCondition> = Object.fromEntries(
  ALLERGY_CONDITIONS.map((condition) => [condition.id, condition]),
);
