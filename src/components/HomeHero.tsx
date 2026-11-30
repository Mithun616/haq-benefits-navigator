'use client';

import React, { useState } from 'react';
import { VoiceMicButton } from './VoiceMicButton';
import { MicState, SupportedLanguage } from '../lib/types';
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Keyboard,
  Info,
  Mic,
  Volume2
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
  onLanguageChange
}: HomeHeroProps) {
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [textInput, setTextInput] = useState('');

  // Sample real-life queries for instant one-click testing
  const sampleQueries = [
    {
      label: 'English Pension Sample',
      text: 'My father is 68 years old. We live in Uttar Pradesh. His income is low and he does not receive a pension.',
      lang: 'en' as const
    },
    {
      label: 'Hinglish Mixed Sample',
      text: 'Mere papa 68 saal ke hain, hum Uttar Pradesh mein rehte hain, income kam hai, aur unhe pension nahi mil raha.',
      lang: 'hinglish' as const
    },
    {
      label: 'Health & BPL Sample',
      text: 'Hamare parivar ki aamadni kam hai, hum Bihar mein rehte hain, aur hume aspatal ilaj ke liye card chahiye.',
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
    <div className="w-full max-w-xl mx-auto px-4 py-4 space-y-6">
      {/* Hero Welcome Card */}
      <div className="text-center pt-2 pb-1 space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-civic-blue-50 border border-civic-blue-200 text-civic-blue-800 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-civic-blue-600" />
          <span>
            {language === 'hi'
              ? 'भारतीय नागरिकों के लिए सुलभ सेवा'
              : 'Voice-First Civic Assistance for India'}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-civic-blue-950">
          HAQ
        </h1>

        <p className="text-base sm:text-lg font-medium text-slate-700 max-w-md mx-auto">
          {language === 'hi'
            ? 'जानिए सरकार की किन कल्याणकारी योजनाओं के आप हकदार हैं।'
            : 'Find the government support you may be eligible for.'}
        </p>

        <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
          {language === 'hi'
            ? 'स्वाभाविक रूप से बोलें। HAQ आपको योजनाएं, दस्तावेज और आवेदन के चरण बताएगा।'
            : 'Speak naturally. HAQ will help you find schemes, documents, and next steps.'}
        </p>
      </div>

      {/* Main Microphone Interaction Area */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 text-center relative overflow-hidden">
        {/* Subtle decorative gradient */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-civic-blue-700 via-civic-blue-500 to-emerald-500" />

        {/* Live Audio / Interim Transcript Visualizer */}
        {interimTranscript && (
          <div className="mb-4 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-700 italic animate-pulse">
            "{interimTranscript}"
          </div>
        )}

        {/* Central Tactical Mic Button */}
        <VoiceMicButton
          state={micState}
          audioLevel={audioLevel}
          onStart={onStartListening}
          onStop={onStopListening}
          language={language}
        />

        {/* Error message alert */}
        {errorMessage && (
          <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm text-left">
            <p className="font-semibold">{errorMessage}</p>
          </div>
        )}

        {/* Quick Sample Voice Prompts (for easy evaluation or testing) */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-center gap-1">
            <Volume2 className="w-3.5 h-3.5" />
            <span>Or try a quick realistic situation</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            {sampleQueries.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectSample(sample.text, sample.lang)}
                className="text-left sm:text-center text-xs px-3 py-2 rounded-xl bg-slate-50 hover:bg-civic-blue-50 border border-slate-200 hover:border-civic-blue-300 text-slate-700 hover:text-civic-blue-900 transition-all font-medium"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Text-Input Fallback Toggle */}
        <div className="mt-4 pt-3 border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={() => setShowTextFallback(!showTextFallback)}
            className="text-xs font-semibold text-civic-blue-700 hover:text-civic-blue-900 inline-flex items-center gap-1"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>
              {showTextFallback
                ? 'Hide text typing box'
                : 'Having mic issues? Type your situation instead'}
            </span>
          </button>

          {showTextFallback && (
            <form onSubmit={handleTextSubmit} className="mt-3 text-left space-y-2">
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Example: My father is 68 years old, we live in Uttar Pradesh, low income, no pension..."
                rows={3}
                className="w-full text-sm p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-civic-blue-500 focus:border-civic-blue-500"
              />
              <button
                type="submit"
                disabled={!textInput.trim()}
                className="w-full py-2.5 px-4 rounded-xl bg-civic-blue-900 text-white text-sm font-semibold hover:bg-civic-blue-800 disabled:opacity-50 transition-colors shadow-xs"
              >
                Analyze and Find Schemes
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Three Simple Steps Section */}
      <div className="bg-slate-50/70 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {language === 'hi' ? 'केवल 3 सरल चरण' : 'How HAQ works in 3 simple steps'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex sm:flex-col items-center sm:items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-civic-blue-100 text-civic-blue-800 font-bold flex items-center justify-center shrink-0 text-sm">
              1
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                {language === 'hi' ? 'अपनी स्थिति बताएं' : 'Speak your situation'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {language === 'hi'
                  ? 'उम्र, राज्य, आय और परेशानी बोलें'
                  : 'Tell us your age, state, and income'}
              </p>
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex sm:flex-col items-center sm:items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center shrink-0 text-sm">
              2
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                {language === 'hi' ? 'विवरण की पुष्टि करें' : 'Confirm your details'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {language === 'hi'
                  ? 'निकाले गए विवरण को एक टैप में जांचें'
                  : 'Review extracted info transparently'}
              </p>
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex sm:flex-col items-center sm:items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 font-bold flex items-center justify-center shrink-0 text-sm">
              3
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                {language === 'hi' ? 'योजनाएं व रोडमैप पाएं' : 'Get schemes & plan'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {language === 'hi'
                  ? 'दस्तावेज सूची व आवेदन डाउनलोड करें'
                  : 'Checklist, official links & PDF plan'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Trust & Privacy Note */}
      <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-100/80 text-slate-600 text-xs">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <p>
          {language === 'hi'
            ? 'गोपनीयता नोट: आपकी बातचीत केवल इस प्रोटोटाइप में रहती है। इसे कभी भी मिटाया जा सकता है।'
            : 'Your conversation stays in this prototype. You can clear it anytime.'}
        </p>
      </div>
    </div>
  );
}
