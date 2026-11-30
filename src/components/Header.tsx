'use client';

import React from 'react';
import { SupportedLanguage } from '../lib/types';
import { Volume2, VolumeX, RotateCcw, Eye } from 'lucide-react';

interface HeaderProps {
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  voiceGuideEnabled: boolean;
  onToggleVoiceGuide: () => void;
  onClearConversation: () => void;
  currentStep: 'home' | 'confirm' | 'results';
  isSenior: boolean;
  onToggleSenior: () => void;
  aiNotice: string | null;
}

export function Header({
  language,
  onLanguageChange,
  voiceGuideEnabled,
  onToggleVoiceGuide,
  onClearConversation,
  currentStep,
  isSenior,
  onToggleSenior,
  aiNotice
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-black">
      {/* Non-blocking API notice if key is missing */}
      {aiNotice && (
        <div className="bg-neutral-100 border-b border-neutral-300 px-4 py-1.5 text-center text-[11px] sm:text-xs text-neutral-800 font-medium">
          {aiNotice}
        </div>
      )}

      <div className={`max-w-xl mx-auto px-4 ${isSenior ? 'py-4' : 'py-3'} flex items-center justify-between gap-2`}>
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-black text-white flex items-center justify-center font-bold text-lg tracking-wider">
            H
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className={`font-black tracking-tight text-black ${isSenior ? 'text-2xl' : 'text-lg'}`}>
                HAQ
              </span>
            </div>
            {!isSenior && (
              <p className="text-[11px] font-normal text-neutral-600 leading-none">
                {language === 'hi' ? 'सरकारी योजना मार्गदर्शक' : 'Benefits Navigator'}
              </p>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Senior Citizen View Toggle Button */}
          <button
            type="button"
            onClick={onToggleSenior}
            aria-pressed={isSenior}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-black text-xs font-bold transition-colors ${
              isSenior
                ? 'bg-black text-white'
                : 'bg-white text-black hover:bg-neutral-100'
            }`}
            title="Toggle Senior Citizen View (Larger text & buttons)"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Senior View:</span>
            <span>{isSenior ? 'ON' : 'OFF'}</span>
          </button>

          {/* Language Selector */}
          <div className="inline-flex rounded-md border border-black p-0.5 bg-white">
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              className={`px-2 py-1 text-xs font-bold rounded-sm transition-colors ${
                language === 'en' ? 'bg-black text-white' : 'text-black hover:bg-neutral-100'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('hinglish')}
              className={`px-2 py-1 text-xs font-bold rounded-sm transition-colors ${
                language === 'hinglish' ? 'bg-black text-white' : 'text-black hover:bg-neutral-100'
              }`}
            >
              Hing
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('hi')}
              className={`px-2 py-1 text-xs font-bold rounded-sm transition-colors ${
                language === 'hi' ? 'bg-black text-white' : 'text-black hover:bg-neutral-100'
              }`}
            >
              हिन्दी
            </button>
          </div>

          {/* Voice Guide Audio Toggle */}
          <button
            type="button"
            onClick={onToggleVoiceGuide}
            className={`p-2 rounded-md border border-black transition-colors ${
              voiceGuideEnabled ? 'bg-neutral-100 text-black' : 'bg-white text-neutral-400'
            }`}
            title={voiceGuideEnabled ? 'Voice guide enabled' : 'Voice guide muted'}
            aria-label="Toggle voice guidance"
          >
            {voiceGuideEnabled ? <Volume2 className="w-4 h-4 text-black" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Reset / Start Over */}
          {currentStep !== 'home' && (
            <button
              type="button"
              onClick={onClearConversation}
              className="p-2 rounded-md border border-black bg-white text-black hover:bg-neutral-100 transition-colors"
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
