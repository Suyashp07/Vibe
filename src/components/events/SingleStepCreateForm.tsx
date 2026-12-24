'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Globe,
  Lock,
  MapPin,
  Sparkles,
  Upload,
  Users,
  Wand2,
} from 'lucide-react';
import { EventItem } from '@/types';
import { saveEvent } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { POPULAR_CITIES } from '@/lib/location';
import {
  AvatarCircle,
  Button,
  Input,
  StatusPill,
  TextArea,
} from '@/components/vibe';

const STEP_LABELS = ['What', 'When', 'Where', 'Design'] as const;

const CATEGORY_CARDS = [
  { id: 'Parties', subtitle: 'House parties & rooftop hangs', photo: '/assets/vibe-covers/party_dancing_mumbai_1797928431327.jpg' },
  { id: 'Sports', subtitle: 'Turf football, cricket & courts', photo: '/assets/vibe-covers/football_turf_india_1798013428474.jpg' },
  { id: 'Comedy', subtitle: 'Stand-up mics & showcase rooms', photo: '/assets/vibe-covers/comedy_standup_india_1798013431858.jpg' },
  { id: 'Stargazing', subtitle: 'Telescopes & hilltop camps', photo: '/assets/vibe-covers/stargazing_camp_india_1798013431342.jpg' },
  { id: 'Meetups', subtitle: 'Supper clubs & creative hangs', photo: '/assets/vibe-covers/rooftop_dinner_bangalore_1797928431923.jpg' },
  { id: 'Music', subtitle: 'Live indie gigs & vinyl nights', photo: '/assets/vibe-covers/live_gig_indie_1797928432758.jpg' },
] as const;

const CITY_CARDS = [
  { city: 'Mumbai', spot: 'Bandra · Pali Hill', photo: '/assets/vibe-covers/party_dancing_mumbai_1797928431327.jpg' },
  { city: 'Bengaluru', spot: 'Indiranagar · Koramangala', photo: '/assets/vibe-covers/rooftop_dinner_bangalore_1797928431923.jpg' },
  { city: 'New Delhi', spot: 'Hauz Khas · GK', photo: '/assets/vibe-covers/house_party_delhi_1797928434305.jpg' },
  { city: 'Goa', spot: 'Assagao · Anjuna', photo: '/assets/vibe-covers/terrace_cheers_goa_1797928433548.jpg' },
  { city: 'Pune', spot: 'Koregaon Park', photo: '/assets/vibe-covers/vinyl_dj_night_1797928436164.jpg' },
] as const;

const COVER_OPTIONS = [
  { label: 'Dancefloor', src: '/assets/vibe-covers/party_dancing_mumbai_1797928431327.jpg' },
  { label: 'Rooftop', src: '/assets/vibe-covers/rooftop_dinner_bangalore_1797928431923.jpg' },
  { label: 'House Hang', src: '/assets/vibe-covers/house_party_delhi_1797928434305.jpg' },
  { label: 'Live Gig', src: '/assets/vibe-covers/live_gig_indie_1797928432758.jpg' },
  { label: 'Terrace', src: '/assets/vibe-covers/terrace_cheers_goa_1797928433548.jpg' },
  { label: 'Vinyl Night', src: '/assets/vibe-covers/vinyl_dj_night_1797928436164.jpg' },
  { label: 'Football', src: '/assets/vibe-covers/football_turf_india_1798013428474.jpg' },
  { label: 'Comedy', src: '/assets/vibe-covers/comedy_standup_india_1798013431858.jpg' },
];

const QUICK_AI_PROMPTS = [
  'Rooftop vinyl & spritz night in Bandra',
  '5v5 floodlight turf football in Indiranagar',
  'Intimate stand-up comedy night in Hauz Khas',
];

function getDefaultDateISO(): string {
  const d = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  return d.toISOString().split('T')[0];
}

