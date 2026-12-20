import { ShieldAlert } from 'lucide-react';

export const MEDICAL_DISCLAIMER =
  'This app strictly filters recipes based on your selected allergies and conditions, but AI-generated content is for informational purposes only and is not medical advice. Always double-check physical product packaging and labels for trace allergens.';

interface MedicalDisclaimerProps {
  compact?: boolean;
  className?: string;
}

/** Calm, always-visible safety disclaimer. Never hidden behind a paywall. */
export function MedicalDisclaimer({ compact = false, className = '' }: MedicalDisclaimerProps) {
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 text-slate-600 ${
        compact ? 'px-3.5 py-3' : 'px-4 py-3.5 sm:px-5'
      } ${className}`}
      role="note"
    >
      <ShieldAlert className={`${compact ? 'h-4 w-4' : 'h-5 w-5'} mt-0.5 shrink-0 text-slate-400`} aria-hidden="true" />
      <p className={`${compact ? 'text-xs' : 'text-xs sm:text-[13px]'} leading-relaxed`}>
        <span className="font-semibold text-slate-700">Health &amp; allergy note: </span>
        {MEDICAL_DISCLAIMER}
      </p>
    </div>
  );
}
