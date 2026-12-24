'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Camera,
  Check,
  Download,
  Heart,
  Lock,
  LogOut,
  MapPin,
  ShieldCheck,
  Ticket,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  useAuth,
  updateAuthProfile,
  setLocalAuthSession,
  signOut,
  AuthProfile,
} from '@/lib/auth';
import { INDIAN_CITIES } from '@/lib/location';
import { getEvents, syncEventsWithSupabase } from '@/lib/store';
import { uploadAvatarImage } from '@/lib/supabase';
import { EventItem } from '@/types';
import AuthModal from '@/components/auth/AuthModal';
import {
  AvatarCircle,
  BearEmptyState,
  BearLoader,
  BottomSheet,
  Button,
  Input,
  StatusPill,
  TextArea,
  VibeEventCard,
  VibeFooter,
  VibeNavbar,
} from '@/components/vibe';

const AVATAR_PRESETS = [
  '/assets/vibe-covers/avatar_indian_man_one_1797943730478.jpg',
  '/assets/vibe-covers/avatar_indian_woman_one_1797943729558.jpg',
  '/assets/vibe-covers/avatar_indian_man_two_1797943731315.jpg',
  '/assets/vibe-covers/avatar_indian_woman_two_1797943730525.jpg',
];

function calculateAge(dobString?: string): number | null {
  if (!dobString) return null;
  const birthDate = new Date(dobString);
  if (isNaN(birthDate.getTime())) return null;
  const today = new Date();
  let calculatedAge = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    calculatedAge--;
  }
  return calculatedAge >= 0 && calculatedAge < 130 ? calculatedAge : null;
}

