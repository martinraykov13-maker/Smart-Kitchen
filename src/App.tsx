import { useEffect } from 'react';
import { AppShell } from './components/layout/AppShell';
import { MemberEditorModal } from './components/household/MemberEditorModal';
import { Onboarding } from './components/onboarding/Onboarding';
import { PricingModal } from './components/pricing/PricingModal';
import { CookingMode } from './components/recipes/CookingMode';
import { RecipeDetailModal } from './components/recipes/RecipeDetailModal';
import { ScannerModal } from './components/scanner/ScannerModal';
import { AddFridgeItemModal } from './components/fridge/AddFridgeItemModal';
import { ShoppingAddModal } from './components/shopping/ShoppingAddModal';
import { Toasts } from './components/ui/Toasts';
import { FridgePage } from './pages/FridgePage';
import { HomePage } from './pages/HomePage';
import { ProfilePage } from './pages/ProfilePage';
import { RecipesPage } from './pages/RecipesPage';
import { ShoppingPage } from './pages/ShoppingPage';
import { useAppStore } from './store/useAppStore';
import type { TabId } from './types';

const TABS: TabId[] = ['home', 'fridge', 'recipes', 'shopping', 'profile'];

export default function App() {
  const isOnboarded = useAppStore((state) => state.isOnboarded);
  const activeTab = useAppStore((state) => state.activeTab);
  const syncWeek = useAppStore((state) => state.syncWeek);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  // PWA shortcuts / deep links: /?tab=fridge opens the right section after onboarding.
  useEffect(() => {
    syncWeek();
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab && TABS.includes(tab as TabId)) {
      setActiveTab(tab as TabId);
    }
    // Run once on first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab]);

  if (!isOnboarded) {
    return (
      <>
        <Onboarding />
        <Toasts />
      </>
    );
  }

  return (
    <>
      <AppShell>
        {activeTab === 'home' && <HomePage />}
        {activeTab === 'fridge' && <FridgePage />}
        {activeTab === 'recipes' && <RecipesPage />}
        {activeTab === 'shopping' && <ShoppingPage />}
        {activeTab === 'profile' && <ProfilePage />}
      </AppShell>

      <PricingModal />
      <RecipeDetailModal />
      <CookingMode />
      <AddFridgeItemModal />
      <ShoppingAddModal />
      <ScannerModal />
      <MemberEditorModal />
      <Toasts />
    </>
  );
}
