'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import {
  signUpWithPassword,
  verifySignupOtp,
  resendSignupOtp,
  signInWithGoogle,
  validateEmailInput,
} from '@/lib/auth';
import { BearLoader, Button, Input, VibeLogo } from '@/components/vibe';
import { GoogleColorLogo } from '@/components/vibe/GoogleColorLogo';

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExistingUser, setIsExistingUser] = useState(false);
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpSuccess, setOtpSuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const destination = redirectParam || '/dashboard';

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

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

  const handlePasswordSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setEmailError(null);
    setIsExistingUser(false);

    const cleanEmail = email.trim();
    if (!name.trim() || !cleanEmail || !password.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    const emailValidation = validateEmailInput(cleanEmail);
    if (!emailValidation.isValid) {
      const err = emailValidation.error || 'Please enter a valid email address.';
      setError(err);
      setEmailError(err);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res = await signUpWithPassword(cleanEmail, password.trim(), name.trim(), 'organizer');
      if (res.error) {
        if ((res as any).existingUser) {
          setIsExistingUser(true);
        }
        throw res.error;
      }

      if ((res as any).needsOtp || (res as any).needsConfirmation) {
        setIsVerifyingOtp(true);
        setResendCooldown(30);
      } else {
        router.push(destination);
      }
    } catch (err: any) {
      setError(err.message || 'Could not create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim()) {
      setError('Please enter the verification code from your email.');
      return;
    }
    setOtpLoading(true);
    setError(null);
    const res = await verifySignupOtp(email.trim(), otpCode.trim(), 'organizer');
    setOtpLoading(false);
    if (res.error) {
      setError(res.error.message || 'Invalid or expired code.');
    } else {
      setOtpSuccess(true);
      setTimeout(() => router.push(destination), 500);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setResendMessage(null);
    const res = await resendSignupOtp(email.trim());
    if (res.error) {
      setError(res.error.message || 'Could not resend code.');
    } else {
      setResendMessage('New verification code sent!');
      setResendCooldown(30);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const { error: googleErr } = await signInWithGoogle('organizer', destination);
      if (googleErr) throw googleErr;
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed.');
      setGoogleLoading(false);
    }
  };

  return (
    <main className="relative min-h-[100dvh] w-full bg-page text-ink flex flex-col justify-between overflow-x-hidden px-4 sm:px-8 py-5 sm:py-7">
      <div aria-hidden="true" className="pointer-events-none absolute -top-44 -left-40 w-[520px] h-[520px] rounded-full bg-soft-circle/70" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-52 -right-32 w-[560px] h-[560px] rounded-full bg-brand-surface/50" />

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
          href="/login"
          className="vibe-focus min-h-[44px] px-3 -mr-3 inline-flex items-center text-sm font-semibold text-violet hover:text-ink transition-colors"
        >
          Sign in
        </Link>
      </div>

      <div className="relative z-10 w-full max-w-[440px] mx-auto my-auto py-4">
        <div className="rounded-card sm:rounded-card-lg bg-card overflow-hidden shadow-sheet">
          <div className="relative h-[160px] sm:h-[184px] bg-violet px-6 sm:px-8 pt-5 pb-12 flex flex-col items-center justify-center overflow-hidden">
            <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 w-48 h-48 rounded-full bg-violet-hover/70" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 w-44 h-48 rounded-full bg-gold rotate-12" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -right-14 w-44 h-40 rounded-full bg-pink -rotate-12" />

            <h1 className="relative z-10 font-display text-2xl sm:text-[28px] leading-[1.12] tracking-tight text-white text-center text-balance">
              {isVerifyingOtp ? 'Verify your\nemail' : 'Create an\naccount'}
            </h1>
          </div>

          <div className="-mt-6 relative z-10 rounded-t-card bg-card px-6 sm:px-8 pt-7 pb-8 space-y-5">
            {error ? (
              <div role="alert" className="rounded-input bg-pink/35 border border-pink p-3 flex items-start gap-2 text-xs font-semibold text-ink">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p>{error}</p>
                  {isExistingUser ? (
                    <Link href="/login" className="underline text-violet block">
                      Sign in instead
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : null}

            {resendMessage || otpSuccess ? (
              <div className="rounded-input bg-soft-circle p-3 flex items-start gap-2 text-xs font-semibold text-ink">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-violet" aria-hidden="true" />
                <span>{otpSuccess ? 'Account verified! Redirecting...' : resendMessage}</span>
              </div>
            ) : null}

            {!isVerifyingOtp ? (
              <>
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

                <form onSubmit={handlePasswordSignUp} className="space-y-4">
                  <Input
                    id="signup-name"
                    label="Full name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Menon"
                    autoComplete="name"
                  />

                  <div>
                    <Input
                      id="signup-email"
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
                      id="signup-password"
                      label="Password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      autoComplete="new-password"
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
                    Create account
                  </Button>
                </form>

                <p className="text-center text-xs text-ink-secondary">
                  Already have an account?{' '}
                  <Link href="/login" className="font-semibold text-violet hover:underline">
                    Sign in
                  </Link>
                </p>
              </>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <p className="text-xs text-ink-secondary">
                  Enter the verification code sent to <strong className="text-ink">{email}</strong>.
                </p>
                <Input
                  id="signup-otp"
                  label="Verification code"
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter code"
                />
                <Button type="submit" variant="primary" size="lg" fullWidth loading={otpLoading}>
                  Verify &amp; continue
                </Button>
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    disabled={resendCooldown > 0}
                    onClick={handleResend}
                    className="font-semibold text-violet hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsVerifyingOtp(false)}
                    className="font-semibold text-ink-secondary hover:text-ink cursor-pointer"
                  >
                    Edit email
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <footer className="relative z-10 text-center text-xs text-ink-secondary">
        Vibe by Swaniki · Free to host &amp; RSVP
      </footer>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-page flex items-center justify-center p-6">
          <BearLoader label="Loading sign up..." />
        </div>
      }
    >
      <SignupContent />
    </Suspense>
  );
}
