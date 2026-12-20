import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { formatEuro } from '../../lib/format';
import { useAppStore } from '../../store/useAppStore';
import type { SponsoredCard } from '../../types';

/**
 * Native "Sponsored Recommendation" card for the Free recipe feed.
 * It matches the recipe card layout, carries an honest "Sponsored" label and
 * never opens a pop-up, interstitial or auto-playing video.
 */
export function SponsoredFeedCard({ card }: { card: SponsoredCard }) {
  const addSponsoredProduct = useAppStore((state) => state.addSponsoredProduct);
  const [added, setAdded] = useState(false);

  function handleAdd() {
    const ok = addSponsoredProduct(card);
    if (ok) setAdded(true);
  }

  return (
    <article className="surface flex h-full flex-col overflow-hidden">
      <div className={`relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br sm:h-48 ${card.theme}`}>
        <div className="grain absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/40 blur-2xl" aria-hidden="true" />
        <span className="relative text-[76px] drop-shadow-sm" aria-hidden="true">
          {card.emoji}
        </span>
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 shadow-sm backdrop-blur">
          Sponsored
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold text-slate-600 shadow-sm backdrop-blur">
          Featured partner
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">{card.brand}</p>
        <h3 className="mt-1.5 font-display text-[17px] font-extrabold leading-snug tracking-tight text-slate-900">{card.title}</h3>
        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-500">{card.body}</p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="chip border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">{card.packLabel}</span>
          <span className="text-sm font-extrabold text-slate-800">{formatEuro(card.price)}</span>
        </div>

        <div className="mt-auto pt-4">
          <button
            type="button"
            onClick={handleAdd}
            disabled={added}
            className={`w-full ${added ? 'btn-soft' : 'btn-secondary'}`}
            aria-label={added ? `${card.productName} added to shopping list` : `Add ${card.productName} to shopping list`}
          >
            {added ? (
              <>
                <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                Added to shopping list
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {card.ctaLabel} · {formatEuro(card.price)}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
