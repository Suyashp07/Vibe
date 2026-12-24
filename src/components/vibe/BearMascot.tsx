'use client';

import { useEffect, useState } from 'react';
import { vibeTheme } from '@/styles/theme';
import { Button } from './Button';

export const BEAR_LOADING_SEQUENCE = [
  {
    key: 'front',
    src: '/assets/aistudio/bear-front_2ff23480.png',
    alt: 'Milo the Vibe bear mascot facing front',
  },
  {
    key: 'right',
    src: '/assets/aistudio/bear-right_ba3ca98b.png',
    alt: 'Milo the Vibe bear mascot facing right',
  },
  {
    key: 'back',
    src: '/assets/aistudio/bear-back_7f1c6909.png',
    alt: 'Milo the Vibe bear mascot facing back',
  },
  {
    key: 'left',
    src: '/assets/aistudio/bear-left_20e1f6e2.png',
    alt: 'Milo the Vibe bear mascot facing left',
  },
] as const;

interface BearLoaderProps {
  label?: string;
  size?: 'md' | 'lg';
}

/** Animated 4-frame Milo bear loader with reduced-motion fallback. */
export function BearLoader({ label = 'Setting the vibe...', size = 'md' }: BearLoaderProps) {
  const [tick, setTick] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(media.matches);
    updatePreference();
    media.addEventListener('change', updatePreference);
    return () => media.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setTick((prev) => (prev + 1) % BEAR_LOADING_SEQUENCE.length);
    }, vibeTheme.motion.bearFrameMs);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  const activeIndex = reducedMotion ? 0 : tick % BEAR_LOADING_SEQUENCE.length;
  const activeFrame = BEAR_LOADING_SEQUENCE[activeIndex];
  const boxClass = size === 'lg' ? 'w-32 h-32' : 'w-24 h-24';
  const shadowClass = size === 'lg' ? 'w-28 h-4' : 'w-20 h-3';

  return (
    <div
      className="flex flex-col items-center justify-center bg-page rounded-card py-10 px-6 select-none"
      role="status"
      aria-live="polite"
      data-testid="bear-loader"
      data-frame={activeFrame.key}
      data-reduced-motion={String(reducedMotion)}
    >
      <div className={`relative ${boxClass} flex items-center justify-center`}>
        {BEAR_LOADING_SEQUENCE.map((frame, index) => (
          <img
            key={frame.key}
            src={frame.src}
            alt={index === activeIndex ? frame.alt : ''}
            aria-hidden={index !== activeIndex}
            className={
              index === activeIndex
                ? 'block w-full h-full object-contain pointer-events-none'
                : 'hidden'
            }
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className={`${shadowClass} -mt-1 rounded-full bg-card shadow-[0_4px_0_var(--vibe-brand-surface)]`}
      />
      {label ? (
        <p className="mt-4 text-sm font-semibold text-ink-secondary text-center">{label}</p>
      ) : null}
    </div>
  );
}

interface BearStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  testId?: string;
}

/** Empty state featuring Milo the bear mascot. */
export function BearEmptyState({
  title,
  description,
  actionLabel,
  onAction,
  testId = 'bear-empty-state',
}: BearStateProps) {
  const frontBear = BEAR_LOADING_SEQUENCE[0];
  return (
    <div
      className="flex flex-col items-center justify-center text-center py-12 px-6 bg-card rounded-card vibe-shadow-card"
      data-testid={testId}
    >
      <div className="relative w-24 h-24 rounded-full bg-soft-circle flex items-center justify-center p-2">
        <img
          src={frontBear.src}
          alt={frontBear.alt}
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>
      <h3 className="mt-5 font-display text-xl text-ink leading-tight text-balance">
        {title}
      </h3>
      <p className="mt-2 text-sm text-ink-secondary max-w-sm leading-relaxed">{description}</p>
      {actionLabel && onAction ? (
        <Button onClick={onAction} variant="violet" className="mt-6">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

/** Success state featuring Milo the bear mascot on lavender surface. */
export function BearSuccessState({
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  testId = 'bear-success-state',
}: BearStateProps) {
  const frontBear = BEAR_LOADING_SEQUENCE[0];
  return (
    <div
      className="flex flex-col items-center justify-center text-center py-12 px-6 bg-brand-surface rounded-card"
      data-testid={testId}
    >
      <div className="relative w-32 h-32 rounded-full bg-soft-circle flex items-center justify-center p-3">
        <img
          src={frontBear.src}
          alt={frontBear.alt}
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>
      <div
        aria-hidden="true"
        className="w-24 h-3 -mt-2 rounded-full bg-card shadow-[0_3px_0_rgba(36,17,63,0.12)]"
      />
      <h2 className="mt-6 font-display text-2xl sm:text-3xl text-ink leading-tight text-balance">
        {title}
      </h2>
      <p className="mt-3 text-sm sm:text-base text-ink/85 max-w-md leading-relaxed">
        {description}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {actionLabel && onAction ? (
          <Button onClick={onAction} variant="primary" size="lg">
            {actionLabel}
          </Button>
        ) : null}
        {secondaryLabel && onSecondary ? (
          <Button onClick={onSecondary} variant="white" size="lg">
            {secondaryLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** Error state with retry action. */
export function BearErrorState({
  title,
  description,
  actionLabel = 'Try again',
  onAction,
  testId = 'bear-error-state',
}: BearStateProps) {
  return (
    <div
      className="flex flex-col items-center justify-center text-center py-10 px-6 bg-pink/40 border border-pink rounded-card"
      role="alert"
      data-testid={testId}
    >
      <h3 className="font-display text-lg text-ink">{title}</h3>
      <p className="mt-2 text-sm text-ink/85 max-w-sm leading-relaxed">{description}</p>
      {onAction ? (
        <Button onClick={onAction} variant="primary" className="mt-5">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
