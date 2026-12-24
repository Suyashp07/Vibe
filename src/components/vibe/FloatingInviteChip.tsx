'use client';

interface FloatingInviteChipProps {
  text: string;
  tone?: 'gold' | 'white' | 'pink' | 'violet';
  rotateClass?: string;
  className?: string;
}

const CHIP_TONES: Record<NonNullable<FloatingInviteChipProps['tone']>, string> = {
  gold: 'bg-gold text-ink',
  white: 'bg-card text-ink',
  pink: 'bg-pink text-ink',
  violet: 'bg-violet text-white',
};

/** Rotated sticker badge used on hero cards and editorial layouts. */
export function FloatingInviteChip({
  text,
  tone = 'gold',
  rotateClass = '-rotate-3',
  className = '',
}: FloatingInviteChipProps) {
  return (
    <span
      className={`vibe-shadow-sticker inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold leading-none whitespace-nowrap select-none ${CHIP_TONES[tone]} ${rotateClass} ${className}`}
    >
      {text}
    </span>
  );
}
