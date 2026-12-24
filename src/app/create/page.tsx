'use client';

import React from 'react';
import SingleStepCreateForm from '@/components/events/SingleStepCreateForm';
import { useAuth, getLocalAuthSession } from '@/lib/auth';
import { BearLoader, VibeFooter, VibeNavbar } from '@/components/vibe';
import { HostAuthGate } from '@/components/vibe/HostAuthGate';

export default function CreateEventPage() {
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

      <main className="flex-1">
        <SingleStepCreateForm mode="manual" />
      </main>

      <VibeFooter minimal />
    </div>
  );
}
