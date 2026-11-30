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
import { useSeniorMode } from '../lib/useSeniorMode';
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
import { ArrowLeft } from 'lucide-react';

export default function HomePage() {
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [voiceGuideEnabled, setVoiceGuideEnabled] = useState<boolean>(true);
  const [currentStep, setCurrentStep] = useState<'home' | 'confirm' | 'results'>('home');
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Senior Citizen View persistent state
  const { isSenior, toggleSenior } = useSeniorMode();

  // User profile & results
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [matchedSchemes, setMatchedSchemes] = useState<SchemeMatch[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<ActionPlan | null>(null);
  const [activeSchemeForChat, setActiveSchemeForChat] = useState<Scheme | null>(null);

  // Check API configuration on mount
  useEffect(() => {
    fetch('/api/status')
      .then((res) => res.json())
      .then((data) => {
        if (data.notice) {
          setAiNotice(data.notice);
        }
      })
      .catch(() => {
        setAiNotice('AI assistance is limited because an API key is not configured.');
      });
  }, []);

  // Web Speech API hook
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

  // Auto-process speech when speech recognition finishes in 'home' step
  useEffect(() => {
    if (currentStep === 'home' && transcript.trim().length > 10 && micState === 'processing') {
      processSpeechTranscript(transcript);
    }
  }, [transcript, micState, currentStep]);

  const processSpeechTranscript = async (rawText: string) => {
    // 1. Try Gemini API extraction route on server
    try {
      const res = await fetch('/api/gemini/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: rawText, language })
      });
      const data = await res.json();

      if (data && !data.usedFallback && data.profile) {
        // Successfully extracted via Gemini
        const p = data.profile;
        const profile: UserProfile = {
          age: typeof p.age === 'number' ? p.age : null,
          state: p.state || null,
          incomeLevel: p.incomeLevel || null,
          familySituation: p.familySituation || null,
          disabilityStatus: typeof p.disabilityStatus === 'boolean' ? p.disabilityStatus : null,
          existingBenefits: Array.isArray(p.existingBenefits) ? p.existingBenefits : [],
          supportType: p.supportType || null,
          gender: p.gender || null,
          isRural: null,
          rawTranscript: rawText,
          language,
          isAiGenerated: true
        };
        setUserProfile(profile);
      } else {
        // Fall back to local rule-based extractor
        const local = extractProfileFromText(rawText, language);
        local.isAiGenerated = false;
        setUserProfile(local);
      }
    } catch {
      // Local fallback on network error
      const local = extractProfileFromText(rawText, language);
      local.isAiGenerated = false;
      setUserProfile(local);
    }

    setCurrentStep('confirm');

    if (voiceGuideEnabled) {
      const spokenCue =
        language === 'hi'
          ? 'कृपया निकाले गए विवरण की पुष्टि करें।'
          : 'Please review and confirm these extracted details.';
      speakText(spokenCue, language);
    }
  };

  const handleHeroSubmitText = (text: string) => {
    setTranscriptManual(text);
    processSpeechTranscript(text);
  };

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
          ? `आपके विवरण के आधार पर ${matches.length} योजनाएं मिली हैं।`
          : `We found ${matches.length} matching welfare schemes for you.`;
      speakText(spokenCue, language);
    }
  };

  const handleSpeakAgain = () => {
    resetTranscript();
    setUserProfile(null);
    setCurrentStep('home');
    setTimeout(() => {
      startListening();
    }, 200);
  };

  const handleOpenActionPlan = async (scheme: Scheme) => {
    if (!userProfile) return;
    const basePlan = generateActionPlan(scheme, userProfile);

    // Optional Gemini refinement
    try {
      const res = await fetch('/api/gemini/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheme, profile: userProfile, language })
      });
      const data = await res.json();
      if (data && !data.usedFallback && data.planRefinements) {
        if (data.planRefinements.immediateNextAction) {
          basePlan.immediateNextAction = data.planRefinements.immediateNextAction;
        }
        if (Array.isArray(data.planRefinements.warnings) && data.planRefinements.warnings.length > 0) {
          basePlan.warningsAndLimitations = data.planRefinements.warnings;
        }
        basePlan.isAiGenerated = true;
        basePlan.aiProvider = 'Gemini';
      }
    } catch {
      // Use local curated plan
    }

    setSelectedPlan(basePlan);
    setActiveSchemeForChat(scheme);
  };

  const handleQuickDownload = (scheme: Scheme) => {
    if (!userProfile) return;
    const plan = generateActionPlan(scheme, userProfile);
    generatePlanPDF(plan);
  };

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
    <div className={`min-h-screen bg-white text-black flex flex-col font-sans ${isSenior ? 'senior-mode' : ''}`}>
      {/* Header with Senior Citizen Toggle */}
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
        isSenior={isSenior}
        onToggleSenior={toggleSenior}
        aiNotice={aiNotice}
      />

      {/* Main Flow Content */}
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
              className="text-black font-bold flex items-center gap-1 underline underline-offset-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            {/* Stepper Dots */}
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-black transition-all" />
              <span
                className={`w-2 h-2 rounded-full ${
                  currentStep === 'confirm' ? 'bg-black w-4' : currentStep === 'results' ? 'bg-black' : 'bg-neutral-300'
                } transition-all`}
              />
              <span
                className={`w-2 h-2 rounded-full ${
                  currentStep === 'results' ? 'bg-black w-4' : 'bg-neutral-300'
                } transition-all`}
              />
            </div>
          </div>
        )}

        {/* 1. Home Screen */}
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
            isSenior={isSenior}
            onToggleSenior={toggleSenior}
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
            isSenior={isSenior}
          />
        )}

        {/* 3. Scheme Results & Action Plan Screen */}
        {currentStep === 'results' && userProfile && (
          <div className={`w-full max-w-xl mx-auto px-4 ${isSenior ? 'py-4 space-y-7' : 'py-3 space-y-5'}`}>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-black text-white text-xs font-black flex items-center justify-center">
                  3
                </span>
                <h2 className={`font-black text-black ${isSenior ? 'text-2xl' : 'text-xl'}`}>
                  {language === 'hi' ? 'योग्य सरकारी योजनाएं' : 'Matched Government Schemes'}
                </h2>
              </div>
              <p className={`text-neutral-600 ${isSenior ? 'text-base font-medium' : 'text-xs'}`}>
                {language === 'hi'
                  ? `आपके विवरण (${userProfile.age ? `${userProfile.age} वर्ष` : ''}, ${userProfile.state || 'भारत'}, ${userProfile.incomeLevel || 'निम्न आय'}) के अनुसार:`
                  : `Based on your confirmed details (${userProfile.age ? `${userProfile.age} yrs` : ''}, ${userProfile.state || 'All India'}, ${userProfile.incomeLevel || 'low income'}):`}
              </p>
            </div>

            {/* Schemes Cards */}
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
                      const chatElem = document.getElementById('follow-up-chat');
                      chatElem?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    onQuickDownload={() => handleQuickDownload(match.scheme)}
                    isSenior={isSenior}
                  />
                ))
              ) : (
                <div className="p-6 rounded-2xl border border-black bg-white text-center space-y-2">
                  <p className="text-sm font-bold text-black">
                    No matching schemes found for these specific criteria.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCurrentStep('confirm')}
                    className="text-xs font-bold text-black underline"
                  >
                    Adjust details
                  </button>
                </div>
              )}
            </div>

            {/* Mandatory Scheme Guidance Disclaimer */}
            <div className="p-3 rounded-xl border border-neutral-300 bg-neutral-100 text-center">
              <p className="text-xs font-bold text-black">
                “This is guidance only. Final eligibility and approval are decided by the official government department.”
              </p>
            </div>

            {/* Follow-Up AI Voice & Text Chat Assistant */}
            <div id="follow-up-chat">
              <FollowUpChat
                activeScheme={activeSchemeForChat}
                profile={userProfile}
                language={language}
                voiceGuideEnabled={voiceGuideEnabled}
                onSpeakText={(text) => speakText(text, language)}
                onEditDetails={() => setCurrentStep('confirm')}
                onStartAgain={handleClearConversation}
                isSenior={isSenior}
              />
            </div>
          </div>
        )}
      </main>

      {/* Action Plan Modal */}
      {selectedPlan && (
        <ActionPlanModal
          plan={selectedPlan}
          language={language}
          onClose={() => setSelectedPlan(null)}
          isSenior={isSenior}
        />
      )}

      {/* Footer */}
      <Footer onClear={handleClearConversation} />
    </div>
  );
}
