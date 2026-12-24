'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Calendar, MapPin, Search, X } from 'lucide-react';
import {
  MOST_LOVED_CATEGORIES,
  ALL_EXPLORE_CATEGORIES,
  MostLovedCategory,
} from '@/components/events/MostLovedSection';
import {
  BearEmptyState,
  Button,
  VibeEventCard,
  VibeEventCardSkeleton,
} from '@/components/vibe';
import {
  getUserCity,
  setUserLocation,
  getUserCoords,
  getCityCoordinates,
  calculateDistanceKm,
} from '@/lib/location';
import {
  getPublicEvents,
  isPublicLiveEvent,
  isFlashVibeEvent,
  syncEventsWithSupabase,
  syncDatePollsWithSupabase,
  subscribeToStore,
  SAMPLE_TEMPLATE_EVENTS,
  isEventExpired,
} from '@/lib/store';
import { EventItem } from '@/types';

export const DATE_FILTER_OPTIONS = [
  { id: 'anytime', label: 'Anytime' },
  { id: 'today', label: 'Today' },
  { id: 'weekend', label: 'This weekend' },
  { id: 'month', label: 'This month' },
] as const;

export type DateFilterType = (typeof DATE_FILTER_OPTIONS)[number]['id'];

const CITY_SHOWCASE: { city: string; label: string; photo: string }[] = [
  { city: 'All India', label: 'All cities', photo: '/assets/vibe-covers/terrace_cheers_goa_1797928433548.jpg' },
  { city: 'Mumbai', label: 'Mumbai', photo: '/assets/vibe-covers/party_dancing_mumbai_1797928431327.jpg' },
  { city: 'Bengaluru', label: 'Bengaluru', photo: '/assets/vibe-covers/rooftop_dinner_bangalore_1797928431923.jpg' },
  { city: 'New Delhi', label: 'New Delhi', photo: '/assets/vibe-covers/house_party_delhi_1797928434305.jpg' },
  { city: 'Goa', label: 'Goa', photo: '/assets/vibe-covers/live_gig_indie_1797928432758.jpg' },
  { city: 'Pune', label: 'Pune', photo: '/assets/vibe-covers/vinyl_dj_night_1797928436164.jpg' },
];

interface EventWithDistance extends EventItem {
  distanceKm?: number | null;
}

