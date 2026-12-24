'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { EventItem } from '@/types';
import { AvatarCircle } from './AvatarCircle';
import { StatusPill } from './StatusPill';

export type VibeCardVariant = 'photo' | 'white' | 'gold';

interface VibeEventCardProps {
  event: EventItem;
  variant?: VibeCardVariant;
  subtitleOverride?: string;
  statusLabel?: string;
  className?: string;
  showHostFace?: boolean;
  href?: string;
  onOpen?: (event: EventItem) => void;
}

function formatCardWhen(startAt?: string): string {
  if (!startAt) return 'Upcoming';
  try {
    const d = new Date(startAt);
    if (isNaN(d.getTime())) return 'Upcoming';
    const day = d.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    const time = d.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return `${day}, ${time.toLowerCase()}`;
  } catch {
    return 'Upcoming';
  }
}

/** Event card in photo, paper (white), or gold surface variants. */
export function VibeEventCard({
  event,
  variant = 'photo',
  subtitleOverride,
  statusLabel,
  className = 'h-[240px]',
  showHostFace = false,
  href,
  onOpen,
}: VibeEventCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const targetHref = href ?? `/${event.slug}`;
  const when = formatCardWhen(event.start_at);
  const place = event.location_name || event.city || 'India';
  const subtitle = subtitleOverride ?? `${when} · ${place}`;
  const badge =
    statusLabel ??
    (event.is_flash
      ? 'Flash Vibe'
      : event.category || (event.external_price_text ? event.external_price_text : 'Live'));

  const handleClick = () => {
    if (onOpen) onOpen(event);
  };

  if (variant === 'photo') {
    const content = (
      <div className="vibe-focus w-full h-full text-left relative block cursor-pointer">
        {!imgFailed && event.cover_image_url ? (
          <img
            src={event.cover_image_url}
            alt={`${event.title} in ${place}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="absolute inset-0 bg-violet" />
        )}

        {showHostFace && event.organizer_name ? (
          <div className="hidden sm:inline-flex absolute left-4 top-4 sm:left-5 sm:top-5 z-10 items-center gap-2 rounded-full bg-card/95 pr-3 pl-1 py-1 vibe-shadow-sticker">
            <AvatarCircle
              name={event.organizer_name}
              src={event.organizer_logo}
              sizeClass="w-7 h-7"
              borderClass="border-0"
            />
            <span className="text-xs font-semibold text-ink truncate max-w-[130px]">
              {event.organizer_name}
            </span>
          </div>
        ) : null}

        <div className="absolute inset-x-0 bottom-0 bg-ink/90 px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col justify-end gap-1.5">
          <h3 className="font-display text-base sm:text-xl text-white leading-snug text-balance line-clamp-2">
            {event.title}
          </h3>
          <p className="text-xs sm:text-sm text-soft-circle truncate">{subtitle}</p>
        </div>
      </div>
    );

    return (
      <article
        className={`vibe-shadow-card group relative rounded-card sm:rounded-card-lg overflow-hidden bg-ink transition-transform duration-200 hover:-translate-y-1 active:scale-[0.985] ${className}`}
        data-testid={`event-card-${event.id}`}
      >
        {onOpen ? (
          <button type="button" onClick={handleClick} className="w-full h-full block text-left">
            {content}
          </button>
        ) : (
          <Link href={targetHref} className="w-full h-full block text-left">
            {content}
          </Link>
        )}
      </article>
    );
  }

  const isGold = variant === 'gold';
  const surfaceContent = (
    <div className="vibe-focus w-full h-full p-4 sm:p-6 text-left flex flex-col justify-between gap-2.5 sm:gap-3 cursor-pointer relative">
      <div className="flex items-start justify-between gap-3 w-full">
        <div className="flex items-center gap-2 flex-wrap">
          <StatusPill tone={isGold ? 'white' : 'pink'}>{badge}</StatusPill>
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          {!imgFailed && event.cover_image_url ? (
            <div className="vibe-shadow-sticker w-14 h-16 sm:w-16 sm:h-20 rounded-sticker overflow-hidden rotate-3 bg-ink transition-transform duration-200 group-hover:rotate-6">
              <img
                src={event.cover_image_url}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            </div>
          ) : showHostFace && event.organizer_name ? (
            <AvatarCircle
              name={event.organizer_name}
              src={event.organizer_logo}
              sizeClass="w-8 h-8"
              borderClass="border-0"
            />
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5 sm:space-y-2 w-full">
        {event.tagline ? (
          <p
            className={`hidden sm:line-clamp-2 text-xs leading-relaxed ${
              isGold ? 'text-ink/80' : 'text-ink-secondary'
            }`}
          >
            {event.tagline}
          </p>
        ) : null}
        <div>
          <h3 className="font-display text-base sm:text-xl text-ink leading-snug text-balance line-clamp-2">
            {event.title}
          </h3>
          <p
            className={`mt-0.5 sm:mt-1 text-xs sm:text-sm truncate ${
              isGold ? 'text-ink/85' : 'text-ink-secondary'
            }`}
          >
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <article
      className={`group rounded-card-sm sm:rounded-card-lg overflow-hidden transition-transform duration-200 hover:-translate-y-1 active:scale-[0.985] ${
        isGold ? 'vibe-surface-gold text-ink' : 'vibe-surface-paper text-ink'
      } ${className}`}
      data-testid={`event-card-${event.id}`}
    >
      {onOpen ? (
        <button type="button" onClick={handleClick} className="w-full h-full block text-left">
          {surfaceContent}
        </button>
      ) : (
        <Link href={targetHref} className="w-full h-full block text-left">
          {surfaceContent}
        </Link>
      )}
    </article>
  );
}

/** Loading skeleton matching VibeEventCard dimensions. */
export function VibeEventCardSkeleton({ className = 'h-[240px]' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-card sm:rounded-card-lg bg-soft-circle/60 animate-pulse p-6 flex flex-col justify-end gap-3 ${className}`}
    >
      <div className="h-5 w-2/3 rounded-full bg-brand-surface/70" />
      <div className="h-4 w-1/2 rounded-full bg-brand-surface/50" />
    </div>
  );
}
