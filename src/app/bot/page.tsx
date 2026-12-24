'use client';

import React from 'react';
import BotCreateSection from '@/components/events/BotCreateSection';
import { VibeFooter, VibeNavbar } from '@/components/vibe';

export default function BotPage() {
  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
      <VibeNavbar />

      <main className="flex-1 max-w-[1120px] mx-auto px-4 sm:px-6 pt-4 pb-24 md:pb-12 w-full overflow-x-hidden">
        <BotCreateSection />
      </main>

      <VibeFooter />
    </div>
  );
}
