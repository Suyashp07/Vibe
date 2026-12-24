'use client';

import type { ReactNode } from 'react';

export type StatusPillTone = 'pink' | 'white' | 'violet' | 'soft' | 'dark' | 'gold';

interface StatusPillProps {
  tone?: StatusPillTone;
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<StatusPillTone, string> = {
  pink: 'bg-pink text-ink',
  white: 'bg-card text-ink',
  violet: 'bg-violet text-white',
  soft: 'bg-soft-circle text-ink',
  dark: 'bg-ink text-white',
  gold: 'bg-gold text-ink',
};

/** Compact pill badge for event/RSVP/user statuses. */
export function StatusPill({ tone = 'pink', children, className = '' }: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold leading-none whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
