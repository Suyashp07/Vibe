'use client';

import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  testId?: string;
}

/** Mobile bottom sheet / desktop modal with Escape close and drag handle. */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
  testId = 'bottom-sheet',
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bottom-sheet-title"
      data-testid={testId}
    >
      <button
        type="button"
        aria-label="Close sheet backdrop"
        onClick={onClose}
        className="absolute inset-0 w-full h-full cursor-default"
        tabIndex={-1}
      />

      <div className="relative z-10 w-full sm:max-w-lg bg-card rounded-t-sheet sm:rounded-sheet p-6 sm:p-8 max-h-[88dvh] overflow-y-auto shadow-sheet space-y-6">
        <div
          aria-hidden="true"
          className="sm:hidden w-12 h-1.5 rounded-full bg-brand-surface mx-auto -mt-2 mb-2"
        />

        <div className="flex items-center justify-between gap-4">
          <h2
            id="bottom-sheet-title"
            className="font-display text-xl text-ink leading-tight"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="vibe-focus min-w-[44px] min-h-[44px] rounded-full bg-page text-ink flex items-center justify-center hover:bg-soft-circle cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
}
