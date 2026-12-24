'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Compass,
  Zap,
  Bot,
  Plus,
  ArrowRight,
  ArrowLeft,
  X,
  Check,
  MapPin,
  Ticket,
  Users,
  MessageCircle,
  Send,
  Calendar,
  Radio,
  LayoutDashboard,
} from 'lucide-react';

interface StepItem {
  id: string;
  target?: string;
  fallbackTarget?: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
  cta: string;
  skip?: string;
}

const ALL_STEPS: StepItem[] = [
  {
    id: 'welcome',
    icon: Sparkles,
    title: 'Welcome to Vibe',
    text: 'Find events, join last-minute meetups, or host your own. A 30-second tour.',
    cta: 'Start →',
    skip: 'Skip',
  },
  {
    id: 'categories',
    target: '#vt-categories-grid',
    fallbackTarget: '#vt-categories',
    icon: Compass,
    title: 'Pick your vibe',
    text: 'Tap a category to see matching events near you.',
    cta: 'Next →',
  },
  {
    id: 'instant',
    target: '#vt-instant',
    fallbackTarget: '#vt-instant-mobile',
    icon: Zap,
    title: 'Vibe Instant',
    text: 'Spontaneous meetups happening right now. Just show up.',
    cta: 'Next →',
  },
  {
    id: 'dashboard',
    target: '#vt-dashboard',
    fallbackTarget: '#vt-dashboard-mobile',
    icon: LayoutDashboard,
    title: 'Host Dashboard',
    text: 'Track live RSVPs, revenue, guest passes, and QR check-ins in real time.',
    cta: 'Next →',
  },
  {
    id: 'bot',
    target: '#vt-bot',
    fallbackTarget: '#vt-bot-mobile',
    icon: Bot,
    title: 'Vibe AI Bot',
    text: 'Chat on WhatsApp or Telegram to discover vibes, book passes, or host in seconds.',
    cta: 'Next →',
  },
  {
    id: 'host',
    target: '#vt-host',
    fallbackTarget: '#vt-host-mobile',
    icon: Plus,
    title: 'Host an event',
    text: 'Create an event in minutes — or straight from WhatsApp or Telegram.',
    cta: 'Got it 🎉',
  },
];

const STORAGE_KEY = 'vibe_walkthrough_hidden';
const AUTO_START_DELAY = 850;

