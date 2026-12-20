import { ChevronLeft, ChevronRight, Crown, Leaf, ShieldCheck, Sparkles } from 'lucide-react';
import { NAV_ITEMS } from '../../lib/nav';
import { TIER_PLANS, featureAvailable } from '../../lib/tiers';
import { useAppStore } from '../../store/useAppStore';
import { useUiStore } from '../../store/useUiStore';
import { tierBadgeClass } from './TierSwitcher';

/** Desktop sidebar: collapsible, with the exact same five sections as the mobile bar. */
export function Sidebar() {
  const activeTab = useAppStore((state) => state.activeTab);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const collapsed = useAppStore((state) => state.sidebarCollapsed);
  const setCollapsed = useAppStore((state) => state.setSidebarCollapsed);
  const fridgeCount = useAppStore((state) => state.fridge.length);
  const uncheckedShopping = useAppStore((state) => state.shopping.filter((item) => !item.checked).length);
  const tier = useAppStore((state) => state.tier);
  const openPricing = useUiStore((state) => state.openPricing);
  const plan = TIER_PLANS[tier];

  return (
    <aside
      className="fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-slate-200/80 bg-white transition-[width] duration-300 lg:flex"
      style={{ width: collapsed ? 84 : 272 }}
      aria-label="Main navigation"
    >
      {/* Brand slot — replace with your own name and logo later. */}
      <div className={`flex h-[76px] shrink-0 items-center border-b border-slate-100 ${collapsed ? 'justify-center px-2' : 'justify-between px-5'}`}>
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex min-w-0 items-center gap-3 rounded-xl text-left"
          title="[App Name]"
        >
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-dashed border-sage-300 bg-sage-50 text-[8px] font-bold uppercase leading-[1.1] tracking-wider text-sage-700"
            aria-label="[Logo Placeholder]"
          >
            Logo
          </span>
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate font-display text-[15px] font-extrabold tracking-tight text-slate-900">[App Name]</span>
              <span className="mt-0.5 block text-[11px] font-medium text-slate-400">Smart kitchen</span>
            </span>
          )}
        </button>
        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="icon-btn h-8 w-8"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="mx-auto mt-3 grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label="Expand sidebar"
          title="Expand sidebar"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}

      <nav className={`flex-1 space-y-1.5 overflow-y-auto py-5 ${collapsed ? 'px-3' : 'px-4'}`}>
        {!collapsed && <p className="eyebrow mb-2 px-3">Kitchen</p>}
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeTab;
          const badge = item.id === 'fridge' ? fridgeCount : item.id === 'shopping' && uncheckedShopping > 0 ? uncheckedShopping : null;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
              className={`group relative flex w-full items-center gap-3 rounded-2xl py-3 text-left transition-all duration-200 ${
                collapsed ? 'justify-center px-0' : 'px-3'
              } ${active ? 'bg-sage-50 text-sage-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              {active && <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-sage-600" aria-hidden="true" />}
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition ${
                  active ? 'bg-sage-600 text-white shadow-sm' : 'bg-slate-100/80 text-slate-500 group-hover:bg-white group-hover:text-slate-700'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{item.label}</span>
                  </span>
                  {badge !== null && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-white text-sage-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </>
              )}
              {collapsed && badge !== null && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-sage-500 ring-2 ring-white" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </nav>

      <div className={`shrink-0 border-t border-slate-100 ${collapsed ? 'px-3 py-4' : 'p-4'}`}>
        {collapsed ? (
          <button
            type="button"
            onClick={() => openPricing()}
            className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-sage-50 text-sage-700 transition hover:bg-sage-100"
            aria-label={`Current plan: ${plan.name}. View plans`}
            title={`${plan.name} plan`}
          >
            <Crown className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Your plan
              </span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tierBadgeClass(tier)}`}>{plan.name}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">{plan.tagline}</p>
            <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-sage-600" aria-hidden="true" />
              Safety always free
              {featureAvailable(tier, 'ad_free') && (
                <>
                  <span className="text-slate-300">·</span>
                  <Leaf className="h-3.5 w-3.5 text-sage-600" aria-hidden="true" />
                  Ad-free
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => openPricing()}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-sage-200 bg-white px-3 py-2 text-xs font-bold text-sage-700 transition hover:bg-sage-50"
            >
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              {tier === 'ultra' ? 'Compare plans' : 'View plans & upgrade'}
            </button>
          </div>
        )}
        {!collapsed && (
          <p className="mt-3 text-center text-[10px] leading-relaxed text-slate-400">
            Preview build · no real payments
          </p>
        )}
      </div>
    </aside>
  );
}
