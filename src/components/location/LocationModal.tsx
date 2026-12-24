'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Globe2, LocateFixed, MapPin, Search } from 'lucide-react';
import {
  INDIAN_CITIES,
  POPULAR_CITIES,
  reverseGeocodeCoords,
  setUserLocation,
  getUserCity,
} from '@/lib/location';
import { BottomSheet, Button } from '@/components/vibe';

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCity?: (city: string) => void;
  currentCity?: string;
}

export default function LocationModal({
  isOpen,
  onClose,
  onSelectCity,
  currentCity,
}: LocationModalProps) {
  const [search, setSearch] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeCity, setActiveCity] = useState<string>('All India');

  useEffect(() => {
    if (isOpen) {
      setActiveCity(currentCity || getUserCity() || 'All India');
      setErrorMsg(null);
      setSearch('');
    }
  }, [isOpen, currentCity]);

  const handleSelect = (city: string, coords?: { lat: number; lng: number } | null) => {
    setUserLocation(city, coords);
    setActiveCity(city);
    onSelectCity?.(city);
    onClose();
  };

  const handleDetectGps = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setErrorMsg('Location access is not available in this browser.');
      return;
    }
    setIsLocating(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const detected = await reverseGeocodeCoords(pos.coords.latitude, pos.coords.longitude);
          if (detected?.cityName) {
            handleSelect(detected.cityName, { lat: pos.coords.latitude, lng: pos.coords.longitude });
          } else {
            setErrorMsg('Could not match your coordinates. Pick a city below.');
          }
        } catch {
          setErrorMsg('Could not detect your city. Pick one below.');
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        setIsLocating(false);
        setErrorMsg('Location permission was not granted. Pick a city below.');
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
    );
  };

  const matchingCities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return POPULAR_CITIES;
    return Object.values(INDIAN_CITIES).filter(
      (c) => c.name.toLowerCase().includes(q) || c.state.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <BottomSheet open={isOpen} onClose={onClose} title="Pick your city" testId="location-modal">
      <div className="space-y-4">
        <Button
          variant="secondary"
          size="md"
          fullWidth
          loading={isLocating}
          onClick={handleDetectGps}
        >
          <LocateFixed className="w-4 h-4 text-violet" aria-hidden="true" />
          <span>Use my current location</span>
        </Button>

        {errorMsg ? (
          <p role="alert" className="text-xs font-semibold text-ink bg-pink/35 rounded-input p-3">
            {errorMsg}
          </p>
        ) : null}

        <div className="relative">
          <Search
            className="w-4 h-4 text-ink-secondary absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search city or state..."
            className="vibe-focus w-full min-h-[44px] pl-11 pr-4 py-2 rounded-full bg-page border border-brand-surface text-sm text-ink placeholder:text-ink-secondary/60 focus:border-violet"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[260px] overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => handleSelect('All India', null)}
            className={`vibe-focus min-h-[44px] px-3 py-2 rounded-input text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              activeCity === 'All India'
                ? 'bg-ink text-white'
                : 'bg-page text-ink hover:bg-soft-circle'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5 shrink-0 text-gold" aria-hidden="true" />
            <span className="truncate">All India</span>
          </button>

          {matchingCities.map((city) => {
            const active = activeCity.toLowerCase() === city.name.toLowerCase();
            return (
              <button
                key={city.name}
                type="button"
                onClick={() => handleSelect(city.name, { lat: city.lat, lng: city.lng })}
                className={`vibe-focus min-h-[44px] px-3 py-2 rounded-input text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-violet text-white'
                    : 'bg-page text-ink hover:bg-soft-circle'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
                <span className="truncate">{city.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </BottomSheet>
  );
}
