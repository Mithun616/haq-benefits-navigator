export type SupportedLanguage =
  | 'en' // English
  | 'hi' // हिन्दी — Hindi
  | 'ta' // தமிழ் — Tamil
  | 'te' // తెలుగు — Telugu
  | 'ml' // മലയാളം — Malayalam
  | 'kn' // ಕನ್ನಡ — Kannada
  | 'bn' // বাংলা — Bengali
  | 'mr' // मराठी — Marathi
  | 'gu' // ગુજરાતી — Gujarati
  | 'pa' // ਪੰਜਾਬੀ — Punjabi
  | 'or' // ଓଡ଼ିଆ — Odia
  | 'ur'; // اردو — Urdu

export interface SchemeDocument {
  name: string;
  nameHindi: string;
  description: string;
  mandatory: boolean;
}

export interface SchemeCriteria {
  minAge?: number;
  maxAge?: number;
  targetGroup?: string[];
  gender?: 'male' | 'female' | 'other' | 'all';
  incomeLevel?: string[];
  existingBenefitsAllowed?: string[];
  disabilityRequired?: boolean;
  minDisabilityPercentage?: number;
  requiresBplOrLowIncome?: boolean;
  ruralOnly?: boolean;
  urbanOnly?: boolean;
  applicableStates?: string[];
  occupation?: string[];
  studentOnly?: boolean;
  farmerOnly?: boolean;
  streetVendorOnly?: boolean;
  widowOnly?: boolean;
  landHoldingMaxAcres?: number;
  housingConditionRequired?: ('kutcha' | 'homeless' | 'kutcha_or_homeless')[];
  exclusions?: string[];
}

export interface Scheme {
  id: string;
  name: string;
  nameHindi: string;
  alternativeNames?: string[];
  category: string;
  categoryHindi: string;
  level: string; // e.g. "Central", "State", "Central & State"
  targetPopulation?: string;
  benefit: string;
  benefitHindi: string;
  eligibilitySummary: string;
  eligibilitySummaryHindi: string;
  criteria: SchemeCriteria;
  requiredDocuments: SchemeDocument[];
  applicationMethod: string;
  applicationMethodHindi: string;
  officialPortalUrl: string;
  officialInfoUrl?: string;
  sourceLink: string;
  sourceReferences?: string[];
  lastUpdated: string;
  statePortals?: Record<string, string>;
  exclusions?: string[];
  notes: string;
  urgentAction: string;
  isSaved?: boolean;
}

export type IncomeLevel = 'bpl' | 'low' | 'moderate' | 'high' | 'none';
export type FamilySituation =
  | 'father'
  | 'mother'
  | 'widow'
  | 'elderly'
  | 'student'
  | 'farmer'
  | 'family'
  | 'individual'
  | 'street_vendor'
  | 'artisan'
  | 'disabled';

export type SupportType =
  | 'pension'
  | 'healthcare'
  | 'housing'
  | 'ration'
  | 'employment'
  | 'scholarship'
  | 'disability'
  | 'agriculture'
  | 'skill_training'
  | 'women_empowerment'
  | 'micro_business'
  | 'general';

export interface UserProfile {
  age: number | null;
  state: string | null;
  district: string | null;
  incomeLevel: IncomeLevel | null;
  familySituation: FamilySituation | null;
  disabilityStatus: boolean | null;
  disabilityPercentage?: number | null;
  existingBenefits: string[];
  documentsAvailable: string[];
  supportType: SupportType | null;
  gender: 'male' | 'female' | 'other' | null;
  isRural: boolean | null;
  occupation: string | null;
  employmentStatus: 'employed' | 'unemployed' | 'self_employed' | 'student' | 'retired' | 'homemaker' | null;
  studentStatus: boolean | null;
  educationLevel: string | null;
  isFarmer: boolean | null;
  isStreetVendor: boolean | null;
  isWidow: boolean | null;
  rationCardType: 'antyodaya_aay' | 'bpl' | 'apl' | 'none' | null;
  housingType: 'kutcha' | 'pucca' | 'homeless' | 'rented' | null;
  landHolding: string | null;
  casteCategory: 'sc' | 'st' | 'obc' | 'general' | null;
  familySize?: number | null;
  rawTranscript: string;
  language: SupportedLanguage;
  isAiGenerated?: boolean;
  unconfirmedFields?: string[];
  correctionsHistory?: string[];
}

export type MatchStatus =
  | 'Likely compatible with available criteria'
  | 'Likely eligible'
  | 'Potential match'
  | 'May be eligible'
  | 'More information needed'
  | 'Not matched based on available information';

export interface SchemeMatch {
  scheme: Scheme;
  score: number;
  status: MatchStatus;
  reasons: string[];
  missingDetails: string[];
  confirmedCriteria: string[];
  unconfirmedCriteria: string[];
  disqualificationRisks?: string[];
}

export interface ActionPlanStep {
  stepNumber: number;
  title: string;
  titleHindi: string;
  description: string;
  descriptionHindi: string;
  timeline: string;
}

export interface ActionPlanDocument {
  name: string;
  nameHindi: string;
  mandatory: boolean;
  description: string;
  status: 'need' | 'have';
}

export interface ActionPlan {
  scheme: Scheme;
  userProfile: UserProfile;
  documentsToCollect: ActionPlanDocument[];
  eligibilityDetailsToConfirm: string[];
  officeAndPortal: {
    portalName: string;
    portalUrl: string;
    offlineOffice: string;
    offlineOfficeHindi: string;
  };
  orderedSteps: ActionPlanStep[];
  warningsAndLimitations: string[];
  immediateNextAction: string;
  immediateNextActionHindi: string;
  generatedAt: string;
  isAiGenerated?: boolean;
  aiProvider?: 'Gemini' | 'Grok' | 'Local';
}

// Conversational voice assistant states
export type MicState =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'transcriptReady'
  | 'transcript_ready'
  | 'confirming'
  | 'responding'
  | 'error'
  | 'denied'
  | 'failed'
  | 'unsupported';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  actionSuggestions?: string[];
  isAiGenerated?: boolean;
  aiProvider?: 'Gemini' | 'Grok' | 'Local';
  relatedSchemeId?: string;
  isCorrectionNotice?: boolean;
}

export interface SessionContext {
  profile: UserProfile;
  conversationHistory: ChatMessage[];
  currentMatches: SchemeMatch[];
  activeSchemeInFocus: Scheme | null;
  previouslySuggestedSchemeIds: string[];
  activeFollowUpQuestion: any | null;
  lastIntent: string | null;
}
