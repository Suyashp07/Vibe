'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Heart, Search, Trash2, X } from 'lucide-react';
import {
  BearEmptyState,
  BearLoader,
  Button,
  StatusPill,
  VibeEventCard,
  VibeFooter,
  VibeNavbar,
} from '@/components/vibe';
import { getEvents, syncEventsWithSupabase } from '@/lib/store';
import { EventItem } from '@/types';

export default function SavedEventsPage() {
  const router = useRouter();
  const [savedEvents, setSavedEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadSavedEvents = async () => {
    if (typeof window === 'undefined') return;
    try {
      const savedIds: string[] = JSON.parse(localStorage.getItem('vibe_wishlist') || '[]');
      if (!savedIds || savedIds.length === 0) {
        setSavedEvents([]);
        setLoading(false);
        return;
      }

      let all = getEvents();
      if (!all || all.length === 0) {
        all = await syncEventsWithSupabase();
      }

      const filtered = (all || []).filter(
        (e) => savedIds.includes(e.id) || (e.slug && savedIds.includes(e.slug))
      );
      setSavedEvents(filtered);
    } catch (err) {
      console.error('Error loading saved events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSavedEvents();
    const handleUpdate = () => loadSavedEvents();
    window.addEventListener('vibe:wishlist-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('vibe:wishlist-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const filteredEvents = useMemo(() => {
    if (!searchQuery.trim()) return savedEvents;
    const q = searchQuery.toLowerCase().trim();
    return savedEvents.filter(
      (e) =>
        (e.title || '').toLowerCase().includes(q) ||
        (e.city || '').toLowerCase().includes(q) ||
        (e.location_name || '').toLowerCase().includes(q) ||
        (e.category || '').toLowerCase().includes(q)
    );
  }, [savedEvents, searchQuery]);

  const handleClearAll = () => {
    if (typeof window === 'undefined') return;
    if (!confirm('Remove all saved events from your wishlist?')) return;
    localStorage.setItem('vibe_wishlist', JSON.stringify([]));
    window.dispatchEvent(new Event('vibe:wishlist-updated'));
    setSavedEvents([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
      <VibeNavbar />

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-16 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/profile"
            className="vibe-focus min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to profile</span>
          </Link>

          {savedEvents.length > 0 ? (
            <Button variant="secondary" size="sm" onClick={handleClearAll}>
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear all</span>
            </Button>
          ) : null}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <StatusPill tone="pink">
              <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Saved ({savedEvents.length})</span>
            </StatusPill>
            <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight pt-1">
              Saved events
            </h1>
            <p className="text-sm text-ink-secondary">
              Experiences you bookmarked to attend or keep an eye on.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-ink-secondary absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved events..."
              className="vibe-focus w-full min-h-[44px] pl-10 pr-9 rounded-full bg-card border border-brand-surface text-xs text-ink placeholder:text-ink-secondary/60 focus:border-violet"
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

        {loading ? (
          <BearLoader label="Loading saved events..." />
        ) : filteredEvents.length === 0 ? (
          <BearEmptyState
            title="No saved events yet"
            description="Tap the heart on any event you like and it will show up right here."
            actionLabel="Explore events"
            onAction={() => router.push('/')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredEvents.map((event) => (
              <VibeEventCard
                key={event.id}
                event={event}
                variant="photo"
                showHostFace
                className="h-[240px]"
              />
            ))}
          </div>
        )}
      </main>

      <VibeFooter />
    </div>
  );
}
