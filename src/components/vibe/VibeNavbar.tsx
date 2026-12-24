'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, MapPin, Search, ShieldCheck, Ticket } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { getUserCity } from '@/lib/location';
import { getUserConfirmedPasses } from '@/lib/store';
import { ADMIN_BASE_PATH } from '@/lib/adminConstants';
import LocationModal from '@/components/location/LocationModal';
import AuthModal from '@/components/auth/AuthModal';
import { AvatarCircle } from './AvatarCircle';
import { Button } from './Button';
import { VibeLogo } from './VibeLogo';
import { VibeBottomTabBar } from './VibeBottomTabBar';

interface VibeNavbarProps {
  /** Use floating dark pill style (e.g. on /vibes full-screen reels). */
  isReelsMode?: boolean;
  /** Optional dark shell override for themed event pages. */
  darkShell?: boolean;
  onSearchClick?: () => void;
}

const DESKTOP_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/vibes', label: 'Instants' },
  { href: '/create', label: 'Create' },
  { href: '/passes', label: 'Passes' },
];

/** Unified responsive top navigation bar + mobile bottom tab bar. */
export function VibeNavbar({
  isReelsMode = false,
  darkShell = false,
  onSearchClick,
}: VibeNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, isLoggedIn, isStaff } = useAuth();

  const [mounted, setMounted] = useState(false);
  const [activeCity, setActiveCity] = useState('All India');
  const [passCount, setPassCount] = useState(0);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    setActiveCity(getUserCity() || 'All India');

    const handleLocationChange = () => {
      setActiveCity(getUserCity() || 'All India');
    };
    window.addEventListener('vibe:location_changed', handleLocationChange);
    return () => window.removeEventListener('vibe:location_changed', handleLocationChange);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const email = (
      profile?.email ||
      (typeof window !== 'undefined'
        ? localStorage.getItem('vibe_guest_email') || localStorage.getItem('vibe_user_email') || ''
        : '')
    )
      .trim()
      .toLowerCase();

    if (!email) {
      setPassCount(0);
      return;
    }
    setPassCount(getUserConfirmedPasses(email).length);
  }, [mounted, profile?.email]);

  const isLightText = isReelsMode || darkShell;

  const handleSearch = () => {
    if (onSearchClick) {
      onSearchClick();
      return;
    }
    if (pathname !== '/') {
      router.push('/?focusSearch=1');
    } else {
      const el = document.querySelector<HTMLInputElement>('[data-vibe-search-input="true"]');
      el?.focus();
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <>
      <header
        className={
          isReelsMode
            ? 'hidden md:block fixed top-0 inset-x-0 z-30 h-[64px] bg-transparent pointer-events-none'
            : `sticky top-0 z-30 h-[64px] backdrop-blur-md transition-colors duration-300 ${
                darkShell
                  ? 'bg-ink/95 border-b border-white/10'
                  : 'bg-page/95'
              }`
        }
        data-testid="top-navbar"
      >
        <div className="w-full max-w-[1280px] h-full mx-auto px-4 sm:px-6 grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-4">
          {/* LEFT: Logo + Desktop Primary Links */}
          <div className="flex items-baseline gap-5 lg:gap-7 pointer-events-auto min-w-0">
            <Link
              href="/"
              aria-label="Vibe home"
              className={`vibe-focus min-h-[44px] inline-flex items-baseline shrink-0 ${
                isReelsMode ? 'px-3.5 py-2 rounded-full bg-ink/85 backdrop-blur-md' : ''
              }`}
            >
              <VibeLogo size="md" tone={isLightText ? 'light' : 'dark'} />
            </Link>

            <nav className="hidden md:flex items-baseline gap-4 lg:gap-5" aria-label="Primary navigation">
              {DESKTOP_LINKS.map((item) => {
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`vibe-focus py-2 text-sm whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 ${
                      active
                        ? isLightText
                          ? 'font-semibold text-white underline decoration-gold decoration-2 underline-offset-8'
                          : 'font-semibold text-ink underline decoration-violet decoration-2 underline-offset-8'
                        : isLightText
                          ? 'font-medium text-brand-surface hover:text-white'
                          : 'font-medium text-ink-secondary hover:text-ink'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.href === '/passes' && passCount > 0 ? (
                      <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-violet text-white text-[10px] font-bold">
                        {passCount}
                      </span>
                    ) : null}
                  </Link>
                );
              })}

              {mounted && isLoggedIn ? (
                <Link
                  href="/dashboard"
                  aria-current={pathname.startsWith('/dashboard') ? 'page' : undefined}
                  className={`vibe-focus py-2 text-sm whitespace-nowrap shrink-0 transition-colors ${
                    pathname.startsWith('/dashboard')
                      ? isLightText
                        ? 'font-semibold text-white underline decoration-gold decoration-2 underline-offset-8'
                        : 'font-semibold text-ink underline decoration-violet decoration-2 underline-offset-8'
                      : isLightText
                        ? 'font-medium text-brand-surface hover:text-white'
                        : 'font-medium text-ink-secondary hover:text-ink'
                  }`}
                >
                  Host
                </Link>
              ) : null}

              {mounted && isStaff ? (
                <Link
                  href={ADMIN_BASE_PATH}
                  className={`vibe-focus py-2 text-sm whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1 ${
                    isLightText
                      ? 'font-medium text-gold hover:text-white'
                      : 'font-semibold text-violet hover:text-ink'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Admin</span>
                </Link>
              ) : null}
            </nav>
          </div>

          {/* CENTER: Location Selector */}
          <div className="justify-self-center pointer-events-auto min-w-0 max-w-full">
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              data-testid="navbar-location-btn"
              aria-label={`Change location, currently ${activeCity}`}
              className={`vibe-focus min-h-[40px] max-w-[165px] sm:max-w-[260px] px-3 sm:px-4 rounded-full inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                isReelsMode
                  ? 'bg-ink/85 backdrop-blur-md text-white hover:bg-ink'
                  : darkShell
                    ? 'bg-white/10 text-white hover:bg-white/15'
                    : 'bg-card text-ink hover:bg-soft-circle/70 shadow-nav-pill'
              }`}
            >
              <MapPin
                className={`w-3.5 h-3.5 shrink-0 ${isLightText ? 'text-gold' : 'text-violet'}`}
                aria-hidden="true"
              />
              <span className="truncate">{mounted ? activeCity : 'All India'}</span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden="true" />
            </button>
          </div>

          {/* RIGHT: Search + Passes (mobile quick) + Profile / Sign in */}
          <div className="flex items-center justify-end gap-2 pointer-events-auto shrink-0">
            <button
              type="button"
              onClick={handleSearch}
              aria-label="Search events"
              className={`vibe-focus min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isReelsMode
                  ? 'bg-ink/85 backdrop-blur-md text-white hover:bg-ink'
                  : darkShell
                    ? 'bg-white/10 text-white hover:bg-white/15'
                    : 'bg-card text-ink hover:bg-soft-circle shadow-nav-pill'
              }`}
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>

            <Link
              href="/passes"
              aria-label="My RSVP Passes"
              className={`md:hidden vibe-focus relative min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center transition-colors ${
                isLightText ? 'bg-white/10 text-white' : 'bg-card text-ink shadow-nav-pill'
              }`}
            >
              <Ticket className="w-4 h-4" aria-hidden="true" />
              {passCount > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-violet text-white text-[10px] font-bold flex items-center justify-center">
                  {passCount}
                </span>
              ) : null}
            </Link>

            {mounted && isLoggedIn && profile ? (
              <Link
                href="/profile"
                aria-label="Your profile"
                className="vibe-focus rounded-full p-0.5 inline-flex items-center"
              >
                <AvatarCircle
                  name={profile.name || profile.email || 'Vibe'}
                  src={profile.avatar_url}
                  sizeClass="w-9 h-9"
                  borderClass={isLightText ? 'border-2 border-white/60' : 'border-2 border-card'}
                />
              </Link>
            ) : (
              <Button
                variant={isLightText ? 'white' : 'primary'}
                size="sm"
                onClick={() => setAuthModalOpen(true)}
                className="min-h-[40px] px-4"
              >
                Sign in
              </Button>
            )}
          </div>
        </div>
      </header>

      <VibeBottomTabBar isReelsMode={isReelsMode} darkShell={darkShell} />

      <LocationModal
        isOpen={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        onSelectCity={(city) => {
          setActiveCity(city);
          setLocationModalOpen(false);
        }}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </>
  );
}
