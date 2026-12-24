'use client';

import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastData {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

/** Floating pill toast notification. */
export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const toneStyle =
    toast.tone === 'error'
      ? 'bg-pink text-ink border border-ink/20'
      : toast.tone === 'success'
        ? 'bg-ink text-white'
        : 'bg-soft-circle text-ink border border-brand-surface';

  return (
    <div
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-md pointer-events-none flex justify-center"
      role="status"
      aria-live="polite"
      data-testid="vibe-toast"
    >
      <div
        className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-2.5 rounded-full shadow-toast ${toneStyle}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : toast.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-gold" aria-hidden="true" />
          ) : (
            <Info className="w-4 h-4 shrink-0 text-violet" aria-hidden="true" />
          )}
          <span className="text-xs sm:text-sm font-semibold truncate">{toast.message}</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="vibe-focus min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center opacity-80 hover:opacity-100 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
