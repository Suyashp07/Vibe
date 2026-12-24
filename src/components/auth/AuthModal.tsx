'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Eye, EyeOff, ShieldCheck, X } from 'lucide-react';
import {
  signInWithPassword,
  signUpWithPassword,
  verifySignupOtp,
  resendSignupOtp,
  signInWithGoogle,
  useAuth,
  validateEmailInput,
  loginAsDev,
} from '@/lib/auth';
import { Button, Input, VibeLogo } from '@/components/vibe';
import { GoogleColorLogo } from '@/components/vibe/GoogleColorLogo';

type AuthMode = 'signin' | 'signup';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: AuthMode;
  onAuthenticated?: () => void;
  redirectUrl?: string;
}

export default function AuthModal({
  isOpen,
  onClose,
  defaultMode = 'signin',
  onAuthenticated,
  redirectUrl,
}: AuthModalProps) {
  const router = useRouter();
  const { isLoggedIn } = useAuth();

  const [mode, setMode] = useState<AuthMode>(defaultMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null);
  const [isLocalhost, setIsLocalhost] = useState(false);

  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const host = window.location.hostname;
      if (host === 'localhost' || host === '127.0.0.1') {
        setIsLocalhost(true);
      }
    }
  }, []);

  useEffect(() => {
    setMode(defaultMode);
    setIsVerifyingOtp(false);
    setError('');
    setMessage('');
  }, [defaultMode, isOpen]);

  useEffect(() => {
    if (isOpen && isLoggedIn) {
      onClose();
      onAuthenticated?.();
    }
  }, [isOpen, isLoggedIn, onClose, onAuthenticated]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  if (!isOpen) return null;

  const currentPath =
    typeof window !== 'undefined' ? window.location.pathname + window.location.search : '';
  const isAuthPage =
    currentPath.startsWith('/login') ||
    currentPath.startsWith('/signup') ||
    currentPath.startsWith('/auth');
  const destination = redirectUrl || (!isAuthPage && currentPath ? currentPath : '/');

  const handleEmailChange = (val: string) => {
    setEmail(val);
    if (val.includes('@') && val.includes('.')) {
      const check = validateEmailInput(val);
      setEmailSuggestion(check.suggestion ? check.suggestion.suggestedEmail : null);
    } else {
      setEmailSuggestion(null);
    }
  };

  const handleGoogleContinue = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const { error: googleErr } = await signInWithGoogle('organizer', destination);
      if (googleErr) throw googleErr;
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed.');
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    const cleanEmail = email.trim();
    const check = validateEmailInput(cleanEmail);
    if (!check.isValid) {
      setError(check.error || 'Please enter a valid email address.');
      return;
    }
    if (!password.trim()) {
      setError('Please enter your password.');
      return;
    }

    setEmailLoading(true);
    try {
      if (mode === 'signin') {
        const res = await signInWithPassword(cleanEmail, password.trim(), 'organizer');
        if (res.error) {
          if (res.needsConfirmation) {
            setIsVerifyingOtp(true);
            setMessage('Enter the verification code sent to your email.');
            return;
          }
          throw res.error;
        }
        onClose();
        onAuthenticated?.();
        router.refresh();
      } else {
        if (!name.trim()) {
          setError('Please enter your name.');
          setEmailLoading(false);
          return;
        }
        const res = await signUpWithPassword(cleanEmail, password.trim(), name.trim(), 'organizer');
        if (res.error) throw res.error;
        if ((res as any).needsOtp || (res as any).needsConfirmation) {
          setIsVerifyingOtp(true);
          setResendCooldown(30);
        } else {
          onClose();
          onAuthenticated?.();
          router.refresh();
        }
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setOtpLoading(true);
    setError('');
    const res = await verifySignupOtp(email.trim(), otpCode.trim(), 'organizer');
    setOtpLoading(false);
    if (res.error) {
      setError(res.error.message || 'Invalid verification code.');
    } else {
      onClose();
      onAuthenticated?.();
      router.refresh();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/45 backdrop-blur-[2px] p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-sheet sm:rounded-card bg-card overflow-hidden shadow-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-violet px-6 pt-5 pb-10 overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none -top-16 -right-12 absolute w-40 h-40 rounded-full bg-violet-hover/70" />
          <div aria-hidden="true" className="pointer-events-none -bottom-16 -left-12 absolute w-36 h-36 rounded-full bg-gold" />

          <div className="relative z-10 flex items-center justify-between">
            <VibeLogo size="sm" tone="light" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="vibe-focus min-w-[40px] min-h-[40px] rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <h2 id="auth-modal-title" className="relative z-10 mt-4 font-display text-2xl text-white leading-tight">
            {isVerifyingOtp ? 'Verify your email' : mode === 'signin' ? 'Sign in to Vibe' : 'Join Vibe'}
          </h2>
          <p className="relative z-10 mt-1 text-xs text-soft-circle">
            Keep your RSVPs, passes, and hosted events synced everywhere.
          </p>
        </div>

        <div className="-mt-5 relative z-10 rounded-t-card bg-card px-6 pt-6 pb-7 space-y-4 max-h-[75dvh] overflow-y-auto">
          {isLocalhost ? (
            <div className="rounded-input bg-gold/25 border border-gold p-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-ink flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-violet" />
                Dev quick login
              </span>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant="white"
                  onClick={() => {
                    loginAsDev('pandeysuyash100@gmail.com');
                    onClose();
                    onAuthenticated?.();
                  }}
                >
                  Founder
                </Button>
              </div>
            </div>
          ) : null}

          {error ? (
            <div role="alert" className="rounded-input bg-pink/35 border border-pink p-3 flex items-start gap-2 text-xs font-semibold text-ink">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          ) : null}

          {message ? (
            <div className="rounded-input bg-soft-circle p-3 flex items-start gap-2 text-xs font-semibold text-ink">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-violet" />
              <span>{message}</span>
            </div>
          ) : null}

          {!isVerifyingOtp ? (
            <>
              <Button
                variant="secondary"
                size="md"
                fullWidth
                loading={googleLoading}
                onClick={handleGoogleContinue}
              >
                <GoogleColorLogo className="w-5 h-5" />
                <span>Continue with Google</span>
              </Button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-soft-circle" />
                <span className="text-xs font-semibold text-ink-secondary">or</span>
                <div className="h-px flex-1 bg-soft-circle" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'signup' ? (
                  <Input
                    id="modal-name"
                    label="Full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Menon"
                  />
                ) : null}

                <div>
                  <Input
                    id="modal-email"
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    placeholder="you@example.com"
                  />
                  {emailSuggestion ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(emailSuggestion);
                        setEmailSuggestion(null);
                      }}
                      className="mt-1 text-xs font-semibold text-violet hover:underline cursor-pointer"
                    >
                      Did you mean {emailSuggestion}?
                    </button>
                  ) : null}
                </div>

                <div className="relative">
                  <Input
                    id="modal-password"
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="vibe-focus absolute right-2 bottom-1.5 min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-ink-secondary hover:text-ink cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <Button type="submit" variant="primary" size="md" fullWidth loading={emailLoading}>
                  {mode === 'signin' ? 'Sign in' : 'Create account'}
                </Button>
              </form>

              <p className="text-center text-xs text-ink-secondary">
                {mode === 'signin' ? "New to Vibe? " : 'Already have an account? '}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'signin' ? 'signup' : 'signin');
                    setError('');
                  }}
                  className="font-semibold text-violet hover:underline cursor-pointer"
                >
                  {mode === 'signin' ? 'Create an account' : 'Sign in'}
                </button>
              </p>
            </>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <Input
                id="modal-otp"
                label="Verification code"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="Enter code"
              />
              <Button type="submit" variant="primary" size="md" fullWidth loading={otpLoading}>
                Verify &amp; continue
              </Button>
              <button
                type="button"
                disabled={resendCooldown > 0}
                onClick={async () => {
                  await resendSignupOtp(email.trim());
                  setResendCooldown(30);
                }}
                className="w-full text-center text-xs font-semibold text-violet hover:underline disabled:opacity-50 cursor-pointer"
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
