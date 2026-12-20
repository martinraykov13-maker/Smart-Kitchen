import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Crown } from 'lucide-react';
import { TIER_ORDER, TIER_PLANS } from '../../lib/tiers';
import { useAppStore } from '../../store/useAppStore';
import type { Tier } from '../../types';

export function tierBadgeClass(tier: Tier): string {
  if (tier === 'pro') return 'bg-sage-100 text-sage-800';
  if (tier === 'ultra') return 'bg-amber-100 text-amber-800';
  return 'bg-slate-100 text-slate-700';
}

/** Demo-only plan switcher in the top bar. It never charges or changes real billing. */
export function TierSwitcher() {
  const tier = useAppStore((state) => state.tier);
  const setTier = useAppStore((state) => state.setTier);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-1.5 pl-2 pr-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 sm:pl-3"
      >
        <span className="hidden text-[10px] font-bold uppercase tracking-wider text-slate-400 xl:inline">Demo tier</span>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tierBadgeClass(tier)}`}>
          {TIER_PLANS[tier].name}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Demo tier switcher"
          className="absolute right-0 z-50 mt-2 w-[290px] overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lift animate-slide-up"
        >
          <div className="flex items-center gap-2 px-2.5 pb-2 pt-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-sage-50 text-sage-700">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold text-slate-900">Demo tier switcher</p>
              <p className="text-[11px] text-slate-500">Preview every feature instantly.</p>
            </div>
          </div>
          <div className="space-y-1">
            {TIER_ORDER.map((option) => {
              const plan = TIER_PLANS[option];
              const active = option === tier;
              return (
                <button
                  key={option}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    setTier(option);
                    setOpen(false);
                  }}
                  className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition ${
                    active ? 'bg-sage-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                      active ? 'border-sage-600 bg-sage-600 text-white' : 'border-slate-300 bg-white text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">{plan.name}</span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {plan.priceMonthly === 0 ? '€0' : `€${plan.priceMonthly.toFixed(2)}/mo`}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">{plan.tagline}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="border-t border-slate-100 px-2.5 py-2 text-[10px] leading-relaxed text-slate-400">
            Preview only. No payment is taken and your safety profile stays unchanged.
          </p>
        </div>
      )}
    </div>
  );
}
