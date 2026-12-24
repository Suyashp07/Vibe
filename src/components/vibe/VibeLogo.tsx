'use client';

interface VibeLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'light';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<VibeLogoProps['size']>, string> = {
  sm: 'text-xl',
  md: 'text-xl sm:text-2xl',
  lg: 'text-2xl sm:text-3xl',
};

const DOT_CLASSES: Record<NonNullable<VibeLogoProps['size']>, string> = {
  sm: 'w-[5px] h-[5px] ml-[2px] mb-[3px]',
  md: 'w-[6px] h-[6px] ml-[2.5px] mb-[3.5px]',
  lg: 'w-[7px] h-[7px] ml-[3px] mb-[4px]',
};

/** Brand wordmark with solid violet/gold dot. */
export function VibeLogo({ size = 'md', tone = 'dark', className = '' }: VibeLogoProps) {
  const textColor = tone === 'light' ? 'text-white' : 'text-ink';
  const dotColor = tone === 'light' ? 'bg-gold' : 'bg-violet';

  return (
    <span
      className={`inline-flex items-baseline font-logo tracking-tight leading-none select-none whitespace-nowrap ${SIZE_CLASSES[size]} ${textColor} ${className}`}
    >
      <span>VIBE</span>
      <span
        aria-hidden="true"
        className={`inline-block rounded-full shrink-0 ${DOT_CLASSES[size]} ${dotColor}`}
      />
    </span>
  );
}