export default function ProductWalkthrough() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [activeSteps, setActiveSteps] = useState<StepItem[]>(ALL_STEPS);
  const [isMounted, setIsMounted] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diffX = touchEndX - touchStartX.current;
    if (diffX < -45) {
      // Swiped left -> next
      handleNext();
    } else if (diffX > 45) {
      // Swiped right -> back
      handleBack();
    }
    touchStartX.current = null;
  };

  // Helper to find visible target DOM element across Desktop and Mobile
  const findElement = useCallback((step: StepItem): HTMLElement | null => {
    if (!step.target && !step.fallbackTarget) return null;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    // Prefer mobile fallback if on small viewport
    const targets = isMobile
      ? [step.fallbackTarget, step.target].filter(Boolean) as string[]
      : [step.target, step.fallbackTarget].filter(Boolean) as string[];

    for (const sel of targets) {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (el) {
        const rect = el.getBoundingClientRect();
        // Check element has non-zero size and is visible
        // (Do NOT use offsetParent !== null because position:fixed elements return offsetParent === null)
        if (rect.width > 0 && rect.height > 0) {
          const style = window.getComputedStyle(el);
          if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
            return el;
          }
        }
      }
    }
    return null;
  }, []);

  // Update target rect for current step
  const updatePosition = useCallback(() => {
    if (!isOpen) return;
    const step = activeSteps[currentStep];
    if (!step || !step.target) {
      setTargetRect(null);
      return;
    }
    const el = findElement(step);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    setTargetRect(rect);
  }, [isOpen, activeSteps, currentStep, findElement]);

  // Handle tour open check on mount / navigation
  useEffect(() => {
    setIsMounted(true);
    if (pathname !== '/') return;

    const filtered = ALL_STEPS.filter((s) => {
      if (!s.target) return true;
      return findElement(s) !== null;
    });
    setActiveSteps(filtered.length > 0 ? filtered : ALL_STEPS);

    const isForced = /[?&](tour|walkthrough)=1/.test(window.location.search);
    const isExplicitlyDisabled = /[?&](no_tour|no_walkthrough|no_splash)=1/.test(window.location.search);
    const isHidden = isExplicitlyDisabled || (typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) === '1' : false);

    if (isForced || !isHidden) {
      if (typeof window !== 'undefined') {
        (window as any).__vibeWalkthroughActive = true;
      }

      const startTour = () => {
        const currentFiltered = ALL_STEPS.filter((s) => {
          if (!s.target) return true;
          return findElement(s) !== null;
        });
        setActiveSteps(currentFiltered.length > 0 ? currentFiltered : ALL_STEPS);
        setCurrentStep(0);
        setIsOpen(true);
      };

      const timer = setTimeout(startTour, AUTO_START_DELAY);
      return () => clearTimeout(timer);
    } else {
      if (typeof window !== 'undefined') {
        (window as any).__vibeWalkthroughActive = false;
      }
    }
  }, [pathname, findElement]);

  // Support manual tour trigger via global event
  useEffect(() => {
    const handleStartTour = () => {
      const filtered = ALL_STEPS.filter((s) => {
        if (!s.target) return true;
        return findElement(s) !== null;
      });
      setActiveSteps(filtered.length > 0 ? filtered : ALL_STEPS);
      setCurrentStep(0);
      if (typeof window !== 'undefined') {
        (window as any).__vibeWalkthroughActive = true;
      }
      setIsOpen(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('vibe:start_tour', handleStartTour);
    return () => window.removeEventListener('vibe:start_tour', handleStartTour);
  }, [findElement]);

  // Handle step change & scrolling target into view
  useEffect(() => {
    if (!isOpen) return;

    const step = activeSteps[currentStep];
    if (step && step.id) {
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

      if (step.id === 'categories') {
        const el = findElement(step);
        if (el) {
          const topOffset = el.getBoundingClientRect().top + window.scrollY - (isMobile ? 80 : 130);
          window.scrollTo({ top: Math.max(0, topOffset), behavior: 'smooth' });
        }
      } else if (step.id === 'instant' || step.id === 'host' || step.id === 'bot') {
        if (!isMobile) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (step.id === 'bot') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    }

    const timer = setTimeout(updatePosition, 320);
    return () => clearTimeout(timer);
  }, [isOpen, currentStep, activeSteps, findElement, updatePosition]);

  // Resize and scroll listeners
  useEffect(() => {
    if (!isOpen) return;

    const handleResize = () => updatePosition();
    const handleScroll = () => requestAnimationFrame(updatePosition);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTour();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handleBack();
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, updatePosition]);

  const closeTour = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, '1');
      (window as any).__vibeWalkthroughActive = false;
      window.dispatchEvent(new CustomEvent('vibe:walkthrough_completed'));
    }
    setIsOpen(false);
  };

  const handleNext = () => {
    if (currentStep < activeSteps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      closeTour();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  if (!isMounted || pathname !== '/') return null;

  const currentStepData = activeSteps[currentStep] || ALL_STEPS[0];
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === activeSteps.length - 1;
  const StepIcon = currentStepData.icon || Sparkles;

  // Calculate Tooltip position & caret orientation relative to viewport
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const cardWidth = typeof window !== 'undefined' ? Math.min(390, window.innerWidth - 32) : 380;
  const cardHeight = cardRef.current ? cardRef.current.offsetHeight : 240;

  let computedTop = 0;
  let computedLeft = 0;
  let arrowPlacement: 'up' | 'down' | 'none' = 'none';
  let arrowOffsetLeft = cardWidth / 2 - 8;

  if (targetRect && !isFirstStep) {
    if (isMobile) {
      const currentId = activeSteps[currentStep]?.id;
      const actualCardLeft = typeof window !== 'undefined'
        ? (window.innerWidth > 422 ? (window.innerWidth - Math.min(390, window.innerWidth - 32)) / 2 : 16)
        : 16;
      const targetCenter = targetRect.left + targetRect.width / 2;
      arrowOffsetLeft = Math.max(
        20,
        Math.min(cardWidth - 28, targetCenter - actualCardLeft - 7)
      );

      if (currentId === 'bot' || currentId === 'instant' || currentId === 'host') {
        arrowPlacement = 'down';
      } else {
        arrowPlacement = 'none';
      }
    } else {
      const margin = 18;
      // Prefer positioning below the target
      if (targetRect.bottom + cardHeight + margin < window.innerHeight) {
        computedTop = targetRect.bottom + margin;
        arrowPlacement = 'up';
      } else {
        // Position above the target
        computedTop = Math.max(margin, targetRect.top - cardHeight - margin);
        arrowPlacement = 'down';
      }

      computedLeft = targetRect.left + targetRect.width / 2 - cardWidth / 2;
      computedLeft = Math.max(margin, Math.min(computedLeft, window.innerWidth - cardWidth - margin));

      arrowOffsetLeft = Math.max(
        18,
        Math.min(cardWidth - 28, targetRect.left + targetRect.width / 2 - computedLeft - 8)
      );
    }
  }

  return (
    <>
      {/* Main Walkthrough Modal & Spotlight Overlay */}
      <AnimatePresence>
        {isOpen && (
          <div
            className="fixed inset-0 z-[9990] select-none font-sans"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tour-title"
          >
            {/* 1. Backdrop for Welcome Modal (Step 1 only) - Crisp dark scrim without any blur */}
            {isFirstStep && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 bg-[#040A1E]/75"
                onClick={closeTour}
              />
            )}

            {/* Click-outside dismiss handler for Steps 2-5 (Completely transparent - zero blur, zero dimming) */}
            {!isFirstStep && (
              <div
                className="fixed inset-0 bg-transparent z-[9991]"
                onClick={closeTour}
              />
            )}

            {/* 2. Animated Spotlight Cutout with Crisp High-Contrast Ring */}
            {targetRect && !isFirstStep && (
              <motion.div
                initial={false}
                animate={(() => {
                  const currentId = activeSteps[currentStep]?.id;
                  let top = Math.max(0, targetRect.top - 8);
                  let left = Math.max(0, targetRect.left - 8);
                  let width = targetRect.width + 16;
                  let height = targetRect.height + 16;
                  let radius = '24px';

                  if (isMobile) {
                    if (currentId === 'categories') {
                      height = Math.min(height, window.innerHeight * 0.38);
                      radius = '20px';
                    } else if (currentId === 'instant') {
                      width = Math.max(width, 58);
                      height = Math.max(height, 58);
                      left = targetRect.left + targetRect.width / 2 - width / 2;
                      top = targetRect.top + targetRect.height / 2 - height / 2;
                      radius = '9999px';
                    } else if (currentId === 'dashboard') {
                      width = Math.max(width, 58);
                      height = Math.max(height, 58);
                      left = targetRect.left + targetRect.width / 2 - width / 2;
                      top = targetRect.top + targetRect.height / 2 - height / 2;
                      radius = '9999px';
                    } else if (currentId === 'bot') {
                      width = Math.max(width, 48);
                      height = Math.max(height, 48);
                      left = targetRect.left + targetRect.width / 2 - width / 2;
                      top = targetRect.top + targetRect.height / 2 - height / 2;
                      radius = '9999px';
                    } else if (currentId === 'host') {
                      width = Math.max(width, 62);
                      height = Math.max(height, 62);
                      left = targetRect.left + targetRect.width / 2 - width / 2;
                      top = targetRect.top + targetRect.height / 2 - height / 2;
                      radius = '9999px';
                    }
                  } else {
                    radius = targetRect.height > 60 ? '24px' : '9999px';
                  }

                  return {
                    top,
                    left,
                    width,
                    height,
                    borderRadius: radius,
                  };
                })()}
                transition={{ type: 'spring', damping: 28, stiffness: 220 }}
                className="fixed pointer-events-none z-[9992] shadow-[0_0_0_9999px_rgba(36,17,63,0.65),0_0_0_3px_#FFFFFF]"
              >
                <div className="absolute -inset-1 rounded-[inherit] border-2 border-violet pointer-events-none" />
              </motion.div>
            )}

            {/* 3. Refined Tour Card Popup with Dynamic Content & Micro-Animations */}
            <motion.div
              ref={cardRef}
              key={currentStep}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ duration: 0.22, ease: [0.2, 0.9, 0.3, 1] }}
              style={(() => {
                if (!targetRect || isFirstStep) {
                  return {
                    position: 'fixed',
                    inset: 0,
                    margin: 'auto',
                    width: 'calc(100vw - 32px)',
                    maxWidth: '390px',
                    height: 'fit-content',
                    maxHeight: 'calc(100vh - 32px)',
                    zIndex: 9995,
                  };
                }

                if (isMobile) {
                  const currentId = activeSteps[currentStep]?.id;
                  if (currentId === 'bot') {
                    // Floating bot button is fixed near bottom-right (bottom-20 / ~80px)
                    // Position card cleanly ABOVE the floating bot button
                    const botBottomOffset = targetRect
                      ? Math.max(140, Math.round(window.innerHeight - targetRect.top + 14))
                      : 144;
                    return {
                      position: 'fixed',
                      bottom: `${botBottomOffset}px`,
                      left: '16px',
                      right: '16px',
                      maxWidth: '390px',
                      margin: '0 auto',
                      width: 'calc(100vw - 32px)',
                      maxHeight: 'calc(100vh - 170px)',
                      overflowY: 'auto' as const,
                      zIndex: 9995,
                    };
                  }
                  // Mobile bottom navigation bar sits at bottom (~64-70px), clear it cleanly
                  const bottomPx = currentId === 'instant' || currentId === 'dashboard' || currentId === 'host' ? 82 : 78;
                  return {
                    position: 'fixed',
                    bottom: `${bottomPx}px`,
                    left: '16px',
                    right: '16px',
                    maxWidth: '390px',
                    margin: '0 auto',
                    width: 'calc(100vw - 32px)',
                    maxHeight: 'calc(100vh - 120px)',
                    overflowY: 'auto' as const,
                    zIndex: 9995,
                  };
                }

                return {
                  position: 'fixed',
                  top: `${computedTop}px`,
                  left: `${computedLeft}px`,
                  width: `${cardWidth}px`,
                  zIndex: 9995,
                };
              })()}
              className="relative text-ink"
            >
              {/* Pointed Triangular Arrow / Caret (Desktop & Mobile) */}
              {!isFirstStep && arrowPlacement !== 'none' && (
                <div
                  style={{ left: `${arrowOffsetLeft}px` }}
                  className={`absolute w-3.5 h-3.5 bg-card z-10 transform rotate-45 ${
                    arrowPlacement === 'up'
                      ? '-top-1.5 border-l border-t border-brand-surface'
                      : '-bottom-1.5 border-r border-b border-brand-surface'
                  }`}
                />
              )}

              {isFirstStep ? (
                <div className="bg-card w-full max-w-[390px] rounded-card p-6 sm:p-7 shadow-sheet border border-brand-surface text-center relative mx-auto">
                  <button
                    type="button"
                    onClick={closeTour}
                    aria-label="Close walkthrough"
                    className="vibe-focus absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-ink-secondary hover:text-ink bg-page hover:bg-soft-circle transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="w-12 h-12 rounded-full bg-soft-circle text-violet flex items-center justify-center mx-auto mb-3">
                    <Sparkles className="w-6 h-6" />
                  </div>

                  <div className="text-xs font-semibold text-violet tracking-wider mb-1.5">
                    1 / {activeSteps.length}
                  </div>

                  <h2
                    id="tour-title"
                    className="font-display text-xl sm:text-2xl text-ink tracking-tight mb-2"
                  >
                    {currentStepData.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed max-w-xs mx-auto mb-4">
                    {currentStepData.text}
                  </p>

                  <div className="grid grid-cols-5 gap-1 py-3 px-2 bg-page rounded-input border border-brand-surface mb-5 text-[10px] font-semibold text-ink">
                    <div className="flex flex-col items-center gap-1 text-center">
                      <div className="w-7 h-7 rounded-full bg-soft-circle text-violet flex items-center justify-center">
                        <Compass className="w-3.5 h-3.5" />
                      </div>
                      <span className="truncate">Vibes</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 text-center">
                      <div className="w-7 h-7 rounded-full bg-gold/40 text-ink flex items-center justify-center">
                        <Zap className="w-3.5 h-3.5 fill-current" />
                      </div>
                      <span className="truncate">Instant</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 text-center">
                      <div className="w-7 h-7 rounded-full bg-brand-surface text-ink flex items-center justify-center">
                        <LayoutDashboard className="w-3.5 h-3.5" />
                      </div>
                      <span className="truncate">Host</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 text-center">
                      <div className="w-7 h-7 rounded-full bg-pink/60 text-ink flex items-center justify-center">
                        <Bot className="w-3.5 h-3.5" />
                      </div>
                      <span className="truncate">Milo</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 text-center">
                      <div className="w-7 h-7 rounded-full bg-soft-circle text-violet flex items-center justify-center">
                        <Plus className="w-3.5 h-3.5" />
                      </div>
                      <span className="truncate">Create</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                      {activeSteps.map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            idx === currentStep
                              ? 'w-5 bg-violet'
                              : 'w-1.5 bg-brand-surface'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={closeTour}
                        className="px-3 py-2 text-xs font-semibold text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                      >
                        Skip
                      </button>

                      <button
                        type="button"
                        onClick={handleNext}
                        className="vibe-focus px-5 sm:px-6 py-2.5 rounded-full bg-violet hover:bg-violet-hover text-white text-xs sm:text-sm font-semibold shadow-btn-violet transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                      >
                        <span>Start</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-soft-circle mt-4">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={dontShowAgain}
                        onChange={(e) => setDontShowAgain(e.target.checked)}
                        className="w-3.5 h-3.5 rounded border-brand-surface text-violet focus:ring-violet"
                      />
                      <span>Don&apos;t show again</span>
                    </label>
                  </div>
                </div>
              ) : (
                /* ========================================================================= */
                /* STEPS 2 to 4: FEATURE SPOTLIGHT CARDS WITH CLEAR ANIMATIONS               */
                /* ========================================================================= */
                <div className="bg-card w-full max-w-[390px] rounded-card p-5 sm:p-6 shadow-sheet border border-brand-surface text-ink relative mx-auto">
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-soft-circle text-violet flex items-center justify-center shrink-0">
                        <StepIcon className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-semibold text-violet tracking-wider">
                        {currentStep + 1} / {activeSteps.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={closeTour}
                      aria-label="Close walkthrough"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-ink-secondary hover:text-ink bg-page hover:bg-soft-circle transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <h3
                    id="tour-title"
                    className="font-display text-base sm:text-lg text-ink tracking-tight mb-1"
                  >
                    {currentStepData.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed mb-4">
                    {currentStepData.text}
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                      {activeSteps.map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            idx === currentStep
                              ? 'w-5 bg-violet'
                              : 'w-1.5 bg-brand-surface'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleBack}
                        title="Previous step"
                        aria-label="Previous step"
                        className="w-8 h-8 rounded-full border border-brand-surface bg-card hover:bg-soft-circle text-ink flex items-center justify-center transition-all cursor-pointer active:scale-95"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={handleNext}
                        className="vibe-focus px-5 sm:px-6 py-2.5 rounded-full bg-violet hover:bg-violet-hover text-white text-xs sm:text-sm font-semibold shadow-btn-violet transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                      >
                        <span>{currentStepData.cta}</span>
                        {isLastStep ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <ArrowRight className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