export default function SingleStepCreateForm({ mode = 'manual' }: { mode?: 'manual' | 'ai' }) {
  const router = useRouter();
  const { profile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<number>(0);
  const [previewMode, setPreviewMode] = useState<'card' | 'page'>('card');

  // Form state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const [category, setCategory] = useState('Parties');
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');

  const [date, setDate] = useState(getDefaultDateISO);
  const [startTime, setStartTime] = useState('20:00');
  const [endTime, setEndTime] = useState('23:30');
  const [capacity, setCapacity] = useState('40');
  const [priceInr, setPriceInr] = useState('');

  const [eventType, setEventType] = useState<'in-person' | 'online'>('in-person');
  const [city, setCity] = useState('Bengaluru');
  const [venueName, setVenueName] = useState('');
  const [onlineUrl, setOnlineUrl] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  const [coverUrl, setCoverUrl] = useState<string>(COVER_OPTIONS[0].src);
  const [askPlusOne, setAskPlusOne] = useState(true);
  const [askDietary, setAskDietary] = useState(false);
  const [approvalRequired, setApprovalRequired] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAiQuickFill = async (promptOverride?: string) => {
    const prompt = (promptOverride ?? aiPrompt).trim();
    if (!prompt) return;
    setAiLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, city, mode: 'full' }),
      });
      if (res.ok) {
        const data = await res.json();
        const gen = data?.event || data?.data || data;
        if (gen?.title) setTitle(gen.title);
        if (gen?.tagline) setTagline(gen.tagline);
        if (gen?.description) setDescription(gen.description);
        if (gen?.location_name) setVenueName(gen.location_name);
        if (gen?.city) setCity(gen.city);
        if (gen?.category) setCategory(gen.category);
      }
    } catch {
      // Fallback: use prompt directly as title seed
      if (!title.trim()) setTitle(prompt.slice(0, 60));
    } finally {
      setAiLoading(false);
    }
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCoverUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    if (!title.trim()) {
      setErrorMsg('Please give your event a title.');
      setStep(0);
      return;
    }

    setIsSubmitting(true);
    try {
      const slug =
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '') +
        '-' +
        Math.random().toString(36).substring(2, 7);

      const startDateTime = `${date}T${startTime}:00+05:30`;
      const endDateTime = `${date}T${endTime}:00+05:30`;

      const newEvent: EventItem = {
        id: `evt-${Date.now()}`,
        organizer_id: profile?.id || 'org-local',
        organizer_name: profile?.name || 'Event Host',
        organizer_handle: profile?.handle || 'host',
        organizer_logo: profile?.avatar_url,
        slug,
        title: title.trim(),
        tagline: tagline.trim() || 'Join us for a curated gathering',
        description: description.trim() || 'Join us for this gathering.',
        cover_image_url: coverUrl,
        category,
        template: 'grove',
        theme: {
          palette: 'forest',
          font: 'Unbounded',
          bg_style: 'solid',
          button_style: 'pill',
        },
        sections: {
          speakers: false,
          agenda: false,
          gallery: false,
          faq: true,
        },
        event_type: eventType,
        location_name: eventType === 'online' ? 'Online Event' : venueName.trim() || city,
        location_address:
          eventType === 'online'
            ? onlineUrl.trim() || 'Virtual Link Provided Upon RSVP'
            : `${venueName || city}, India`,
        city: eventType === 'online' ? 'Online' : city,
        start_at: startDateTime,
        end_at: endDateTime,
        timezone: 'Asia/Kolkata',
        capacity: Number(capacity) || 40,
        is_public: isPublic,
        is_private: !isPublic,
        visibility: isPublic ? 'public' : 'private',
        status: 'live',
        ai_generated: mode === 'ai',
        source_type: 'native',
        is_external: false,
        external_price_text: Number(priceInr) > 0 ? `₹${priceInr}` : 'Free Entry',
        faq: [
          {
            q: 'What is the entry policy?',
            a: isPublic ? 'Open registration via Vibe.' : 'Private invite-only gathering.',
          },
        ],
        rsvp_form_config: {
          ask_plus_one: askPlusOne,
          ask_dietary: askDietary,
          ask_tshirt: false,
          ask_phone: false,
          waitlist_enabled: approvalRequired,
          approval_required: approvalRequired,
          confirmation_message: approvalRequired
            ? 'Your RSVP request has been received. The host will confirm shortly.'
            : 'Your pass is confirmed. See you there.',
          is_private: !isPublic,
          visibility: isPublic ? 'public' : 'private',
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      saveEvent(newEvent);
      router.push(`/${newEvent.slug}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not publish event.');
      setIsSubmitting(false);
    }
  };

  const formattedDatePreview = (() => {
    try {
      const d = new Date(`${date}T${startTime}:00`);
      return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    } catch {
      return date;
    }
  })();

  return (
    <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-16 space-y-6">
      {/* Top Bar: Header + 1-Click Poster/URL Link + Step Pills */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-4xl text-ink leading-tight">
            Host an event
          </h1>
          <p className="text-xs sm:text-sm text-ink-secondary">
            Pick a vibe, set the time &amp; spot, and publish your RSVP page in under a minute.
          </p>
        </div>

        <Link href="/create/ai" className="shrink-0">
          <Button variant="secondary" size="sm">
            <Wand2 className="w-4 h-4 text-violet" aria-hidden="true" />
            <span>Import flyer or URL with AI</span>
          </Button>
        </Link>
      </div>

      {/* 4-Step Progress Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 vibe-no-scrollbar" role="tablist">
        {STEP_LABELS.map((label, idx) => {
          const active = step === idx;
          const completed = step > idx;
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStep(idx)}
              className={`vibe-focus min-h-[42px] px-5 rounded-full text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-ink text-white'
                  : completed
                    ? 'bg-violet text-white'
                    : 'bg-card text-ink-secondary border border-brand-surface hover:bg-soft-circle'
              }`}
            >
              <span>{idx + 1}. {label}</span>
              {completed ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>

      {errorMsg ? (
        <div role="alert" className="rounded-input bg-pink/40 border border-pink p-4 text-xs sm:text-sm font-semibold text-ink">
          {errorMsg}
        </div>
      ) : null}

      {/* Main 2-Column Layout matching /newfrontend CreateEventScreen */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* LEFT COLUMN: Builder Steps (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* STEP 1: WHAT */}
          {step === 0 ? (
            <div className="vibe-surface-paper rounded-card p-5 sm:p-7 space-y-6">
              {/* Milo AI Quick-Fill */}
              <div className="vibe-surface-lavender rounded-card-sm p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-violet" aria-hidden="true" />
                  <span className="text-xs font-bold text-ink uppercase tracking-wider">
                    Draft with Milo AI
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="e.g. Rooftop vinyl night in Bandra this Saturday..."
                    className="vibe-focus flex-1 min-h-[44px] px-4 rounded-full bg-card border border-brand-surface text-xs sm:text-sm text-ink placeholder:text-ink-secondary/60"
                  />
                  <Button
                    variant="violet"
                    size="sm"
                    loading={aiLoading}
                    onClick={() => handleAiQuickFill()}
                  >
                    Auto-fill
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_AI_PROMPTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setAiPrompt(preset);
                        handleAiQuickFill(preset);
                      }}
                      className="text-[11px] font-semibold px-3 py-1 rounded-full bg-card/85 text-ink hover:bg-card transition-colors cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Photo Cards */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-ink">Pick a category</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {CATEGORY_CARDS.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setCategory(cat.id);
                          setCoverUrl(cat.photo);
                        }}
                        className={`vibe-focus relative h-24 rounded-input overflow-hidden text-left border-2 transition-all cursor-pointer ${
                          active ? 'border-violet ring-2 ring-violet' : 'border-transparent opacity-90 hover:opacity-100'
                        }`}
                      >
                        <img src={cat.photo} alt={cat.id} className="absolute inset-0 w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-ink/55" />
                        <div className="relative z-10 h-full p-3 flex flex-col justify-end">
                          <span className="text-xs font-bold text-white">{cat.id}</span>
                          <span className="text-[10px] text-soft-circle truncate">{cat.subtitle}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Input
                id="create-title"
                label="Event title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Friday rooftop vinyl session"
                required
              />

              <Input
                id="create-tagline"
                label="One-line mood / tagline"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Warm string lights, good pours, and 90s disco edits."
              />

              <TextArea
                id="create-desc"
                label="About the night"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Share the vibe, music, dress cue, or what guests should know..."
              />

              <div className="flex justify-end">
                <Button variant="primary" size="lg" onClick={() => setStep(1)}>
                  <span>Next: When</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}

          {/* STEP 2: WHEN */}
          {step === 1 ? (
            <div className="vibe-surface-paper rounded-card p-5 sm:p-7 space-y-5">
              <h2 className="font-display text-xl text-ink">Date, time &amp; capacity</h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  id="create-date"
                  label="Date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
                <Input
                  id="create-start-time"
                  label="Starts at"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
                <Input
                  id="create-end-time"
                  label="Ends at"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="create-capacity"
                  label="Guest capacity"
                  type="number"
                  min={1}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  placeholder="40"
                />
                <Input
                  id="create-price"
                  label="Ticket price (₹, leave blank for Free)"
                  type="number"
                  min={0}
                  value={priceInr}
                  onChange={(e) => setPriceInr(e.target.value)}
                  placeholder="Free"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button variant="secondary" onClick={() => setStep(0)}>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back</span>
                </Button>
                <Button variant="primary" size="lg" onClick={() => setStep(2)}>
                  <span>Next: Where</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}

          {/* STEP 3: WHERE */}
          {step === 2 ? (
            <div className="vibe-surface-paper rounded-card p-5 sm:p-7 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl text-ink">Where is it happening?</h2>
                <div className="inline-flex rounded-full bg-page p-1">
                  {(['in-person', 'online'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setEventType(t)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                        eventType === t ? 'bg-ink text-white' : 'text-ink-secondary'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {eventType === 'in-person' ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {CITY_CARDS.map((c) => {
                      const active = city.toLowerCase() === c.city.toLowerCase();
                      return (
                        <button
                          key={c.city}
                          type="button"
                          onClick={() => setCity(c.city)}
                          className={`vibe-focus relative h-20 rounded-input overflow-hidden text-left border-2 cursor-pointer ${
                            active ? 'border-violet ring-2 ring-violet' : 'border-transparent opacity-90'
                          }`}
                        >
                          <img src={c.photo} alt={c.city} className="absolute inset-0 w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-ink/55" />
                          <div className="relative z-10 h-full p-2.5 flex flex-col justify-end">
                            <span className="text-xs font-bold text-white">{c.city}</span>
                            <span className="text-[10px] text-soft-circle truncate">{c.spot}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="create-city-select" className="block text-xs font-semibold text-ink">
                      Or select any city
                    </label>
                    <select
                      id="create-city-select"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="vibe-focus w-full min-h-[48px] px-4 rounded-input bg-card border border-brand-surface text-sm text-ink"
                    >
                      {POPULAR_CITIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Input
                    id="create-venue"
                    label="Venue / Neighbourhood"
                    value={venueName}
                    onChange={(e) => setVenueName(e.target.value)}
                    placeholder="e.g. 12th Main Rooftop, Indiranagar"
                  />
                </>
              ) : (
                <Input
                  id="create-online-url"
                  label="Meeting / Stream link"
                  type="url"
                  value={onlineUrl}
                  onChange={(e) => setOnlineUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                />
              )}

              <div className="flex items-center justify-between gap-4 rounded-input bg-page p-4">
                <div className="flex items-center gap-3">
                  {isPublic ? (
                    <Globe className="w-5 h-5 text-violet" aria-hidden="true" />
                  ) : (
                    <Lock className="w-5 h-5 text-ink-secondary" aria-hidden="true" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {isPublic ? 'Public on Vibe Discover' : 'Private invite-only link'}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {isPublic ? 'Anyone nearby can find and RSVP.' : 'Only guests with your link can view.'}
                    </p>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setIsPublic((p) => !p)}>
                  Switch
                </Button>
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button variant="secondary" onClick={() => setStep(1)}>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back</span>
                </Button>
                <Button variant="primary" size="lg" onClick={() => setStep(3)}>
                  <span>Next: Design</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}

          {/* STEP 4: DESIGN & PUBLISH */}
          {step === 3 ? (
            <div className="vibe-surface-paper rounded-card p-5 sm:p-7 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl text-ink">Cover &amp; RSVP options</h2>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
                <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Upload cover</span>
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {COVER_OPTIONS.map((opt) => {
                  const active = coverUrl === opt.src;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setCoverUrl(opt.src)}
                      className={`vibe-focus relative h-20 rounded-input overflow-hidden border-2 cursor-pointer ${
                        active ? 'border-violet ring-2 ring-violet' : 'border-transparent opacity-85 hover:opacity-100'
                      }`}
                    >
                      <img src={opt.src} alt={opt.label} className="w-full h-full object-cover" />
                      <span className="absolute inset-x-0 bottom-0 bg-ink/80 px-2 py-1 text-[10px] font-semibold text-white truncate">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 rounded-input bg-page p-4">
                <p className="text-xs font-semibold text-ink">RSVP questions</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Allow +1 guests', state: askPlusOne, toggle: () => setAskPlusOne((v) => !v) },
                    { label: 'Ask dietary preference', state: askDietary, toggle: () => setAskDietary((v) => !v) },
                    { label: 'Host approval required', state: approvalRequired, toggle: () => setApprovalRequired((v) => !v) },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.toggle}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        item.state
                          ? 'bg-violet text-white'
                          : 'bg-card text-ink-secondary border border-brand-surface'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button variant="secondary" onClick={() => setStep(2)}>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back</span>
                </Button>
                <Button
                  variant="violet"
                  size="lg"
                  loading={isSubmitting}
                  onClick={() => handleSubmit()}
                >
                  <span>Publish event</span>
                  <Check className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        {/* RIGHT COLUMN: Sticky Live Preview (5 cols) */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-ink-secondary">Live preview</span>
            <div className="inline-flex items-center rounded-full bg-card p-1 border border-brand-surface">
              {(['card', 'page'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPreviewMode(m)}
                  className={`min-h-[32px] px-3 rounded-full text-xs font-semibold capitalize cursor-pointer transition-colors ${
                    previewMode === m ? 'bg-ink text-white' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {m === 'card' ? 'Feed card' : 'Full page'}
                </button>
              ))}
            </div>
          </div>

          {previewMode === 'card' ? (
            <div className="vibe-shadow-card relative h-[300px] rounded-card overflow-hidden bg-ink">
              <img src={coverUrl} alt={title || 'Preview'} className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute left-4 top-4">
                <StatusPill tone="white">{category}</StatusPill>
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-ink/90 px-6 py-4 space-y-1">
                <h3 className="font-display text-xl text-white leading-snug line-clamp-2">
                  {title.trim() || 'Your event title'}
                </h3>
                <p className="text-xs text-soft-circle truncate">
                  {formattedDatePreview} · {startTime} · {venueName.trim() || city}
                </p>
              </div>
            </div>
          ) : (
            <div className="vibe-surface-lavender rounded-card p-5 space-y-4">
              <div className="relative aspect-[16/9] rounded-card-sm overflow-hidden bg-ink">
                <img src={coverUrl} alt={title || 'Preview'} className="w-full h-full object-cover" />
              </div>
              <div className="space-y-1.5">
                <StatusPill tone="white">{category}</StatusPill>
                <h3 className="font-display text-xl text-ink leading-tight">
                  {title.trim() || 'Your event title'}
                </h3>
                <p className="text-xs font-semibold text-violet flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{formattedDatePreview} · {startTime}</span>
                </p>
                <p className="text-xs text-ink-secondary flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-violet" aria-hidden="true" />
                  <span>{eventType === 'online' ? 'Online Event' : `${venueName.trim() || 'Venue'}, ${city}`}</span>
                </p>
              </div>
              <div className="bg-card rounded-input p-3.5 space-y-1">
                <p className="text-[11px] font-bold text-violet uppercase">About</p>
                <p className="text-xs text-ink-secondary line-clamp-3">
                  {description.trim() || tagline.trim() || 'Share the vibe, music, and what guests should bring.'}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs text-ink">
                <div className="flex items-center gap-2">
                  <AvatarCircle name={profile?.name || 'You'} src={profile?.avatar_url} sizeClass="w-7 h-7" />
                  <span className="font-semibold">{profile?.name || 'You'}</span>
                </div>
                <span className="inline-flex items-center gap-1 text-ink-secondary font-semibold">
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{capacity || 40} spots</span>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
