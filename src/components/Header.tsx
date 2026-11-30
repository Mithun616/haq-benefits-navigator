'use client';

import React from 'react';
import { SupportedLanguage } from '../lib/types';
import { Volume2, VolumeX, RotateCcw, ShieldCheck, Languages } from 'lucide-react';

interface HeaderProps {
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  voiceGuideEnabled: boolean;
  onToggleVoiceGuide: () => void;
  onClearConversation: () => void;
  currentStep: 'home' | 'confirm' | 'results' | 'plan';
}

export function Header({
  language,
  onLanguageChange,
  voiceGuideEnabled,
  onToggleVoiceGuide,
  onClearConversation,
  currentStep
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
      <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-civic-blue-900 flex items-center justify-center text-white font-extrabold text-xl shadow-sm tracking-wide">
            H
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-xl tracking-tight text-civic-blue-900">HAQ</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-civic-blue-50 text-civic-blue-700 border border-civic-blue-200">
                Civic Tech
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500 leading-none">
              {language === 'hi' ? 'कल्याणकारी योजना मार्गदर्शक' : 'Welfare Benefits Navigator'}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Language Selector Dropdown / Pills */}
          <div className="relative inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              className={`px-2 py-1 text-xs font-semibold rounded-md transition-all ${
                language === 'en'
                  ? 'bg-white text-civic-blue-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('hinglish')}
              className={`px-2 py-1 text-xs font-semibold rounded-md transition-all ${
                language === 'hinglish'
                  ? 'bg-white text-civic-blue-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Hinglish (Hindi-English mix)"
            >
              Hing
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('hi')}
              className={`px-2 py-1 text-xs font-semibold rounded-md transition-all ${
                language === 'hi'
                  ? 'bg-white text-civic-blue-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिन्दी
            </button>
          </div>

          {/* Voice Guide Audio Toggle */}
          <button
            type="button"
            onClick={onToggleVoiceGuide}
            className={`p-2 rounded-lg border text-sm font-medium transition-colors ${
              voiceGuideEnabled
                ? 'bg-civic-blue-50 border-civic-blue-200 text-civic-blue-700'
                : 'bg-slate-50 border-slate-200 text-slate-400'
            }`}
            title={voiceGuideEnabled ? 'Voice assistance enabled' : 'Voice assistance muted'}
            aria-label="Toggle voice guidance"
          >
            {voiceGuideEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Clear / Start Over */}
          {currentStep !== 'home' && (
            <button
              type="button"
              onClick={onClearConversation}
              className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-red-600 hover:border-red-200 transition-colors"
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
