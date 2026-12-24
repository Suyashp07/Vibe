'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'violet' | 'secondary' | 'text' | 'white';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-ink text-white hover:bg-ink-hover shadow-btn-primary active:scale-[0.98]',
  violet:
    'bg-violet text-white hover:bg-violet-hover shadow-btn-violet active:scale-[0.98]',
  secondary:
    'bg-soft-circle text-ink hover:bg-brand-surface active:scale-[0.98]',
  white:
    'bg-card text-ink hover:bg-soft-circle shadow-btn-white active:scale-[0.98]',
  text:
    'bg-transparent text-ink hover:text-violet',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-4 py-2 text-xs',
  md: 'min-h-[46px] px-6 py-2.5 text-sm',
  lg: 'min-h-[54px] px-8 py-3.5 text-base',
};

/** Pill button primitive with loading and disabled states. */
export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`vibe-focus inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap shrink-0 transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
