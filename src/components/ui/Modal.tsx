import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

const SIZE_CLASS: Record<ModalSize, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-xl',
  lg: 'sm:max-w-3xl',
  xl: 'sm:max-w-5xl',
  full: 'sm:max-w-6xl',
};

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  description?: string;
  size?: ModalSize;
  footer?: ReactNode;
  hideHeader?: boolean;
  ariaLabel?: string;
  bodyClassName?: string;
}

/** Accessible, mobile-first sheet that becomes a centred dialog on larger screens. */
export function Modal({
  open,
  onClose,
  children,
  title,
  description,
  size = 'md',
  footer,
  hideHeader = false,
  ariaLabel,
  bodyClassName = '',
}: ModalProps) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel ?? title ?? 'Dialog'}
    >
      <button
        type="button"
        aria-label="Close dialog"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-slate-900/45 backdrop-blur-[2px] animate-fade-in"
      />
      <div
        className={`relative z-10 flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/70 bg-white shadow-2xl animate-slide-up sm:rounded-3xl ${SIZE_CLASS[size]}`}
      >
        {!hideHeader && (title || description) && (
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="min-w-0">
              {title && (
                <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">{title}</h2>
              )}
              {description && <p className="mt-1 text-sm leading-relaxed text-slate-500">{description}</p>}
            </div>
            <button type="button" onClick={onClose} className="icon-btn -mr-1.5 -mt-1.5" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className={`thin-scrollbar min-h-0 flex-1 overflow-y-auto ${bodyClassName}`}>{children}</div>
        {footer && (
          <div className="border-t border-slate-100 bg-white/95 px-5 py-4 sm:px-6">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}
