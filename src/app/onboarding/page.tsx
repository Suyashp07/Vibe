'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import confetti from 'canvas-confetti';
import { Check, Sparkles, Upload } from 'lucide-react';
import { useAuth, updateAuthProfile, isSyntheticAvatar } from '@/lib/auth';
import { vibeTheme } from '@/styles/theme';
import {
  AvatarCircle,
  BearLoader,
  Button,
  Input,
  StatusPill,
  TextArea,
  VibeFooter,
  VibeNavbar,
} from '@/components/vibe';

const BRAND_COLOR_PRESETS = [
  { name: 'Vibe Violet', hex: vibeTheme.colors.violet, description: 'Signature playful nightlife' },
  { name: 'Deep Ink', hex: vibeTheme.colors.ink, description: 'Bold, editorial, high-contrast' },
  { name: 'Warm Gold', hex: vibeTheme.colors.gold, description: 'Supper clubs & sunlit terraces' },
  { name: 'Blush Pink', hex: vibeTheme.colors.pink, description: 'Intimate, warm, celebratory' },
];

const LOGO_PRESETS = [
  '/assets/vibe-covers/avatar_indian_woman_one_1797943729558.jpg',
  '/assets/vibe-covers/avatar_indian_man_one_1797943730478.jpg',
  '/assets/vibe-covers/avatar_indian_woman_two_1797943730525.jpg',
  '/assets/vibe-covers/avatar_indian_man_two_1797943731315.jpg',
];

export default function OrganizerOnboardingPage() {
  const router = useRouter();
  const { profile, loading: authLoading } = useAuth();

  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [brandColor, setBrandColor] = useState<string>(vibeTheme.colors.violet);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      if (profile.name && !name) setName(profile.name);
      if (profile.handle && !handle) setHandle(profile.handle);
      if (profile.brand_color) setBrandColor(profile.brand_color);
      if (profile.avatar_url && !logoUrl && !isSyntheticAvatar(profile.avatar_url)) {
        setLogoUrl(profile.avatar_url);
      }
      if (profile.bio && !bio) setBio(profile.bio);
    }
  }, [profile]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    setErrorMessage(null);

    const cleanHandle = handle.trim()
      ? handle.toLowerCase().replace(/[^a-z0-9_]/g, '')
      : name.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'vibe_host';

    const resolvedAvatar =
      logoUrl && !isSyntheticAvatar(logoUrl)
        ? logoUrl
        : profile?.avatar_url && !isSyntheticAvatar(profile.avatar_url)
          ? profile.avatar_url
          : '';

    const { error } = await updateAuthProfile({
      name: name.trim(),
      handle: cleanHandle,
      bio: bio.trim(),
      avatar_url: resolvedAvatar,
      brand_color: brandColor,
      brand_font: 'Unbounded',
      onboarded: true,
      role: 'organizer',
    });

    setSaving(false);

    if (error) {
      setErrorMessage(error.message || 'Failed to save brand setup.');
      return;
    }

    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: [vibeTheme.colors.violet, vibeTheme.colors.gold, vibeTheme.colors.pink, vibeTheme.colors.ink],
    });

    setTimeout(() => router.push('/dashboard'), 900);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center p-6">
        <BearLoader label="Loading brand studio..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
      <VibeNavbar />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-16 space-y-6">
        <div className="text-center space-y-2">
          <StatusPill tone="soft">
            <Sparkles className="w-3.5 h-3.5 text-violet" aria-hidden="true" />
            <span>Organizer Brand Studio</span>
          </StatusPill>
          <h1 className="font-display text-2xl sm:text-4xl text-ink">
            Set up your host identity
          </h1>
          <p className="text-sm text-ink-secondary max-w-md mx-auto">
            Set your host name, handle, and accent once. It applies across your event pages and passes.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="vibe-surface-paper rounded-card p-6 sm:p-8 space-y-6">
          {errorMessage ? (
            <div role="alert" className="rounded-input bg-pink/35 border border-pink p-3 text-xs font-semibold text-ink">
              {errorMessage}
            </div>
          ) : null}

          <div className="flex items-center gap-4">
            <AvatarCircle name={name || 'Vibe Host'} src={logoUrl} sizeClass="w-20 h-20" />
            <div className="space-y-2">
              <label className="vibe-focus inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full bg-soft-circle text-ink text-xs font-semibold hover:bg-brand-surface cursor-pointer">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload logo</span>
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
              <div className="flex items-center gap-2">
                {LOGO_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLogoUrl(preset)}
                    className={`rounded-full p-0.5 border-2 cursor-pointer ${
                      logoUrl === preset ? 'border-violet' : 'border-transparent'
                    }`}
                  >
                    <AvatarCircle name="Preset" src={preset} sizeClass="w-8 h-8" borderClass="border-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="org-name"
              label="Host or collective name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Swaniki Social"
              required
            />
            <Input
              id="org-handle"
              label="Public handle"
              prefixText="@"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="swaniki"
            />
          </div>

          <TextArea
            id="org-bio"
            label="Short bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Curating rooftop suppers, indie gigs, and weekend sports."
          />

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink">Accent colour</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {BRAND_COLOR_PRESETS.map((preset) => {
                const active = brandColor.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setBrandColor(preset.hex)}
                    className={`vibe-focus rounded-input p-3 text-left border transition-colors cursor-pointer ${
                      active ? 'border-violet bg-soft-circle/50' : 'border-brand-surface bg-card'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="w-6 h-6 rounded-full inline-block"
                        style={{ backgroundColor: preset.hex }}
                      />
                      {active ? <Check className="w-4 h-4 text-violet" /> : null}
                    </div>
                    <p className="mt-2 text-xs font-semibold text-ink">{preset.name}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => router.push('/dashboard')}>
              Cancel
            </Button>
            <Button type="submit" variant="violet" size="lg" loading={saving}>
              Save &amp; continue
            </Button>
          </div>
        </form>
      </main>

      <VibeFooter />
    </div>
  );
}
