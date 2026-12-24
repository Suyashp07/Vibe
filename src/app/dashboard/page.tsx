'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Calendar,
  MapPin,
  MessageSquare,
  Plus,
  Radio,
  Scan,
  Search,
  Share2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import ShareEventModal from '@/components/events/ShareEventModal';
import HostBroadcastModal from '@/components/communication/HostBroadcastModal';
import HostInboxDrawer from '@/components/communication/HostInboxDrawer';
import {
  BearEmptyState,
  BearLoader,
  Button,
  StatusPill,
  VibeFooter,
  VibeNavbar,
} from '@/components/vibe';
import {
  getEvents,
  getRSVPs,
  getEventMessages,
  deleteEvent,
  syncEventsWithSupabase,
  syncRSVPsWithSupabase,
  subscribeToStore,
} from '@/lib/store';
import { EventItem, RSVPItem, EventDirectMessage } from '@/types';
import { useAuth } from '@/lib/auth';

function formatEventDate(dateStr?: string) {
  if (!dateStr) return 'Date TBA';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'Date TBA';
    const day = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
    return `${day} · ${time.toLowerCase()}`;
  } catch {
    return dateStr;
  }
}

function DashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile } = useAuth();

  const tabParam = searchParams.get('tab');
  useEffect(() => {
    if (tabParam === 'passes') router.replace('/passes');
  }, [tabParam, router]);

  const [events, setEvents] = useState<EventItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        return getEvents();
      } catch {
        return [];
      }
    }
    return [];
  });
  const [rsvps, setRsvps] = useState<RSVPItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        return getRSVPs();
      } catch {
        return [];
      }
    }
    return [];
  });
  const [messages, setMessages] = useState<EventDirectMessage[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        return getEventMessages();
      } catch {
        return [];
      }
    }
    return [];
  });
  const [isSyncing, setIsSyncing] = useState(true);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'drafts'>('upcoming');
  const [searchQuery, setSearchQuery] = useState('');

  const [shareEvent, setShareEvent] = useState<EventItem | null>(null);
  const [broadcastEvent, setBroadcastEvent] = useState<EventItem | null>(null);
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [selectedInboxEventId, setSelectedInboxEventId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setEvents(getEvents());
      setRsvps(getRSVPs());
      setMessages(getEventMessages());
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setIsSyncing(true);
      try {
        const syncOptions = profile?.id
          ? { organizerId: profile.id, includePrivate: true }
          : { includePrivate: true };
        await Promise.all([syncEventsWithSupabase(syncOptions), syncRSVPsWithSupabase()]);
      } catch (e) {
        console.warn('Dashboard sync fallback:', e);
      } finally {
        setEvents(getEvents());
        setRsvps(getRSVPs());
        setMessages(getEventMessages());
        setIsSyncing(false);
      }
    };
    loadData();
  }, [profile?.id]);

  const hostEvents = useMemo(() => {
    const profileId = (profile?.id || '').toLowerCase();
    const profileHandle = (profile?.handle || '').toLowerCase();
    const profileName = (profile?.name || '').toLowerCase();
    const profileEmail = (profile?.email || '').toLowerCase();

    return events.filter((e) => {
      const eOrgId = (e.organizer_id || '').toLowerCase();
      const eOrgHandle = (e.organizer_handle || '').toLowerCase();
      const eOrgName = (e.organizer_name || '').toLowerCase();
      const eOrgEmail = (e.organizer_email || '').toLowerCase();

      if (profile) {
        if (profile.role === 'super_admin') return true;
        if (profileId && eOrgId === profileId) return true;
        if (profileHandle && eOrgHandle === profileHandle) return true;
        if (profileName && (eOrgName === profileName || eOrgName.includes(profileName))) return true;
        if (profileEmail && eOrgEmail === profileEmail) return true;
      }

      if (eOrgId === 'org-local' || (!eOrgId && !e.id?.startsWith('sample-'))) return true;
      return false;
    });
  }, [events, profile]);

  const hostMessages = useMemo(() => {
    const hostEventIds = new Set(hostEvents.map((e) => e.id));
    return messages.filter((m) => hostEventIds.has(m.event_id) && !m.parent_id);
  }, [messages, hostEvents]);

  const unreadMessagesCount = useMemo(
    () => hostMessages.filter((m) => !m.is_read).length,
    [hostMessages]
  );

  const tabCounts = useMemo(() => {
    const now = new Date();
    const upcoming = hostEvents.filter((e) => {
      if (e.status === 'draft') return false;
      if (!e.start_at) return true;
      return new Date(e.start_at) >= now;
    }).length;
    const past = hostEvents.filter((e) => e.start_at && new Date(e.start_at) < now).length;
    const drafts = hostEvents.filter((e) => e.status === 'draft').length;
    return { upcoming, past, drafts };
  }, [hostEvents]);

  const mappedHostEvents = useMemo(() => {
    const now = new Date();
    const filtered = hostEvents.filter((ev) => {
      if (activeTab === 'drafts') return ev.status === 'draft';
      if (activeTab === 'past') {
        if (!ev.start_at) return false;
        return new Date(ev.start_at) < now;
      }
      if (ev.status === 'draft') return false;
      if (!ev.start_at) return true;
      return new Date(ev.start_at) >= now;
    });

    filtered.sort((a, b) => {
      const timeA = a.start_at ? new Date(a.start_at).getTime() : 0;
      const timeB = b.start_at ? new Date(b.start_at).getTime() : 0;
      if (activeTab === 'past') return timeB - timeA;
      if (!timeA) return 1;
      if (!timeB) return -1;
      return timeA - timeB;
    });

    return filtered.map((ev) => {
      const rsvpCount = rsvps.filter((r) => r.event_id === ev.id && r.status === 'confirmed').length;
      const capacity = ev.capacity || ev.spots_limit || Math.max(14, rsvpCount + 4);
      const priceText = ev.external_price_text || (ev.is_external ? 'Ticketed' : 'Free');
      return {
        id: ev.id,
        slug: ev.slug,
        title: ev.title,
        city: ev.city || 'India',
        location_name: ev.location_name || '',
        formatted_date: formatEventDate(ev.start_at),
        cover_image_url: ev.cover_image_url || '',
        guests_count: rsvpCount,
        capacity,
        category: ev.category || ev.flash_activity || 'Gathering',
        priceText,
        originalEvent: ev,
      };
    });
  }, [hostEvents, activeTab, rsvps]);

  const filteredEvents = useMemo(() => {
    if (!searchQuery.trim()) return mappedHostEvents;
    const q = searchQuery.toLowerCase().trim();
    return mappedHostEvents.filter(
      (ev) =>
        ev.title.toLowerCase().includes(q) ||
        ev.city.toLowerCase().includes(q) ||
        ev.location_name.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q)
    );
  }, [mappedHostEvents, searchQuery]);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    await deleteEvent(id);
    setEvents(getEvents());
  };

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
      <VibeNavbar />

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-16 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <StatusPill tone="soft">Host Studio</StatusPill>
            <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight pt-1">
              Your events
            </h1>
            <p className="text-sm text-ink-secondary">
              Manage guest lists, gate check-ins, broadcasts, and share links.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedInboxEventId(undefined);
                setIsInboxOpen(true);
              }}
            >
              <MessageSquare className="w-4 h-4 text-violet" aria-hidden="true" />
              <span>Inbox {unreadMessagesCount > 0 ? `(${unreadMessagesCount})` : ''}</span>
            </Button>

            <Link href="/onboarding">
              <Button variant="white" size="sm">
                Brand setup
              </Button>
            </Link>

            <Link href="/create">
              <Button variant="violet" size="sm">
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Create event</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Tabs + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 vibe-no-scrollbar">
            {(
              [
                { id: 'upcoming', label: `Upcoming (${tabCounts.upcoming})` },
                { id: 'past', label: `Past (${tabCounts.past})` },
                { id: 'drafts', label: `Drafts (${tabCounts.drafts})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`vibe-focus min-h-[40px] px-4 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  activeTab === tab.id
                    ? 'bg-ink text-white'
                    : 'bg-soft-circle text-ink hover:bg-brand-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-ink-secondary absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hosted events..."
              className="vibe-focus w-full min-h-[42px] pl-10 pr-9 rounded-full bg-card border border-brand-surface text-xs text-ink placeholder:text-ink-secondary/60 focus:border-violet"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink-secondary hover:text-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Hosted Events List */}
        {isSyncing && filteredEvents.length === 0 ? (
          <BearLoader label="Loading your events..." />
        ) : filteredEvents.length === 0 ? (
          <BearEmptyState
            title="No hosted events here"
            description="Create a house party, meetup, or live gig in under a minute."
            actionLabel="Create an event"
            onAction={() => router.push('/create')}
          />
        ) : (
          <div className="space-y-4">
            {filteredEvents.map((event) => {
              const joined = event.guests_count;
              const capacity = event.capacity;
              const spotsLeft = Math.max(0, capacity - joined);
              const progressPct = Math.min(100, Math.round((joined / Math.max(1, capacity)) * 100));

              return (
                <article
                  key={event.id}
                  className="vibe-surface-paper rounded-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <Link
                      href={`/${event.slug}`}
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-sticker overflow-hidden bg-ink shrink-0 block"
                    >
                      {event.cover_image_url ? (
                        <img
                          src={event.cover_image_url}
                          alt={event.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-violet" />
                      )}
                    </Link>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusPill tone="pink">{event.category}</StatusPill>
                        <span className="text-xs font-semibold text-violet">{event.priceText}</span>
                      </div>

                      <Link
                        href={`/${event.slug}`}
                        className="font-display text-lg sm:text-xl text-ink hover:text-violet transition-colors line-clamp-1 block"
                      >
                        {event.title}
                      </Link>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-violet" aria-hidden="true" />
                          {event.formatted_date}
                        </span>
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-violet" aria-hidden="true" />
                          {event.location_name ? `${event.location_name}, ` : ''}
                          {event.city}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-soft-circle">
                    <div className="min-w-[150px] space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-ink">
                          <Users className="w-3.5 h-3.5 text-violet" aria-hidden="true" />
                          {joined}/{capacity} joined
                        </span>
                        <span className="text-[11px] font-bold text-violet">
                          {spotsLeft} left
                        </span>
                      </div>
                      <div className="w-full h-2 bg-soft-circle rounded-full overflow-hidden">
                        <div
                          className="h-full bg-violet rounded-full transition-all duration-300"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setShareEvent(event.originalEvent)}
                      >
                        <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Share</span>
                      </Button>

                      <Link href={`/organizer/check-in?eventId=${event.id}`}>
                        <Button variant="secondary" size="sm">
                          <Scan className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Scan ({joined})</span>
                        </Button>
                      </Link>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setBroadcastEvent(event.originalEvent)}
                      >
                        <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Dispatch</span>
                      </Button>

                      <button
                        type="button"
                        onClick={() => handleDelete(event.id, event.title)}
                        aria-label={`Delete ${event.title}`}
                        className="vibe-focus min-w-[44px] min-h-[44px] rounded-full bg-pink/35 text-ink hover:bg-pink flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <VibeFooter />

      {shareEvent ? (
        <ShareEventModal
          isOpen={Boolean(shareEvent)}
          onClose={() => setShareEvent(null)}
          event={shareEvent}
        />
      ) : null}

      {broadcastEvent ? (
        <HostBroadcastModal
          isOpen={Boolean(broadcastEvent)}
          onClose={() => setBroadcastEvent(null)}
          event={broadcastEvent}
        />
      ) : null}

      <HostInboxDrawer
        isOpen={isInboxOpen}
        onClose={() => {
          setIsInboxOpen(false);
          setSelectedInboxEventId(undefined);
        }}
        events={hostEvents}
        selectedEventId={selectedInboxEventId}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-page flex items-center justify-center p-6">
          <BearLoader label="Loading dashboard..." />
        </div>
      }
    >
      <DashboardInner />
    </Suspense>
  );
}
