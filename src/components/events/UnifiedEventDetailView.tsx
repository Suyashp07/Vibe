'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Share2,
  Ticket,
} from 'lucide-react';
import { EventItem, RSVPItem, EventAnnouncement } from '@/types';
import { getRSVPsByEvent, getAnnouncements, subscribeToStore, isFlashVibeEvent } from '@/lib/store';
import { getLocalAuthSession, useAuth } from '@/lib/auth';
import RSVPForm from '@/components/ui/RSVPForm';
import ShareEventModal from '@/components/events/ShareEventModal';
import AnnouncementBanner from '@/components/communication/AnnouncementBanner';
import {
  AvatarCircle,
  BottomSheet,
  Button,
  ConfettiBurst,
  StatusPill,
} from '@/components/vibe';

function ResponsiveEventPoster({ src, title }: { src?: string; title: string }) {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [triedProxy, setTriedProxy] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setCurrentSrc(src);
    setTriedProxy(false);
    setHasError(false);
  }, [src]);

  if (!currentSrc || hasError) {
    return (
      <div className="flex items-center justify-center h-full bg-violet text-white text-xs font-semibold">
        {title}
      </div>
    );
  }

  const handleError = () => {
    if (
      !triedProxy &&
      currentSrc &&
      !currentSrc.startsWith('/api/image-proxy') &&
      !currentSrc.startsWith('data:')
    ) {
      setTriedProxy(true);
      setCurrentSrc(`/api/image-proxy?url=${encodeURIComponent(currentSrc)}`);
    } else {
      setHasError(true);
    }
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-ink">
      <img
        src={currentSrc}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        crossOrigin="anonymous"
        className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-45 brightness-75 select-none pointer-events-none"
      />
      <img
        src={currentSrc}
        alt={title}
        referrerPolicy="no-referrer"
        crossOrigin="anonymous"
        onError={handleError}
        className="relative max-h-full max-w-full object-contain z-10"
      />
    </div>
  );
}

function formatWhenDate(dateStr?: string) {
  if (!dateStr) {
    return { dateText: 'Date TBA', tzText: 'India Standard Time' };
  }
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return { dateText: dateStr, tzText: 'India Standard Time' };
    const day = d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'Asia/Kolkata',
    });
    const time = d.toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    });
    return { dateText: `${day} · ${time.toLowerCase()}`, tzText: 'India Standard Time' };
  } catch {
    return { dateText: 'Date TBA', tzText: 'India Standard Time' };
  }
}

