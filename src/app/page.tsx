'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import WhatsOnFeed from '@/components/events/WhatsOnFeed';
import { CallbackHandler } from '@/components/auth/CallbackHandler';
import ProductWalkthrough from '@/components/walkthrough/ProductWalkthrough';
import FloatingBotDrawer from '@/components/bot/FloatingBotDrawer';
import { BearLoader, SplashScreen, VibeFooter, VibeNavbar } from '@/components/vibe';

const SPLASH_SEEN_KEY = 'vibe_splash_seen_v1';

function LandingPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const codeParam = searchParams.get('code');

  const [showSplash, setShowSplash] = useState(false);
  const [checkedSplash, setCheckedSplash] = useState(false);

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(SPLASH_SEEN_KEY) === '1';
      setShowSplash(!seen);
    } catch {
      setShowSplash(false);
    } finally {
      setCheckedSplash(true);
    }
  }, []);

  if (codeParam) {
    return (
      <CallbackHandler
        customTitle="Signing you in with Google..."
        customSubtitle="Redirecting you back to Vibe..."
      />
    );
  }

  const dismissSplash = () => {
    try {
      window.localStorage.setItem(SPLASH_SEEN_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setShowSplash(false);
  };

  if (!checkedSplash) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center p-6">
        <BearLoader label="Loading Vibe..." />
      </div>
    );
  }

  if (showSplash) {
    return (
      <SplashScreen
        onContinue={dismissSplash}
        onSignIn={() => {
          dismissSplash();
          router.push('/login');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans selection:bg-brand-surface selection:text-ink overflow-x-clip">
      <VibeNavbar />

      <main className="flex-1 w-full">
        <WhatsOnFeed />
      </main>

      <VibeFooter />

      <ProductWalkthrough />
      <FloatingBotDrawer />
    </div>
  );
}

export default function LandingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-page flex items-center justify-center p-6">
          <BearLoader label="Loading Vibe..." />
        </div>
      }
    >
      <LandingPageContent />
    </Suspense>
  );
}
