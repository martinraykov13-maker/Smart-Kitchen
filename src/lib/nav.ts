import { CookingPot, Home, Refrigerator, ShoppingBasket, UserRound, type LucideIcon } from 'lucide-react';
import type { TabId } from '../types';

export interface NavItem {
  id: TabId;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', shortLabel: 'Home', description: "Today's kitchen overview", icon: Home },
  { id: 'fridge', label: 'My Fridge', shortLabel: 'Fridge', description: 'Track what you have', icon: Refrigerator },
  { id: 'recipes', label: 'Recipes & Plan', shortLabel: 'Recipes', description: 'Cook safe, plan the week', icon: CookingPot },
  { id: 'shopping', label: 'Shopping List', shortLabel: 'Shopping', description: 'Aisles, prices and stores', icon: ShoppingBasket },
  { id: 'profile', label: 'Profile & Plan', shortLabel: 'Profile', description: 'Safety, goals and subscription', icon: UserRound },
];

export function getNavItem(tab: TabId): NavItem {
  return NAV_ITEMS.find((item) => item.id === tab) ?? NAV_ITEMS[0];
}
