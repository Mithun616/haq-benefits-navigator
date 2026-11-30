'use client';

import React, { useState } from 'react';
import { VoiceMicButton } from './VoiceMicButton';
import { MicState, SupportedLanguage } from '../lib/types';
import { useTranslation } from '../lib/i18n/useTranslation';
import {
  Volume2,
  VolumeX,
  Keyboard,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  HelpCircle,
  FileCheck2,
  Compass,
  CheckCircle2,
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
  const { t, languageMeta } = useTranslation();
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [textInput, setTextInput] = useState('');

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    onSubmitText(textInput.trim());
  };

  const handleSelectSample = (sampleQuery: string) => {
    onSubmitText(sampleQuery);
  };

  return (
    <div className={`w-full max-w-6xl mx-auto px-4 sm:px-6 ${isSenior ? 'py-6 space-y-8' : 'py-6 space-y-8'}`}>
      {/* Top Banner / Value Proposition */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-civic-navy text-xs font-semibold shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-civic-teal-600" />
          <span>{t.hero.badge}</span>
        </div>

        <h1 className={`font-black tracking-tight text-civic-navy ${isSenior ? 'text-4xl sm:text-5xl leading-tight' : 'text-3xl sm:text-4xl'}`}>
          {t.hero.title}
        </h1>

        <p className={`font-normal text-slate-600 max-w-2xl mx-auto ${isSenior ? 'text-xl' : 'text-base sm:text-lg'}`}>
          {t.hero.subtitle}
        </p>

        {/* Read Instructions Aloud Button */}
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={onReadInstructionsAloud}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5 text-civic-teal-600" />
            <span>{t.hero.instructionsButton}</span>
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
                {languageMeta.nativeName} ({languageMeta.name})
              </span>
              <p className="text-sm font-semibold text-slate-800">
                {t.hero.step1Title}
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
              <span>{isSenior ? t.nav.seniorViewOn : t.nav.seniorViewOff}</span>
            </button>
          </div>

          {/* Real-time Interim or Captured Speech Feedback */}
          {(interimTranscript || transcript) && (
            <div className="p-4 rounded-2xl border border-civic-teal-200 bg-civic-teal-50/50 space-y-2 text-left">
              <span className="text-[11px] font-bold uppercase tracking-wider text-civic-teal-800">
                {t.confirm.transcriptTitle}:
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
                  <span>{t.confirm.confirmAction}</span>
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
                {showTextFallback ? t.textFallback.toggleClose : t.textFallback.toggleOpen}
              </span>
            </button>

            {showTextFallback && (
              <form onSubmit={handleTextSubmit} className="mt-3 text-left space-y-2">
                <textarea
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={t.textFallback.placeholder}
                  rows={3}
                  className="w-full text-sm p-3 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-civic-teal-500 focus:border-civic-teal-500 transition-all"
                />
                <button
                  type="submit"
                  disabled={!textInput.trim()}
                  className="w-full py-3 px-4 rounded-xl bg-civic-navy text-white text-xs sm:text-sm font-bold hover:bg-civic-navy-hover disabled:opacity-40 transition-colors shadow-xs"
                >
                  {t.textFallback.submitBtn}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: Guidance & Sample Situations Panel */}
        <div className="lg:col-span-5 space-y-6">
          {/* Quick Real-Life Sample Queries in active language */}
          <div className="bg-slate-50 rounded-3xl p-6 border border-slate-200/90 shadow-card space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Compass className="w-4 h-4 text-civic-teal-600" />
              <span>{t.hero.sampleSectionTitle}</span>
            </div>

            <div className="space-y-2.5 pt-1">
              {t.samples.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectSample(sample.query)}
                  className="w-full text-left p-3 rounded-2xl bg-white border border-slate-200 hover:border-civic-teal-400 hover:shadow-xs transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-civic-navy group-hover:text-civic-teal-700">
                      {sample.title}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {sample.tag}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 italic">
                    "{sample.query}"
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Three Simple Steps Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-card space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {t.hero.howItWorksTitle}
            </h3>

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-civic-teal-50 text-civic-teal-700 font-bold text-xs flex items-center justify-center shrink-0 border border-civic-teal-100">
                  1
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    {t.hero.step1Title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.hero.step1Desc}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-civic-teal-50 text-civic-teal-700 font-bold text-xs flex items-center justify-center shrink-0 border border-civic-teal-100">
                  2
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    {t.hero.step2Title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.hero.step2Desc}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-civic-teal-50 text-civic-teal-700 font-bold text-xs flex items-center justify-center shrink-0 border border-civic-teal-100">
                  3
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    {t.hero.step3Title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.hero.step3Desc}
                  </p>
                </div>
              </div>
            </div>

            {/* Privacy Assurance Note */}
            <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-civic-emerald-600 shrink-0" />
              <span>{t.hero.privacyDesc}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
