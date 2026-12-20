import { NAV_ITEMS } from '../../lib/nav';
import { useAppStore } from '../../store/useAppStore';

/** Mobile bottom navigation with the five core sections. */
export function BottomNav() {
  const activeTab = useAppStore((state) => state.activeTab);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  return (
    <nav
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 backdrop-blur-md lg:hidden"
      aria-label="Primary"
    >
      <div className="mx-auto grid h-[64px] max-w-lg grid-cols-5 px-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1.5 transition-colors ${
                active ? 'text-sage-700' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <span
                className={`grid h-8 w-12 place-items-center rounded-full transition-all duration-200 ${
                  active ? 'bg-sage-100' : 'bg-transparent'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
              </span>
              <span className={`max-w-full truncate text-[10px] leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
