'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, SlidersHorizontal, Sparkles, Wand2 } from 'lucide-react';
import { useAuth, getLocalAuthSession } from '@/lib/auth';
import { BearLoader, Button, StatusPill, VibeFooter, VibeNavbar } from '@/components/vibe';
import { HostAuthGate } from '@/components/vibe/HostAuthGate';

export default function CreateEventHubPage() {
  const { isLoggedIn, loading } = useAuth();
  const localSession = typeof window !== 'undefined' ? getLocalAuthSession() : null;
  const isAuth = isLoggedIn || Boolean(localSession);

  if (loading && !localSession) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center p-6">
        <BearLoader label="Loading host studio..." />
      </div>
    );
  }

  if (!isAuth && !loading) {
    return <HostAuthGate redirectPath="/create" />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
      <VibeNavbar />

      <main className="flex-1 w-full max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16 space-y-8">
        <div className="text-center space-y-3">
          <StatusPill tone="soft">
            <Sparkles className="w-3.5 h-3.5 text-violet" aria-hidden="true" />
            <span>Host a Vibe</span>
          </StatusPill>
          <h1 className="font-display text-3xl sm:text-5xl text-ink leading-tight text-balance">
            How do you want to create?
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary max-w-lg mx-auto">
            Drop a poster or link for instant AI setup, or craft every detail manually.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* AI Create Card */}
          <Link
            href="/create/ai"
            className="vibe-focus group vibe-surface-lavender rounded-card p-7 sm:p-8 flex flex-col justify-between gap-6 transition-transform duration-200 hover:-translate-y-1"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="w-12 h-12 rounded-full bg-violet text-white flex items-center justify-center">
                  <Wand2 className="w-6 h-6" aria-hidden="true" />
                </span>
                <StatusPill tone="gold">Fastest</StatusPill>
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-2xl text-ink">1-Click AI Creator</h2>
                <p className="text-sm text-ink/80 leading-relaxed">
                  Upload a flyer, paste an event link, or jot rough notes. Vibe extracts venue, schedule, and cover art automatically.
                </p>
              </div>

              <ul className="space-y-2 text-xs font-semibold text-ink/85">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-violet shrink-0" aria-hidden="true" />
                  <span>Poster OCR &amp; link extraction</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-violet shrink-0" aria-hidden="true" />
                  <span>Instant RSVP page &amp; QR pass ready</span>
                </li>
              </ul>
            </div>

            <Button variant="primary" size="lg" fullWidth>
              <span>Create with AI</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </Link>

          {/* Manual Create Card */}
          <Link
            href="/create/manual"
            className="vibe-focus group vibe-surface-paper rounded-card p-7 sm:p-8 flex flex-col justify-between gap-6 transition-transform duration-200 hover:-translate-y-1"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="w-12 h-12 rounded-full bg-soft-circle text-ink flex items-center justify-center">
                  <SlidersHorizontal className="w-6 h-6" aria-hidden="true" />
                </span>
                <StatusPill tone="soft">Full control</StatusPill>
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-2xl text-ink">Manual Builder</h2>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Customize every field, capacity limit, custom RSVP questions, and Flash Vibe settings in one clean form.
                </p>
              </div>

              <ul className="space-y-2 text-xs font-semibold text-ink-secondary">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-violet shrink-0" aria-hidden="true" />
                  <span>Custom RSVP fields &amp; capacity</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-violet shrink-0" aria-hidden="true" />
                  <span>Public or private invite-only links</span>
                </li>
              </ul>
            </div>

            <Button variant="secondary" size="lg" fullWidth>
              <span>Build manually</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </main>

      <VibeFooter />
    </div>
  );
}
