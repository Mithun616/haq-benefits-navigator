'use client';

import React, { useState } from 'react';
import { VoiceMicButton } from './VoiceMicButton';
import { MicState, SupportedLanguage } from '../lib/types';
import { Eye, Keyboard, ShieldCheck, ArrowRight, Check } from 'lucide-react';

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
  onToggleSenior
}: HomeHeroProps) {
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [textInput, setTextInput] = useState('');

  const sampleQueries = [
    {
      label: 'Sample 1: Pension (English)',
      text: 'My father is 68 years old. We live in Uttar Pradesh. His income is low and he does not receive a pension.',
      lang: 'en' as const
    },
    {
      label: 'Sample 2: Hinglish Pension',
      text: 'Mere papa 68 saal ke hain, hum Uttar Pradesh mein rehte hain, income kam hai, aur unhe pension nahi mil raha.',
      lang: 'hinglish' as const
    },
    {
      label: 'Sample 3: Health & BPL (Bihar)',
      text: 'Hamare parivar ki income kam hai, hum Bihar mein rehte hain, aur aspatal ilaj ke liye card chahiye.',
      lang: 'hinglish' as const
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
    <div className={`w-full max-w-xl mx-auto px-4 ${isSenior ? 'py-4 space-y-8' : 'py-3 space-y-6'}`}>
      {/* Title & Tagline */}
      <div className="text-center pt-1 space-y-2">
        <h1 className={`font-black tracking-tight text-black ${isSenior ? 'text-4xl sm:text-5xl' : 'text-3xl'}`}>
          HAQ
        </h1>

        <p className={`font-bold text-black max-w-md mx-auto ${isSenior ? 'text-xl sm:text-2xl' : 'text-base text-neutral-800'}`}>
          {language === 'hi'
            ? 'जानिए सरकार की किन योजनाओं के आप पात्र हैं।'
            : 'Find the government support you may be eligible for.'}
        </p>

        {!isSenior && (
          <p className="text-xs text-neutral-600 max-w-sm mx-auto">
            {language === 'hi'
              ? 'स्वाभाविक रूप से बोलें। HAQ योजनाएं, जरूरी दस्तावेज और अगले चरण बताएगा।'
              : 'Speak naturally. HAQ will help you find schemes, documents, and next steps.'}
          </p>
        )}

        {/* Prominent Senior Citizen View Toggle on Home Screen */}
        <div className="pt-1 flex items-center justify-center">
          <button
            type="button"
            onClick={onToggleSenior}
            className={`px-4 py-2 rounded-md border border-black font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors ${
              isSenior
                ? 'bg-black text-white'
                : 'bg-white text-black hover:bg-neutral-100'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>Senior Citizen View: <strong>{isSenior ? 'ENABLED (Tap to normal)' : 'DISABLED (Tap to enlarge)'}</strong></span>
          </button>
        </div>
      </div>

      {/* Main Mic Card - Pure Minimal Black & White */}
      <div className={`bg-white rounded-2xl border border-black text-center ${isSenior ? 'p-8' : 'p-6'}`}>
        {/* Live Interim Transcript or Captured Transcript */}
        {(interimTranscript || transcript) && (
          <div className="mb-4 p-3 rounded-lg border border-black bg-neutral-50 text-sm text-black space-y-2 text-left">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
              Heard so far:
            </span>
            <p className="font-bold italic">
              "{interimTranscript || transcript}"
            </p>

            {transcript && micState !== 'listening' && (
              <button
                type="button"
                onClick={() => onSubmitText(transcript)}
                className="w-full mt-2 py-2.5 px-3 rounded-md bg-black text-white text-xs font-bold hover:bg-neutral-800 flex items-center justify-center gap-1.5"
              >
                <span>Proceed with this speech</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Large Prominent Mic Button */}
        <VoiceMicButton
          state={micState}
          audioLevel={audioLevel}
          onStart={onStartListening}
          onStop={onStopListening}
          language={language}
          isSenior={isSenior}
        />

        {/* Error Alert if any */}
        {errorMessage && (
          <div className="mt-4 p-3 rounded-md border border-black bg-neutral-100 text-xs sm:text-sm font-bold text-black text-left">
            {errorMessage}
          </div>
        )}

        {/* Quick Sample Voice Prompts (for testing) */}
        {!isSenior && (
          <div className="mt-6 pt-5 border-t border-neutral-200">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">
              Or tap a sample situation to test:
            </div>
            <div className="flex flex-col gap-2">
              {sampleQueries.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectSample(sample.text, sample.lang)}
                  className="text-left text-xs p-2 rounded-md border border-neutral-300 hover:border-black bg-white hover:bg-neutral-50 text-black transition-colors font-medium"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Text-Input Fallback */}
        <div className="mt-5 pt-4 border-t border-neutral-200 text-center">
          <button
            type="button"
            onClick={() => setShowTextFallback(!showTextFallback)}
            className="text-xs font-bold text-black underline underline-offset-2 flex items-center justify-center gap-1 mx-auto"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>
              {showTextFallback ? 'Hide text typing box' : 'Microphone problem? Type your situation'}
            </span>
          </button>

          {showTextFallback && (
            <form onSubmit={handleTextSubmit} className="mt-3 text-left space-y-2">
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Example: My father is 68 years old, we live in Uttar Pradesh, low income, no pension..."
                rows={3}
                className="w-full text-sm p-3 rounded-md border border-black bg-white text-black focus:outline-none focus:ring-1 focus:ring-black"
              />
              <button
                type="submit"
                disabled={!textInput.trim()}
                className="w-full py-3 px-4 rounded-md bg-black text-white text-xs sm:text-sm font-bold hover:bg-neutral-800 disabled:opacity-40 transition-colors"
              >
                Find Schemes
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Three Simple Steps */}
      <div className={`rounded-2xl border border-neutral-300 bg-neutral-50 ${isSenior ? 'p-6 space-y-4' : 'p-4 space-y-3'}`}>
        <h2 className={`font-black uppercase tracking-wider text-black ${isSenior ? 'text-sm' : 'text-xs'}`}>
          {language === 'hi' ? 'केवल 3 सरल चरण' : 'Three Simple Steps'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white p-3.5 rounded-xl border border-neutral-300 flex sm:flex-col items-center sm:items-start gap-3">
            <span className="w-7 h-7 rounded-full bg-black text-white font-bold text-xs flex items-center justify-center shrink-0">
              1
            </span>
            <div>
              <h3 className={`font-bold text-black ${isSenior ? 'text-base' : 'text-xs'}`}>
                {language === 'hi' ? 'स्थिति बताएं' : 'Speak situation'}
              </h3>
              {!isSenior && (
                <p className="text-[11px] text-neutral-600 mt-0.5">
                  Age, state, income, needs
                </p>
              )}
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-neutral-300 flex sm:flex-col items-center sm:items-start gap-3">
            <span className="w-7 h-7 rounded-full bg-black text-white font-bold text-xs flex items-center justify-center shrink-0">
              2
            </span>
            <div>
              <h3 className={`font-bold text-black ${isSenior ? 'text-base' : 'text-xs'}`}>
                {language === 'hi' ? 'पुष्टि करें' : 'Confirm details'}
              </h3>
              {!isSenior && (
                <p className="text-[11px] text-neutral-600 mt-0.5">
                  Check extracted info
                </p>
              )}
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-neutral-300 flex sm:flex-col items-center sm:items-start gap-3">
            <span className="w-7 h-7 rounded-full bg-black text-white font-bold text-xs flex items-center justify-center shrink-0">
              3
            </span>
            <div>
              <h3 className={`font-bold text-black ${isSenior ? 'text-base' : 'text-xs'}`}>
                {language === 'hi' ? 'योजनाएं पाएं' : 'Get schemes & plan'}
              </h3>
              {!isSenior && (
                <p className="text-[11px] text-neutral-600 mt-0.5">
                  Checklist & PDF plan
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Privacy Note */}
      <div className="flex items-center gap-2 p-3 rounded-xl border border-neutral-300 bg-white text-neutral-700 text-xs">
        <ShieldCheck className="w-4 h-4 text-black shrink-0" />
        <p>
          {language === 'hi'
            ? 'गोपनीयता नोट: आपकी बातचीत केवल इस प्रोटोटाइप में रहती है। इसे कभी भी मिटा सकते हैं।'
            : 'Your conversation stays in this prototype. You can clear it anytime.'}
        </p>
      </div>
    </div>
  );
}
