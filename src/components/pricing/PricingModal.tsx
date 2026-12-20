import { useEffect, useState } from 'react';
import { Check, Crown, Leaf, Minus, ShieldCheck, Sparkles, X } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { TIER_ORDER, TIER_PLANS, type TierPlan } from '../../lib/tiers';
import { useAppStore } from '../../store/useAppStore';
import { useUiStore } from '../../store/useUiStore';
import type { Tier } from '../../types';
import { tierBadgeClass } from '../layout/TierSwitcher';

type Billing = 'monthly' | 'yearly';

export function planPriceLabel(plan: TierPlan, billing: Billing): { main: string; sub: string } {
  if (plan.priceMonthly === 0) return { main: '€0', sub: 'Free forever' };
  if (billing === 'monthly') return { main: `€${plan.priceMonthly.toFixed(2)}`, sub: 'per month' };
  return {
    main: `€${plan.priceYearly.toFixed(2)}`,
    sub: `per year · €${plan.monthlyEquivalentYearly.toFixed(2)}/mo`,
  };
}

/** Plan comparison modal. Switching is a demo action; it never charges money. */
export function PricingModal() {
  const open = useUiStore((state) => state.pricingOpen);
  const reason = useUiStore((state) => state.pricingReason);
  const closePricing = useUiStore((state) => state.closePricing);
  const tier = useAppStore((state) => state.tier);
  const setTier = useAppStore((state) => state.setTier);
  const [billing, setBilling] = useState<Billing>('monthly');

  useEffect(() => {
    if (open) setBilling('monthly');
  }, [open]);

  function choose(plan: Tier) {
    if (plan === tier) return;
    setTier(plan);
    closePricing();
  }

  return (
    <Modal open={open} onClose={closePricing} hideHeader size="full" ariaLabel="Plans and pricing" bodyClassName="bg-slate-50/60">
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-sage-50 via-white to-transparent" aria-hidden="true" />

        <div className="relative px-4 pb-8 pt-6 sm:px-8 sm:pt-8">
          <button
            type="button"
            onClick={closePricing}
            className="icon-btn absolute right-3 top-3 bg-white/80 sm:right-5 sm:top-5"
            aria-label="Close plans"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mx-auto max-w-2xl text-center">
            <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-sage-600 text-white shadow-glow">
              <Crown className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="eyebrow">Plans &amp; pricing</p>
            <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Safety is free. Upgrade for convenience.
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
              Every allergy, intolerance, medical diet and custom exclusion stays unlocked on every plan. Paid tiers add
              automation, nutrition, budget tools and household features.
            </p>
          </div>

          {reason && (
            <div className="mx-auto mt-5 flex max-w-2xl items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <p className="leading-relaxed">{reason}</p>
            </div>
          )}

          <div className="mt-6 flex justify-center">
            <div className="inline-flex rounded-full border border-slate-200 bg-white p-1 shadow-sm" role="group" aria-label="Billing period">
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                aria-pressed={billing === 'monthly'}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  billing === 'monthly' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBilling('yearly')}
                aria-pressed={billing === 'yearly'}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                  billing === 'yearly' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Yearly
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${billing === 'yearly' ? 'bg-sage-400/20 text-sage-200' : 'bg-sage-100 text-sage-700'}`}>
                  Save 25%
                </span>
              </button>
            </div>
          </div>

          <div className="mx-auto mt-6 grid max-w-6xl items-stretch gap-4 lg:grid-cols-3">
            {TIER_ORDER.map((tierId) => {
              const plan = TIER_PLANS[tierId];
              const isCurrent = tierId === tier;
              const price = planPriceLabel(plan, billing);
              return (
                <article
                  key={plan.id}
                  className={`relative flex flex-col rounded-3xl border bg-white p-5 shadow-card transition sm:p-6 ${
                    plan.highlight
                      ? 'border-sage-500 ring-2 ring-sage-500/15 lg:-translate-y-1'
                      : 'border-slate-200'
                  }`}
                >
                  {plan.highlight && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-sage-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                      Most popular
                    </span>
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-xl font-extrabold tracking-tight text-slate-900">{plan.name}</h3>
                        {isCurrent && (
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${tierBadgeClass(tierId)}`}>
                            Current
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">{plan.audience}</p>
                    </div>
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${plan.ads ? 'bg-slate-100 text-slate-500' : 'bg-sage-50 text-sage-700'}`}>
                      {plan.ads ? <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" /> : <Leaf className="h-[18px] w-[18px]" aria-hidden="true" />}
                    </span>
                  </div>

                  <div className="mt-5 flex items-end gap-2">
                    <span className="font-display text-[38px] font-extrabold leading-none tracking-tight text-slate-900">{price.main}</span>
                    <span className="pb-1 text-xs font-medium text-slate-500">{price.sub}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-700">{plan.tagline}</p>

                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => choose(tierId)}
                    className={`mt-5 w-full ${
                      isCurrent ? 'btn-secondary' : plan.highlight ? 'btn-primary' : tierId === 'ultra' ? 'btn-amber' : 'btn-secondary'
                    } py-3`}
                  >
                    {isCurrent ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Your current plan
                      </>
                    ) : (
                      plan.cta
                    )}
                  </button>

                  <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                    {plan.features.map((feature) => (
                      <div key={feature} className="flex items-start gap-2.5">
                        <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-sage-100 text-sage-700">
                          <Check className="h-2.5 w-2.5" strokeWidth={3.5} aria-hidden="true" />
                        </span>
                        <span className="text-[13px] leading-relaxed text-slate-600">{feature}</span>
                      </div>
                    ))}
                  </div>

                  {plan.notIncluded && plan.notIncluded.length > 0 && (
                    <div className="mt-4 space-y-1.5 rounded-2xl bg-slate-50 px-3.5 py-3">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Not included on Free</p>
                      {plan.notIncluded.map((feature) => (
                        <div key={feature} className="flex items-start gap-2 text-xs leading-relaxed text-slate-400">
                          <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{feature}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <div className="mx-auto mt-6 flex max-w-4xl flex-col items-center gap-3 text-center">
            <div className="inline-flex items-start gap-2 rounded-2xl border border-sage-200 bg-sage-50 px-4 py-3 text-left text-xs leading-relaxed text-sage-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sage-700" aria-hidden="true" />
              <span>
                <strong className="font-bold">Our safety promise:</strong> allergies, intolerances, medical diets and custom
                exclusions are never limited, never advertised against and never placed behind a paywall.
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              Demo checkout: selecting a plan only previews that tier in this app. No payment is taken and no subscription
              is created. Connect Stripe or RevenueCat for production billing.
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
