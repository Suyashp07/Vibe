'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Copy,
  FileText,
  Globe,
  Image as ImageIcon,
  Link2,
  Lock,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useAuth, getLocalAuthSession } from '@/lib/auth';
import { saveEvent } from '@/lib/store';
import {
  BearLoader,
  BottomSheet,
  Button,
  Input,
  StatusPill,
  TextArea,
  VibeFooter,
  VibeNavbar,
} from '@/components/vibe';
import { HostAuthGate } from '@/components/vibe/HostAuthGate';

type InputMode = 'poster' | 'link' | 'notes';

export default function SingleClickCreateAIPage() {
  const router = useRouter();
  const { isLoggedIn, loading, profile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeMode, setActiveMode] = useState<InputMode>('poster');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [posterBase64, setPosterBase64] = useState<string | null>(null);
  const [posterName, setPosterName] = useState<string | null>(null);
  const [isPublic, setIsPublic] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [extraNotes, setExtraNotes] = useState('');

  const [isCreating, setIsCreating] = useState(false);
  const [progressStep, setProgressStep] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [createdEventData, setCreatedEventData] = useState<{
    slug: string;
    event: any;
    missingAspects: string[];
  } | null>(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const localSession = typeof window !== 'undefined' ? getLocalAuthSession() : null;
  const isAuth = isLoggedIn || Boolean(localSession);

  const handleFileProcess = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      setPosterName(file.name);
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        if (result) setPosterBase64(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSingleClickCreate = async () => {
    const combinedText = [text.trim(), extraNotes.trim()].filter(Boolean).join('\n');
    if (!posterBase64 && !url.trim() && !combinedText) {
      setErrorMessage('Please provide an event poster, webpage link, or brief notes.');
      return;
    }

    setIsCreating(true);
    setErrorMessage(null);

    try {
      if (posterBase64) {
        setProgressStep('Reading your flyer poster with AI...');
      } else if (url.trim()) {
        setProgressStep('Fetching event link details...');
      } else {
        setProgressStep('Drafting your event page...');
      }

      const res = await fetch('/api/events/ai-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: url.trim() || undefined,
          imageBase64: posterBase64 || undefined,
          text: combinedText || undefined,
          isPublic,
          organizerId: profile?.id,
          organizerName: profile?.name || profile?.handle || 'Event Host',
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to auto-create event.');
      }

      setProgressStep('Finalizing venue, schedule & RSVP passes...');
      const data = await res.json();

      if (!data.slug || !data.event) {
        throw new Error('Event created but slug was not returned.');
      }

      saveEvent(data.event);

      const isPendingApproval = Boolean(
        data.surety?.needsAdminApproval ||
          data.event?.status === 'draft' ||
          data.event?.theme?.approval_status === 'pending' ||
          (data.event?.theme?.missing_aspects && data.event.theme.missing_aspects.length > 0)
      );

      if (isPendingApproval) {
        setCreatedEventData({
          slug: data.slug,
          event: data.event,
          missingAspects:
            data.event?.theme?.missing_aspects ||
            data.surety?.missingAspects ||
            ['Some event details are incomplete and require review before appearing publicly.'],
        });
        setShowApprovalModal(true);
        setIsCreating(false);
        setProgressStep(null);
      } else {
        router.push(`/${data.slug}`);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Single-click event creation failed. Please try again.');
      setIsCreating(false);
      setProgressStep(null);
    }
  };

  if (loading && !localSession) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center p-6">
        <BearLoader label="Loading AI creator..." />
      </div>
    );
  }

  if (!isAuth && !loading) {
    return <HostAuthGate redirectPath="/create/ai" />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
      <VibeNavbar />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-16 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/create"
            className="vibe-focus min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </Link>
          <StatusPill tone="soft">
            <Sparkles className="w-3.5 h-3.5 text-violet" aria-hidden="true" />
            <span>AI Event Creator</span>
          </StatusPill>
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight">
            Create in one click
          </h1>
          <p className="text-sm text-ink-secondary">
            Upload a poster, paste an event URL, or write a quick note — Milo sets up the page.
          </p>
        </div>

        {isCreating ? (
          <BearLoader label={progressStep || 'Setting the vibe...'} size="lg" />
        ) : (
          <div className="vibe-surface-paper rounded-card p-6 sm:p-8 space-y-6">
            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-2 p-1.5 rounded-full bg-page">
              {(
                [
                  { id: 'poster', label: 'Poster', Icon: ImageIcon },
                  { id: 'link', label: 'Link', Icon: Link2 },
                  { id: 'notes', label: 'Notes', Icon: FileText },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = activeMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveMode(id)}
                    className={`vibe-focus min-h-[42px] rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      active ? 'bg-ink text-white' : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {errorMessage ? (
              <div role="alert" className="rounded-input bg-pink/35 border border-pink p-3 text-xs font-semibold text-ink">
                {errorMessage}
              </div>
            ) : null}

            {activeMode === 'poster' ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFileProcess(file);
                }}
                className={`rounded-card border-2 border-dashed p-6 text-center transition-colors ${
                  isDragging
                    ? 'border-violet bg-soft-circle/50'
                    : 'border-brand-surface bg-page/60'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileProcess(file);
                  }}
                  className="hidden"
                />

                {posterBase64 ? (
                  <div className="space-y-4">
                    <img
                      src={posterBase64}
                      alt={posterName || 'Uploaded poster'}
                      className="max-h-64 mx-auto rounded-sticker object-contain"
                    />
                    <div className="flex items-center justify-center gap-3">
                      <span className="text-xs font-semibold text-ink-secondary truncate max-w-[200px]">
                        {posterName}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setPosterBase64(null);
                          setPosterName(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 py-4">
                    <div className="w-12 h-12 rounded-full bg-soft-circle text-violet mx-auto flex items-center justify-center">
                      <Upload className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-semibold text-ink">
                      Drop your event flyer or poster here
                    </p>
                    <p className="text-xs text-ink-secondary">PNG, JPG, or WebP</p>
                    <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                      Choose file
                    </Button>
                  </div>
                )}
              </div>
            ) : null}

            {activeMode === 'link' ? (
              <Input
                id="ai-event-url"
                label="Event webpage URL"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                hint="Paste a BookMyShow, Insider, Luma, or Instagram event link."
              />
            ) : null}

            {activeMode === 'notes' ? (
              <TextArea
                id="ai-event-notes"
                label="Describe your event"
                rows={5}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Rooftop vinyl night this Saturday 8 PM in Bandra West. BYOB, 25 spots, easy linen dress code..."
              />
            ) : null}

            <TextArea
              id="ai-extra-notes"
              label="Optional extra notes"
              rows={2}
              value={extraNotes}
              onChange={(e) => setExtraNotes(e.target.value)}
              placeholder="Any extra venue instructions or RSVP capacity..."
            />

            {/* Visibility Toggle */}
            <div className="flex items-center justify-between gap-4 rounded-input bg-page p-4">
              <div className="flex items-center gap-3">
                {isPublic ? (
                  <Globe className="w-5 h-5 text-violet" aria-hidden="true" />
                ) : (
                  <Lock className="w-5 h-5 text-ink-secondary" aria-hidden="true" />
                )}
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {isPublic ? 'Public discovery' : 'Private invite-only'}
                  </p>
                  <p className="text-xs text-ink-secondary">
                    {isPublic
                      ? 'Visible on the Vibe Discover feed.'
                      : 'Only people with the link can view and RSVP.'}
                  </p>
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsPublic((p) => !p)}
              >
                Switch to {isPublic ? 'Private' : 'Public'}
              </Button>
            </div>

            <Button variant="violet" size="lg" fullWidth onClick={handleSingleClickCreate}>
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Generate event page</span>
            </Button>
          </div>
        )}
      </main>

      <VibeFooter />

      <BottomSheet
        open={showApprovalModal && Boolean(createdEventData)}
        onClose={() => setShowApprovalModal(false)}
        title="Event created (Pending Review)"
      >
        {createdEventData ? (
          <div className="space-y-4">
            <p className="text-sm text-ink-secondary leading-relaxed">
              Your event page is live via direct link, and queued for public feed review:
            </p>
            <ul className="space-y-1.5 text-xs text-ink bg-page rounded-input p-3 list-disc list-inside">
              {createdEventData.missingAspects.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const shareUrl = `${window.location.origin}/${createdEventData.slug}`;
                  navigator.clipboard?.writeText(shareUrl);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied link' : 'Copy link'}</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => router.push(`/${createdEventData.slug}`)}
              >
                Open event page
              </Button>
            </div>
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}
