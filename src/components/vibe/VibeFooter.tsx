'use client';

import Link from 'next/link';
import { Globe, Instagram, Linkedin, Youtube } from 'lucide-react';
import { VibeLogo } from './VibeLogo';

const SOCIAL_LINKS = [
  { name: 'Swaniki Official', href: 'https://swaniki.com', Icon: Globe },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/company/swaniki', Icon: Linkedin },
  { name: 'Instagram', href: 'https://www.instagram.com/swaniki/', Icon: Instagram },
  { name: 'YouTube', href: 'https://www.youtube.com/@swaniki', Icon: Youtube },
];

/** Minimal, token-aligned footer preserving legal and navigation links. */
export function VibeFooter({ minimal = false }: { minimal?: boolean }) {
  return (
    <footer className="border-t border-brand-surface bg-card/70 text-ink-secondary font-sans mt-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <VibeLogo size="sm" />
            {!minimal ? (
              <p className="text-xs text-ink-secondary max-w-md leading-relaxed">
                Discover, host, and RSVP for house parties, live music gigs, sports meetups, and cultural gatherings across India.
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {SOCIAL_LINKS.map(({ name, href, Icon }) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={name}
                className="vibe-focus w-9 h-9 rounded-full bg-soft-circle text-ink hover:bg-brand-surface flex items-center justify-center transition-colors"
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-soft-circle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <p>© 2026 Swaniki LLP. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4 font-medium">
            <Link href="/vibes" className="hover:text-ink transition-colors">
              Instants
            </Link>
            <Link href="/create" className="hover:text-ink transition-colors">
              Create
            </Link>
            <Link href="/passes" className="hover:text-ink transition-colors">
              Passes
            </Link>
            <Link href="/disclaimer" className="hover:text-ink transition-colors">
              Disclaimer
            </Link>
            <Link href="/terms" className="hover:text-ink transition-colors">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-ink transition-colors">
              Privacy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
