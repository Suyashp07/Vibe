'use client';

import type { CSSProperties } from 'react';
import { vibeTheme } from '@/styles/theme';

interface ConfettiBurstProps {
  burstKey: number;
}

const PIECES = [
  { tx: '-56px', ty: '-52px', rot: '-28deg', color: vibeTheme.colors.violet, size: 'w-2.5 h-2.5 rounded-full' },
  { tx: '-26px', ty: '-68px', rot: '18deg', color: vibeTheme.colors.gold, size: 'w-3 h-2 rounded-sm' },
  { tx: '8px', ty: '-72px', rot: '-16deg', color: vibeTheme.colors.pink, size: 'w-2.5 h-2.5 rounded-full' },
  { tx: '38px', ty: '-58px', rot: '34deg', color: vibeTheme.colors.ink, size: 'w-3 h-2 rounded-sm' },
  { tx: '62px', ty: '-36px', rot: '-24deg', color: vibeTheme.colors.gold, size: 'w-2.5 h-2.5 rounded-full' },
  { tx: '-64px', ty: '-18px', rot: '26deg', color: vibeTheme.colors.pink, size: 'w-3 h-2 rounded-sm' },
  { tx: '58px', ty: '8px', rot: '-32deg', color: vibeTheme.colors.violet, size: 'w-2.5 h-2.5 rounded-full' },
  { tx: '-42px', ty: '18px', rot: '22deg', color: vibeTheme.colors.gold, size: 'w-3 h-2 rounded-sm' },
  { tx: '0px', ty: '-54px', rot: '42deg', color: vibeTheme.colors.brandSurface, size: 'w-2.5 h-2.5 rounded-full' },
  { tx: '24px', ty: '-40px', rot: '-14deg', color: vibeTheme.colors.pink, size: 'w-2.5 h-2.5 rounded-full' },
];

/** Fast tactile confetti burst for RSVP confirmations. */
export function ConfettiBurst({ burstKey }: ConfettiBurstProps) {
  if (burstKey <= 0) return null;

  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible z-20"
    >
      {PIECES.map((piece, idx) => (
        <span
          key={idx}
          className={`vibe-confetti-piece absolute ${piece.size}`}
          style={
            {
              backgroundColor: piece.color,
              '--tx': piece.tx,
              '--ty': piece.ty,
              '--rot': piece.rot,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
