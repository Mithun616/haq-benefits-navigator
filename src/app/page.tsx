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
import { ArrowLeft, Bookmark, CheckCircle2, Sparkles, UserCheck } from 'lucide-react';

export default function HomePage() {
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [voiceGuideEnabled, setVoiceGuideEnabled] = useState<boolean>(true);
  const [currentStep, setCurrentStep] = useState<'home' | 'confirm' | 'results'>('home');

  // Senior Citizen View state
  const { isSenior, toggleSenior } = useSeniorMode();

  // User profile & results
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [matchedSchemes, setMatchedSchemes] = useState<SchemeMatch[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<ActionPlan | null>(null);
  const [activeSchemeForChat, setActiveSchemeForChat] = useState<Scheme | null>(null);
  const [savedSchemeIds, setSavedSchemeIds] = useState<string[]>([]);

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

  // Auto-process speech when speech recognition completes in 'home' step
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
        const p = data.profile;
        const profile: UserProfile = {
          age: typeof p.age === 'number' ? p.age : null,
          state: p.state || null,
          incomeLevel: p.incomeLevel || null,
          familySituation: p.familySituation || null,
          disabilityStatus: typeof p.disabilityStatus === 'boolean' ? p.disabilityStatus : null,
          existingBenefits: Array.isArray(p.existingBenefits) ? p.existingBenefits : [],
          documentsAvailable: Array.isArray(p.documentsAvailable) ? p.documentsAvailable : [],
          supportType: p.supportType || null,
          gender: p.gender || null,
          isRural: null,
          rawTranscript: rawText,
          language,
          isAiGenerated: true
        };
        setUserProfile(profile);
      } else {
        const local = extractProfileFromText(rawText, language);
        local.isAiGenerated = false;
        setUserProfile(local);
      }
    } catch {
      const local = extractProfileFromText(rawText, language);
      local.isAiGenerated = false;
      setUserProfile(local);
    }

    setCurrentStep('confirm');

    if (voiceGuideEnabled) {
      const spokenCue =
        language === 'hi'
          ? 'हमने आपकी बात समझ ली है। कृपया निकाले गए विवरण की पुष्टि करें।'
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

    // Optional Gemini enhancement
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

  const handleToggleSaveScheme = (schemeId: string) => {
    setSavedSchemeIds((prev) =>
      prev.includes(schemeId) ? prev.filter((id) => id !== schemeId) : [...prev, schemeId]
    );
  };

  const handleClearConversation = () => {
    stopSpeaking();
    resetTranscript();
    setUserProfile(null);
    setMatchedSchemes([]);
    setSelectedPlan(null);
    setActiveSchemeForChat(null);
    setSavedSchemeIds([]);
    setCurrentStep('home');
  };

  const handleReadInstructionsAloud = () => {
    const text =
      language === 'hi'
        ? 'HAQ में आपका स्वागत है। माइक बटन पर टैप करें और अपनी स्थिति स्वाभाविक रूप से बताएं। हम आपको सही सरकारी योजनाएं और दस्तावेज बताएंगे।'
        : 'Welcome to HAQ. Tap the microphone and tell us about your situation in your own words. We will help you find government schemes and documents.';
    speakText(text, language);
  };

  return (
    <div className={`min-h-screen bg-white text-slate-900 flex flex-col font-sans ${isSenior ? 'senior-mode' : ''}`}>
      {/* Premium Header */}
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
      />

      {/* Main Flow Canvas */}
      <main className="flex-1 pb-12">
        {/* Step Indicator Header (when beyond home) */}
        {currentStep !== 'home' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                if (currentStep === 'results') setCurrentStep('confirm');
                else if (currentStep === 'confirm') setCurrentStep('home');
              }}
              className="text-civic-teal-700 hover:text-civic-teal-800 font-bold flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to previous step</span>
            </button>

            {/* Stepper Dots */}
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-civic-teal-600 transition-all" />
              <span
                className={`h-2.5 rounded-full ${
                  currentStep === 'confirm' ? 'bg-civic-navy w-6' : currentStep === 'results' ? 'bg-civic-teal-600 w-2.5' : 'bg-slate-200 w-2.5'
                } transition-all`}
              />
              <span
                className={`h-2.5 rounded-full ${
                  currentStep === 'results' ? 'bg-civic-navy w-6' : 'bg-slate-200 w-2.5'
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
            onReadInstructionsAloud={handleReadInstructionsAloud}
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

        {/* 3. Scheme Results Screen */}
        {currentStep === 'results' && userProfile && (
          <div className={`w-full max-w-4xl mx-auto px-4 sm:px-6 ${isSenior ? 'py-6 space-y-8' : 'py-6 space-y-7'}`}>
            {/* Contextual Greeting & Confirmed Details Banner */}
            <div className="bg-slate-50 rounded-3xl p-6 border border-slate-200/90 shadow-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-civic-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                    3
                  </span>
                  <h2 className={`font-black text-civic-navy ${isSenior ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}>
                    {language === 'hi' ? 'आपके लिए योग्य सरकारी योजनाएं' : 'Matched Government Schemes'}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentStep('confirm')}
                  className="text-xs font-semibold text-civic-teal-700 hover:text-civic-teal-800 underline underline-offset-2"
                >
                  Edit confirmed details
                </button>
              </div>

              {/* Context Summary */}
              <p className={`text-slate-600 ${isSenior ? 'text-lg' : 'text-sm'}`}>
                {matchedSchemes.length > 0 ? (
                  <>
                    We identified <strong>{matchedSchemes.length} high-relevance schemes</strong> based on your confirmed circumstances:
                    <span className="font-semibold text-slate-800 ml-1">
                      {userProfile.familySituation ? `${userProfile.familySituation}, ` : ''}
                      {userProfile.age ? `Age ${userProfile.age}, ` : ''}
                      {userProfile.state || 'All India'},
                      {userProfile.incomeLevel ? ` ${userProfile.incomeLevel} income` : ''}.
                    </span>
                  </>
                ) : (
                  'No exact matching schemes found. Adjust your details to expand your search.'
                )}
              </p>

              {/* Saved Schemes Counter if any */}
              {savedSchemeIds.length > 0 && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-2xs">
                  <Bookmark className="w-3.5 h-3.5 fill-civic-teal-600 text-civic-teal-600" />
                  <span>{savedSchemeIds.length} scheme(s) bookmarked in your session</span>
                </div>
              )}
            </div>

            {/* Scheme Cards List */}
            <div className="space-y-6">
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
                    isSaved={savedSchemeIds.includes(match.scheme.id)}
                    onToggleSave={() => handleToggleSaveScheme(match.scheme.id)}
                    isSenior={isSenior}
                  />
                ))
              ) : (
                <div className="p-8 rounded-3xl border border-slate-200 bg-white text-center space-y-3">
                  <p className="text-base font-semibold text-slate-800">
                    No matching schemes found for these specific criteria.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCurrentStep('confirm')}
                    className="px-4 py-2 rounded-xl bg-civic-navy text-white text-xs font-bold hover:bg-civic-navy-hover transition-colors"
                  >
                    Adjust details or location
                  </button>
                </div>
              )}
            </div>

            {/* Follow-Up Voice & Text Assistant */}
            <div id="follow-up-chat" className="pt-2">
              <FollowUpChat
                activeScheme={activeSchemeForChat}
                profile={userProfile}
                language={language}
                voiceGuideEnabled={voiceGuideEnabled}
                onSpeakText={(text) => speakText(text, language)}
                onEditDetails={() => setCurrentStep('confirm')}
                onStartAgain={handleClearConversation}
                onBackToResults={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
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
