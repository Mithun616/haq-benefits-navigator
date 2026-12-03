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

export type VerificationStatus =
  | 'Verified against official source'
  | 'Partially verified'
  | 'Unverified'
  | 'Outdated'
  | 'Inactive or discontinued';

export type LifecycleStatus =
  | 'Active'
  | 'Verification pending'
  | 'Inactive or discontinued'
  | 'Unknown';

export type AudienceType = 'citizen' | 'institution' | 'mixed';

export interface SchemeCriteria {
  minAge?: number;
  maxAge?: number;
  targetGroup?: string[];
  gender?: 'male' | 'female' | 'other' | 'all';
  incomeLevel?: string[];
  maxAnnualIncomeInr?: number | null;
  existingBenefitsAllowed?: string[];
  disabilityRequired?: boolean;
  minDisabilityPercentage?: number;
  requiresBplOrLowIncome?: boolean;
  ruralOnly?: boolean;
  urbanOnly?: boolean;
  applicableStates?: string[];
  casteCategories?: ('sc' | 'st' | 'obc' | 'mbc' | 'minority' | 'ews' | 'general')[];
  occupation?: string[];
  studentOnly?: boolean;
  farmerOnly?: boolean;
  streetVendorOnly?: boolean;
  widowOnly?: boolean;
  fisheriesOnly?: boolean;
  msmeOrEntrepreneurOnly?: boolean;
  labourWorkerOnly?: boolean;
  landHoldingMaxAcres?: number;
  housingConditionRequired?: ('kutcha' | 'homeless' | 'kutcha_or_homeless')[];
  exclusions?: string[];
}

export interface Scheme {
  id: string;
  slug?: string;
  name: string;
  nameHindi: string;
  alternativeNames?: string[];
  category: string;
  subcategory?: string;
  categoryHindi: string;
  level: string; // e.g. "Central Government", "State / UT Government", "Central & State"
  applicableStates?: string[];
  implementingDepartment?: string;
  beneficiaryGroups?: string[];
  audience?: AudienceType;
  targetPopulation?: string;
  benefit: string;
  benefitAmount?: string;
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
  verificationStatus?: VerificationStatus;
  lastVerifiedDate?: string;
  lifecycleStatus?: LifecycleStatus;
  lastUpdated: string;
  statePortals?: Record<string, string>;
  exclusions?: string[];
  searchKeywords?: string[];
  notes: string;
  urgentAction: string;
  isSaved?: boolean;
  extensibleMeta?: Record<string, unknown>;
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
  | 'msme'
  | 'fisheries'
  | 'animal_husbandry'
  | 'labour'
  | 'sanitation'
  | 'transport'
  | 'disaster_relief'
  | 'insurance'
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
  secondarySupportTypes?: SupportType[];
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
  casteCategory: 'sc' | 'st' | 'obc' | 'mbc' | 'minority' | 'ews' | 'general' | null;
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

// ==========================================
// Firebase User Accounts & History Models
// ==========================================

export type ApplicationProgressStatus =
  | 'not_started'
  | 'gathering_documents'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'needs_action';

export type RecentActivityType = 'viewed_details' | 'viewed_eligibility' | 'opened_match' | 'generated_plan';

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  preferredLanguage: SupportedLanguage;
  createdAt: string;
  lastLoginAt: string;
  updatedAt: string;
}

export interface RecentSchemeRecord {
  schemeId: string;
  schemeName: string;
  category: string;
  state: string;
  level?: string;
  officialPortalUrl?: string;
  activityType: RecentActivityType;
  eligibilityStatus: string;
  viewedAt: string;
  viewCount?: number;
}

export interface SavedSchemeRecord {
  schemeId: string;
  schemeName: string;
  category: string;
  state: string;
  level?: string;
  benefit?: string;
  officialPortalUrl?: string;
  eligibilityStatus?: string;
  savedAt: string;
  notes?: string;
}

export interface SavedActionPlanDocItem {
  name: string;
  nameHindi?: string;
  mandatory: boolean;
  description?: string;
  checked: boolean;
}

export interface SavedActionPlanRecord {
  planId: string;
  schemeId: string;
  schemeName: string;
  category: string;
  state: string;
  portalUrl: string;
  offlineOffice: string;
  immediateNextAction: string;
  requiredDocuments: SavedActionPlanDocItem[];
  actionSteps: ActionPlanStep[];
  eligibilityDetailsToConfirm: string[];
  warningsAndLimitations: string[];
  applicationStatus: ApplicationProgressStatus;
  generatedAt: string;
  updatedAt: string;
}

export interface SearchHistoryRecord {
  searchId: string;
  searchSummary: string;
  state?: string | null;
  supportNeeds?: string[];
  matchedSchemeIds: string[];
  matchedSchemeNames?: string[];
  totalMatched: number;
  searchedAt: string;
}
