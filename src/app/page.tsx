'use client';

import React, { useState, useEffect } from 'react';
import { Header } from '../components/Header';
import { HomeHero } from '../components/HomeHero';
import { DetailConfirmation } from '../components/DetailConfirmation';
import { SchemeCard } from '../components/SchemeCard';
import { ActionPlanModal } from '../components/ActionPlanModal';
import { FollowUpChat } from '../components/FollowUpChat';
import { Footer } from '../components/Footer';
import { useSpeechRecognition } from '../lib/useSpeechRecognition';
import { extractProfileFromText } from '../lib/extractor';
import { matchSchemes, generateActionPlan } from '../lib/matcher';
import { generatePlanPDF } from '../lib/pdfGenerator';
import {
  UserProfile,
  SchemeMatch,
  ActionPlan,
  SupportedLanguage,
  Scheme
} from '../lib/types';
import {
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  HelpCircle,
  FileCheck2,
  CheckCircle2,
  ChevronRight
} from 'lucide-react';

export default function HomePage() {
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [voiceGuideEnabled, setVoiceGuideEnabled] = useState<boolean>(true);
  const [currentStep, setCurrentStep] = useState<'home' | 'confirm' | 'results'>('home');

  // Extracted user profile & match results
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [matchedSchemes, setMatchedSchemes] = useState<SchemeMatch[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<ActionPlan | null>(null);
  const [activeSchemeForChat, setActiveSchemeForChat] = useState<Scheme | null>(null);

  // Hook for Speech Recognition & TTS
  const {
    micState,
    transcript,
    interimTranscript,
    errorMessage,
    startListening,
    stopListening,
    resetTranscript,
    setTranscriptManual,
    audioLevel,
    speakText,
    stopSpeaking
  } = useSpeechRecognition(language);

  // Auto-advance to confirmation when speech finalizes in 'home' step
  useEffect(() => {
    if (currentStep === 'home' && transcript.trim().length > 10 && micState === 'processing') {
      const extracted = extractProfileFromText(transcript, language);
      setUserProfile(extracted);
      setCurrentStep('confirm');

      if (voiceGuideEnabled) {
        const spokenCue =
          language === 'hi'
            ? 'हमने आपकी बात समझ ली है। कृपया विवरण की पुष्टि करें।'
            : 'We heard your situation. Please confirm these extracted details.';
        speakText(spokenCue, language);
      }
    }
  }, [transcript, micState, currentStep, language, voiceGuideEnabled, speakText]);

  // Handle manual or sample text submission from hero
  const handleHeroSubmitText = (text: string) => {
    setTranscriptManual(text);
    const extracted = extractProfileFromText(text, language);
    setUserProfile(extracted);
    setCurrentStep('confirm');

    if (voiceGuideEnabled) {
      const spokenCue =
        language === 'hi'
          ? 'हमने आपकी बात समझ ली है। कृपया विवरण की पुष्टि करें।'
          : 'Please confirm the extracted details on screen.';
      speakText(spokenCue, language);
    }
  };

  // Handle confirmation of details by user
  const handleConfirmProfile = (confirmedProfile: UserProfile) => {
    setUserProfile(confirmedProfile);
    const matches = matchSchemes(confirmedProfile);
    setMatchedSchemes(matches);
    if (matches.length > 0) {
      setActiveSchemeForChat(matches[0].scheme);
    }
    setCurrentStep('results');

    if (voiceGuideEnabled) {
      const spokenCue =
        language === 'hi'
          ? `आपके विवरण के आधार पर ${matches.length} कल्याणकारी योजनाएं मिली हैं।`
          : `We found ${matches.length} matching welfare schemes for you.`;
      speakText(spokenCue, language);
    }
  };

  // Handle Speak Again
  const handleSpeakAgain = () => {
    resetTranscript();
    setUserProfile(null);
    setCurrentStep('home');
    setTimeout(() => {
      startListening();
    }, 200);
  };

  // Handle opening action plan
  const handleOpenActionPlan = (scheme: Scheme) => {
    if (!userProfile) return;
    const plan = generateActionPlan(scheme, userProfile);
    setSelectedPlan(plan);
    setActiveSchemeForChat(scheme);
  };

  // Quick download from card
  const handleQuickDownload = (scheme: Scheme) => {
    if (!userProfile) return;
    const plan = generateActionPlan(scheme, userProfile);
    generatePlanPDF(plan);
  };

  // Handle resetting entire flow
  const handleClearConversation = () => {
    stopSpeaking();
    resetTranscript();
    setUserProfile(null);
    setMatchedSchemes([]);
    setSelectedPlan(null);
    setActiveSchemeForChat(null);
    setCurrentStep('home');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Top Navigation & Controls */}
      <Header
        language={language}
        onLanguageChange={(newLang) => setLanguage(newLang)}
        voiceGuideEnabled={voiceGuideEnabled}
        onToggleVoiceGuide={() => {
          if (voiceGuideEnabled) stopSpeaking();
          setVoiceGuideEnabled(!voiceGuideEnabled);
        }}
        onClearConversation={handleClearConversation}
        currentStep={currentStep}
      />

      {/* Main Flow Content Container */}
      <main className="flex-1 pb-10">
        {/* Step Indicator Header (when beyond home) */}
        {currentStep !== 'home' && (
          <div className="max-w-xl mx-auto px-4 pt-3 pb-1 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                if (currentStep === 'results') setCurrentStep('confirm');
                else if (currentStep === 'confirm') setCurrentStep('home');
              }}
              className="text-civic-blue-700 hover:text-civic-blue-900 font-semibold flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            {/* Stepper Dots */}
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 transition-all" />
              <span
                className={`w-2 h-2 rounded-full ${
                  currentStep === 'confirm' ? 'bg-civic-blue-700 w-4' : 'bg-emerald-500'
                } transition-all`}
              />
              <span
                className={`w-2 h-2 rounded-full ${
                  currentStep === 'results' ? 'bg-civic-blue-700 w-4' : 'bg-slate-300'
                } transition-all`}
              />
            </div>
          </div>
        )}

        {/* 1. Home Voice Screen */}
        {currentStep === 'home' && (
          <HomeHero
            micState={micState}
            audioLevel={audioLevel}
            transcript={transcript}
            interimTranscript={interimTranscript}
            errorMessage={errorMessage}
            onStartListening={startListening}
            onStopListening={stopListening}
            onSubmitText={handleHeroSubmitText}
            language={language}
            onLanguageChange={(l) => setLanguage(l)}
          />
        )}

        {/* 2. Detail Confirmation Screen */}
        {currentStep === 'confirm' && userProfile && (
          <DetailConfirmation
            profile={userProfile}
            transcript={transcript}
            onConfirm={handleConfirmProfile}
            onSpeakAgain={handleSpeakAgain}
            language={language}
          />
        )}

        {/* 3. Scheme Results & Action Plan Screen */}
        {currentStep === 'results' && userProfile && (
          <div className="w-full max-w-xl mx-auto px-4 py-4 space-y-6">
            {/* Header info */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                  3
                </span>
                <h2 className="text-xl font-extrabold text-civic-blue-950">
                  {language === 'hi' ? 'आपके लिए योग्य कल्याणकारी योजनाएं' : 'Matched Government Schemes'}
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                {language === 'hi'
                  ? `आपके विवरण (${userProfile.age ?? ''} वर्ष, ${userProfile.state ?? 'भारत'}, ${userProfile.incomeLevel ?? 'निम्न आय'}) के अनुसार:`
                  : `Based on your confirmed details (${userProfile.age ? `${userProfile.age} yrs` : ''}, ${userProfile.state || 'All India'}, ${userProfile.incomeLevel || 'low income'}):`}
              </p>
            </div>

            {/* Results Cards List */}
            <div className="space-y-4">
              {matchedSchemes.length > 0 ? (
                matchedSchemes.map((match) => (
                  <SchemeCard
                    key={match.scheme.id}
                    match={match}
                    language={language}
                    onSelectActionPlan={() => handleOpenActionPlan(match.scheme)}
                    onQuickAsk={(q) => {
                      setActiveSchemeForChat(match.scheme);
                      // Scroll to chat
                      const chatElem = document.getElementById('follow-up-chat');
                      chatElem?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    onQuickDownload={() => handleQuickDownload(match.scheme)}
                  />
                ))
              ) : (
                <div className="p-6 rounded-3xl bg-white border border-slate-200 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700">
                    No exact match found with the current filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCurrentStep('confirm')}
                    className="text-xs text-civic-blue-700 font-bold underline"
                  >
                    Adjust details or location
                  </button>
                </div>
              )}
            </div>

            {/* Mandatory Scheme Guidance Disclaimer */}
            <div className="p-3 rounded-2xl bg-slate-100/80 border border-slate-200 text-center">
              <p className="text-[11px] font-semibold text-slate-600">
                “This is guidance only. Final eligibility and approval are decided by the official government department.”
              </p>
            </div>

            {/* Follow-Up Voice & Text Assistance Component */}
            <div id="follow-up-chat">
              <FollowUpChat
                activeScheme={activeSchemeForChat}
                profile={userProfile}
                language={language}
                voiceGuideEnabled={voiceGuideEnabled}
                onSpeakText={(text) => speakText(text, language)}
                onEditDetails={() => setCurrentStep('confirm')}
                onStartAgain={handleClearConversation}
              />
            </div>
          </div>
        )}
      </main>

      {/* Personalised Action Plan Modal */}
      {selectedPlan && (
        <ActionPlanModal
          plan={selectedPlan}
          language={language}
          onClose={() => setSelectedPlan(null)}
          onAskQuestionAboutPlan={(q) => {
            setSelectedPlan(null);
            const chatElem = document.getElementById('follow-up-chat');
            chatElem?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      )}

      {/* Footer */}
      <Footer onClear={handleClearConversation} />
    </div>
  );
}
