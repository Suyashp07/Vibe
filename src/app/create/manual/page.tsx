'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import SingleStepCreateForm from '@/components/events/SingleStepCreateForm';
import { useAuth, getLocalAuthSession } from '@/lib/auth';
import { BearLoader, StatusPill, VibeFooter, VibeNavbar } from '@/components/vibe';
import { HostAuthGate } from '@/components/vibe/HostAuthGate';

export default function CreateManualPage() {
  const { isLoggedIn, loading } = useAuth();
  const localSession = typeof window !== 'undefined' ? getLocalAuthSession() : null;
  const isAuth = isLoggedIn || Boolean(localSession);

  if (loading && !localSession) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center p-6">
        <BearLoader label="Loading event builder..." />
      </div>
    );
  }

  if (!isAuth && !loading) {
    return <HostAuthGate redirectPath="/create/manual" />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
      <VibeNavbar />

      <div className="w-full max-w-[1120px] mx-auto px-4 sm:px-6 pt-5 flex items-center justify-between">
        <Link
          href="/create"
          className="vibe-focus min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </Link>
        <StatusPill tone="soft">Manual Builder</StatusPill>
      </div>

      <main className="flex-1 pb-24 md:pb-12">
        <SingleStepCreateForm mode="manual" />
      </main>

      <VibeFooter minimal />
    </div>
  );
}
