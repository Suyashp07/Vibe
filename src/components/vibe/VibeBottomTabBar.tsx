'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Clapperboard, Home, PlusCircle, Ticket, User } from 'lucide-react';

interface VibeBottomTabBarProps {
  isReelsMode?: boolean;
  darkShell?: boolean;
}

const MOBILE_TABS = [
  { href: '/', label: 'Home', Icon: Home },
  { href: '/passes', label: 'Passes', Icon: Ticket },
  { href: '/vibes', label: 'Instants', Icon: Clapperboard },
  { href: '/create', label: 'Create', Icon: PlusCircle },
  { href: '/profile', label: 'Profile', Icon: User },
];

/** Mobile 5-tab bottom navigation bar. */
export function VibeBottomTabBar({
  isReelsMode = false,
  darkShell = false,
}: VibeBottomTabBarProps) {
  const pathname = usePathname();

  return (
    <nav
      className={
        isReelsMode
          ? 'md:hidden fixed bottom-3 left-3 right-3 z-30 h-[62px] rounded-full bg-ink/90 backdrop-blur-md px-1.5 grid grid-cols-5 items-center shadow-reels-nav'
          : `md:hidden fixed bottom-0 left-0 right-0 z-30 h-[66px] backdrop-blur-md px-1.5 grid grid-cols-5 items-center pb-safe transition-colors duration-300 ${
              darkShell
                ? 'bg-ink/95 border-t border-white/10'
                : 'bg-card/95 shadow-bottom-nav'
            }`
      }
      aria-label="Mobile navigation"
    >
      {MOBILE_TABS.map(({ href, label, Icon }) => {
        const active =
          href === '/'
            ? pathname === '/'
            : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`vibe-focus h-[48px] min-h-[44px] w-full rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-200 ${
              active
                ? isReelsMode || darkShell
                  ? 'bg-card text-ink'
                  : 'bg-ink text-white'
                : isReelsMode || darkShell
                  ? 'text-white/85 hover:text-white'
                  : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
