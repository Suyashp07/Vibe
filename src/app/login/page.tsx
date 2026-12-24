'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import {
  signInWithPassword,
  signInWithGoogle,
  sendEmailOtp,
  verifyEmailOtp,
  validateEmailInput,
  loginAsDev,
} from '@/lib/auth';
import { BearLoader, Button, Input, VibeLogo } from '@/components/vibe';
import { GoogleColorLogo } from '@/components/vibe/GoogleColorLogo';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect');

  const [isLocalhost, setIsLocalhost] = useState(false);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const host = window.location.hostname;
      if (host === 'localhost' || host === '127.0.0.1') {
        setIsLocalhost(true);
      }
    }
  }, []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const [showOtpFlow, setShowOtpFlow] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  const destination = redirectParam || '/';

  const handleEmailChange = (val: string) => {
    setEmail(val);
    setEmailError(null);
    if (val.includes('@') && val.includes('.')) {
      const check = validateEmailInput(val);
      setEmailSuggestion(check.suggestion ? check.suggestion.suggestedEmail : null);
    } else {
      setEmailSuggestion(null);
    }
  };

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }

    const emailValidation = validateEmailInput(cleanEmail);
    if (!emailValidation.isValid) {
      const err = emailValidation.error || 'Please enter a valid email address.';
      setError(err);
      setEmailError(err);
      return;
    }

    setLoading(true);
    setError(null);
    setEmailError(null);
    setMessage(null);

    try {
      const res = await signInWithPassword(cleanEmail, password.trim(), 'organizer');
      if (res.error) {
        if (res.needsConfirmation) {
          setShowOtpFlow(true);
          setOtpSent(true);
          setMessage('Your email is not verified yet. Enter the verification code sent to your email:');
          return;
        }
        throw res.error;
      }
      router.push(destination);
    } catch (err: any) {
      setError(err.message || 'Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const { error: googleErr } = await signInWithGoogle('organizer', destination);
      if (googleErr) throw googleErr;
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed. Please try again.');
      setGoogleLoading(false);
    }
  };

  const handleSendOtpCode = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your email address to receive a verification code.');
      return;
    }

    const emailValidation = validateEmailInput(cleanEmail);
    if (!emailValidation.isValid) {
      const err = emailValidation.error || 'Please enter a valid email address.';
      setError(err);
      setEmailError(err);
      return;
    }

    setOtpLoading(true);
    setError(null);
    setEmailError(null);
    setMessage(null);

    const { error: otpErr } = await sendEmailOtp(cleanEmail, 'organizer');
    setOtpLoading(false);
    if (otpErr) {
      setError(otpErr.message || 'Failed to send verification code. Please try password sign-in.');
    } else {
      setOtpSent(true);
      setMessage(`Verification code sent to ${cleanEmail}. Enter it below to sign in:`);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = otpCode.trim();
    if (!cleanOtp || (cleanOtp.length !== 4 && (cleanOtp.length < 6 || cleanOtp.length > 8))) {
      setError('Please enter the verification code from your email.');
      return;
    }

    setOtpLoading(true);
    setError(null);
    const { error: verifyErr } = await verifyEmailOtp(email.trim(), cleanOtp, 'organizer');
    setOtpLoading(false);

    if (verifyErr) {
      setError(verifyErr.message || 'Invalid or expired code. Please check your email and try again.');
    } else {
      router.push(destination);
    }
  };

  return (
    <main className="relative min-h-[100dvh] w-full bg-page text-ink flex flex-col justify-between overflow-x-hidden px-4 sm:px-8 py-5 sm:py-7">
      {/* Subtle organic background shapes */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-44 -left-40 w-[520px] h-[520px] rounded-full bg-soft-circle/70" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-52 -right-32 w-[560px] h-[560px] rounded-full bg-brand-surface/50" />

      {/* Top Row */}
      <div className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="vibe-focus min-h-[44px] px-3 -ml-3 inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </Link>

        <Link href="/" aria-label="Vibe home">
          <VibeLogo size="md" />
        </Link>

        <Link
          href="/"
          className="vibe-focus min-h-[44px] px-3 -mr-3 inline-flex items-center text-sm font-semibold text-violet hover:text-ink transition-colors"
        >
          Browse events
        </Link>
      </div>

      {/* Centered Layered Auth Card */}
      <div className="relative z-10 w-full max-w-[440px] mx-auto my-auto py-4">
        <div className="rounded-card sm:rounded-card-lg bg-card overflow-hidden shadow-sheet">
          {/* Violet Artwork Banner */}
          <div className="relative h-[160px] sm:h-[184px] bg-violet px-6 sm:px-8 pt-5 pb-12 flex flex-col items-center justify-center overflow-hidden">
            <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 w-48 h-48 rounded-full bg-violet-hover/70" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 w-44 h-48 rounded-full bg-gold rotate-12" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -right-14 w-44 h-40 rounded-full bg-pink -rotate-12" />

            <h1 className="relative z-10 font-display text-2xl sm:text-[28px] leading-[1.12] tracking-tight text-white text-center text-balance">
              {showOtpFlow && otpSent ? 'Check your\nemail' : 'Welcome\nback'}
            </h1>
          </div>

          {/* Card Body */}
          <div className="-mt-6 relative z-10 rounded-t-card bg-card px-6 sm:px-8 pt-7 pb-8 space-y-5">
            {isLocalhost ? (
              <div className="rounded-input bg-gold/25 border border-gold p-3 space-y-2">
                <p className="text-[11px] font-bold text-ink flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-violet" aria-hidden="true" />
                  Local Dev Quick Sign-In
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="white"
                    size="sm"
                    onClick={() => {
                      loginAsDev('pandeysuyash100@gmail.com');
                      router.push(destination);
                    }}
                    className="w-full justify-start text-xs"
                  >
                    Founder Dev
                  </Button>
                  <Button
                    variant="white"
                    size="sm"
                    onClick={() => {
                      loginAsDev('mail.jaiswal@gmail.com');
                      router.push(destination);
                    }}
                    className="w-full justify-start text-xs"
                  >
                    Admin Dev
                  </Button>
                </div>
              </div>
            ) : null}

            {error ? (
              <div role="alert" className="rounded-input bg-pink/35 border border-pink p-3 flex items-start gap-2 text-xs font-semibold text-ink">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            {message ? (
              <div className="rounded-input bg-soft-circle p-3 flex items-start gap-2 text-xs font-semibold text-ink">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-violet" aria-hidden="true" />
                <span>{message}</span>
              </div>
            ) : null}

            <Button
              variant="secondary"
              size="lg"
              fullWidth
              loading={googleLoading}
              onClick={handleGoogleSignIn}
            >
              <GoogleColorLogo className="w-5 h-5" />
              <span>Continue with Google</span>
            </Button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-soft-circle" />
              <span className="text-xs font-semibold text-ink-secondary">or</span>
              <div className="h-px flex-1 bg-soft-circle" />
            </div>

            {!showOtpFlow ? (
              <form onSubmit={handlePasswordSignIn} className="space-y-4">
                <div>
                  <Input
                    id="login-email"
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    placeholder="you@example.com"
                    error={emailError}
                    autoComplete="email"
                  />
                  {emailSuggestion ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(emailSuggestion);
                        setEmailSuggestion(null);
                        setEmailError(null);
                      }}
                      className="mt-1.5 text-xs font-semibold text-violet hover:underline cursor-pointer"
                    >
                      Did you mean {emailSuggestion}?
                    </button>
                  ) : null}
                </div>

                <div className="relative">
                  <Input
                    id="login-password"
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="vibe-focus absolute right-2 bottom-1.5 min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-ink-secondary hover:text-ink cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
                  Sign in
                </Button>

                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowOtpFlow(true);
                      setError(null);
                    }}
                    className="font-semibold text-violet hover:underline cursor-pointer"
                  >
                    Sign in with email code
                  </button>
                  <Link
                    href={`/signup${redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : ''}`}
                    className="font-semibold text-ink-secondary hover:text-ink"
                  >
                    Create account
                  </Link>
                </div>
              </form>
            ) : !otpSent ? (
              <div className="space-y-4">
                <Input
                  id="otp-email"
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  placeholder="you@example.com"
                  error={emailError}
                />
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={otpLoading}
                  onClick={handleSendOtpCode}
                >
                  Send verification code
                </Button>
                <button
                  type="button"
                  onClick={() => setShowOtpFlow(false)}
                  className="w-full text-center text-xs font-semibold text-ink-secondary hover:text-ink cursor-pointer"
                >
                  Back to password sign-in
                </button>
              </div>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <Input
                  id="login-otp-code"
                  label="Verification code"
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter code from email"
                />
                <Button type="submit" variant="primary" size="lg" fullWidth loading={otpLoading}>
                  Verify &amp; sign in
                </Button>
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={handleSendOtpCode}
                    className="font-semibold text-violet hover:underline cursor-pointer"
                  >
                    Didn&apos;t get code? Resend
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setShowOtpFlow(false);
                    }}
                    className="font-semibold text-ink-secondary hover:text-ink cursor-pointer"
                  >
                    Use password
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <footer className="relative z-10 text-center text-xs text-ink-secondary">
        Vibe by Swaniki · Safe, verified event passes
      </footer>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-page flex items-center justify-center p-6">
          <BearLoader label="Loading sign in..." />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
