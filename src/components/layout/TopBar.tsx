import { Plus, ScanLine } from 'lucide-react';
import { getNavItem } from '../../lib/nav';
import { upsellCopy, featureAvailable } from '../../lib/tiers';
import { initials } from '../../lib/format';
import { useAppStore } from '../../store/useAppStore';
import { useUiStore } from '../../store/useUiStore';
import { TierSwitcher } from './TierSwitcher';

/** Sticky quick-action bar. Mobile shows compact icons; desktop shows labels. */
export function TopBar() {
  const activeTab = useAppStore((state) => state.activeTab);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const tier = useAppStore((state) => state.tier);
  const name = useAppStore((state) => state.profile.name);
  const openAddItem = useUiStore((state) => state.openAddItem);
  const openScanner = useUiStore((state) => state.openScanner);
  const openPricing = useUiStore((state) => state.openPricing);
  const navItem = getNavItem(activeTab);

  function handleScan() {
    if (featureAvailable(tier, 'scanner')) {
      openScanner();
    } else {
      openPricing(upsellCopy('scanner'));
    }
  }

  return (
    <header className="pt-safe sticky top-0 z-30 border-b border-slate-200/70 bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1480px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {/* Mobile brand slot */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex min-w-0 items-center gap-2.5 rounded-xl text-left lg:hidden"
            aria-label="[App Name] home"
          >
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-dashed border-sage-300 bg-sage-50 text-[7px] font-bold uppercase leading-[1.1] tracking-wider text-sage-700"
              aria-label="[Logo Placeholder]"
            >
              Logo
            </span>
            <span className="truncate font-display text-[15px] font-extrabold tracking-tight text-slate-900">[App Name]</span>
          </button>

          {/* Desktop page heading */}
          <div className="hidden min-w-0 lg:block">
            <h1 className="truncate font-display text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
              {navItem.label}
            </h1>
            <p className="mt-0.5 truncate text-xs text-slate-500">{navItem.description}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={handleScan}
            className="icon-btn hidden h-9 w-9 min-[390px]:inline-flex sm:w-auto sm:px-3"
            aria-label={featureAvailable(tier, 'scanner') ? 'Open AI fridge scanner' : 'AI fridge scanner — view Ultra plans'}
            title="AI fridge & receipt scanner"
          >
            <ScanLine className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="hidden text-xs font-semibold sm:inline">Scan</span>
            {!featureAvailable(tier, 'scanner') && <span className="hidden text-[10px] font-bold text-amber-600 sm:inline">Ultra</span>}
          </button>

          <button
            type="button"
            onClick={() => openAddItem('fridge')}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-sage-600 px-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-sage-700 active:scale-95 sm:px-3.5"
            aria-label="Add an item to your fridge"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">Add item</span>
          </button>

          <TierSwitcher />

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="ml-0.5 hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-sage-100 text-xs font-extrabold text-sage-800 ring-2 ring-white transition hover:bg-sage-200 sm:grid"
            aria-label="Open profile"
            title={name ? `${name} · Profile & Plan` : 'Profile & Plan'}
          >
            {initials(name || 'Guest')}
          </button>
        </div>
      </div>
    </header>
  );
}
