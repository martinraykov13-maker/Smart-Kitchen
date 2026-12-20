import { create } from 'zustand';
import type { StorageZone } from '../types';
import type { QuickFilter } from '../lib/recipes';

export type RecipesTab = 'cook' | 'planner';

interface UiState {
  pricingOpen: boolean;
  pricingReason: string | null;
  openPricing: (reason?: string) => void;
  closePricing: () => void;

  recipeId: string | null;
  openRecipe: (recipeId: string) => void;
  closeRecipe: () => void;

  cookingRecipeId: string | null;
  cookingServings: number;
  startCooking: (recipeId: string, servings: number) => void;
  stopCooking: () => void;

  addItemOpen: boolean;
  addItemZone: StorageZone;
  openAddItem: (zone?: StorageZone) => void;
  closeAddItem: () => void;

  shoppingAddOpen: boolean;
  openShoppingAdd: () => void;
  closeShoppingAdd: () => void;

  scannerOpen: boolean;
  openScanner: () => void;
  closeScanner: () => void;

  memberEditorOpen: boolean;
  editingMemberId: string | null;
  openMemberEditor: (memberId?: string) => void;
  closeMemberEditor: () => void;

  recipesTab: RecipesTab;
  setRecipesTab: (tab: RecipesTab) => void;

  recipeQuickFilter: QuickFilter;
  setRecipeQuickFilter: (filter: QuickFilter) => void;

  recipesSearch: string;
  setRecipesSearch: (search: string) => void;

  sidebarMobileOpen: boolean;
  setSidebarMobileOpen: (open: boolean) => void;

  resetUi: () => void;
}

const initialUi = {
  pricingOpen: false,
  pricingReason: null as string | null,
  recipeId: null as string | null,
  cookingRecipeId: null as string | null,
  cookingServings: 2,
  addItemOpen: false,
  addItemZone: 'fridge' as StorageZone,
  shoppingAddOpen: false,
  scannerOpen: false,
  memberEditorOpen: false,
  editingMemberId: null as string | null,
  recipesTab: 'cook' as RecipesTab,
  recipeQuickFilter: 'all' as QuickFilter,
  recipesSearch: '',
  sidebarMobileOpen: false,
};

export const useUiStore = create<UiState>()((set) => ({
  ...initialUi,

  openPricing: (reason) => set({ pricingOpen: true, pricingReason: reason ?? null }),
  closePricing: () => set({ pricingOpen: false, pricingReason: null }),

  openRecipe: (recipeId) => set({ recipeId }),
  closeRecipe: () => set({ recipeId: null }),

  startCooking: (recipeId, servings) =>
    set({ cookingRecipeId: recipeId, cookingServings: Math.max(1, servings), recipeId: null }),
  stopCooking: () => set({ cookingRecipeId: null }),

  openAddItem: (zone = 'fridge') => set({ addItemOpen: true, addItemZone: zone }),
  closeAddItem: () => set({ addItemOpen: false }),

  openShoppingAdd: () => set({ shoppingAddOpen: true }),
  closeShoppingAdd: () => set({ shoppingAddOpen: false }),

  openScanner: () => set({ scannerOpen: true }),
  closeScanner: () => set({ scannerOpen: false }),

  openMemberEditor: (memberId) => set({ memberEditorOpen: true, editingMemberId: memberId ?? null }),
  closeMemberEditor: () => set({ memberEditorOpen: false, editingMemberId: null }),

  setRecipesTab: (tab) => set({ recipesTab: tab }),
  setRecipeQuickFilter: (filter) => set({ recipeQuickFilter: filter }),
  setRecipesSearch: (search) => set({ recipesSearch: search }),

  setSidebarMobileOpen: (open) => set({ sidebarMobileOpen: open }),

  resetUi: () => set({ ...initialUi }),
}));
