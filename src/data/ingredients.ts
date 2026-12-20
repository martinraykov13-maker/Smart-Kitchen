import type { Aisle, CanonicalUnit, Ingredient, StorageZone } from '../types';

function make(
  id: string,
  name: string,
  aisle: Aisle,
  emoji: string,
  unit: CanonicalUnit,
  packageSize: number,
  basePrice: number,
  tags: string[],
  extra: Partial<Ingredient> = {},
): Ingredient {
  return { id, name, aisle, emoji, unit, packageSize, basePrice, tags, ...extra };
}

/**
 * Normalised universal product catalog.
 * Prices are typical European retail estimates in EUR for one pack.
 */
export const INGREDIENTS: Ingredient[] = [
  /* --------------------------- Protein & dairy -------------------------- */
  make('chicken_breast', 'Chicken breast', 'Meat & Poultry', '🍗', 'g', 500, 5.49, ['meat', 'high-purine'], {
    aliases: ['chicken', 'poultry'],
  }),
  make('salmon_fillet', 'Salmon fillet', 'Fish & Seafood', '🐟', 'g', 400, 8.99, ['fish', 'histamine', 'high-purine'], {
    aliases: ['salmon', 'fish'],
  }),
  make('cod_fillet', 'Cod fillet', 'Fish & Seafood', '🐠', 'g', 400, 6.49, ['fish', 'histamine'], {
    aliases: ['cod', 'fish'],
  }),
  make('shrimp', 'Shrimp', 'Fish & Seafood', '🍤', 'g', 300, 6.99, ['shellfish', 'crustacean', 'histamine', 'high-purine', 'high-cholesterol'], {
    aliases: ['prawns', 'shellfish', 'seafood'],
  }),
  make('tofu', 'Firm tofu', 'Plant-Based', '🧊', 'g', 400, 2.79, ['soy', 'high-phosphorus', 'nickel'], {
    aliases: ['soy', 'soya', 'bean curd'],
  }),
  make('eggs', 'Free-range eggs', 'Dairy & Eggs', '🥚', 'pcs', 10, 3.29, ['egg', 'animal-product', 'high-cholesterol'], {
    aliases: ['egg'],
    staple: true,
  }),
  make('greek_yogurt', 'Greek yogurt', 'Dairy & Eggs', '🥣', 'g', 500, 2.49, ['dairy', 'animal-product', 'histamine', 'high-phosphorus', 'high-potassium'], {
    aliases: ['yogurt', 'yoghurt', 'dairy', 'milk'],
    staple: true,
  }),
  make('milk', 'Whole milk', 'Dairy & Eggs', '🥛', 'ml', 1000, 1.29, ['dairy', 'animal-product', 'high-phosphorus', 'high-potassium'], {
    aliases: ['dairy', 'milk'],
    staple: true,
  }),
  make('feta', 'Feta cheese', 'Dairy & Eggs', '🧀', 'g', 200, 2.79, ['dairy', 'animal-product', 'histamine', 'high-sodium', 'high-phosphorus', 'high-saturated-fat'], {
    aliases: ['cheese', 'dairy', 'milk'],
  }),
  make('cheddar', 'Mature cheddar', 'Dairy & Eggs', '🧀', 'g', 200, 2.99, ['dairy', 'animal-product', 'histamine', 'high-sodium', 'high-phosphorus', 'high-saturated-fat', 'high-cholesterol'], {
    aliases: ['cheese', 'dairy', 'milk'],
    staple: true,
  }),
  make('butter', 'Unsalted butter', 'Dairy & Eggs', '🧈', 'g', 250, 2.39, ['dairy', 'animal-product', 'high-saturated-fat', 'high-cholesterol'], {
    aliases: ['dairy', 'milk'],
  }),

  /* ------------------------ Grains, pulses & pantry --------------------- */
  make('chickpeas', 'Chickpeas', 'Grains & Canned Goods', '🫘', 'g', 480, 1.29, ['fodmap', 'high-phosphorus', 'high-potassium', 'nickel'], {
    aliases: ['garbanzo', 'hummus', 'legumes'],
    staple: true,
  }),
  make('white_beans', 'Cannellini beans', 'Grains & Canned Goods', '🫘', 'g', 480, 1.39, ['fodmap', 'high-phosphorus', 'high-potassium', 'nickel'], {
    aliases: ['beans', 'legumes'],
  }),
  make('red_lentils', 'Red lentils', 'Grains & Canned Goods', '🟠', 'g', 500, 2.19, ['fodmap', 'high-phosphorus', 'high-potassium', 'nickel'], {
    aliases: ['lentils', 'legumes'],
  }),
  make('quinoa', 'Quinoa', 'Grains & Canned Goods', '🌾', 'g', 500, 3.49, ['high-phosphorus', 'high-potassium'], {
    aliases: ['grain'],
  }),
  make('rice', 'Long-grain rice', 'Grains & Canned Goods', '🍚', 'g', 1000, 2.29, ['high-glycemic'], {
    aliases: ['white rice'],
    staple: true,
  }),
  make('linguine', 'Linguine', 'Grains & Canned Goods', '🍝', 'g', 500, 2.49, ['gluten', 'wheat', 'high-glycemic'], {
    aliases: ['pasta', 'gluten', 'wheat', 'flour'],
    staple: true,
  }),
  make('rolled_oats', 'Rolled oats', 'Grains & Canned Goods', '🌾', 'g', 500, 1.99, ['gluten', 'high-phosphorus', 'nickel'], {
    aliases: ['oats', 'oatmeal', 'gluten'],
    staple: true,
  }),
  make('sourdough_bread', 'Sourdough bread', 'Bakery', '🍞', 'pcs', 8, 3.49, ['gluten', 'wheat', 'high-sodium', 'high-glycemic'], {
    aliases: ['bread', 'gluten', 'wheat', 'flour'],
  }),
  make('vegetable_stock', 'Vegetable stock', 'Grains & Canned Goods', '🥣', 'ml', 1000, 1.79, ['celery', 'msg', 'high-sodium'], {
    aliases: ['broth', 'stock', 'celery', 'yeast extract'],
  }),
  make('canned_tomatoes', 'Chopped tomatoes', 'Grains & Canned Goods', '🥫', 'g', 400, 1.09, ['nightshade', 'histamine', 'high-potassium', 'salicylate', 'fodmap'], {
    aliases: ['tomato', 'passata', 'tomatoes'],
  }),
  make('coconut_milk', 'Coconut milk', 'Grains & Canned Goods', '🥥', 'ml', 400, 1.49, ['coconut', 'high-potassium', 'high-saturated-fat'], {
    aliases: ['coconut'],
  }),
  make('oat_milk', 'Oat milk', 'Dairy & Eggs', '🥛', 'ml', 1000, 1.99, ['gluten'], {
    aliases: ['oat drink', 'gluten'],
  }),
  make('cornstarch', 'Cornstarch', 'Grains & Canned Goods', '🌽', 'g', 250, 1.29, ['corn'], {
    aliases: ['corn', 'maize', 'cornflour'],
  }),

  /* ---------------------------- Fresh produce --------------------------- */
  make('tomatoes', 'Vine tomatoes', 'Fresh Produce', '🍅', 'g', 500, 1.99, ['nightshade', 'histamine', 'high-potassium', 'salicylate', 'fodmap'], {
    aliases: ['tomato'],
    staple: true,
  }),
  make('cherry_tomatoes', 'Cherry tomatoes', 'Fresh Produce', '🍅', 'g', 250, 2.29, ['nightshade', 'histamine', 'high-potassium', 'salicylate', 'fodmap'], {
    aliases: ['tomato', 'tomatoes'],
  }),
  make('sun_dried_tomatoes', 'Sun-dried tomatoes', 'Grains & Canned Goods', '🍅', 'g', 100, 2.49, ['nightshade', 'histamine', 'sulfite', 'high-sodium', 'fodmap'], {
    aliases: ['tomato', 'sundried tomatoes'],
  }),
  make('onion', 'Brown onions', 'Fresh Produce', '🧅', 'pcs', 3, 0.99, ['fodmap', 'root-veg', 'onion'], {
    aliases: ['onions'],
    staple: true,
  }),
  make('garlic', 'Garlic bulb', 'Fresh Produce', '🧄', 'pcs', 10, 0.69, ['fodmap', 'root-veg', 'garlic'], {
    aliases: ['garlic cloves'],
    staple: true,
  }),
  make('ginger', 'Fresh ginger', 'Fresh Produce', '🫚', 'g', 100, 0.99, ['root-veg'], {
    aliases: ['ginger root'],
  }),
  make('carrots', 'Carrots', 'Fresh Produce', '🥕', 'g', 500, 1.29, ['root-veg'], {
    aliases: ['carrot'],
  }),
  make('zucchini', 'Zucchini', 'Fresh Produce', '🥒', 'pcs', 2, 1.79, [], {
    aliases: ['courgette'],
  }),
  make('broccoli', 'Broccoli', 'Fresh Produce', '🥦', 'g', 400, 1.99, ['fodmap', 'high-potassium'], {
    aliases: ['tenderstem'],
  }),
  make('spinach', 'Baby spinach', 'Fresh Produce', '🥬', 'g', 200, 1.79, ['histamine', 'high-potassium', 'salicylate'], {
    aliases: ['greens'],
  }),
  make('bell_pepper', 'Red bell pepper', 'Fresh Produce', '🫑', 'pcs', 1, 1.19, ['nightshade'], {
    aliases: ['pepper', 'capsicum', 'paprika'],
  }),
  make('baby_potatoes', 'Baby potatoes', 'Fresh Produce', '🥔', 'g', 750, 2.29, ['nightshade', 'high-glycemic', 'high-potassium', 'fodmap'], {
    aliases: ['potato', 'potatoes'],
  }),
  make('sweet_potato', 'Sweet potato', 'Fresh Produce', '🍠', 'pcs', 1, 1.09, ['nightshade', 'root-veg', 'high-potassium', 'fodmap'], {
    aliases: ['yam'],
  }),
  make('avocado', 'Ripe avocado', 'Fresh Produce', '🥑', 'pcs', 1, 1.49, ['histamine', 'fodmap', 'high-potassium', 'latex-fruit'], {
    aliases: ['avocados'],
  }),
  make('lemon', 'Lemon', 'Fresh Produce', '🍋', 'pcs', 1, 0.59, [], {
    aliases: ['lemons'],
    staple: true,
  }),
  make('banana', 'Banana', 'Fresh Produce', '🍌', 'pcs', 1, 0.39, ['fodmap', 'histamine', 'high-potassium', 'latex-fruit'], {
    aliases: ['bananas'],
  }),
  make('mixed_berries', 'Frozen mixed berries', 'Frozen', '🫐', 'g', 300, 3.29, ['salicylate', 'histamine'], {
    aliases: ['berries', 'blueberries', 'raspberries'],
  }),
  make('red_cabbage', 'Red cabbage', 'Fresh Produce', '🥬', 'g', 500, 1.49, ['fodmap'], {
    aliases: ['cabbage'],
  }),
  make('celery', 'Celery', 'Fresh Produce', '🥬', 'g', 300, 1.49, ['celery', 'fodmap'], {
    aliases: ['celeriac'],
  }),
  make('parsley', 'Fresh parsley', 'Fresh Produce', '🌿', 'g', 30, 0.99, ['salicylate'], {
    aliases: ['herbs'],
  }),
  make('rosemary', 'Fresh rosemary', 'Fresh Produce', '🌿', 'g', 20, 1.19, ['salicylate'], {
    aliases: ['herbs'],
  }),
  make('basil', 'Fresh basil', 'Fresh Produce', '🌿', 'g', 30, 1.29, ['salicylate'], {
    aliases: ['herbs'],
  }),

  /* --------------------------- Oils, nuts & spices ---------------------- */
  make('olive_oil', 'Extra virgin olive oil', 'Spices & Oils', '🫒', 'ml', 750, 7.49, [], {
    aliases: ['oil'],
    staple: true,
  }),
  make('sesame_oil', 'Toasted sesame oil', 'Spices & Oils', '🫙', 'ml', 150, 3.49, ['sesame'], {
    aliases: ['oil', 'sesame'],
  }),
  make('tahini', 'Tahini', 'Spices & Oils', '🥣', 'g', 270, 3.79, ['sesame', 'high-phosphorus', 'high-potassium', 'nickel'], {
    aliases: ['sesame paste', 'sesame'],
  }),
  make('peanut_butter', 'Peanut butter', 'Spices & Oils', '🥜', 'g', 350, 3.29, ['peanut', 'high-phosphorus', 'high-potassium', 'nickel'], {
    aliases: ['peanut', 'groundnut'],
  }),
  make('almonds', 'Flaked almonds', 'Grains & Canned Goods', '🌰', 'g', 200, 3.99, ['tree-nut', 'high-phosphorus', 'high-potassium', 'nickel'], {
    aliases: ['almond', 'nuts'],
  }),
  make('soy_sauce', 'Soy sauce', 'Spices & Oils', '🍶', 'ml', 150, 1.99, ['soy', 'wheat', 'gluten', 'high-sodium', 'histamine'], {
    aliases: ['soy', 'shoyu', 'gluten', 'wheat'],
  }),
  make('honey', 'Runny honey', 'Spices & Oils', '🍯', 'g', 250, 4.49, ['high-fructose', 'added-sugar', 'fodmap', 'animal-product'], {
    aliases: ['sugar'],
  }),
  make('maple_syrup', 'Maple syrup', 'Spices & Oils', '🍁', 'ml', 250, 4.99, ['added-sugar'], {
    aliases: ['syrup', 'sugar'],
  }),
  make('curry_powder', 'Medium curry powder', 'Spices & Oils', '🥘', 'g', 40, 1.79, ['nightshade', 'root-veg', 'histamine'], {
    aliases: ['curry', 'spices', 'masala'],
  }),
  make('turmeric', 'Ground turmeric', 'Spices & Oils', '🟡', 'g', 30, 1.69, ['root-veg'], {
    aliases: ['curcumin'],
  }),
  make('oregano', 'Dried oregano', 'Spices & Oils', '🌿', 'g', 15, 1.29, ['salicylate'], {
    aliases: ['herbs', 'italian seasoning'],
  }),
  make('chili_flakes', 'Chili flakes', 'Spices & Oils', '🌶️', 'g', 25, 1.49, ['nightshade', 'spicy'], {
    aliases: ['chilli', 'chili', 'red pepper flakes'],
  }),
  make('cinnamon', 'Ground cinnamon', 'Spices & Oils', '🪵', 'g', 30, 1.49, ['salicylate'], {
    aliases: ['spice'],
  }),
  make('chia_seeds', 'Chia seeds', 'Grains & Canned Goods', '🌱', 'g', 200, 2.99, ['high-phosphorus', 'nickel'], {
    aliases: ['seeds'],
  }),
  make('pumpkin_seeds', 'Pumpkin seeds', 'Spices & Oils', '🎃', 'g', 150, 2.29, ['high-phosphorus', 'high-potassium', 'nickel'], {
    aliases: ['pepitas', 'seeds'],
  }),
];

