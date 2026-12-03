// Phase 12 Unit & Integration Test Suite for Account History, Privacy Scrubbing,
// Guest Storage, Duplicate Handling, Plan Preservation & Auth Error Mapping.

import { mapFirebaseAuthError } from '../src/lib/firebase/auth';
import { sanitizeDocId, sanitizePublicSummaryText } from '../src/lib/firebase/firestore';
import {
  loadGuestHistory,
  addGuestRecentView,
  toggleGuestBookmark,
  addGuestActionPlan,
  updateGuestActionPlanProgress,
  addGuestSearchHistory,
  hasGuestActivity,
  clearGuestHistory,
  GUEST_HISTORY_STORAGE_KEY
} from '../src/lib/guestStorage';
import { ActionPlan, Scheme, UserProfile } from '../src/lib/types';

// Minimal localStorage shim for Node tsx testing
const memStore: Record<string, string> = {};
if (typeof (globalThis as any).window === 'undefined') {
  (globalThis as any).window = {};
}
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in memStore ? memStore[k] : null),
  setItem: (k: string, v: string) => {
    memStore[k] = String(v);
  },
  removeItem: (k: string) => {
    delete memStore[k];
  }
};

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exitCode = 1;
    throw new Error(message);
  } else {
    console.log(`✅ PASSED: ${message}`);
  }
}

console.log('==================================================================');
console.log('TEST SUITE: HAQ Firebase Auth Error Mapping, Privacy & Guest State');
console.log('==================================================================\n');

// 1. Auth Error Code Mapping
console.log('--- TEST 1: Friendly Firebase Auth Error Mapping ---');
assert(
  mapFirebaseAuthError({ code: 'auth/invalid-credential' }).toLowerCase().includes('invalid email or password'),
  'Maps invalid-credential clearly'
);
assert(
  mapFirebaseAuthError({ code: 'auth/email-already-in-use' }).toLowerCase().includes('already exists'),
  'Maps duplicate account error clearly'
);
assert(
  mapFirebaseAuthError({ code: 'auth/network-request-failed' }).toLowerCase().includes('network'),
  'Maps network failure clearly'
);
assert(
  mapFirebaseAuthError({ code: 'auth/weak-password' }).toLowerCase().includes('6 characters'),
  'Maps weak-password clearly'
);

// 2. Privacy & Doc ID Sanitization
console.log('\n--- TEST 2: Sensitive Data Redaction & Doc ID Sanitization ---');
assert(sanitizeDocId('scheme/with/slashes') === 'scheme_with_slashes', 'Sanitizes forward slashes in Firestore doc IDs');
const scrubbed = sanitizePublicSummaryText('My aadhaar 1234 5678 9012 and bank 1234567890123456 in Tamil Nadu');
assert(!scrubbed.includes('1234 5678 9012'), 'Redacts 12-digit Aadhaar-like pattern before Firestore save');
assert(!scrubbed.includes('1234567890123456'), 'Redacts long bank-account-like numbers before Firestore save');
assert(scrubbed.includes('Tamil Nadu'), 'Preserves safe location context');

// 3. Guest Browsing, Deduplication & Action Plan Preservation
console.log('\n--- TEST 3: Guest Browsing, Recent Deduplication & Multiple Plans ---');
clearGuestHistory();
assert(hasGuestActivity() === false, 'Empty guest history detected cleanly');

addGuestRecentView({
  schemeId: 'pm-kisan-samman-nidhi',
  schemeName: 'PM-KISAN',
  category: 'Agriculture & Farmers',
  state: 'All India',
  activityType: 'viewed_details',
  eligibilityStatus: 'Likely compatible with available criteria'
});

// View same scheme a second time -> must deduplicate and increment viewCount!
const afterSecondView = addGuestRecentView({
  schemeId: 'pm-kisan-samman-nidhi',
  schemeName: 'PM-KISAN',
  category: 'Agriculture & Farmers',
  state: 'All India',
  activityType: 'viewed_eligibility',
  eligibilityStatus: 'Likely compatible with available criteria'
});

assert(afterSecondView.recentSchemes.length === 1, 'Repeated views do NOT duplicate recent scheme entries');
assert(afterSecondView.recentSchemes[0].viewCount === 2, 'Repeated view increments viewCount cleanly');

// Bookmark add + duplicate prevention + remove
const bm1 = toggleGuestBookmark({
  schemeId: 'tn-kalaignar-magalir-urimai-thogai',
  schemeName: 'Kalaignar Magalir Urimai Thogai',
  category: 'Women Empowerment',
  state: 'Tamil Nadu'
});
assert(bm1.saved === true && bm1.history.savedSchemes.length === 1, 'Bookmark saved cleanly for guest');

