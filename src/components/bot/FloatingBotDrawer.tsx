'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import BotCreateSection from '@/components/events/BotCreateSection';
import { BEAR_LOADING_SEQUENCE } from '@/components/vibe';

interface FloatingBotDrawerProps {
  defaultOpen?: boolean;
}

export default function FloatingBotDrawer({ defaultOpen = false }: FloatingBotDrawerProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined' && window.location.search.includes('open_bot=1')) {
      setIsOpen(true);
    }

    const handleOpen = () => setIsOpen(true);
    const handleClose = () => setIsOpen(false);
    const handleToggle = () => setIsOpen((prev) => !prev);

    window.addEventListener('vibe:open_bot_drawer', handleOpen);
    window.addEventListener('vibe:close_bot_drawer', handleClose);
    window.addEventListener('vibe:toggle_bot_drawer', handleToggle);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('vibe:open_bot_drawer', handleOpen);
      window.removeEventListener('vibe:close_bot_drawer', handleClose);
      window.removeEventListener('vibe:toggle_bot_drawer', handleToggle);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.removeProperty('overflow');
    }
    return () => {
      document.body.style.removeProperty('overflow');
    };
  }, [isOpen, mounted]);

  if (!mounted) return null;

  const frontBear = BEAR_LOADING_SEQUENCE[0];

  return (
    <>
      <AnimatePresence>
        {!isOpen ? (
          <motion.div
            initial={{ scale: 0, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="fixed bottom-20 right-4 sm:bottom-7 sm:right-7 z-40 pointer-events-auto"
          >
            <button
              id="vt-bot"
              type="button"
              onClick={() => setIsOpen(true)}
              className="vibe-focus group relative flex items-center justify-center w-14 h-14 rounded-full bg-ink hover:bg-ink-hover text-white shadow-sheet border-2 border-brand-surface active:scale-95 hover:scale-105 transition-all duration-200 cursor-pointer"
              title="Ask Milo · Vibe Bot"
              aria-label="Ask Milo · Vibe Bot"
            >
              <img
                src={frontBear.src}
                alt={frontBear.alt}
                className="w-10 h-10 object-contain pointer-events-none"
              />
              <span className="absolute top-0.5 right-0.5 w-3 h-3 rounded-full bg-gold border-2 border-ink" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen ? (
          <div className="fixed inset-0 z-50 flex items-end sm:items-end justify-center sm:justify-end p-0 sm:p-6 pointer-events-none">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-ink/45 backdrop-blur-[2px] cursor-pointer pointer-events-auto"
              aria-hidden="true"
            />

            <motion.aside
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 20 }}
              transition={{ type: 'spring', damping: 28, stiffness: 350, mass: 0.7 }}
              className="relative w-full sm:max-w-2xl lg:max-w-[760px] max-h-[88dvh] bg-card rounded-t-sheet sm:rounded-card shadow-sheet flex flex-col z-10 overflow-hidden pointer-events-auto"
              role="dialog"
              aria-modal="true"
              aria-label="Vibe Event Bot"
            >
              <div className="shrink-0 px-5 sm:px-6 py-3.5 border-b border-soft-circle bg-page flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-soft-circle flex items-center justify-center p-1">
                    <img
                      src={frontBear.src}
                      alt={frontBear.alt}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <h3 className="font-display text-sm text-ink leading-tight">
                      Milo · Vibe Event Bot
                    </h3>
                    <p className="text-[11px] text-ink-secondary">
                      Message on WhatsApp or Telegram · Live in 60s
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="vibe-focus min-w-[36px] min-h-[36px] rounded-full bg-soft-circle hover:bg-brand-surface text-ink flex items-center justify-center transition-colors cursor-pointer"
                  title="Close (Esc)"
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 bg-page/40">
                <BotCreateSection />
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