function VibeSwitch({
  id,
  checked,
  onChange,
  label,
  description,
}: {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="space-y-0.5">
        <label htmlFor={id} className="text-sm font-semibold text-ink cursor-pointer">
          {label}
        </label>
        <p className="text-xs text-ink-secondary leading-relaxed">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`vibe-focus relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-violet' : 'bg-brand-surface'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-card shadow-sm transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { profile, isLoggedIn, loading } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [dob, setDob] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('male');
  const [city, setCity] = useState('Mumbai');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [communityProfileConsent, setCommunityProfileConsent] = useState(true);
  const [showHomeCity, setShowHomeCity] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [savedEvents, setSavedEvents] = useState<EventItem[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setAvatarUrl(profile.avatar_url || '');
      setDob(profile.dob || '');
      const calculated = calculateAge(profile.dob);
      setAge(profile.age ? String(profile.age) : calculated !== null ? String(calculated) : '');
      const validGenders = ['male', 'female', 'other'];
      const profileGender = profile.gender?.toLowerCase() || '';
      setGender(validGenders.includes(profileGender) ? profileGender : 'male');
      setCity(profile.city || 'Mumbai');
      setPhone(profile.phone || '');
      setBio(profile.bio || '');
      setCommunityProfileConsent(profile.public_profile_consent !== false);
      setShowHomeCity(profile.show_city_consent === true);
    }
  }, [profile]);

  const loadSavedEvents = async () => {
    if (typeof window === 'undefined') return;
    try {
      const savedIds: string[] = JSON.parse(localStorage.getItem('vibe_wishlist') || '[]');
      if (!savedIds.length) {
        setSavedEvents([]);
        return;
      }
      let all = getEvents();
      if (!all?.length) all = await syncEventsWithSupabase();
      setSavedEvents(
        (all || []).filter((e) => savedIds.includes(e.id) || (e.slug && savedIds.includes(e.slug)))
      );
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadSavedEvents();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'saved') router.replace('/profile/saved');
    }
    const onUpdate = () => loadSavedEvents();
    window.addEventListener('vibe:wishlist-updated', onUpdate);
    return () => window.removeEventListener('vibe:wishlist-updated', onUpdate);
  }, [router]);

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setErrorMessage('Image must be under 15MB.');
      return;
    }
    setErrorMessage('');
    try {
      const publicUrl = await uploadAvatarImage(file);
      if (publicUrl) {
        setAvatarUrl(publicUrl);
        return;
      }
    } catch {
      // fallback to DataURL
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') setAvatarUrl(ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage('');
    setSaveSuccess(false);

    try {
      const cleanAge = age ? parseInt(age, 10) : calculateAge(dob);
      let activeProfile = profile;
      if (!activeProfile) {
        activeProfile = {
          id: `guest-${Date.now()}`,
          email: 'guest@vibe.local',
          name: name.trim() || 'Guest User',
          role: 'guest',
          avatar_url: avatarUrl.trim(),
          city: city.trim() || 'Mumbai',
          gender: gender || 'male',
          dob: dob || undefined,
          age: cleanAge && !isNaN(cleanAge) ? cleanAge : undefined,
          phone: phone.trim() || undefined,
          bio: bio.trim() || undefined,
          onboarded: true,
          isDemo: true,
        };
        setLocalAuthSession(activeProfile);
      }

      const updates: Partial<AuthProfile> & { show_city_consent?: boolean } = {
        name: name.trim() || activeProfile.name,
        avatar_url: avatarUrl.trim(),
        dob: dob || undefined,
        age: cleanAge && !isNaN(cleanAge) ? cleanAge : undefined,
        gender: gender || 'male',
        city: city.trim() || 'Mumbai',
        phone: phone.trim() || undefined,
        bio: bio.trim() || undefined,
        dpdp_consent: true,
        dpdp_consent_at: new Date().toISOString(),
        dpdp_consent_version: 'DPDP-2023-V1.0',
        public_profile_consent: communityProfileConsent,
        show_city_consent: showHomeCity,
      };

      const res = await updateAuthProfile(updates);
      if (res.error) throw new Error(res.error.message || 'Failed to update profile');

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not save profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportData = () => {
    if (!profile) return;
    const payload = {
      compliance: 'Digital Personal Data Protection Act (DPDP Act, 2023) - India',
      data_principal: {
        user_id: profile.id,
        email: profile.email,
        full_name: name || profile.name,
        date_of_birth: dob || null,
        age: age ? parseInt(age, 10) : calculateAge(dob),
        gender,
        home_city: city,
        phone_number: phone || null,
        bio: bio || null,
      },
      consent_records: {
        community_profile_consent: communityProfileConsent,
        show_home_city_consent: showHomeCity,
      },
      exported_at: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vibe-personal-data-${profile.id.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleConfirmAccountErasure = async () => {
    if (!profile) return;
    if (deleteConfirmationInput.trim() !== 'DELETE') {
      setDeleteError('Please type DELETE in capital letters to confirm.');
      return;
    }
    setIsDeletingAccount(true);
    setDeleteError('');
    try {
      const res = await fetch('/api/profile/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: profile.id,
          userEmail: profile.email,
          confirmationText: deleteConfirmationInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to erase account data.');
      await signOut();
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete account.');
      setIsDeletingAccount(false);
    }
  };

  const cityOptions = Array.from(new Set(Object.values(INDIAN_CITIES).map((c) => c.name)));

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink font-sans">
      <VibeNavbar />

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-16 space-y-8">
        {loading ? (
          <BearLoader label="Loading profile..." />
        ) : (
          <>
            {/* Profile Hero Card */}
            <section className="vibe-surface-lavender rounded-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                <AvatarCircle
                  name={name || profile?.name || 'Vibe Guest'}
                  src={avatarUrl || profile?.avatar_url}
                  sizeClass="w-20 h-20 sm:w-24 sm:h-24"
                  borderClass="border-4 border-card"
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill tone="white">
                      <MapPin className="w-3 h-3 text-violet" aria-hidden="true" />
                      <span>{city || 'India'}</span>
                    </StatusPill>
                    {!isLoggedIn ? <StatusPill tone="gold">Guest</StatusPill> : null}
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl text-ink truncate">
                    {name || profile?.name || 'Your Vibe Profile'}
                  </h1>
                  <p className="text-xs sm:text-sm text-ink/80 truncate">
                    {profile?.email || 'Sign in to sync your profile across devices'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link href="/passes">
                  <Button variant="white" size="sm">
                    <Ticket className="w-4 h-4 text-violet" aria-hidden="true" />
                    <span>Passes</span>
                  </Button>
                </Link>
                <Link href="/profile/saved">
                  <Button variant="white" size="sm">
                    <Heart className="w-4 h-4 text-violet" aria-hidden="true" />
                    <span>Saved ({savedEvents.length})</span>
                  </Button>
                </Link>
                {isLoggedIn ? (
                  <Button variant="primary" size="sm" onClick={() => signOut()}>
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </Button>
                ) : (
                  <Button variant="primary" size="sm" onClick={() => setIsAuthModalOpen(true)}>
                    Sign in
                  </Button>
                )}
              </div>
            </section>

            {/* Profile Form */}
            <form onSubmit={handleSaveProfile} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Avatar & Quick Links */}
              <div className="lg:col-span-4 space-y-6">
                <div className="vibe-surface-paper rounded-card p-6 space-y-4">
                  <h2 className="font-display text-lg text-ink">Photo</h2>
                  <div className="flex items-center gap-4">
                    <AvatarCircle
                      name={name || 'Vibe'}
                      src={avatarUrl}
                      sizeClass="w-16 h-16"
                    />
                    <div className="space-y-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Upload photo</span>
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-semibold text-ink-secondary">Or pick a preset</p>
                    <div className="flex items-center gap-2.5">
                      {AVATAR_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAvatarUrl(preset)}
                          className={`vibe-focus rounded-full p-0.5 border-2 cursor-pointer transition-transform hover:scale-105 ${
                            avatarUrl === preset ? 'border-violet' : 'border-transparent'
                          }`}
                        >
                          <AvatarCircle name="Preset" src={preset} sizeClass="w-10 h-10" borderClass="border-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Data & Privacy Controls */}
                <div className="vibe-surface-paper rounded-card p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-violet" aria-hidden="true" />
                    <h2 className="font-display text-lg text-ink">Privacy &amp; Data</h2>
                  </div>

                  <div className="divide-y divide-soft-circle">
                    <VibeSwitch
                      id="community-profile"
                      checked={communityProfileConsent}
                      onChange={setCommunityProfileConsent}
                      label="Community profile"
                      description="Let guests see your name and photo on event guest lists."
                    />
                    <VibeSwitch
                      id="show-home-city"
                      checked={showHomeCity}
                      onChange={setShowHomeCity}
                      label="Show home city"
                      description="Display your home city on your public Vibe profile."
                    />
                  </div>

                  {profile ? (
                    <div className="pt-2 flex flex-col gap-2">
                      <Button variant="secondary" size="sm" fullWidth onClick={handleExportData}>
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Export my data (JSON)</span>
                      </Button>
                      <Button
                        variant="text"
                        size="sm"
                        fullWidth
                        onClick={() => setShowDeleteModal(true)}
                        className="text-ink-secondary hover:text-ink"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete account</span>
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Right Column: Personal Info */}
              <div className="lg:col-span-8 space-y-6">
                <div className="vibe-surface-paper rounded-card p-6 sm:p-8 space-y-5">
                  <h2 className="font-display text-xl text-ink">About you</h2>

                  {errorMessage ? (
                    <div role="alert" className="rounded-input bg-pink/35 border border-pink p-3 text-xs font-semibold text-ink">
                      {errorMessage}
                    </div>
                  ) : null}

                  {saveSuccess ? (
                    <div className="rounded-input bg-soft-circle p-3 flex items-center gap-2 text-xs font-semibold text-ink">
                      <Check className="w-4 h-4 text-violet" aria-hidden="true" />
                      <span>Profile saved!</span>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      id="profile-name"
                      label="Full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Menon"
                    />
                    <div className="space-y-1.5">
                      <label htmlFor="profile-city" className="block text-xs font-semibold text-ink">
                        Home city
                      </label>
                      <select
                        id="profile-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="vibe-focus w-full min-h-[48px] px-4 rounded-input bg-card border border-brand-surface text-sm text-ink focus:border-violet"
                      >
                        {cityOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Input
                      id="profile-phone"
                      label="Phone (optional)"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                    />
                    <Input
                      id="profile-dob"
                      label="Date of birth (optional)"
                      type="date"
                      value={dob}
                      onChange={(e) => {
                        setDob(e.target.value);
                        const calc = calculateAge(e.target.value);
                        if (calc !== null) setAge(String(calc));
                      }}
                    />
                  </div>

                  <TextArea
                    id="profile-bio"
                    label="Short bio"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Good music, new places, and great company."
                  />

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <Button type="submit" variant="violet" size="lg" loading={isSaving}>
                      Save changes
                    </Button>
                  </div>
                </div>

                {/* Saved Events Preview */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl text-ink">Saved events</h2>
                    <Link href="/profile/saved" className="text-sm font-semibold text-violet hover:underline">
                      See all
                    </Link>
                  </div>

                  {savedEvents.length === 0 ? (
                    <BearEmptyState
                      title="No saved events yet"
                      description="Tap the heart on any event you like to save it for later."
                      actionLabel="Explore events"
                      onAction={() => router.push('/')}
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {savedEvents.slice(0, 2).map((ev) => (
                        <VibeEventCard key={ev.id} event={ev} variant="white" className="h-[200px]" />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </form>
          </>
        )}
      </main>

      <VibeFooter />

      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />

      <BottomSheet
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete account"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary leading-relaxed">
            This permanently erases your profile and personal data under DPDP Section 12. Type{' '}
            <strong className="text-ink">DELETE</strong> to confirm.
          </p>
          <Input
            id="delete-confirm"
            label="Type DELETE to confirm"
            value={deleteConfirmationInput}
            onChange={(e) => setDeleteConfirmationInput(e.target.value)}
            error={deleteError || null}
            placeholder="DELETE"
          />
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={isDeletingAccount}
              onClick={handleConfirmAccountErasure}
            >
              Erase account
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