export const INGREDIENT_BY_ID: Record<string, Ingredient> = Object.fromEntries(
  INGREDIENTS.map((ingredient) => [ingredient.id, ingredient]),
);

/** Catalog IDs that normally live in the pantry, not the fridge. */
const PANTRY_DEFAULT_IDS = new Set([
  'chickpeas',
  'white_beans',
  'red_lentils',
  'quinoa',
  'rice',
  'linguine',
  'rolled_oats',
  'vegetable_stock',
  'canned_tomatoes',
  'coconut_milk',
  'cornstarch',
  'sun_dried_tomatoes',
  'onion',
  'garlic',
  'ginger',
  'baby_potatoes',
  'sweet_potato',
  'olive_oil',
  'sesame_oil',
  'tahini',
  'peanut_butter',
  'almonds',
  'soy_sauce',
  'honey',
  'maple_syrup',
  'curry_powder',
  'turmeric',
  'oregano',
  'chili_flakes',
  'cinnamon',
  'chia_seeds',
  'pumpkin_seeds',
]);

const FREEZER_DEFAULT_IDS = new Set(['shrimp', 'mixed_berries']);

export function getDefaultZone(ingredientId: string): StorageZone {
  if (FREEZER_DEFAULT_IDS.has(ingredientId)) return 'freezer';
  if (PANTRY_DEFAULT_IDS.has(ingredientId)) return 'pantry';
  return 'fridge';
}

export function getIngredient(ingredientId: string): Ingredient | undefined {
  return INGREDIENT_BY_ID[ingredientId];
}
