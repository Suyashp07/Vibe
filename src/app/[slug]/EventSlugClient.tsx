'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Sparkles, Zap } from 'lucide-react';
import UnifiedEventDetailView from '@/components/events/UnifiedEventDetailView';
import OrganizerProfileView from '@/components/organizer/OrganizerProfileView';
import {
  getEvents,
  getOrganizerByHandle,
  subscribeToStore,
  syncEventsWithSupabase,
  isPublicLiveEvent,
} from '@/lib/store';
import { EventItem, Profile } from '@/types';
import { ADMIN_EMAILS, ADMIN_BASE_PATH } from '@/lib/adminConstants';
import { BearEmptyState, BearLoader, Button, VibeFooter, VibeNavbar } from '@/components/vibe';

interface EventSlugClientProps {
  slug: string;
  initialEvent?: EventItem | null;
  initialOrganizer?: Profile | null;
}

export default function EventSlugClient({
  slug,
  initialEvent,
  initialOrganizer,
}: EventSlugClientProps) {
  const [loading, setLoading] = useState(!initialEvent && !initialOrganizer);
  const [event, setEvent] = useState<EventItem | null>(initialEvent || null);
  const [organizer, setOrganizer] = useState<Profile | null>(initialOrganizer || null);
  const [organizerEvents, setOrganizerEvents] = useState<EventItem[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    try {
      const match = document.cookie.match(/vibe_auth_email=([^;]+)/);
      if (match) {
        const email = decodeURIComponent(match[1]).toLowerCase();
        if (ADMIN_EMAILS.includes(email)) setIsAdmin(true);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const resolveSlug = async () => {
      const allEvents = getEvents();
      let foundEvent = allEvents.find((e) => e.slug.toLowerCase() === slug.toLowerCase());

      if (!foundEvent && initialEvent && initialEvent.slug.toLowerCase() === slug.toLowerCase()) {
        foundEvent = initialEvent;
      }

      if (!foundEvent) {
        try {
          const res = await fetch(`/api/events/by-slug?slug=${encodeURIComponent(slug)}`);
          if (res.ok) {
            const data = await res.json();
            if (data?.event) {
              const r = data.event;
              const orgProfile = r.profiles || {};
              foundEvent = {
                id: r.id,
                organizer_id: r.organizer_id || orgProfile.id || 'org-1',
                organizer_name: orgProfile.name || r.organizer_name || 'Organizer',
                organizer_handle: orgProfile.handle || r.organizer_handle || 'organizer',
                organizer_logo: orgProfile.logo_url || r.organizer_logo || '',
                organizer_brand_color: orgProfile.brand_color || r.organizer_brand_color || '',
                slug: r.slug,
                title: r.title,
                tagline: r.tagline || '',
                description: r.description || '',
                cover_image_url: r.cover_image_url,
                template: r.template || 'grove',
                theme: r.theme || { palette: 'forest', font: 'Unbounded', bg_style: 'solid', button_style: 'pill' },
                sections: r.sections || { speakers: true, agenda: true, gallery: true, faq: true },
                event_type: r.event_type || 'in-person',
                location_name: r.location_name,
                location_address: r.location_address,
                city: r.city || 'Mumbai',
                start_at: r.start_at,
                end_at: r.end_at,
                timezone: r.timezone || 'Asia/Kolkata',
                capacity: r.capacity || 50,
                is_public: r.is_public ?? true,
                status: r.status || 'live',
                ai_generated: r.ai_generated || false,
                faq: r.faq || [],
                speakers: r.speakers || [],
                agenda: r.agenda || [],
                gallery: r.gallery || [],
                rsvp_form_config: r.rsvp_form_config || {
                  ask_plus_one: true,
                  ask_dietary: true,
                  waitlist_enabled: true,
                },
                whatsapp_caption: r.whatsapp_caption,
                instagram_caption: r.instagram_caption,
                source_type: r.source_type || 'native',
                source_platform: r.source_platform || undefined,
                external_ticket_url: r.external_ticket_url || undefined,
                external_price_text: r.external_price_text || undefined,
                confidence_score: r.confidence_score || undefined,
                is_flash: Boolean(
                  r.is_flash ||
                    r.theme?.is_flash ||
                    r.source_type === 'bot' ||
                    r.source_platform === 'whatsapp' ||
                    r.created_via === 'bot' ||
                    r.theme?.created_via === 'bot'
                ),
                flash_activity: r.flash_activity || r.theme?.flash_activity,
                spots_limit: r.spots_limit || r.theme?.spots_limit,
                spots_filled: r.spots_filled || r.theme?.spots_filled || 0,
                whatsapp_host_phone:
                  r.whatsapp_host_phone || r.theme?.whatsapp_host_phone || orgProfile.phone || '',
                vibe_cheers_count: r.vibe_cheers_count || r.theme?.vibe_cheers_count || 0,
                flash_tags: r.flash_tags || r.theme?.flash_tags || [],
                created_at: r.created_at,
                updated_at: r.updated_at,
              };

              if (typeof window !== 'undefined') {
                try {
                  const stored = JSON.parse(localStorage.getItem('vibe_events') || '[]');
                  if (!stored.some((e: any) => e.slug.toLowerCase() === foundEvent!.slug.toLowerCase())) {
                    localStorage.setItem('vibe_events', JSON.stringify([foundEvent, ...stored]));
                  }
                } catch {}
              }
            }
          }
        } catch (e) {
          console.warn('Failed to fetch event by slug:', e);
        }
      }

      if (foundEvent) {
        setEvent(foundEvent);
        setOrganizer(null);
        setLoading(false);
        return;
      }

      const foundOrg = initialOrganizer || getOrganizerByHandle(slug);
      if (foundOrg) {
        setOrganizer(foundOrg);
        setOrganizerEvents(
          allEvents.filter((e) => e.organizer_id === foundOrg.id && isPublicLiveEvent(e))
        );
        setEvent(null);
        setLoading(false);
        return;
      }

      setEvent((prev) => prev || null);
      setOrganizer((prev) => prev || null);
      setLoading(false);
    };

    resolveSlug();
    syncEventsWithSupabase().catch(() => {});
    const unsub = subscribeToStore(resolveSlug);
    return () => unsub();
  }, [slug, initialEvent, initialOrganizer]);

  const handleAdminPublish = async () => {
    if (!event) return;
    setIsPublishing(true);
    try {
      const res = await fetch('/api/admin/events', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: event.id, updates: { status: 'live' } }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to publish');
      }
      setEvent({ ...event, status: 'live', is_public: true });
    } catch (err: any) {
      alert(`Publish error: ${err.message}`);
    } finally {
      setIsPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center p-6">
        <BearLoader label="Opening event..." />
      </div>
    );
  }

  if (event) {
    const isDraft = event.status === 'draft';
    const isBot = Boolean(
      event.is_flash || event.source_platform === 'whatsapp' || (event as any).source_type === 'bot'
    );

    return (
      <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
        {isDraft ? (
          <div className="bg-gold text-ink px-4 py-2.5 text-xs flex flex-col sm:flex-row items-center justify-between gap-3 sticky top-0 z-50">
            <div className="flex items-center gap-2 font-semibold">
              <Sparkles className="w-4 h-4 text-violet shrink-0" aria-hidden="true" />
              <span>
                {isAdmin
                  ? 'Admin review required before appearing in public feed.'
                  : 'Awaiting review before appearing publicly. Direct link works!'}
              </span>
            </div>
            {isAdmin ? (
              <div className="flex items-center gap-2 shrink-0">
                <Button size="sm" variant="primary" loading={isPublishing} onClick={handleAdminPublish}>
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Verify &amp; Publish</span>
                </Button>
                <Link href={ADMIN_BASE_PATH}>
                  <Button size="sm" variant="white">
                    Admin
                  </Button>
                </Link>
              </div>
            ) : null}
          </div>
        ) : null}

        {isBot ? (
          <div className="bg-violet text-white px-4 py-2 text-xs flex items-center justify-between gap-3">
            <span className="font-semibold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
              Live on Vibe Instants
            </span>
            <Link href={`/vibes?event=${encodeURIComponent(event.slug)}`}>
              <Button size="sm" variant="white">
                Open in Instants
              </Button>
            </Link>
          </div>
        ) : null}

        <VibeNavbar />
        <main className="flex-1">
          <UnifiedEventDetailView event={event} />
        </main>
        <VibeFooter minimal />
      </div>
    );
  }

  if (organizer) {
    return (
      <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
        <VibeNavbar />
        <main className="flex-1">
          <OrganizerProfileView organizer={organizer} events={organizerEvents} />
        </main>
        <VibeFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
      <VibeNavbar />
      <main className="flex-1 max-w-lg mx-auto px-4 py-16 flex items-center justify-center w-full">
        <BearEmptyState
          title="Page not found"
          description="This event or host profile may have been moved or unpublished."
          actionLabel="Browse Discover"
          onAction={() => {
            window.location.href = '/';
          }}
        />
      </main>
      <VibeFooter />
    </div>
  );
}
