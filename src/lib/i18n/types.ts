import { SupportedLanguage } from '../types';

export interface LanguageMeta {
  code: SupportedLanguage;
  name: string; // English display name
  nativeName: string; // Native script name
  speechLocale: string; // BCP 47 locale for speech recognition & synthesis
  dir: 'ltr' | 'rtl'; // Layout direction (RTL for Urdu)
  sampleGreeting: string; // Short sample greeting
}

export interface SampleSituation {
  title: string;
  query: string;
  tag: string;
}

export interface TranslationSchema {
  nav: {
    tagline: string;
    badge: string;
    seniorView: string;
    seniorViewOn: string;
    seniorViewOff: string;
    voiceGuide: string;
    voiceGuideActive: string;
    clearChat: string;
    stepSpeak: string;
    stepConfirm: string;
    stepResults: string;
    selectLanguage: string;
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    instructionsButton: string;
    stopAudioButton: string;
    sampleSectionTitle: string;
    howItWorksTitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    privacyTitle: string;
    privacyDesc: string;
  };
  samples: SampleSituation[];
  mic: {
    idle: string;
    idleSub: string;
    listening: string;
    listeningDone: string;
    processing: string;
    transcriptReady: string;
    responding: string;
    confirming: string;
    denied: string;
    failed: string;
    unsupported: string;
    ariaTapToSpeak: string;
    ariaListening: string;
    ariaRetry: string;
  };
  textFallback: {
    toggleOpen: string;
    toggleClose: string;
    title: string;
    placeholder: string;
    submitBtn: string;
    cancelBtn: string;
  };
  confirm: {
    title: string;
    subtitle: string;
    transcriptTitle: string;
    editTranscript: string;
    saveTranscript: string;
    cancelEdit: string;
    speakAgain: string;
    extractedTitle: string;
    fieldAge: string;
    fieldState: string;
    fieldIncome: string;
    fieldSituation: string;
    fieldDisability: string;
    fieldExistingBenefits: string;
    fieldDocuments: string;
    notSpecified: string;
    yearsUnit: string;
    bplLabel: string;
    lowIncomeLabel: string;
    moderateIncomeLabel: string;
    noIncomeLabel: string;
    yesLabel: string;
    noLabel: string;
    widowLabel: string;
    elderlyLabel: string;
    farmerLabel: string;
    studentLabel: string;
    individualLabel: string;
    followUpBadge: string;
    followUpTitle: string;
    confirmAction: string;
    backAction: string;
    editManualPrompt: string;
  };
  results: {
    title: string;
    subtitle: string;
    topMatchesBadge: string;
    likelyEligible: string;
    mayBeEligible: string;
    moreInfoNeeded: string;
    whyYouMatch: string;
    thingsToConfirm: string;
    keyBenefit: string;
    eligibilitySummary: string;
    requiredDocs: string;
    applicationMethod: string;
    viewActionPlan: string;
    askQuestion: string;
    saveScheme: string;
    savedScheme: string;
    officialPortal: string;
    disclaimer: string;
    noMatchesTitle: string;
    noMatchesDesc: string;
    startOver: string;
    lastUpdated: string;
  };
  actionPlan: {
    modalTitle: string;
    subtitle: string;
    applicantProfile: string;
    checklistTitle: string;
    mandatoryBadge: string;
    optionalBadge: string;
    statusHave: string;
    statusNeed: string;
    roadmapTitle: string;
    immediateActionTitle: string;
    whereToApplyTitle: string;
    onlinePortalLabel: string;
    offlineCenterLabel: string;
    warningsTitle: string;
    downloadPdf: string;
    printPlan: string;
    downloadText: string;
    copySummary: string;
    copiedNotice: string;
    closeButton: string;
  };
  chat: {
    title: string;
    subtitle: string;
    placeholder: string;
    sendButton: string;
    listening: string;
    quickPromptsTitle: string;
    promptDocs: string;
    promptWhere: string;
    promptOffline: string;
    promptNext: string;
    aiBadge: string;
    localBadge: string;
    readAloud: string;
    stopReading: string;
  };
  footer: {
    transparency: string;
    portalsTitle: string;
    clearButton: string;
    disclaimerShort: string;
    sourceAttribution: string;
  };
  senior: {
    seniorModeActive: string;
    fontScaledNotice: string;
  };
}
