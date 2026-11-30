'use client';

import React from 'react';
import { SupportedLanguage } from '../lib/types';
import { useTranslation } from '../lib/i18n/useTranslation';
import { LanguageSelector } from './LanguageSelector';
import { Volume2, VolumeX, RotateCcw, Eye, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  voiceGuideEnabled: boolean;
  onToggleVoiceGuide: () => void;
  onClearConversation: () => void;
  currentStep: 'home' | 'confirm' | 'results';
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

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-card">
      <div className={`max-w-6xl mx-auto px-4 sm:px-6 ${isSenior ? 'py-4' : 'py-3'} flex items-center justify-between gap-3`}>
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-civic-navy flex items-center justify-center text-white font-black text-xl shadow-xs shrink-0">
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
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Senior View Toggle */}
          <button
            type="button"
            onClick={onToggleSenior}
            aria-pressed={isSenior}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold transition-all ${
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
            className={`p-2 rounded-xl border transition-colors ${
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
          {currentStep !== 'home' && (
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
        </div>
      </div>
    </header>
  );
}
