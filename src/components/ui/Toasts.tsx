import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { ToastMessage } from '../../types';

const TONE_STYLES: Record<ToastMessage['tone'], { wrapper: string; icon: JSX.Element }> = {
  success: {
    wrapper: 'border-sage-200 bg-white text-slate-800',
    icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-sage-600" aria-hidden="true" />,
  },
  info: {
    wrapper: 'border-slate-200 bg-white text-slate-800',
    icon: <Info className="h-5 w-5 shrink-0 text-sky-600" aria-hidden="true" />,
  },
  warning: {
    wrapper: 'border-terracotta-200 bg-terracotta-50 text-slate-800',
    icon: <AlertTriangle className="h-5 w-5 shrink-0 text-terracotta-600" aria-hidden="true" />,
  },
  error: {
    wrapper: 'border-coral-200 bg-coral-50 text-slate-800',
    icon: <AlertCircle className="h-5 w-5 shrink-0 text-coral-600" aria-hidden="true" />,
  },
};

export function Toasts() {
  const toasts = useAppStore((state) => state.toasts);
  const dismissToast = useAppStore((state) => state.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-24 z-[90] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end lg:bottom-6"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const tone = TONE_STYLES[toast.tone];
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border px-4 py-3 shadow-lift animate-slide-up sm:w-auto sm:min-w-[300px] sm:max-w-sm ${tone.wrapper}`}
          >
            {tone.icon}
            <p className="min-w-0 flex-1 text-sm font-medium leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="-mr-1 -mt-0.5 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
