'use client';

import Link from 'next/link';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { signInWithGoogle } from '@/lib/auth';
import { Button } from './Button';
import { GoogleColorLogo } from './GoogleColorLogo';
import { VibeFooter } from './VibeFooter';
import { VibeNavbar } from './VibeNavbar';

interface HostAuthGateProps {
  redirectPath: string;
  title?: string;
  subtitle?: string;
}

/** Shared sign-in gate for host creation routes. */
export function HostAuthGate({
  redirectPath,
  title = 'Sign in to host',
  subtitle = 'Publish your event, manage your guest list, and track live RSVPs in real time.',
}: HostAuthGateProps) {
  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
      <VibeNavbar />

      <main className="flex-1 max-w-md mx-auto px-4 py-12 sm:py-20 flex items-center justify-center w-full">
        <div className="w-full vibe-surface-paper rounded-card p-7 sm:p-9 text-center space-y-6">
          <div className="w-14 h-14 rounded-full bg-soft-circle text-violet mx-auto flex items-center justify-center">
            <Sparkles className="w-7 h-7" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl text-ink">{title}</h1>
            <p className="text-sm text-ink-secondary leading-relaxed">{subtitle}</p>
          </div>

          <Button
            variant="secondary"
            size="lg"
            fullWidth
            onClick={() => signInWithGoogle('organizer', redirectPath)}
          >
            <GoogleColorLogo className="w-5 h-5" />
            <span>Continue with Google</span>
          </Button>

          <div className="grid grid-cols-2 gap-3">
            <Link href={`/login?redirect=${encodeURIComponent(redirectPath)}`} className="block">
              <Button variant="white" size="md" fullWidth>
                Sign in
              </Button>
            </Link>
            <Link href={`/signup?redirect=${encodeURIComponent(redirectPath)}`} className="block">
              <Button variant="primary" size="md" fullWidth>
                Sign up
              </Button>
            </Link>
          </div>

          <div className="pt-4 border-t border-soft-circle flex items-center justify-center gap-2 text-xs text-ink-secondary">
            <ShieldCheck className="w-4 h-4 text-violet" aria-hidden="true" />
            <span>Free to host · Instant publishing</span>
          </div>
        </div>
      </main>

      <VibeFooter minimal />
    </div>
  );
}
