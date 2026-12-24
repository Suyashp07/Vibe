'use client';

import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string | null;
  prefixText?: string;
}

/** Accessible text input with error, hint, prefix, and disabled states. */
export function Input({
  id,
  label,
  hideLabel = false,
  hint,
  error,
  prefixText,
  disabled = false,
  className = '',
  ...rest
}: InputProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : 'block text-xs font-semibold text-ink'}
      >
        {label}
      </label>
      <div className="relative flex items-center">
        {prefixText ? (
          <span className="absolute left-4 text-sm font-semibold text-ink-secondary select-none pointer-events-none">
            {prefixText}
          </span>
        ) : null}
        <input
          id={id}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={`vibe-focus w-full min-h-[48px] py-3 rounded-input bg-card border text-sm text-ink placeholder:text-ink-secondary/60 transition-colors disabled:opacity-50 disabled:bg-page disabled:cursor-not-allowed ${
            prefixText ? 'pl-14 pr-4' : 'px-4'
          } ${
            error
              ? 'border-ink bg-pink/20'
              : 'border-brand-surface focus:border-violet'
          } ${className}`}
          {...rest}
        />
      </div>
      {error ? (
        <p className="text-xs font-semibold text-ink" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-ink-secondary">{hint}</p>
      ) : null}
    </div>
  );
}

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string | null;
}

/** Accessible multiline textarea with error, hint, and disabled states. */
export function TextArea({
  id,
  label,
  hideLabel = false,
  hint,
  error,
  disabled = false,
  className = '',
  ...rest
}: TextAreaProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : 'block text-xs font-semibold text-ink'}
      >
        {label}
      </label>
      <textarea
        id={id}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        className={`vibe-focus w-full p-4 rounded-input bg-card border text-sm text-ink placeholder:text-ink-secondary/60 leading-relaxed transition-colors disabled:opacity-50 disabled:bg-page disabled:cursor-not-allowed ${
          error
            ? 'border-ink bg-pink/20'
            : 'border-brand-surface focus:border-violet'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs font-semibold text-ink" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-ink-secondary">{hint}</p>
      ) : null}
    </div>
  );
}
