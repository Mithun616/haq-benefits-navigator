'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { SupportedLanguage } from '../lib/types';
import { useTranslation } from '../lib/i18n/useTranslation';
import { LanguageSelector } from './LanguageSelector';
import { useAuth } from './AuthProvider';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  Eye,
  ShieldCheck,
  User as UserIcon,
  LayoutDashboard,
  LogOut,
  LogIn,
  ChevronDown,
  Bookmark
} from 'lucide-react';

interface HeaderProps {
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  voiceGuideEnabled: boolean;
  onToggleVoiceGuide: () => void;
  onClearConversation: () => void;
  currentStep: 'home' | 'confirm' | 'results' | 'dashboard';
  isSenior: boolean;
  onToggleSenior: () => void;
}

export function Header({
  language,
  onLanguageChange,
  voiceGuideEnabled,
  onToggleVoiceGuide,
  onClearConversation,
  currentStep,
  isSenior,
  onToggleSenior
}: HeaderProps) {
  const { t } = useTranslation();
  const { user, userProfileDoc, authLoading, savedSchemes, openAuthModal, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const displayName = userProfileDoc?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Account';
  const initials = displayName
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-card">
      <div className={`max-w-6xl mx-auto px-4 sm:px-6 ${isSenior ? 'py-4' : 'py-3'} flex items-center justify-between gap-2 sm:gap-3`}>
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-10 h-10 rounded-xl bg-civic-navy flex items-center justify-center text-white font-black text-xl shadow-xs shrink-0 group-hover:bg-civic-navy-hover transition-colors">
            H
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={`font-black tracking-tight text-civic-navy ${isSenior ? 'text-2xl' : 'text-xl'}`}>
                HAQ
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-civic-teal-50 text-civic-teal-700 border border-civic-teal-100">
                <ShieldCheck className="w-3 h-3 text-civic-teal-600" />
                {t.nav.badge}
              </span>
            </div>
            {!isSenior && (
              <p className="text-xs font-medium text-slate-500 hidden md:block">
                {t.nav.tagline}
              </p>
            )}
          </div>
        </Link>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Senior View Toggle */}
          <button
            type="button"
            onClick={onToggleSenior}
            aria-pressed={isSenior}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border font-semibold transition-all ${
              isSenior
                ? 'bg-civic-navy text-white border-civic-navy shadow-xs text-sm py-2'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 text-xs'
            }`}
            title="Senior Citizen View"
          >
            <Eye className={isSenior ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
            <span className="hidden lg:inline">{t.nav.seniorView}:</span>
            <span>{isSenior ? t.nav.seniorViewOn : t.nav.seniorViewOff}</span>
          </button>

          {/* 12-Language Selector Component */}
          <LanguageSelector
            currentLanguage={language}
            onLanguageChange={onLanguageChange}
            isSenior={isSenior}
          />

          {/* Speaker Audio Guide Toggle */}
          <button
            type="button"
            onClick={onToggleVoiceGuide}
            className={`rounded-xl border transition-colors ${
              voiceGuideEnabled
                ? 'bg-civic-teal-50 border-civic-teal-200 text-civic-teal-700'
                : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600'
            } ${isSenior ? 'p-2.5' : 'p-2'}`}
            title={voiceGuideEnabled ? t.nav.voiceGuideActive : t.nav.voiceGuide}
            aria-label="Toggle voice guidance"
          >
            {voiceGuideEnabled ? (
              <Volume2 className={isSenior ? 'w-5 h-5' : 'w-4 h-4'} />
            ) : (
              <VolumeX className={isSenior ? 'w-5 h-5' : 'w-4 h-4'} />
            )}
          </button>

          {/* Reset / Start Over */}
          {currentStep !== 'home' && currentStep !== 'dashboard' && (
            <button
              type="button"
              onClick={onClearConversation}
              className={`rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-200 transition-colors ${
                isSenior ? 'p-2.5' : 'p-2'
              }`}
              title={t.nav.clearChat}
              aria-label={t.nav.clearChat}
            >
              <RotateCcw className={isSenior ? 'w-5 h-5' : 'w-4 h-4'} />
            </button>
          )}

          {/* Dashboard Link & Account Profile Menu */}
          {authLoading ? (
            <div className="w-24 h-8 rounded-xl bg-slate-100 animate-pulse border border-slate-200" />
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className={`flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors ${
                  isSenior ? 'px-3 py-2 text-sm' : 'px-2.5 py-1.5 text-xs'
                }`}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    className="w-6 h-6 rounded-full object-cover border border-slate-200"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-civic-navy text-white text-[10px] font-black flex items-center justify-center shrink-0">
                    {initials || <UserIcon className="w-3.5 h-3.5" />}
                  </span>
                )}
                <span className="hidden sm:inline font-bold text-slate-800 max-w-[100px] truncate">
                  {displayName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {menuOpen && (
                <div
                  className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 bg-white shadow-xl py-2 z-50"
                  role="menu"
                >
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-xs font-black text-civic-navy truncate">{displayName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                  </div>

                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-civic-navy"
                    role="menuitem"
                  >
                    <span className="flex items-center gap-2">
                      <LayoutDashboard className="w-4 h-4 text-civic-teal-600" />
                      <span>My Dashboard</span>
                    </span>
                    {savedSchemes.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-civic-teal-50 text-civic-teal-700 text-[10px] font-bold">
                        {savedSchemes.length}
                      </span>
                    )}
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 text-left border-t border-slate-100 mt-1"
                    role="menuitem"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                href="/dashboard"
                className={`hidden md:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition-colors ${
                  isSenior ? 'px-3 py-2 text-sm' : 'px-2.5 py-1.5 text-xs'
                }`}
                title="View local guest history"
              >
                <Bookmark className="w-3.5 h-3.5 text-civic-teal-600" />
                <span>Saved ({savedSchemes.length})</span>
              </Link>
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className={`flex items-center gap-1.5 rounded-xl bg-civic-navy hover:bg-civic-navy-hover text-white font-bold shadow-2xs transition-colors ${
                  isSenior ? 'px-3.5 py-2 text-sm' : 'px-3 py-1.5 text-xs'
                }`}
              >
                <LogIn className={isSenior ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
                <span>Sign In</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
