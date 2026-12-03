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
import { matchSchemes, searchAndMatchSchemes, generateActionPlan } from '../lib/matcher';
import { generatePlanPDF } from '../lib/pdfGenerator';
import { useTranslation } from '../lib/i18n/useTranslation';
import { useAuth } from '../components/AuthProvider';
import {
  UserProfile,
  SchemeMatch,
  ActionPlan,
  ApplicationProgressStatus,
  SupportedLanguage,
  Scheme
} from '../lib/types';
import { ArrowLeft, Bookmark, Search, Loader2 } from 'lucide-react';

export default function HomePage() {
  const { language, setLanguage, t } = useTranslation();
  const {
    savedSchemes,
    isSchemeSaved,
    toggleSaveScheme,
    trackSchemeView,
    persistGeneratedPlan,
    updateSavedPlanProgress,
    trackSearch
  } = useAuth();
  const [voiceGuideEnabled, setVoiceGuideEnabled] = useState<boolean>(true);
  const [currentStep, setCurrentStep] = useState<'home' | 'confirm' | 'results'>('home');

  // Senior Citizen View state
  const { isSenior, toggleSenior } = useSeniorMode();

  // User profile & results
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [matchedSchemes, setMatchedSchemes] = useState<SchemeMatch[]>([]);
  const [totalMatched, setTotalMatched] = useState<number>(0);
  const [hasMoreSchemes, setHasMoreSchemes] = useState<boolean>(false);
  const [catalogueSize, setCatalogueSize] = useState<number>(2035);
  const [levelFilter, setLevelFilter] = useState<'all' | 'central' | 'state'>('all');
  const [searchRefineQuery, setSearchRefineQuery] = useState<string>('');
  const [isSearchingCatalogue, setIsSearchingCatalogue] = useState<boolean>(false);
  const [selectedPlan, setSelectedPlan] = useState<ActionPlan | null>(null);
  const [selectedSavedPlanMeta, setSelectedSavedPlanMeta] = useState<{
    planId: string;
    status: ApplicationProgressStatus;
  } | null>(null);
  const [activeSchemeForChat, setActiveSchemeForChat] = useState<Scheme | null>(null);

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
          gender: p.gender || null,
          state: p.state || null,
          district: p.district || null,
          occupation: p.occupation || null,
          employmentStatus: p.employmentStatus || null,
          studentStatus: typeof p.studentStatus === 'boolean' ? p.studentStatus : null,
          educationLevel: p.educationLevel || null,
          isFarmer: typeof p.isFarmer === 'boolean' ? p.isFarmer : null,
          isStreetVendor: typeof p.isStreetVendor === 'boolean' ? p.isStreetVendor : null,
          isWidow: typeof p.isWidow === 'boolean' ? p.isWidow : null,
          incomeLevel: p.incomeLevel || null,
          familySituation: p.familySituation || null,
          rationCardType: p.rationCardType || null,
          housingType: p.housingType || null,
          landHolding: p.landHolding || null,
          casteCategory: p.casteCategory || null,
          disabilityStatus: typeof p.disabilityStatus === 'boolean' ? p.disabilityStatus : null,
          existingBenefits: Array.isArray(p.existingBenefits) ? p.existingBenefits : [],
          documentsAvailable: Array.isArray(p.documentsAvailable) ? p.documentsAvailable : [],
          supportType: p.supportType || null,
          secondarySupportTypes: Array.isArray(p.secondarySupportTypes) ? p.secondarySupportTypes : [],
          isRural: typeof p.isRural === 'boolean' ? p.isRural : null,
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
          : language === 'ta'
          ? 'உங்கள் விவரங்கள் சேகரிக்கப்பட்டுள்ளன. தயவுசெய்து அவற்றை சரிபார்க்கவும்.'
          : language === 'te'
          ? 'మీ వివరాలు అర్థం చేసుకున్నాము. దయచేసి వివరాలను ధృవీకరించండి.'
          : language === 'ml'
          ? 'നിങ്ങളുടെ വിവരങ്ങൾ ശേഖരിച്ചിട്ടുണ്ട്. ദയവായി പരിശോധിക്കുക.'
          : language === 'kn'
          ? 'ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಪಡೆದುಕೊಳ್ಳಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ.'
          : language === 'bn'
          ? 'আমরা আপনার বিবরণ সংগ্রহ করেছি। অনুগ্রহ করে যাচাই করুন।'
          : language === 'mr'
          ? 'आम्ही आपली माहिती समजून घेतली आहे. कृपया तपशील तपासा.'
          : language === 'gu'
          ? 'અમે તમારી વિગતો સમજી લીધી છે. કૃપા કરીને વિગતો ચકાસો.'
          : language === 'pa'
          ? 'ਅਸੀਂ ਤੁਹਾਡੇ ਵੇਰਵੇ ਸਮਝ ਲਏ ਹਨ। ਕਿਰਪਾ ਕਰਕੇ ਪੁਸ਼ਟੀ ਕਰੋ।'
          : language === 'or'
          ? 'ଆମେ ଆପଣଙ୍କ ବିବରଣୀ ବୁଝିପାରିଛୁ। ଦୟାକରି ଯାଞ୍ଚ କରନ୍ତୁ।'
          : language === 'ur'
          ? 'ہم نے آپ کی بات سمجھ لی ہے۔ براہ کرم تفصیلات کی تصدیق کریں۔'
          : 'Please review and confirm these extracted details.';
      speakText(spokenCue, language);
    }
  };

  const handleHeroSubmitText = (text: string) => {
    setTranscriptManual(text);
    processSpeechTranscript(text);
  };

  const fetchCatalogueMatches = async (
    profile: UserProfile,
    opts: {
      offset?: number;
      limit?: number;
      append?: boolean;
      level?: 'all' | 'central' | 'state';
      query?: string;
    } = {}
  ): Promise<SchemeMatch[]> => {
    const offset = opts.offset ?? 0;
    const limit = opts.limit ?? 5;
    const level = opts.level ?? levelFilter;
    const query = opts.query ?? searchRefineQuery;

    setIsSearchingCatalogue(true);
    try {
      const res = await fetch('/api/schemes/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          offset,
          limit,
          levelFilter: level,
          query
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.matches)) {
          setTotalMatched(data.totalMatched ?? data.matches.length);
          setHasMoreSchemes(Boolean(data.hasMore));
          if (data.catalogueSize) setCatalogueSize(data.catalogueSize);

          if (opts.append) {
            setMatchedSchemes((prev) => {
              const seen = new Set(prev.map((m) => m.scheme.id));
              const next = [...prev];
              for (const m of data.matches as SchemeMatch[]) {
                if (!seen.has(m.scheme.id)) next.push(m);
              }
              return next;
            });
          } else {
            setMatchedSchemes(data.matches);
          }
          setIsSearchingCatalogue(false);
          return data.matches as SchemeMatch[];
        }
      }
    } catch {
      // Seamless local offline fallback over bundled flagship dataset
    }

    const localRes = searchAndMatchSchemes(profile, {
      offset,
      limit,
      levelFilter: level,
      query
    });
    setTotalMatched(localRes.totalMatched);
    setHasMoreSchemes(localRes.hasMore);
    setCatalogueSize(localRes.catalogueSize);
    if (opts.append) {
      setMatchedSchemes((prev) => [...prev, ...localRes.matches]);
    } else {
      setMatchedSchemes(localRes.matches);
    }
    setIsSearchingCatalogue(false);
    return localRes.matches;
  };

  const handleConfirmProfile = async (confirmedProfile: UserProfile) => {
    setUserProfile(confirmedProfile);
    setLevelFilter('all');
    setSearchRefineQuery('');
    setCurrentStep('results');

    const matches = await fetchCatalogueMatches(confirmedProfile, {
      offset: 0,
      limit: 5,
      append: false,
      level: 'all',
      query: ''
    });

    if (matches.length > 0) {
      setActiveSchemeForChat(matches[0].scheme);
    }

    // Record search summary into Firestore (or guest storage)
    const needs = [
      ...(confirmedProfile.supportType ? [confirmedProfile.supportType] : []),
      ...(confirmedProfile.secondarySupportTypes || [])
    ];
    const summaryParts = [
      confirmedProfile.studentStatus ? 'Student' : confirmedProfile.isFarmer ? 'Farmer' : confirmedProfile.isWidow ? 'Widow' : confirmedProfile.familySituation || 'Citizen',
      confirmedProfile.age ? `Age ${confirmedProfile.age}` : null,
      confirmedProfile.state || 'All India',
      needs.length > 0 ? `Needs: ${needs.join(', ')}` : null
    ].filter(Boolean);
    trackSearch({
      searchSummary: confirmedProfile.rawTranscript?.trim() || summaryParts.join(' • '),
      state: confirmedProfile.state,
      supportNeeds: needs,
      matchedSchemeIds: matches.map((m) => m.scheme.id),
      matchedSchemeNames: matches.map((m) => m.scheme.name),
      totalMatched: matches.length
    });

    if (voiceGuideEnabled) {
      const spokenCue =
        language === 'hi'
          ? `आपके विवरण के आधार पर ${matches.length} प्रमुख योजनाएं मिली हैं।`
          : language === 'ta'
          ? `உங்கள் விவரங்களின் அடிப்படையில் ${matches.length} முக்கிய நலத்திட்டங்கள் கண்டறியப்பட்டுள்ளன.`
          : language === 'te'
          ? `మీ వివరాల ఆధారంగా ${matches.length} సంక్షేమ పథకాలు కనుగొనబడ్డాయి.`
          : language === 'ml'
          ? `നിങ്ങളുടെ വിവരങ്ങളുടെ അടിസ്ഥാനത്തിൽ ${matches.length} ക്ഷേമപദ്ധതികൾ കണ്ടെത്തിയിരിക്കുന്നു.`
          : language === 'kn'
          ? `ನಿಮ್ಮ ವಿವರಗಳ ಆಧಾರದ ಮೇಲೆ ${matches.length} ಕಲ್ಯಾಣ ಯೋಜನೆಗಳನ್ನು ಕಂಡುಕೊಳ್ಳಲಾಗಿದೆ.`
          : language === 'bn'
          ? `আপনার তথ্যের ভিত্তিতে ${matches.length}টি কল্যাণমূলক প্রকল্প পাওয়া গেছে।`
          : language === 'mr'
          ? `आपल्या माहितीनुसार ${matches.length} कल्याणकारी योजना आढळल्या आहेत.`
          : language === 'gu'
          ? `તમારી વિગતોના આધારે ${matches.length} યોજનાઓ મળી છે.`
          : language === 'pa'
          ? `ਤੁਹਾਡੇ ਵੇਰਵਿਆਂ ਦੇ ਆਧਾਰ ਤੇ ${matches.length} ਭਲਾਈ ਸਕੀਮਾਂ ਮਿਲੀਆਂ ਹਨ।`
          : language === 'or'
          ? `ଆପଣଙ୍କ ବିବରଣୀ ଆଧାରରେ ${matches.length} ଯୋଜନା ମିଳିଛି।`
          : language === 'ur'
          ? `آپ کی تفصیلات کی بنیاد پر ${matches.length} فلاحی اسکیمیں مل گئی ہیں۔`
          : `We found ${matches.length} top matching welfare schemes for you.`;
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

  const handleOpenActionPlan = async (scheme: Scheme, matchStatus?: string) => {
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
    setSelectedSavedPlanMeta(null);
    setActiveSchemeForChat(scheme);

    // Track view + persist new plan record cleanly in Firestore (or guest storage)
    trackSchemeView(scheme, 'generated_plan', matchStatus || 'Generated Action Plan');
    const savedRecord = await persistGeneratedPlan(basePlan);
    if (savedRecord) {
      setSelectedSavedPlanMeta({
        planId: savedRecord.planId,
        status: savedRecord.applicationStatus
      });
    }
  };

  const handleQuickDownload = (scheme: Scheme, matchStatus?: string) => {
    if (!userProfile) return;
    const plan = generateActionPlan(scheme, userProfile);
    generatePlanPDF(plan);
    trackSchemeView(scheme, 'viewed_details', matchStatus || 'Downloaded PDF');
  };

  const handleToggleSaveScheme = async (match: SchemeMatch) => {
    await toggleSaveScheme(match.scheme, match.status);
  };

  const handleProfileUpdate = async (updatedProfile: UserProfile) => {
    setUserProfile(updatedProfile);
    const newMatches = await fetchCatalogueMatches(updatedProfile, {
      offset: 0,
      limit: 5,
      append: false
    });
    if (newMatches.length > 0 && (!activeSchemeForChat || !newMatches.some(m => m.scheme.id === activeSchemeForChat.id))) {
      setActiveSchemeForChat(newMatches[0].scheme);
    }
  };

  const handleRequestMoreSchemes = async () => {
    if (!userProfile) return;
    await fetchCatalogueMatches(userProfile, {
      offset: matchedSchemes.length,
      limit: 5,
      append: true
    });
  };

  const handleClearConversation = () => {
    stopSpeaking();
    resetTranscript();
    setUserProfile(null);
    setMatchedSchemes([]);
    setTotalMatched(0);
    setHasMoreSchemes(false);
    setLevelFilter('all');
    setSearchRefineQuery('');
    setSelectedPlan(null);
    setSelectedSavedPlanMeta(null);
    setActiveSchemeForChat(null);
    setCurrentStep('home');
  };

  const handleReadInstructionsAloud = () => {
    const text =
      language === 'hi'
        ? 'HAQ में आपका स्वागत है। माइक बटन पर टैप करें और अपनी स्थिति बताएं। हम आपको सही सरकारी योजनाएं और दस्तावेज बताएंगे।'
        : language === 'ta'
        ? 'HAQ-க்கு நல்வரவு. மைக் பொத்தானை அழுத்தி உங்கள் தேவைகளை கூறுங்கள். உங்களுக்கு ஏற்ற அரசு திட்டங்களை கண்டறிய நாங்கள் உதவுவோம்.'
        : language === 'te'
        ? 'HAQ కి స్వాగతం. మైక్ బటన్ నొక్కి మీ వివరాలను తెలపండి. ప్రభుత్వ పథకాలు మరియు పత్రాలను తెలుసుకోవడంలో మేము సహాయపడతాము.'
        : language === 'ml'
        ? 'HAQ-ലേക്ക് സ്വാഗതം. മൈക്ക് ബട്ടൺ അമർത്തി നിങ്ങളുടെ സാഹചര്യം വ്യക്തമാക്കുക. സർക്കാർ പദ്ധതികൾ കണ്ടെത്താൻ ഞങ്ങൾ സഹായിക്കും.'
        : language === 'kn'
        ? 'HAQ ಗೆ ಸುಸ್ವಾಗತ. ಮೈಕ್ ಬಟನ್ ಒತ್ತಿ ನಿಮ್ಮ ವಿವರಗಳನ್ನು ತಿಳಿಸಿ. ನಾವು ಸೂಕ್ತ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಕಂಡುಕೊಳ್ಳಲು ಸಹಾಯ ಮಾಡುತ್ತೇವೆ.'
        : language === 'bn'
        ? 'HAQ-এ স্বাগতম। মাইক বোতাম টিপে আপনার পরিস্থিতি বলুন। আমরা সরকারি প্রকল্প এবং প্রয়োজনীয় কাগজপত্র খুঁজে পেতে সাহায্য করব।'
        : language === 'mr'
        ? 'HAQ मध्ये आपले स्वागत आहे. माइक बटण दाबा आणि आपली माहिती सांगा. आम्ही आपल्याला योग्य सरकारी योजना शोधण्यात मदत करू.'
        : language === 'gu'
        ? 'HAQ માં આપનું સ્વાગત છે. માઇક બટન દબાવો અને તમારી વિગત જણાવો. અમે તમને સરકારી યોજનાઓ શોધવામાં મદદ કરીશું.'
        : language === 'pa'
        ? 'HAQ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ। ਮਾਈਕ ਬਟਨ ਦਬਾਓ ਅਤੇ ਆਪਣੀ ਸਥਿਤੀ ਦੱਸੋ। ਅਸੀਂ ਸਰਕਾਰੀ ਸਕੀਮਾਂ ਲੱਭਣ ਵਿੱਚ ਮਦਦ ਕਰਾਂਗੇ।'
        : language === 'or'
        ? 'HAQ କୁ ସ୍ୱାଗତ। ମାଇକ୍ ବଟନ୍ ଦବାଇ ଆପଣଙ୍କ ପରିସ୍ଥିତି କୁହନ୍ତୁ। ଆମେ ଉପଯୁକ୍ତ ସରକାରୀ ଯୋଜନା ଖୋଜିବାରେ ସାହାଯ୍ୟ କରିବୁ।'
        : language === 'ur'
        ? 'HAQ میں خوش آمدید۔ مائیک کا بٹن دبائیں اور اپنی صورتحال بیان کریں۔ ہم آپ کو سرکاری اسکیموں کی رہنمائی فراہم کریں گے۔'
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
              <span>{currentStep === 'results' ? t.confirm.backAction : t.confirm.speakAgain}</span>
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
                  <span className="w-6 h-6 rounded-full bg-civic-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <h2 className={`font-black text-civic-navy ${isSenior ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}>
                    {t.results.title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentStep('confirm')}
                  className="text-xs font-semibold text-civic-teal-700 hover:text-civic-teal-800 underline underline-offset-2"
                >
                  {t.confirm.backAction}
                </button>
              </div>

              {/* Context Summary */}
              <p className={`text-slate-600 ${isSenior ? 'text-lg' : 'text-sm'}`}>
                {matchedSchemes.length > 0 ? (
                  <>
                    {t.results.subtitle}:
                    <span className="font-semibold text-slate-800 ml-1">
                      {[
                        userProfile.studentStatus ? 'Student' : userProfile.isFarmer ? 'Farmer' : userProfile.isStreetVendor ? 'Street Vendor' : userProfile.isWidow ? 'Widow' : (userProfile.familySituation && userProfile.familySituation !== 'student' && userProfile.familySituation !== 'farmer' ? userProfile.familySituation : null),
                        userProfile.age ? `Age ${userProfile.age}` : null,
                        userProfile.state || 'All India',
                        userProfile.incomeLevel ? (userProfile.incomeLevel.toLowerCase() === 'bpl' ? 'BPL' : userProfile.incomeLevel.toLowerCase() === 'low' ? 'Low Income' : userProfile.incomeLevel) : null
                      ].filter(Boolean).join(', ')}.
                    </span>
                  </>
                ) : (
                  t.results.noMatchesDesc
                )}
              </p>

              {/* Dynamic Profile Tags */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {userProfile.studentStatus && (
                  <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
                    🎓 Student
                  </span>
                )}
                {userProfile.isFarmer && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                    🌾 Farmer / Agriculture
                  </span>
                )}
                {userProfile.isStreetVendor && (
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold">
                    🛒 Street Vendor / Micro-Business
                  </span>
                )}
                {userProfile.isWidow && (
                  <span className="px-2.5 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-700 text-xs font-semibold">
                    🤝 Widow Assistance
                  </span>
                )}
                {userProfile.disabilityStatus && (
                  <span className="px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold">
                    ♿ Persons with Disability (PwD)
                  </span>
                )}
                {userProfile.age && userProfile.age >= 60 && (
                  <span className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                    👴 Senior Citizen (60+)
                  </span>
                )}
                {userProfile.housingType && (
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold">
                    🏠 {userProfile.housingType}
                  </span>
                )}
              </div>

              {/* Saved Schemes Counter & Catalogue Search Controls */}
              <div className="pt-3 border-t border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500 mr-1">
                    Showing {matchedSchemes.length} of {totalMatched || matchedSchemes.length} matches ({catalogueSize.toLocaleString('en-IN')} schemes indexed):
                  </span>
                  {(['all', 'central', 'state'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setLevelFilter(lvl);
                        if (userProfile) {
                          fetchCatalogueMatches(userProfile, {
                            offset: 0,
                            limit: 5,
                            append: false,
                            level: lvl
                          });
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                        levelFilter === lvl
                          ? 'bg-civic-navy text-white border-civic-navy'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {lvl === 'all' ? 'All Levels' : lvl === 'central' ? 'Central Govt' : `${userProfile.state || 'State / UT'}`}
                    </button>
                  ))}
                  {savedSchemes.length > 0 && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700">
                      <Bookmark className="w-3.5 h-3.5 fill-civic-teal-600 text-civic-teal-600" />
                      <span>{savedSchemes.length} {t.results.savedScheme}</span>
                    </div>
                  )}
                </div>

                {/* Keyword Search Filter within Matched Schemes */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (userProfile) {
                      fetchCatalogueMatches(userProfile, {
                        offset: 0,
                        limit: 5,
                        append: false,
                        query: searchRefineQuery
                      });
                    }
                  }}
                  className="flex items-center gap-1.5"
                >
                  <div className="relative flex-1 sm:w-52">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchRefineQuery}
                      onChange={(e) => setSearchRefineQuery(e.target.value)}
                      placeholder="Filter by keyword..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-civic-teal-600"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-civic-teal-700 hover:bg-civic-teal-800 text-white text-xs font-bold transition-colors"
                  >
                    Filter
                  </button>
                </form>
              </div>
            </div>

            {/* Scheme Cards List */}
            <div className="space-y-6">
              {isSearchingCatalogue && matchedSchemes.length === 0 ? (
                <div className="p-10 rounded-3xl border border-slate-200 bg-white text-center space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-civic-teal-600 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">
                    Searching across {catalogueSize.toLocaleString('en-IN')} Central &amp; State welfare schemes...
                  </p>
                </div>
              ) : matchedSchemes.length > 0 ? (
                <>
                  {matchedSchemes.map((match) => (
                    <SchemeCard
                      key={match.scheme.id}
                      match={match}
                      language={language}
                      onSelectActionPlan={() => handleOpenActionPlan(match.scheme, match.status)}
                      onQuickAsk={(q) => {
                        setActiveSchemeForChat(match.scheme);
                        trackSchemeView(match.scheme, 'opened_match', match.status);
                        const chatElem = document.getElementById('follow-up-chat');
                        chatElem?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      onQuickDownload={() => handleQuickDownload(match.scheme, match.status)}
                      onInspectScheme={(activityType) => trackSchemeView(match.scheme, activityType, match.status)}
                      isSaved={isSchemeSaved(match.scheme.id)}
                      onToggleSave={() => handleToggleSaveScheme(match)}
                      isSenior={isSenior}
                    />
                  ))}

                  {/* Progressive Pagination Button */}
                  {hasMoreSchemes && (
                    <div className="text-center pt-2">
                      <button
                        type="button"
                        disabled={isSearchingCatalogue}
                        onClick={handleRequestMoreSchemes}
                        className="px-5 py-2.5 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs transition-colors shadow-2xs inline-flex items-center gap-2 disabled:opacity-60"
                      >
                        {isSearchingCatalogue ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Search className="w-3.5 h-3.5 text-civic-teal-700" />
                        )}
                        <span>
                          Load more matching schemes ({matchedSchemes.length} of {totalMatched} shown)
                        </span>
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-8 rounded-3xl border border-slate-200 bg-white text-center space-y-3">
                  <p className="text-base font-semibold text-slate-800">
                    {t.results.noMatchesTitle}
                  </p>
                  <p className="text-sm text-slate-500">
                    {t.results.noMatchesDesc}
                  </p>
                  <button
                    type="button"
                    onClick={() => setCurrentStep('confirm')}
                    className="px-4 py-2 rounded-xl bg-civic-navy text-white text-xs font-bold hover:bg-civic-navy-hover transition-colors"
                  >
                    {t.results.startOver}
                  </button>
                </div>
              )}
            </div>

            {/* Follow-Up Voice & Text Assistant */}
            <div id="follow-up-chat" className="pt-2">
              <FollowUpChat
                activeScheme={activeSchemeForChat}
                allSchemes={matchedSchemes.map((m) => m.scheme)}
                profile={userProfile}
                language={language}
                voiceGuideEnabled={voiceGuideEnabled}
                onSpeakText={(text) => speakText(text, language)}
                onEditDetails={() => setCurrentStep('confirm')}
                onStartAgain={handleClearConversation}
                onBackToResults={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onProfileUpdate={handleProfileUpdate}
                onSelectScheme={(scheme) => setActiveSchemeForChat(scheme)}
                onRequestMoreSchemes={handleRequestMoreSchemes}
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
          onClose={() => {
            setSelectedPlan(null);
            setSelectedSavedPlanMeta(null);
          }}
          isSenior={isSenior}
          savedPlanId={selectedSavedPlanMeta?.planId}
          initialApplicationStatus={selectedSavedPlanMeta?.status}
          onUpdateSavedPlanProgress={updateSavedPlanProgress}
        />
      )}

      {/* Footer */}
      <Footer onClear={handleClearConversation} />
    </div>
  );
}