export default function UnifiedEventDetailView({ event }: { event: EventItem }) {
  const { user, profile } = useAuth();
  const [showRsvpModal, setShowRsvpModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [confirmedRsvp, setConfirmedRsvp] = useState<RSVPItem | null>(null);
  const [announcements, setAnnouncements] = useState<EventAnnouncement[]>([]);
  const [confettiKey, setConfettiKey] = useState(0);

  const isExternal = Boolean(
    event.source_type === 'external' || event.is_external || event.external_ticket_url
  );
  const isBotEvent = isFlashVibeEvent(event);
  const rawTicketUrl = event.external_ticket_url?.trim();
  const normalizedTicketUrl = rawTicketUrl
    ? rawTicketUrl.startsWith('http://') || rawTicketUrl.startsWith('https://')
      ? rawTicketUrl
      : `https://${rawTicketUrl}`
    : '';

  const rawPlatform = (event.source_platform || '').toLowerCase().trim();
  let displayPlatform = 'Official Ticketing Partner';
  if (rawPlatform === 'district') displayPlatform = 'District';
  else if (rawPlatform === 'bookmyshow') displayPlatform = 'BookMyShow';
  else if (rawPlatform === 'insider' || rawPlatform === 'paytm') displayPlatform = 'Paytm Insider';
  else if (rawPlatform === 'unstop') displayPlatform = 'Unstop';
  else if (rawPlatform === 'luma') displayPlatform = 'Luma';
  else if (rawPlatform) displayPlatform = rawPlatform.charAt(0).toUpperCase() + rawPlatform.slice(1);

  const { dateText, tzText } = formatWhenDate(event.start_at);
  const cityName = event.city || 'Mumbai';
  const categoryName = event.category || 'Experience';
  const venueTitle = event.location_name || cityName;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${event.location_name || ''} ${event.city || ''}`
  )}`;

  const isPendingReview = Boolean(
    event.status === 'draft' ||
      (event.theme as any)?.approval_status === 'pending' ||
      (event.theme as any)?.admin_approved === false
  );
  const isExplicitlyPrivate = Boolean(
    !isPendingReview &&
      (event.is_public === false ||
        String(event.is_public) === 'false' ||
        event.visibility === 'private')
  );

  useEffect(() => {
    if (isExternal) return;
    const session = getLocalAuthSession();
    const userEmail = (session?.email || user?.email || profile?.email || '').toLowerCase().trim();
    if (userEmail) {
      const match = getRSVPsByEvent(event.id).find(
        (r) => (r.email || '').toLowerCase().trim() === userEmail
      );
      if (match) setConfirmedRsvp(match);
    }
  }, [event.id, isExternal, user?.email, profile?.email]);

  useEffect(() => {
    setAnnouncements(getAnnouncements(event.id));
    const unsub = subscribeToStore(() => setAnnouncements(getAnnouncements(event.id)));
    return () => unsub();
  }, [event.id]);

  return (
    <div className="w-full max-w-[1120px] mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-16 space-y-6 font-sans text-ink">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="vibe-focus min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Discover</span>
        </Link>

        <Button variant="secondary" size="sm" onClick={() => setShowShareModal(true)}>
          <Share2 className="w-4 h-4 text-violet" aria-hidden="true" />
          <span>Share</span>
        </Button>
      </div>

      {announcements.length > 0 ? (
        <AnnouncementBanner
          announcements={announcements}
          brandColor={event.organizer_brand_color}
        />
      ) : null}

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="relative aspect-[16/10] w-full rounded-card sm:rounded-card-lg overflow-hidden bg-ink vibe-shadow-card">
            <ResponsiveEventPoster src={event.cover_image_url} title={event.title} />

            <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none z-20">
              {isPendingReview ? (
                <StatusPill tone="gold">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Under Review</span>
                </StatusPill>
              ) : isExplicitlyPrivate ? (
                <StatusPill tone="dark">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Private Invite</span>
                </StatusPill>
              ) : (
                <StatusPill tone="white">{categoryName}</StatusPill>
              )}

              {isExternal ? (
                <StatusPill tone="dark">via {displayPlatform}</StatusPill>
              ) : null}
            </div>
          </div>

          {/* Title & Host */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-violet">
              {categoryName} · {cityName}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl text-ink leading-[1.1] text-balance">
              {event.title}
            </h1>
            {event.tagline ? (
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                {event.tagline}
              </p>
            ) : null}

            {event.organizer_name ? (
              <div className="pt-1 flex items-center gap-3">
                <AvatarCircle
                  name={event.organizer_name}
                  src={event.organizer_logo}
                  sizeClass="w-9 h-9"
                />
                <div className="text-xs">
                  <span className="text-ink-secondary">Hosted by </span>
                  <span className="font-semibold text-ink">{event.organizer_name}</span>
                </div>
              </div>
            ) : null}
          </div>

          {/* When & Where Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="vibe-surface-paper rounded-card-sm p-4 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-soft-circle text-violet flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                  When
                </p>
                <p className="text-sm font-semibold text-ink mt-0.5">{dateText}</p>
                <p className="text-xs text-ink-secondary">{tzText}</p>
              </div>
            </div>

            <div className="vibe-surface-paper rounded-card-sm p-4 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-soft-circle text-violet flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                  Where
                </p>
                <p className="text-sm font-semibold text-ink truncate mt-0.5">{venueTitle}</p>
                {event.event_type !== 'online' ? (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-violet hover:underline mt-0.5"
                  >
                    <span>View on map</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          {/* About */}
          <div className="vibe-surface-paper rounded-card p-6 space-y-2.5">
            <h2 className="font-display text-lg text-ink">About this event</h2>
            <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-line">
              {event.description || 'Details for this experience will be updated soon.'}
            </p>
          </div>
        </div>

        {/* Right Column: Lavender RSVP / Ticket Card */}
        <div className="lg:col-span-5">
          <div className="relative vibe-surface-lavender rounded-card p-6 sm:p-8 sticky top-24 space-y-5">
            <ConfettiBurst burstKey={confettiKey} />

            <div className="flex items-center justify-between">
              <StatusPill tone="white">
                {isExternal ? 'Official Ticketing' : 'Spots available'}
              </StatusPill>
              <Ticket className="w-5 h-5 text-violet" aria-hidden="true" />
            </div>

            <div className="space-y-1">
              <h2 className="font-display text-2xl text-ink leading-tight">
                {isExternal ? 'Book your spot' : 'Your spot is waiting.'}
              </h2>
              <p className="text-xs sm:text-sm text-ink/80">
                {isExternal
                  ? `Tickets are managed directly on ${displayPlatform}.`
                  : 'Instant RSVP confirmation with verified QR pass.'}
              </p>
            </div>

            <div>
              <span className="font-display text-3xl text-ink">
                {event.external_price_text || (isExternal ? 'Official Tickets' : 'Free RSVP')}
              </span>
            </div>

            {isExternal && normalizedTicketUrl ? (
              <a
                href={normalizedTicketUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                <Button variant="primary" size="lg" fullWidth>
                  <span>Book on {displayPlatform}</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </a>
            ) : confirmedRsvp ? (
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={() => setShowRsvpModal(true)}
              >
                <CheckCircle2 className="w-4 h-4 text-gold" aria-hidden="true" />
                <span>View Your Confirmed Pass</span>
              </Button>
            ) : (
              <Button
                variant="violet"
                size="lg"
                fullWidth
                onClick={() => setShowRsvpModal(true)}
              >
                <span>Reserve your spot</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}

            <Button
              variant="white"
              size="md"
              fullWidth
              onClick={() => setShowShareModal(true)}
            >
              <Share2 className="w-4 h-4 text-violet" aria-hidden="true" />
              <span>Invite friends</span>
            </Button>
          </div>
        </div>
      </div>

      {/* RSVP BottomSheet */}
      {!isExternal && !isBotEvent ? (
        <BottomSheet
          open={showRsvpModal}
          onClose={() => setShowRsvpModal(false)}
          title={confirmedRsvp ? 'Your Confirmed Pass' : 'Reserve your spot'}
        >
          <RSVPForm
            event={event}
            cardClass="border-0 shadow-none p-0 bg-transparent text-ink"
            onSuccess={(rsvp) => {
              setConfirmedRsvp(rsvp);
              setConfettiKey((k) => k + 1);
            }}
          />
        </BottomSheet>
      ) : null}

      <ShareEventModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        event={event}
      />
    </div>
  );
}