function formatHeroWhen(startAt?: string): string {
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

function matchesDateFilter(eventDateStr: string | undefined, filter: string): boolean {
  if (filter === 'anytime') return true;
  if (!eventDateStr) return false;
  const eventDate = new Date(eventDateStr);
  if (isNaN(eventDate.getTime())) return false;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (filter === 'today') {
    return eventDate >= todayStart && eventDate <= todayEnd;
  }

  if (filter === 'weekend') {
    const currentDay = now.getDay();
    const weekendStart = new Date(todayStart);

    if (currentDay === 0 || currentDay === 6) {
      // Already weekend
    } else if (currentDay === 5) {
      weekendStart.setHours(16, 0, 0, 0);
    } else {
      const daysUntilFriday = 5 - currentDay;
      weekendStart.setDate(weekendStart.getDate() + daysUntilFriday);
      weekendStart.setHours(16, 0, 0, 0);
    }

    const weekendEnd = new Date(weekendStart);
    const daysUntilSunday = (7 - weekendStart.getDay()) % 7;
    weekendEnd.setDate(weekendEnd.getDate() + daysUntilSunday);
    weekendEnd.setHours(23, 59, 59, 999);

    return eventDate >= weekendStart && eventDate <= weekendEnd;
  }

  if (filter === 'month' || filter === 'this_month') {
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return eventDate >= todayStart && eventDate <= monthEnd;
  }

  return true;
}

function matchesCategoryFilter(
  event: EventItem,
  selectedCategoryIds: string[],
  allCategories: MostLovedCategory[]
): boolean {
  if (selectedCategoryIds.length === 0) return true;

  const eTitle = event.title || '';
  const eTagline = event.tagline || '';
  const eDesc = event.description || '';
  const eCategory = (event.category || '').toLowerCase();
  const eFlashActivity = (event.flash_activity || '').toLowerCase();
  const eLocation = `${event.location_name || ''} ${event.location_address || ''} ${event.city || ''}`.toLowerCase();
  const eOrganizer = (event.organizer_name || '').toLowerCase();
  const eFlashTags = (event.theme?.flash_tags || []).join(' ').toLowerCase();
  const eText = `${eTitle} ${eTagline} ${eDesc} ${eCategory} ${eFlashActivity} ${eLocation} ${eOrganizer} ${eFlashTags}`.toLowerCase();

  return selectedCategoryIds.some((catId) => {
    if (catId === 'all') return true;

    const catObj = allCategories.find((c) => c.id === catId);
    if (!catObj) {
      return eCategory.includes(catId.toLowerCase()) || eText.includes(catId.toLowerCase());
    }

    if (catObj.keywords && catObj.keywords.length > 0) {
      if (catObj.keywords.some((kw) => eText.includes(kw.toLowerCase()))) {
        return true;
      }
    }

    if (catObj.categoryFilter && catObj.categoryFilter !== 'All') {
      const cf = catObj.categoryFilter.toLowerCase();
      if (eCategory.includes(cf) || eText.includes(cf)) {
        return true;
      }
    }

    const lowerName = catObj.name.toLowerCase();
    return eCategory.includes(lowerName) || eText.includes(lowerName);
  });
}

export default function WhatsOnFeed() {
  const searchParams = useSearchParams();
  const queryParam = searchParams.get('q') || searchParams.get('search') || '';
  const rawCatParam = searchParams.get('category') || '';
  const whenParam = searchParams.get('when') || 'anytime';
  const focusSearchParam = searchParams.get('focusSearch');

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [userCity, setUserCityState] = useState<string>('All India');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    if (!rawCatParam) return [];
    const lower = rawCatParam.toLowerCase();
    const matched = ALL_EXPLORE_CATEGORIES.find(
      (c) => c.id.toLowerCase() === lower || c.name.toLowerCase().includes(lower)
    );
    return matched ? [matched.id] : [];
  });

  const [dateFilter, setDateFilter] = useState<DateFilterType>(() => {
    if (whenParam === 'today' || whenParam === 'weekend' || whenParam === 'month') {
      return whenParam;
    }
    return 'anytime';
  });

  const [searchQuery, setSearchQuery] = useState(queryParam);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSearchParam === '1') {
      searchInputRef.current?.focus();
    }
  }, [focusSearchParam]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (queryParam) setSearchQuery(queryParam);
  }, [queryParam]);

  useEffect(() => {
    setEvents(getPublicEvents());
    setLoading(false);

    Promise.all([syncEventsWithSupabase(), syncDatePollsWithSupabase()])
      .then(() => {
        setEvents(getPublicEvents());
      })
      .catch(() => {});

    const update = () => setEvents(getPublicEvents());
    const unsub = subscribeToStore(update);
    return () => unsub();
  }, []);

  useEffect(() => {
    const syncLocation = () => {
      const city = getUserCity() || 'All India';
      setUserCityState(city);
      const coords = getUserCoords() || (city !== 'All India' ? getCityCoordinates(city) : null);
      setUserCoords(coords);
    };

    syncLocation();
    window.addEventListener('vibe:location_changed', syncLocation);
    return () => window.removeEventListener('vibe:location_changed', syncLocation);
  }, []);

  const handleSelectCityChip = useCallback((city: string) => {
    setUserLocation(city);
    setUserCityState(city);
  }, []);

  const publicLiveEvents = useMemo(() => {
    return events.filter((e) => isPublicLiveEvent(e) && !isFlashVibeEvent(e));
  }, [events]);

  const eventsWithDistance: EventWithDistance[] = useMemo(() => {
    const effectiveCoords =
      userCoords ||
      (userCity && userCity !== 'All India' ? getCityCoordinates(userCity) : null);

    return publicLiveEvents.map((e) => {
      const isSameCity = Boolean(
        userCity &&
        userCity !== 'All India' &&
        e.city?.toLowerCase().trim() === userCity.toLowerCase().trim()
      );

      if (isSameCity && effectiveCoords) {
        let eventLat = e.location_lat;
        let eventLng = e.location_lng;
        if (!eventLat || !eventLng) {
          const resolved = getCityCoordinates(e.city);
          if (resolved) {
            eventLat = resolved.lat;
            eventLng = resolved.lng;
          }
        }
        if (eventLat && eventLng) {
          return {
            ...e,
            distanceKm: calculateDistanceKm(effectiveCoords.lat, effectiveCoords.lng, eventLat, eventLng),
          };
        }
        return { ...e, distanceKm: 0 };
      }
      return { ...e, distanceKm: null };
    });
  }, [publicLiveEvents, userCoords, userCity]);

  const prominentEvents = useMemo(() => {
    const valid = eventsWithDistance
      .filter(isPublicLiveEvent)
      .filter((e) => !isFlashVibeEvent(e) && !isEventExpired(e));
    const pool =
      valid.length > 0
        ? valid
        : SAMPLE_TEMPLATE_EVENTS.filter((e) => isPublicLiveEvent(e) && !isEventExpired(e));

    if (userCity && userCity !== 'All India') {
      const cityLower = userCity.toLowerCase();
      const inCity = pool.filter((e) => e.city?.toLowerCase().includes(cityLower));
      const others = pool.filter((e) => !e.city?.toLowerCase().includes(cityLower));
      return [...inCity, ...others].slice(0, 5);
    }
    return pool.slice(0, 5);
  }, [eventsWithDistance, userCity]);

  const filteredEvents = useMemo(() => {
    return eventsWithDistance
      .filter(isPublicLiveEvent)
      .filter((e) => !isFlashVibeEvent(e))
      .filter((e) => {
        if (userCity && userCity !== 'All India') {
          const cityLower = userCity.toLowerCase().trim();
          const eventCity = (e.city || '').toLowerCase();
          const eventAddr = (e.location_address || '').toLowerCase();
          if (!eventCity.includes(cityLower) && !eventAddr.includes(cityLower)) {
            return false;
          }
        }

        const eTitle = e.title || '';
        const eTagline = e.tagline || '';
        const eDesc = e.description || '';
        const eCategory = (e.category || '').toLowerCase();
        const eFlashActivity = (e.flash_activity || '').toLowerCase();
        const eLocation = `${e.location_name || ''} ${e.location_address || ''} ${e.city || ''}`.toLowerCase();
        const eOrganizer = (e.organizer_name || '').toLowerCase();
        const eFlashTags = (e.theme?.flash_tags || []).join(' ').toLowerCase();
        const ePriceText = (e.external_price_text || '').toLowerCase();
        const eText = `${eTitle} ${eTagline} ${eDesc} ${eCategory} ${eFlashActivity} ${eLocation} ${eOrganizer} ${eFlashTags} ${ePriceText}`.toLowerCase();

        if (searchQuery.trim()) {
          const tokens = searchQuery.toLowerCase().trim().split(/\s+/).filter(Boolean);
          if (!tokens.every((token) => eText.includes(token))) return false;
        }

        if (dateFilter !== 'anytime' && !matchesDateFilter(e.start_at, dateFilter)) {
          return false;
        }

        if (!matchesCategoryFilter(e, selectedCategories, ALL_EXPLORE_CATEGORIES)) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const timeA = a.start_at ? new Date(a.start_at).getTime() : 0;
        const timeB = b.start_at ? new Date(b.start_at).getTime() : 0;
        return timeA - timeB;
      });
  }, [eventsWithDistance, userCity, searchQuery, dateFilter, selectedCategories]);

  const handleToggleCategory = useCallback((catId: string) => {
    setSelectedCategories((prev) => {
      if (catId === 'all') return [];
      if (prev.length === 1 && prev[0] === catId) return [];
      return [catId];
    });
  }, []);

  const handleResetFilters = useCallback(() => {
    setSelectedCategories([]);
    setDateFilter('anytime');
    setSearchQuery('');
    setUserLocation('All India');
    setUserCityState('All India');
  }, []);

  const heroEvent = prominentEvents[0];
  const secondaryEvents = prominentEvents.slice(1, 3);
  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCategories.length > 0 ||
    dateFilter !== 'anytime' ||
    (userCity !== '' && userCity !== 'All India');

  return (
    <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 pt-4 pb-24 md:pb-16 space-y-10">
      {/* 1. HOME HERO SPOTLIGHT */}
      {!hasActiveFilters && heroEvent ? (
        <section className="space-y-6" data-testid="home-hero-section">
          <article className="rounded-card sm:rounded-card-lg overflow-hidden bg-ink shadow-hero">
            <Link
              href={`/${heroEvent.slug}`}
              aria-label={`View ${heroEvent.title}`}
              className="vibe-focus group relative block w-full h-[220px] sm:h-[380px] overflow-hidden bg-ink"
            >
              {!heroImgFailed && heroEvent.cover_image_url ? (
                <img
                  src={heroEvent.cover_image_url}
                  alt={heroEvent.title}
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="w-full h-full bg-violet" />
              )}
            </Link>

            <div className="bg-ink px-5 sm:px-8 py-5 sm:py-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="min-w-0 space-y-1.5">
                <p className="text-xs sm:text-sm font-semibold text-gold truncate">
                  {formatHeroWhen(heroEvent.start_at)} · {heroEvent.location_name || heroEvent.city}
                </p>
                <h1 className="font-display text-2xl sm:text-4xl text-white leading-[1.1] text-balance">
                  {heroEvent.title}
                </h1>
              </div>

              <Link href={`/${heroEvent.slug}`} className="shrink-0">
                <Button variant="violet" size="md">
                  <span>RSVP</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </article>

          {/* 2. TWO SMALLER FEATURED EVENTS */}
          {secondaryEvents.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {secondaryEvents.map((ev, idx) => (
                <VibeEventCard
                  key={ev.id}
                  event={ev}
                  variant={idx === 0 ? 'white' : 'gold'}
                  showHostFace
                  className="h-[200px] sm:h-[220px]"
                />
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* 3. DISCOVER SECTION */}
      <section id="whats-on-feed" className="space-y-5" data-testid="discover-view">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl sm:text-4xl text-ink leading-tight">
            Discover
          </h2>
          <span className="text-xs font-semibold text-ink-secondary tabular-nums">
            {filteredEvents.length} {filteredEvents.length === 1 ? 'plan' : 'plans'}
          </span>
        </div>

        {/* Compact Photo City Selector */}
        <div
          className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 vibe-no-scrollbar"
          role="group"
          aria-label="Select Indian city"
        >
          {CITY_SHOWCASE.map((item) => {
            const active =
              item.city === 'All India'
                ? !userCity || userCity === 'All India'
                : userCity.toLowerCase().includes(item.city.toLowerCase());
            return (
              <button
                key={item.city}
                type="button"
                onClick={() => handleSelectCityChip(item.city)}
                aria-pressed={active}
                className={`vibe-focus relative shrink-0 w-24 sm:w-44 h-12 sm:h-20 rounded-[16px] sm:rounded-card-sm overflow-hidden text-left border-2 transition-all duration-150 active:scale-[0.97] cursor-pointer ${
                  active
                    ? 'border-violet ring-2 ring-violet'
                    : 'border-transparent opacity-90 hover:opacity-100'
                }`}
              >
                <img
                  src={item.photo}
                  alt={item.label}
                  className="absolute inset-0 w-full h-full object-cover object-[center_20%]"
                />
                <div className={`absolute inset-0 ${active ? 'bg-ink/55' : 'bg-ink/45'}`} />
                <div className="relative z-10 h-full p-2 sm:p-3 flex items-end gap-1">
                  {item.city === 'All India' ? (
                    <MapPin className="w-3.5 h-3.5 text-gold shrink-0 mb-0.5" aria-hidden="true" />
                  ) : null}
                  <span className="text-xs sm:text-sm font-semibold text-white whitespace-nowrap">
                    {item.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Search + Category Pills + Date Filter */}
        <div className="space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1">
              <label htmlFor="discover-search" className="sr-only">
                Search events, sports, neighbourhoods, or hosts
              </label>
              <Search
                className="w-4 h-4 text-ink-secondary absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                data-vibe-search-input="true"
                id="discover-search"
                type="text"
                role="searchbox"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search football, comedy, Indiranagar, rooftop..."
                className="vibe-focus w-full min-h-[46px] pl-11 pr-12 py-2.5 rounded-full bg-card border border-brand-surface text-sm text-ink placeholder:text-ink-secondary/60 focus:border-violet"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="vibe-focus absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-secondary hover:text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div
              className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 vibe-no-scrollbar"
              role="group"
              aria-label="Filter by timeframe"
            >
              {DATE_FILTER_OPTIONS.map((opt) => {
                const active = dateFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDateFilter(opt.id)}
                    aria-pressed={active}
                    className={`vibe-focus min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-ink text-white'
                        : 'bg-card text-ink border border-brand-surface hover:bg-soft-circle'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Filter Pills */}
          <div
            className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 vibe-no-scrollbar"
            role="group"
            aria-label="Filter by category"
          >
            <button
              type="button"
              onClick={() => handleToggleCategory('all')}
              aria-pressed={selectedCategories.length === 0}
              className={`vibe-focus min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedCategories.length === 0
                  ? 'bg-violet text-white'
                  : 'bg-soft-circle text-ink hover:bg-brand-surface'
              }`}
            >
              Every vibe
            </button>
            {MOST_LOVED_CATEGORIES.map((cat) => {
              const active = selectedCategories.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleToggleCategory(cat.id)}
                  aria-pressed={active}
                  className={`vibe-focus min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-violet text-white'
                      : 'bg-soft-circle text-ink hover:bg-brand-surface'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {hasActiveFilters && filteredEvents.length > 0 ? (
          <div className="flex justify-end">
            <Button variant="text" size="sm" onClick={handleResetFilters} className="px-2 text-violet">
              Reset filters
            </Button>
          </div>
        ) : null}

        {/* Events Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6">
            <div className="md:col-span-7"><VibeEventCardSkeleton className="h-[260px]" /></div>
            <div className="md:col-span-5"><VibeEventCardSkeleton className="h-[260px]" /></div>
            <div className="md:col-span-4"><VibeEventCardSkeleton className="h-[240px]" /></div>
            <div className="md:col-span-4"><VibeEventCardSkeleton className="h-[240px]" /></div>
            <div className="md:col-span-4"><VibeEventCardSkeleton className="h-[240px]" /></div>
          </div>
        ) : filteredEvents.length === 0 ? (
          <BearEmptyState
            title="No matching plans yet"
            description="Try another city, switch categories, or reset your filters."
            actionLabel="Show all events"
            onAction={handleResetFilters}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6">
            {filteredEvents.map((event, idx) => {
              const spanClass =
                idx === 0 && filteredEvents.length > 1
                  ? 'md:col-span-7'
                  : idx === 1 && filteredEvents.length > 1
                    ? 'md:col-span-5'
                    : 'md:col-span-6 lg:col-span-4';
              return (
                <div key={event.id} className={spanClass}>
                  <VibeEventCard
                    event={event}
                    variant="photo"
                    showHostFace
                    className={idx === 0 ? 'h-[224px] sm:h-[290px]' : 'h-[210px] sm:h-[250px]'}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
