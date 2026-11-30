'use client';

import React from 'react';
import { SupportedLanguage } from '../lib/types';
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
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-card">
      <div className={`max-w-6xl mx-auto px-4 sm:px-6 ${isSenior ? 'py-4' : 'py-3.5'} flex items-center justify-between gap-3`}>
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-civic-navy flex items-center justify-center text-white font-black text-xl shadow-xs">
            H
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={`font-black tracking-tight text-civic-navy ${isSenior ? 'text-2xl' : 'text-xl'}`}>
                HAQ
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-civic-teal-50 text-civic-teal-700 border border-civic-teal-100">
                <ShieldCheck className="w-3 h-3 text-civic-teal-600" />
                Civic Navigator
              </span>
            </div>
            {!isSenior && (
              <p className="text-xs font-medium text-slate-500 hidden sm:block">
                Your benefits. Your voice. Your rights.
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
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
              isSenior
                ? 'bg-civic-navy text-white border-civic-navy shadow-xs'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
            title="Senior Citizen View (Larger text, buttons & spacing)"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Senior View:</span>
            <span>{isSenior ? 'ON' : 'OFF'}</span>
          </button>

          {/* Language Selector */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                language === 'en'
                  ? 'bg-white text-civic-navy shadow-xs border border-slate-200/80 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('hinglish')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                language === 'hinglish'
                  ? 'bg-white text-civic-navy shadow-xs border border-slate-200/80 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hing
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('hi')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                language === 'hi'
                  ? 'bg-white text-civic-navy shadow-xs border border-slate-200/80 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिन्दी
            </button>
          </div>

          {/* Speaker Audio Guide Toggle */}
          <button
            type="button"
            onClick={onToggleVoiceGuide}
            className={`p-2 rounded-xl border transition-colors ${
              voiceGuideEnabled
                ? 'bg-civic-teal-50 border-civic-teal-200 text-civic-teal-700'
                : 'bg-slate-50 border-slate-200 text-slate-400'
            }`}
            title={voiceGuideEnabled ? 'Voice assistance enabled' : 'Voice assistance muted'}
            aria-label="Toggle voice guidance"
          >
            {voiceGuideEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Reset / Start Over */}
          {currentStep !== 'home' && (
            <button
              type="button"
              onClick={onClearConversation}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-red-600 hover:border-red-200 transition-colors"
              title="Start again / Clear conversation"
              aria-label="Start over"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
