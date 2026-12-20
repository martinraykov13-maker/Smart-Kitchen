import { Clock, Heart, Lock, Sparkles } from 'lucide-react';
import { GOAL_LABELS, getTotalTime } from '../../data/recipes';
import type { RecipeEntry } from '../../lib/recipes';
import { featureAvailable, upsellCopy } from '../../lib/tiers';
import { useAppStore } from '../../store/useAppStore';
import { useUiStore } from '../../store/useUiStore';
import { RecipeImage } from '../ui/RecipeImage';

interface RecipeCardProps {
  entry: RecipeEntry;
  onOpen: () => void;
}

/** Recipe discovery card with match score, fridge status and tier-aware nutrition. */
export function RecipeCard({ entry, onOpen }: RecipeCardProps) {
  const { recipe, availability } = entry;
  const tier = useAppStore((state) => state.tier);
  const savedIds = useAppStore((state) => state.savedRecipeIds);
  const toggleSavedRecipe = useAppStore((state) => state.toggleSavedRecipe);
  const openPricing = useUiStore((state) => state.openPricing);
  const saved = savedIds.includes(recipe.id);
  const macrosUnlocked = featureAvailable(tier, 'macros');
  const goalLabel = recipe.goalTags[0] ? GOAL_LABELS[recipe.goalTags[0]] : recipe.cuisine;

  return (
    <article className="group surface flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <div className="relative">
        <button type="button" onClick={onOpen} className="block w-full text-left" aria-label={`Open recipe ${recipe.title}`}>
          <RecipeImage
            src={recipe.image}
            alt={recipe.title}
            emoji={recipe.fallbackEmoji}
            gradient={recipe.gradient}
            className="h-44 w-full transition-transform duration-500 group-hover:scale-[1.02] sm:h-48"
            eager={false}
            sizeHint="(min-width: 1536px) 30vw, (min-width: 768px) 45vw, 100vw"
          />
        </button>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-sm backdrop-blur">
            <Clock className="h-3 w-3 text-slate-400" aria-hidden="true" />
            {getTotalTime(recipe)} min
          </span>
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-600 shadow-sm backdrop-blur">
            {recipe.difficulty}
          </span>
        </div>

        <button
          type="button"
          onClick={() => toggleSavedRecipe(recipe.id)}
          className={`absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-sm backdrop-blur transition active:scale-90 ${
            saved ? 'text-coral-500' : 'text-slate-400 hover:text-coral-500'
          }`}
          aria-label={saved ? `Remove ${recipe.title} from saved recipes` : `Save ${recipe.title}`}
          aria-pressed={saved}
        >
          <Heart className={`h-[18px] w-[18px] ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>

        {availability.expiringUsed.length > 0 && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
            Uses {availability.expiringUsed.length} expiring item{availability.expiringUsed.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="chip bg-sage-50 text-[11px] font-bold text-sage-700">{goalLabel}</span>
            <span className="truncate text-[11px] font-medium text-slate-400">{recipe.cuisine}</span>
          </div>
          <span
            className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-extrabold ${
              availability.matchPercent >= 80
                ? 'bg-sage-100 text-sage-800'
                : availability.matchPercent >= 50
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-100 text-slate-600'
            }`}
          >
            {availability.matchPercent}% match
          </span>
        </div>

        <button type="button" onClick={onOpen} className="mt-2 text-left">
          <h3 className="font-display text-[17px] font-extrabold leading-snug tracking-tight text-slate-900 transition group-hover:text-sage-800">
            {recipe.title}
          </h3>
        </button>
        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-500">{recipe.subtitle}</p>

        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>
              You have <strong className="font-bold text-slate-800">{availability.haveCount}</strong> of{' '}
              {availability.totalCount} ingredients
            </span>
            {availability.missing.length === 0 && <span className="font-bold text-sage-700">Ready to cook</span>}
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                availability.matchPercent >= 80 ? 'bg-sage-500' : availability.matchPercent >= 50 ? 'bg-amber-400' : 'bg-slate-300'
              }`}
              style={{ width: `${availability.matchPercent}%` }}
            />
          </div>
        </div>

        {availability.missing.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {availability.missing.slice(0, 3).map((item) => (
              <span key={item.ingredientId} className="chip border border-amber-200 bg-amber-50 text-[11px] font-medium capitalize text-amber-800">
                {item.ingredientId.replace(/_/g, ' ')}
              </span>
            ))}
            {availability.missing.length > 3 && (
              <span className="chip bg-slate-100 text-[11px] font-semibold text-slate-500">+{availability.missing.length - 3} more</span>
            )}
          </div>
        )}

        <div className="mt-auto pt-4">
          {macrosUnlocked ? (
            <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-50 px-2.5 py-2 text-center">
              {[
                ['kcal', recipe.nutrition.calories],
                ['Protein', `${recipe.nutrition.protein} g`],
                ['Carbs', `${recipe.nutrition.carbs} g`],
                ['Fat', `${recipe.nutrition.fat} g`],
              ].map(([label, value]) => (
                <div key={label as string}>
                  <p className="text-[11px] font-extrabold leading-tight text-slate-800">{value}</p>
                  <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                </div>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openPricing(upsellCopy('macros'))}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3 py-2.5 text-left transition hover:border-sage-300 hover:bg-sage-50"
            >
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Lock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Calories &amp; macros
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sage-700">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Pro
              </span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/** Loading placeholder used while the local generator "thinks". */
export function RecipeCardSkeleton() {
  return (
    <div className="surface overflow-hidden">
      <div className="skeleton h-44 w-full rounded-none sm:h-48" />
      <div className="space-y-3 p-4">
        <div className="flex justify-between gap-2">
          <div className="skeleton h-5 w-24 rounded-full" />
          <div className="skeleton h-5 w-20 rounded-full" />
        </div>
        <div className="skeleton h-5 w-4/5" />
        <div className="skeleton h-3.5 w-3/5" />
        <div className="skeleton h-1.5 w-full rounded-full" />
        <div className="flex gap-1.5">
          <div className="skeleton h-5 w-16 rounded-full" />
          <div className="skeleton h-5 w-20 rounded-full" />
        </div>
        <div className="skeleton h-10 w-full" />
      </div>
    </div>
  );
}
