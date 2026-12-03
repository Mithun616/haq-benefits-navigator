'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  User as UserIcon,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck
} from 'lucide-react';
import {
  signInWithGoogle,
  loginWithEmailPassword,
  registerWithEmailPassword,
  sendPasswordReset
} from '../lib/firebase/auth';
import { useAuth } from './AuthProvider';
import { useSeniorMode } from '../lib/useSeniorMode';

export function AuthModal() {
  const { authModalOpen, authModalTab, closeAuthModal, showToast, firebaseReady } = useAuth();
  const { isSenior } = useSeniorMode();

  const [tab, setTab] = useState<'login' | 'register' | 'reset'>(authModalTab);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    setTab(authModalTab);
    setErrorMsg(null);
    setInfoMsg(null);
  }, [authModalTab, authModalOpen]);

  if (!authModalOpen) return null;

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    const res = await signInWithGoogle();
    setSubmitting(false);

    if (res.ok) {
      showToast('success', 'Signed in with Google successfully.');
      closeAuthModal();
    } else {
      setErrorMsg(res.error || 'Google sign-in failed.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim()) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    setSubmitting(true);

    if (tab === 'reset') {
      const res = await sendPasswordReset(email);
      setSubmitting(false);
      if (res.ok) {
        setInfoMsg('Password reset link sent! Please check your email inbox (and spam folder).');
      } else {
        setErrorMsg(res.error || 'Could not send password reset email.');
      }
      return;
    }

    if (password.length < 6) {
      setSubmitting(false);
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (tab === 'register') {
      if (!name.trim()) {
        setSubmitting(false);
        setErrorMsg('Please enter your full name.');
        return;
      }
      const res = await registerWithEmailPassword(name, email, password);
      setSubmitting(false);
      if (res.ok) {
        showToast('success', 'Account created! Your scheme history is now saved securely.');
        closeAuthModal();
      } else {
        setErrorMsg(res.error || 'Registration failed.');
      }
      return;
    }

    // Login
    const res = await loginWithEmailPassword(email, password);
    setSubmitting(false);
    if (res.ok) {
      showToast('success', 'Welcome back to HAQ!');
      closeAuthModal();
    } else {
      setErrorMsg(res.error || 'Sign-in failed.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="haq-auth-modal-title"
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden text-slate-900">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-civic-navy text-white font-black flex items-center justify-center text-sm">
              H
            </div>
            <div>
              <h2 id="haq-auth-modal-title" className={`font-black text-civic-navy ${isSenior ? 'text-xl' : 'text-lg'}`}>
                {tab === 'login' ? 'Sign In to HAQ' : tab === 'register' ? 'Create HAQ Account' : 'Reset Password'}
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                Save welfare schemes, documents &amp; application plans across devices
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {!firebaseReady && (
            <div className="p-3.5 rounded-2xl border border-civic-amber-200 bg-civic-amber-50 text-xs text-civic-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-civic-amber-600 shrink-0 mt-0.5" />
              <span>Firebase environment configuration is missing. Guest mode remains available.</span>
            </div>
          )}

          {/* Tab Switcher */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100 border border-slate-200/80 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`py-2 rounded-xl transition-all ${
                tab === 'login' ? 'bg-white text-civic-navy shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`py-2 rounded-xl transition-all ${
                tab === 'register' ? 'bg-white text-civic-navy shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('reset');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`py-2 rounded-xl transition-all ${
                tab === 'reset' ? 'bg-white text-civic-navy shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Reset
            </button>
          </div>

          {/* Alerts */}
          {errorMsg && (
            <div className="p-3.5 rounded-2xl border border-rose-200 bg-rose-50 text-xs sm:text-sm text-rose-800 flex items-start gap-2" role="alert">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3.5 rounded-2xl border border-civic-emerald-200 bg-civic-emerald-50 text-xs sm:text-sm text-civic-emerald-900 flex items-start gap-2" role="status">
              <CheckCircle2 className="w-4 h-4 text-civic-emerald-600 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Google Sign-In Button (Login & Register) */}
          {tab !== 'reset' && (
            <>
              <button
                type="button"
                disabled={submitting || !firebaseReady}
                onClick={handleGoogleSignIn}
                className={`w-full rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold flex items-center justify-center gap-2.5 shadow-2xs transition-colors disabled:opacity-50 ${
                  isSenior ? 'py-3.5 text-base' : 'py-3 text-sm'
                }`}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-slate-200" />
                <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  or with email
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>
            </>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-name" className="block text-xs font-bold text-slate-700">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rajesh Kumar"
                    className={`w-full pl-10 pr-3.5 rounded-2xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-civic-teal-600 ${
                      isSenior ? 'py-3.5 text-base' : 'py-2.5 text-sm'
                    }`}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="block text-xs font-bold text-slate-700">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className={`w-full pl-10 pr-3.5 rounded-2xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-civic-teal-600 ${
                    isSenior ? 'py-3.5 text-base' : 'py-2.5 text-sm'
                  }`}
                />
              </div>
            </div>

            {tab !== 'reset' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className="block text-xs font-bold text-slate-700">
                    Password
                  </label>
                  {tab === 'login' && (
                    <button
                      type="button"
                      onClick={() => setTab('reset')}
                      className="text-xs font-semibold text-civic-teal-700 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className={`w-full pl-10 pr-10 rounded-2xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-civic-teal-600 ${
                      isSenior ? 'py-3.5 text-base' : 'py-2.5 text-sm'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !firebaseReady}
              className={`w-full rounded-2xl bg-civic-navy hover:bg-civic-navy-hover text-white font-bold flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 ${
                isSenior ? 'py-4 text-lg' : 'py-3 text-sm'
              }`}
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {tab === 'login'
                  ? 'Sign In'
                  : tab === 'register'
                  ? 'Create Free Account'
                  : 'Send Reset Link'}
              </span>
            </button>
          </form>

          {/* Privacy Guarantee */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-civic-teal-600 shrink-0 mt-0.5" />
            <span>
              Your account stores only saved schemes, action plans, and search preferences. HAQ never stores Aadhaar numbers, bank accounts, or passwords in Firestore.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
