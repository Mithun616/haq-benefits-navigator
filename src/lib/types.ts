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
  gender?: 'male' | 'female' | 'other';
  incomeLevel?: string[];
  existingBenefitsAllowed?: string[];
  disabilityRequired?: boolean;
  requiresBplOrLowIncome?: boolean;
  ruralOnly?: boolean;
  applicableStates?: string[];
}

export interface Scheme {
  id: string;
  name: string;
  nameHindi: string;
  category: string;
  categoryHindi: string;
  level: string;
  benefit: string;
  benefitHindi: string;
  eligibilitySummary: string;
  eligibilitySummaryHindi: string;
  criteria: SchemeCriteria;
  requiredDocuments: SchemeDocument[];
  applicationMethod: string;
  applicationMethodHindi: string;
  officialPortalUrl: string;
  sourceLink: string;
  lastUpdated: string;
  statePortals?: Record<string, string>;
  notes: string;
  urgentAction: string;
  isSaved?: boolean;
}

export type IncomeLevel = 'bpl' | 'low' | 'moderate' | 'high' | 'none';
export type FamilySituation = 'father' | 'mother' | 'widow' | 'elderly' | 'student' | 'farmer' | 'family' | 'individual';
export type SupportType = 'pension' | 'healthcare' | 'housing' | 'ration' | 'employment' | 'scholarship' | 'disability' | 'general';

export interface UserProfile {
  age: number | null;
  state: string | null;
  incomeLevel: IncomeLevel | null;
  familySituation: FamilySituation | null;
  disabilityStatus: boolean | null;
  existingBenefits: string[];
  documentsAvailable: string[];
  supportType: SupportType | null;
  gender: 'male' | 'female' | 'other' | null;
  isRural: boolean | null;
  rawTranscript: string;
  language: SupportedLanguage;
  isAiGenerated?: boolean;
}

export type MatchStatus = 'Likely eligible' | 'May be eligible' | 'More information needed';

export interface SchemeMatch {
  scheme: Scheme;
  score: number;
  status: MatchStatus;
  reasons: string[];
  missingDetails: string[];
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
}