const bm2 = toggleGuestBookmark({
  schemeId: 'tn-kalaignar-magalir-urimai-thogai',
  schemeName: 'Kalaignar Magalir Urimai Thogai',
  category: 'Women Empowerment',
  state: 'Tamil Nadu'
});
assert(bm2.saved === false && bm2.history.savedSchemes.length === 0, 'Bookmark removed cleanly on toggle');

// Action Plan persistence & non-overwriting preservation
const sampleScheme: Scheme = {
  id: 'tn-tamizh-pudhalvan-scheme',
  name: 'Tamizh Pudhalvan Scheme',
  nameHindi: 'तमिल पुधलवन योजना',
  category: 'Education & Scholarships',
  categoryHindi: 'शिक्षा',
  level: 'State / UT Government',
  benefit: '₹1,000/month',
  benefitHindi: '₹1,000/माह',
  eligibilitySummary: 'Male students in Tamil Nadu',
  eligibilitySummaryHindi: 'छात्र',
  criteria: { applicableStates: ['Tamil Nadu'] },
  requiredDocuments: [],
  applicationMethod: 'UMIS portal',
  applicationMethodHindi: 'UMIS',
  officialPortalUrl: 'https://umis.tn.gov.in/',
  sourceLink: 'https://umis.tn.gov.in/',
  lastUpdated: '2026-12-01',
  notes: '',
  urgentAction: 'Contact Nodal Officer'
};

const sampleProfile: UserProfile = {
  age: 19,
  state: 'Tamil Nadu',
  district: null,
  incomeLevel: 'low',
  familySituation: 'student',
  disabilityStatus: null,
  existingBenefits: [],
  documentsAvailable: ['Aadhaar Card'],
  supportType: 'scholarship',
  gender: 'male',
  isRural: null,
  occupation: 'Student',
  employmentStatus: 'student',
  studentStatus: true,
  educationLevel: 'Engineering',
  isFarmer: null,
  isStreetVendor: null,
  isWidow: null,
  rationCardType: null,
  housingType: null,
  landHolding: null,
  casteCategory: null,
  rawTranscript: '',
  language: 'en'
};

const samplePlan: ActionPlan = {
  scheme: sampleScheme,
  userProfile: sampleProfile,
  documentsToCollect: [
    { name: 'Aadhaar Card', nameHindi: 'आधार', mandatory: true, description: 'ID', status: 'have' }
  ],
  eligibilityDetailsToConfirm: [],
  officeAndPortal: {
    portalName: 'umis.tn.gov.in',
    portalUrl: 'https://umis.tn.gov.in/',
    offlineOffice: 'College Nodal Office',
    offlineOfficeHindi: 'कॉलेज'
  },
  orderedSteps: [
    { stepNumber: 1, title: 'Step 1', titleHindi: '1', description: 'Submit EMIS ID', descriptionHindi: '1', timeline: 'Day 1' }
  ],
  warningsAndLimitations: [],
  immediateNextAction: 'Contact Nodal Officer',
  immediateNextActionHindi: 'Contact Nodal Officer',
  generatedAt: new Date().toISOString()
};

const plan1 = addGuestActionPlan(samplePlan, 'not_started');
const plan2 = addGuestActionPlan(samplePlan, 'gathering_documents');
assert(plan1.savedPlan.planId !== plan2.savedPlan.planId, 'Generates unique planId per plan');
assert(plan2.history.applicationPlans.length === 2, 'Preserves previously generated plans without overwriting');

const updated = updateGuestActionPlanProgress(plan1.savedPlan.planId, {
  applicationStatus: 'submitted'
});
const foundPlan1 = updated.applicationPlans.find((p) => p.planId === plan1.savedPlan.planId);
assert(foundPlan1?.applicationStatus === 'submitted', 'Updates saved plan progress accurately');

addGuestSearchHistory({
  searchSummary: 'Tamil Nadu engineering student scholarship',
  state: 'Tamil Nadu',
  supportNeeds: ['scholarship'],
  matchedSchemeIds: ['tn-tamizh-pudhalvan-scheme'],
  totalMatched: 1
});
assert(hasGuestActivity() === true, 'Detects guest activity ready for post-login migration');
assert(Boolean(memStore[GUEST_HISTORY_STORAGE_KEY]), 'Stores guest state in localStorage key');
clearGuestHistory();
assert(loadGuestHistory().applicationPlans.length === 0, 'Clears guest storage cleanly');

console.log('\n==================================================================');
console.log('🎉 ALL ACCOUNT, PRIVACY & GUEST MIGRATION UNIT TESTS PASSED!');
console.log('==================================================================');
