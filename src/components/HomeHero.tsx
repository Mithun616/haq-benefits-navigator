'use client';

import React, { useState } from 'react';
import { VoiceMicButton } from './VoiceMicButton';
import { MicState, SupportedLanguage } from '../lib/types';
import {
  Volume2,
  Keyboard,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  HelpCircle,
  FileCheck2,
  Compass,
  CheckCircle2,
  Users,
  Eye
} from 'lucide-react';

interface HomeHeroProps {
  micState: MicState;
  audioLevel: number;
  transcript: string;
  interimTranscript: string;
  errorMessage: string | null;
  onStartListening: () => void;
  onStopListening: () => void;
  onSubmitText: (text: string) => void;
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  isSenior: boolean;
  onToggleSenior: () => void;
  onReadInstructionsAloud: () => void;
}

export function HomeHero({
  micState,
  audioLevel,
  transcript,
  interimTranscript,
  errorMessage,
  onStartListening,
  onStopListening,
  onSubmitText,
  language,
  onLanguageChange,
  isSenior,
  onToggleSenior,
  onReadInstructionsAloud
}: HomeHeroProps) {
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [textInput, setTextInput] = useState('');

  const sampleQueries = [
    {
      title: 'Senior Citizen Pension (English)',
      text: 'My father is 68 years old. We live in Uttar Pradesh. His income is low and he does not receive a pension.',
      lang: 'en' as const,
      category: 'Old-Age Support'
    },
    {
      title: 'Hinglish Family Pension',
      text: 'Mere papa 68 saal ke hain, hum Uttar Pradesh mein rehte hain, income kam hai, aur unhe pension nahi mil raha.',
      lang: 'hinglish' as const,
      category: 'Elderly / Low Income'
    },
    {
      title: 'Healthcare & Rations (Bihar)',
      text: 'Hamare parivar ki income kam hai, hum Bihar mein rehte hain, aur aspatal ilaj ke liye card chahiye.',
      lang: 'hinglish' as const,
      category: 'Health & Food'
    }
  ];

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    onSubmitText(textInput.trim());
  };

  const handleSelectSample = (sampleText: string, sampleLang: SupportedLanguage) => {
    onLanguageChange(sampleLang);
    onSubmitText(sampleText);
  };

  return (
    <div className={`w-full max-w-6xl mx-auto px-4 sm:px-6 ${isSenior ? 'py-6 space-y-8' : 'py-6 space-y-8'}`}>
      {/* Top Banner / Value Proposition */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-civic-navy text-xs font-semibold shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-civic-teal-600" />
          <span>India's Voice-First Welfare Benefits Navigator</span>
        </div>

        <h1 className={`font-black tracking-tight text-civic-navy ${isSenior ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl'}`}>
          Your benefits. Your voice. Your rights.
        </h1>

        <p className={`font-normal text-slate-600 max-w-2xl mx-auto ${isSenior ? 'text-xl' : 'text-base sm:text-lg'}`}>
          {language === 'hi'
            ? 'अपनी स्थिति बताएं। हम सरकारी कल्याणकारी योजनाओं और सहायता को खोजने में आपकी मदद करेंगे।'
            : 'Tell us about your situation. We’ll help you discover government support you may qualify for.'}
        </p>

        {/* Read Instructions Aloud Button */}
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={onReadInstructionsAloud}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5 text-civic-teal-600" />
            <span>Read instructions aloud</span>
          </button>
        </div>
      </div>

      {/* Two-Column Responsive Desktop Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Column: Primary Voice Interaction Surface */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-card space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-civic-teal-700">
                Voice Assistant
              </span>
              <p className="text-sm font-semibold text-slate-800">
                Speak naturally. We're here to help.
              </p>
            </div>

            {/* Quick Senior View Switch */}
            <button
              type="button"
              onClick={onToggleSenior}
              className={`px-3 py-1 rounded-lg border text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                isSenior
                  ? 'bg-civic-navy text-white border-civic-navy'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{isSenior ? 'Senior: ON' : 'Senior: OFF'}</span>
            </button>
          </div>

          {/* Real-time Interim or Captured Speech Feedback */}
          {(interimTranscript || transcript) && (
            <div className="p-4 rounded-2xl border border-civic-teal-200 bg-civic-teal-50/50 space-y-2 text-left">
              <span className="text-[11px] font-bold uppercase tracking-wider text-civic-teal-800">
                Heard so far:
              </span>
              <p className="text-sm font-semibold text-slate-900 italic">
                "{interimTranscript || transcript}"
              </p>

              {transcript && micState !== 'listening' && (
                <button
                  type="button"
                  onClick={() => onSubmitText(transcript)}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl bg-civic-navy text-white text-xs font-bold hover:bg-civic-navy-hover flex items-center justify-center gap-2 shadow-xs transition-all"
                >
                  <span>Confirm and Discover Schemes</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Central Microphone Button */}
          <VoiceMicButton
            state={micState}
            audioLevel={audioLevel}
            onStart={onStartListening}
            onStop={onStopListening}
            language={language}
            isSenior={isSenior}
          />

          {/* Error Notice */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-xs sm:text-sm font-semibold text-rose-800 text-left">
              {errorMessage}
            </div>
          )}

          {/* Text-Input Alternative */}
          <div className="pt-4 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={() => setShowTextFallback(!showTextFallback)}
              className="text-xs font-semibold text-slate-600 hover:text-civic-navy inline-flex items-center gap-1.5 transition-colors"
            >
              <Keyboard className="w-3.5 h-3.5 text-slate-500" />
              <span>
                {showTextFallback ? 'Hide typing form' : 'Cannot speak? Type your situation instead'}
              </span>
            </button>

            {showTextFallback && (
              <form onSubmit={handleTextSubmit} className="mt-3 text-left space-y-2">
                <textarea
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Example: My father is 68 years old, we live in Uttar Pradesh, low income, no pension..."
                  rows={3}
                  className="w-full text-sm p-3 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-civic-teal-500 focus:border-civic-teal-500 transition-all"
                />
                <button
                  type="submit"
                  disabled={!textInput.trim()}
                  className="w-full py-3 px-4 rounded-xl bg-civic-navy text-white text-xs sm:text-sm font-bold hover:bg-civic-navy-hover disabled:opacity-40 transition-colors shadow-xs"
                >
                  Find Government Support
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: Guidance & Sample Situations Panel */}
        <div className="lg:col-span-5 space-y-6">
          {/* Quick Real-Life Sample Queries */}
          <div className="bg-slate-50 rounded-3xl p-6 border border-slate-200/90 shadow-card space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Compass className="w-4 h-4 text-civic-teal-600" />
              <span>Try a realistic situation (One-click)</span>
            </div>

            <p className="text-xs text-slate-500">
              Select an example to see how HAQ extracts details and matches schemes:
            </p>

            <div className="space-y-2.5 pt-1">
              {sampleQueries.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectSample(sample.text, sample.lang)}
                  className="w-full text-left p-3 rounded-2xl bg-white border border-slate-200 hover:border-civic-teal-400 hover:shadow-xs transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-civic-navy group-hover:text-civic-teal-700">
                      {sample.title}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {sample.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 italic">
                    "{sample.text}"
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Three Simple Steps Overview */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-card space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              How HAQ Works
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-civic-navy text-white font-bold flex items-center justify-center shrink-0 text-xs">
                  1
                </span>
                <div>
                  <h4 className="font-bold text-slate-900">Explain your situation</h4>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Speak your age, state, and needs in your own words.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-civic-teal-600 text-white font-bold flex items-center justify-center shrink-0 text-xs">
                  2
                </span>
                <div>
                  <h4 className="font-bold text-slate-900">Confirm key facts</h4>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Verify extracted details before any scheme is matched.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-civic-emerald-600 text-white font-bold flex items-center justify-center shrink-0 text-xs">
                  3
                </span>
                <div>
                  <h4 className="font-bold text-slate-900">Get checklist & action plan</h4>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Download official document checklist and application steps.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Privacy & Trust Assurance */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-600 text-xs flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-civic-teal-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              <strong>Privacy Assurance:</strong> Share only what is necessary to find relevant schemes. Your details stay in this prototype session and are never permanently stored.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
