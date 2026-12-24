'use client';

import { useEffect, useState } from 'react';
import { vibeTheme } from '@/styles/theme';
import { BEAR_LOADING_SEQUENCE } from './BearMascot';
import { Button } from './Button';
import { VibeLogo } from './VibeLogo';

interface SplashScreenProps {
  onContinue: () => void;
  onSignIn: () => void;
}

interface SplashSticker {
  id: string;
  label: string;
  src: string;
  baseTiltDeg: number;
  positionClass: string;
}

const SPLASH_STICKERS: SplashSticker[] = [
  {
    id: 'house-party',
    label: 'House party',
    src: '/assets/vibe-covers/party_dancing_mumbai_1797928431327.jpg',
    baseTiltDeg: -8,
    positionClass: 'left-0 top-6 sm:-left-10 sm:top-6',
  },
  {
    id: 'football',
    label: 'Football',
    src: '/assets/vibe-covers/football_turf_india_1798013428474.jpg',
    baseTiltDeg: 7,
    positionClass: 'right-0 top-6 sm:-right-10 sm:top-6',
  },
  {
    id: 'badminton',
    label: 'Badminton',
    src: '/assets/vibe-covers/badminton_court_india_1798013431104.jpg',
    baseTiltDeg: -6,
    positionClass: '-left-1 bottom-8 sm:-left-12 sm:bottom-10',
  },
  {
    id: 'comedy',
    label: 'Stand-up',
    src: '/assets/vibe-covers/comedy_standup_india_1798013431858.jpg',
    baseTiltDeg: 9,
    positionClass: '-right-1 bottom-8 sm:-right-12 sm:bottom-10',
  },
  {
    id: 'stargazing',
    label: 'Stargazing',
    src: '/assets/vibe-covers/stargazing_camp_india_1798013431342.jpg',
    baseTiltDeg: -2,
    positionClass: 'left-1/2 -translate-x-1/2 -bottom-4',
  },
];

/** First-time visitor welcome splash screen featuring Milo and event stickers. */
export function SplashScreen({ onContinue, onSignIn }: SplashScreenProps) {
  const [bearTick, setBearTick] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setBearTick((prev) => (prev + 1) % BEAR_LOADING_SEQUENCE.length);
    }, vibeTheme.motion.bearFrameMs * 4);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  const activeBear = BEAR_LOADING_SEQUENCE[reducedMotion ? 0 : bearTick];

  return (
    <main
      className="relative min-h-[100dvh] w-full bg-page text-ink flex flex-col justify-between overflow-hidden"
      data-testid="splash-screen"
    >
      {/* Top Bar */}
      <header className="relative z-20 w-full max-w-[1280px] mx-auto px-6 pt-5 pb-2 flex items-center justify-between gap-4">
        <VibeLogo size="md" />
        <Button variant="text" size="sm" onClick={onContinue} className="px-3 text-ink-secondary">
          Skip
        </Button>
      </header>

      {/* Center Stage */}
      <div className="relative z-10 flex-1 w-full max-w-[1120px] mx-auto px-6 py-6 flex flex-col items-center justify-center text-center">
        <div className="relative w-full max-w-[440px] h-[280px] sm:h-[320px] flex items-center justify-center">
          {/* Soft lavender circle behind bear */}
          <div
            aria-hidden="true"
            className="w-48 h-48 sm:w-56 sm:h-56 rounded-full bg-soft-circle flex items-center justify-center"
          >
            <img
              src={activeBear.src}
              alt={activeBear.alt}
              className="w-36 h-36 sm:w-44 sm:h-44 object-contain pointer-events-none select-none"
            />
          </div>

          {/* Tilted Photo Stickers */}
          {SPLASH_STICKERS.map((sticker) => (
            <div
              key={sticker.id}
              style={{ transform: `rotate(${sticker.baseTiltDeg}deg)` }}
              className={`vibe-shadow-sticker absolute ${sticker.positionClass} w-20 sm:w-24 rounded-sticker bg-card p-1.5 transition-transform duration-200 hover:scale-105`}
            >
              <div className="w-full h-14 sm:h-16 rounded-[10px] overflow-hidden bg-ink">
                <img
                  src={sticker.src}
                  alt={sticker.label}
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="mt-1 text-[10px] sm:text-[11px] font-semibold text-ink truncate text-center">
                {sticker.label}
              </p>
            </div>
          ))}
        </div>

        <h1 className="mt-8 font-display text-3xl sm:text-5xl text-ink leading-tight tracking-tight text-balance max-w-xl">
          Your night starts here.
        </h1>
        <p className="mt-3 text-sm sm:text-base text-ink-secondary max-w-md leading-relaxed">
          House parties, indie gigs, weekend sports, and instant RSVPs across India — all in one place.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" size="lg" onClick={onContinue}>
            Explore Vibe
          </Button>
          <Button variant="secondary" size="lg" onClick={onSignIn}>
            Sign in
          </Button>
        </div>
      </div>

      <footer className="relative z-10 w-full max-w-[1280px] mx-auto px-6 pb-6 text-center text-xs text-ink-secondary">
        Vibe by Swaniki · Live events &amp; instant meetups across India
      </footer>
    </main>
  );
}
