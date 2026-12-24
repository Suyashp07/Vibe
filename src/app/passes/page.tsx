'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  ExternalLink,
  Mail,
  MapPin,
  QrCode,
  Search,
  Ticket,
  X,
} from 'lucide-react';
import DigitalPassModal from '@/components/ui/DigitalPassModal';
import {
  BearEmptyState,
  BearLoader,
  Button,
  Input,
  StatusPill,
  VibeFooter,
  VibeNavbar,
} from '@/components/vibe';
import {
  getEvents,
  getRSVPs,
  syncEventsWithSupabase,
  syncRSVPsWithSupabase,
} from '@/lib/store';
import { EventItem, RSVPItem } from '@/types';
import { useAuth } from '@/lib/auth';
import { getPassSerialNumber } from '@/lib/ticketSecurity';

interface PassDisplayItem {
  id: string;
  rsvp: RSVPItem;
  event: EventItem;
  passSerial: string;
  price: string;
  formattedDate: string;
  category: string;
}

function formatPassDate(dateStr?: string): string {
  if (!dateStr) return 'DATE TBA';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'DATE TBA';
    const day = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
    return `${day} · ${time.toLowerCase()}`;
  } catch {
    return dateStr;
  }
}

function PassesInner() {
  const router = useRouter();
  const { profile } = useAuth();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [rsvps, setRsvps] = useState<RSVPItem[]>([]);
  const [isSyncing, setIsSyncing] = useState(true);

  const [passFilter, setPassFilter] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [passSearch, setPassSearch] = useState('');
  const [selectedPass, setSelectedPass] = useState<{ rsvp: RSVPItem; event: EventItem } | null>(null);

  const [guestEmail, setGuestEmail] = useState('');
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [emailInput, setEmailInput] = useState('');

  useEffect(() => {
    const loadData = async () => {
      setIsSyncing(true);
      try {
        await Promise.all([syncEventsWithSupabase(), syncRSVPsWithSupabase()]);
      } catch (e) {
        console.warn('Passes sync fallback:', e);
      } finally {
        setEvents(getEvents());
        setRsvps(getRSVPs());
        setIsSyncing(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const active =
      profile?.email ||
      (typeof window !== 'undefined'
        ? localStorage.getItem('vibe_guest_email') || localStorage.getItem('vibe_user_email') || ''
        : '');
    setGuestEmail(active);
    setEmailInput(active);
  }, [profile]);

  const handleSaveEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (emailInput.trim()) {
      const clean = emailInput.trim().toLowerCase();
      setGuestEmail(clean);
      if (typeof window !== 'undefined') {
        localStorage.setItem('vibe_guest_email', clean);
      }
      setIsEditingEmail(false);
    }
  };

  const realDisplayPasses = useMemo<PassDisplayItem[]>(() => {
    const targetEmail = guestEmail.trim().toLowerCase();
    if (!targetEmail) return [];

    const seenEvents = new Set<string>();
    const sorted = [...rsvps].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    const list: PassDisplayItem[] = [];
    for (const r of sorted) {
      const rEmail = (r.email || '').toLowerCase().trim();
      if (rEmail !== targetEmail || r.status !== 'confirmed') continue;

      const eventKey = r.event_id || r.event_slug;
      if (eventKey && seenEvents.has(eventKey)) continue;

      const event = events.find((e) => e.id === r.event_id || e.slug === r.event_id);
      if (!event) continue;
      if (eventKey) seenEvents.add(eventKey);

      let price = 'Free';
      if ((event as any).ticket_tiers?.length > 0) {
        price = `₹${(event as any).ticket_tiers[0].price}`;
      } else if (event.external_price_text) {
        price = event.external_price_text;
      }

      list.push({
        id: r.id,
        rsvp: r,
        event,
        passSerial: r.pass_serial || getPassSerialNumber(r, event, rsvps),
        price,
        formattedDate: formatPassDate(event.start_at),
        category: event.category || 'Vibe',
      });
    }
    return list;
  }, [rsvps, events, guestEmail]);

  const filteredPasses = useMemo(() => {
    const now = new Date();
    return realDisplayPasses.filter(({ rsvp, event, category }) => {
      if (passFilter === 'upcoming') {
        if (rsvp.status === 'cancelled') return false;
        if (event.start_at && new Date(event.start_at) < now) return false;
      } else if (passFilter === 'past') {
        if (!event.start_at || (new Date(event.start_at) >= now && rsvp.status !== 'cancelled')) {
          return false;
        }
      }

      if (passSearch.trim()) {
        const q = passSearch.toLowerCase().trim();
        return (
          event.title.toLowerCase().includes(q) ||
          (event.location_name || '').toLowerCase().includes(q) ||
          (event.city || '').toLowerCase().includes(q) ||
          category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [realDisplayPasses, passFilter, passSearch]);

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
      <VibeNavbar />

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-16 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <StatusPill tone="soft">Digital Pass Wallet</StatusPill>
            <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight pt-1">
              Your passes
            </h1>
            <p className="text-sm text-ink-secondary">
              Verified QR entry passes for your confirmed RSVPs.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {guestEmail && !isEditingEmail ? (
              <button
                type="button"
                onClick={() => setIsEditingEmail(true)}
                className="vibe-focus min-h-[42px] px-4 rounded-full bg-card border border-brand-surface text-xs font-semibold text-ink hover:bg-soft-circle inline-flex items-center gap-2 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5 text-violet" aria-hidden="true" />
                <span className="truncate max-w-[200px]">{guestEmail}</span>
              </button>
            ) : null}
            <Link href="/">
              <Button variant="secondary" size="sm">
                Explore events
              </Button>
            </Link>
          </div>
        </div>

        {/* Email Switcher */}
        {isEditingEmail || !guestEmail ? (
          <form
            onSubmit={handleSaveEmail}
            className="vibe-surface-paper rounded-card p-5 flex flex-col sm:flex-row sm:items-end gap-3"
          >
            <div className="flex-1">
              <Input
                id="pass-lookup-email"
                label="Look up passes by RSVP email"
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button type="submit" variant="primary" size="md">
                Load passes
              </Button>
              {isEditingEmail ? (
                <Button variant="text" size="md" onClick={() => setIsEditingEmail(false)}>
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        ) : null}

        {/* Filter Tabs + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 vibe-no-scrollbar">
            {(['upcoming', 'past', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPassFilter(tab)}
                className={`vibe-focus min-h-[40px] px-4 rounded-full text-xs font-semibold capitalize cursor-pointer transition-colors ${
                  passFilter === tab
                    ? 'bg-violet text-white'
                    : 'bg-soft-circle text-ink hover:bg-brand-surface'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-ink-secondary absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={passSearch}
              onChange={(e) => setPassSearch(e.target.value)}
              placeholder="Filter passes..."
              className="vibe-focus w-full min-h-[42px] pl-10 pr-9 rounded-full bg-card border border-brand-surface text-xs text-ink placeholder:text-ink-secondary/60 focus:border-violet"
            />
            {passSearch ? (
              <button
                type="button"
                onClick={() => setPassSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink-secondary hover:text-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Passes List */}
        {isSyncing ? (
          <BearLoader label="Syncing your passes..." />
        ) : filteredPasses.length === 0 ? (
          <BearEmptyState
            title="No passes here yet"
            description={
              guestEmail
                ? 'RSVP to an event and your verified QR pass will appear right here.'
                : 'Enter your RSVP email above or sign in to view your passes.'
            }
            actionLabel="Discover events"
            onAction={() => router.push('/')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredPasses.map((item) => (
              <article
                key={item.id}
                className="vibe-surface-paper rounded-card p-5 flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-start gap-4">
                  <div className="w-20 h-24 rounded-sticker overflow-hidden bg-ink shrink-0">
                    {item.event.cover_image_url ? (
                      <img
                        src={item.event.cover_image_url}
                        alt={item.event.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-violet flex items-center justify-center text-white">
                        <Ticket className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <StatusPill tone="pink">{item.category}</StatusPill>
                      <span className="text-xs font-bold text-violet tabular-nums">
                        {item.price}
                      </span>
                    </div>
                    <h2 className="font-display text-lg text-ink leading-snug line-clamp-2">
                      {item.event.title}
                    </h2>
                    <p className="text-xs text-ink-secondary flex items-center gap-1.5 truncate">
                      <Calendar className="w-3.5 h-3.5 shrink-0 text-violet" aria-hidden="true" />
                      <span>{item.formattedDate}</span>
                    </p>
                    <p className="text-xs text-ink-secondary flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-violet" aria-hidden="true" />
                      <span className="truncate">{item.event.location_name || item.event.city}</span>
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-soft-circle flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-semibold text-ink-secondary">
                    #{item.passSerial}
                  </span>
                  <div className="flex items-center gap-2">
                    <Link href={`/${item.event.slug}`}>
                      <Button variant="secondary" size="sm">
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Event</span>
                      </Button>
                    </Link>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setSelectedPass({ rsvp: item.rsvp, event: item.event })}
                    >
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Show QR</span>
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <VibeFooter />

      {selectedPass ? (
        <DigitalPassModal
          onClose={() => setSelectedPass(null)}
          rsvp={selectedPass.rsvp}
          event={selectedPass.event}
        />
      ) : null}
    </div>
  );
}

export default function PassesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-page flex items-center justify-center p-6">
          <BearLoader label="Loading passes..." />
        </div>
      }
    >
      <PassesInner />
    </Suspense>
  );
}
