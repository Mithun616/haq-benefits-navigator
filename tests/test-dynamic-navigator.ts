// Automated Dynamic Navigator Test Suite
// Verifies dynamic intent parsing, context-aware follow-up questioning,
// criteria matching without hardcoded scenarios, correction handling,
// and multi-turn reference resolution.

import { extractProfileFromText, detectAndApplyCorrection, getSmartFollowUpQuestion } from '../src/lib/extractor';
import { matchSchemes, generateActionPlan } from '../src/lib/matcher';
import { answerUserQuestion } from '../src/lib/faqHelper';
import schemesData from '../src/data/schemes.json';
import { UserProfile, Scheme } from '../src/lib/types';

const schemes = schemesData as Scheme[];

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exitCode = 1;
    throw new Error(message);
  } else {
    console.log(`✅ PASSED: ${message}`);
  }
}

console.log('========================================================');
console.log('TEST SUITE: HAQ Dynamic Benefits Navigator Verification');
console.log('========================================================\n');

// 1. Dynamic Extraction & Scheme Matching for arbitrary real situations
console.log('--- TEST 1: Arbitrary Student Assistance Request ---');
const studentTranscript = "I am a 20 year old 2nd year B.Tech engineering student from Tamil Nadu. My family income is 1.8 lakh and I need fee assistance.";
const studentProfile = extractProfileFromText(studentTranscript, 'en');

assert(studentProfile.studentStatus === true, "Student status dynamically recognized");
assert(studentProfile.state === 'Tamil Nadu', "State recognized as Tamil Nadu");
assert(studentProfile.age === 20, "Age recognized as 20");
assert(studentProfile.incomeLevel === 'low' || studentProfile.incomeLevel === 'bpl', "Income classified correctly");

const studentMatches = matchSchemes(studentProfile);
const studentSchemeIds = studentMatches.map(m => m.scheme.id);
assert(studentSchemeIds.includes('post-matric-scholarship'), "Matched Post-Matric Scholarship for college student");
console.log(`Matched ${studentMatches.length} schemes for student. Top match: ${studentMatches[0].scheme.name}\n`);

// Contextual follow-up question verification: must NOT ask pension or farmer questions
const studentFollowUp = getSmartFollowUpQuestion(studentProfile, 'en');
const studentQ = studentFollowUp?.question?.en || '';
assert(!studentQ.toLowerCase().includes('pension'), "Does NOT ask irrelevant pension questions to a student");
assert(!studentQ.toLowerCase().includes('farm'), "Does NOT ask irrelevant farming questions to a student");
console.log(`Smart follow-up generated for student: "${studentQ}"\n`);

console.log('--- TEST 2: Arbitrary Farmer Agricultural Request ---');
const farmerTranscript = "I am a 48 year old farmer from Uttar Pradesh with 3 acres of agricultural land. Need crop loss insurance and seasonal support.";
const farmerProfile = extractProfileFromText(farmerTranscript, 'en');

assert(farmerProfile.isFarmer === true, "Farmer identity dynamically recognized");
assert(farmerProfile.state === 'Uttar Pradesh', "State recognized as Uttar Pradesh");
assert(farmerProfile.age === 48, "Age recognized as 48");

const farmerMatches = matchSchemes(farmerProfile);
const farmerSchemeIds = farmerMatches.map(m => m.scheme.id);
assert(farmerSchemeIds.includes('pm-kisan-samman-nidhi') || farmerSchemeIds.includes('pm-fasal-bima-yojana'), "Matched PM-KISAN or PMFBY for farmer");
console.log(`Matched ${farmerMatches.length} schemes for farmer. Top match: ${farmerMatches[0].scheme.name}\n`);

const farmerFollowUp = getSmartFollowUpQuestion(farmerProfile, 'en');
const farmerQ = farmerFollowUp?.question?.en || '';
assert(!farmerQ.toLowerCase().includes('student'), "Does NOT ask student questions to a farmer");
console.log(`Smart follow-up generated for farmer: "${farmerQ}"\n`);

console.log('--- TEST 3: Arbitrary Street Vendor Working Capital Request ---');
const vendorTranscript = "I sell vegetables on a roadside cart in Bangalore, Karnataka. Need a small working capital loan of 10000 to restock my cart.";
const vendorProfile = extractProfileFromText(vendorTranscript, 'en');

assert(vendorProfile.isStreetVendor === true, "Street vendor identity dynamically recognized");
assert(vendorProfile.state === 'Karnataka', "State recognized as Karnataka");

const vendorMatches = matchSchemes(vendorProfile);
const vendorSchemeIds = vendorMatches.map(m => m.scheme.id);
assert(vendorSchemeIds.includes('pm-svanidhi-micro-credit'), "Matched PM SVANidhi micro-credit scheme for street vendor");
console.log(`Matched ${vendorMatches.length} schemes for street vendor. Top match: ${vendorMatches[0].scheme.name}\n`);

console.log('--- TEST 4: Arbitrary Widow Assistance Request ---');
const widowTranscript = "I am a 52 year old widow living in rural Bihar. My husband passed away last year and I have no steady income or support.";
const widowProfile = extractProfileFromText(widowTranscript, 'en');

assert(widowProfile.isWidow === true, "Widow status dynamically recognized");
assert(widowProfile.gender === 'female', "Gender recognized as female");
assert(widowProfile.state === 'Bihar', "State recognized as Bihar");

const widowMatches = matchSchemes(widowProfile);
const widowSchemeIds = widowMatches.map(m => m.scheme.id);
assert(widowSchemeIds.includes('ignwps-widow-pension'), "Matched Indira Gandhi National Widow Pension Scheme (IGNWPS)");
console.log(`Matched ${widowMatches.length} schemes for widow. Top match: ${widowMatches[0].scheme.name}\n`);

console.log('--- TEST 5: Dynamic Correction Handling ---');
// User initially has age 68, but corrects it in chat: "Actually my father is 72, not 68"
const initialProfile: UserProfile = {
  age: 68,
  gender: 'male',
  state: 'Uttar Pradesh',
  district: null,
  occupation: null,
  employmentStatus: null,
  studentStatus: null,
  educationLevel: null,
  isFarmer: null,
  isStreetVendor: null,
  isWidow: null,
  incomeLevel: 'bpl',
  familySituation: 'elderly',
  rationCardType: null,
  housingType: null,
  landHolding: null,
  casteCategory: null,
  documentsAvailable: ['aadhaar'],
  existingBenefits: [],
  disabilityStatus: null,
  supportType: null,
  isRural: null,
  rawTranscript: 'Elderly father needs pension',
  language: 'en',
  isAiGenerated: false
};

const correctionResult = detectAndApplyCorrection("Actually my father is 72, not 68", initialProfile);
assert(correctionResult.detectedCorrection !== null, "Correction detected successfully");
assert(correctionResult.profile.age === 72, "Age correctly updated from 68 to 72");
assert((correctionResult.profile.correctionsHistory?.length || 0) >= 1, "Correction recorded in history");
console.log(`Correction verified: ${correctionResult.detectedCorrection}\n`);

// State correction
const stateCorrection = detectAndApplyCorrection("Please change state to Rajasthan", correctionResult.profile);
assert(stateCorrection.detectedCorrection !== null, "State correction detected");
assert(stateCorrection.profile.state === 'Rajasthan', "State updated to Rajasthan");
console.log(`State correction verified: ${stateCorrection.detectedCorrection}\n`);

console.log('--- TEST 6: Multi-Turn Reference Resolution in Chat ---');
// Ask about "the second scheme"
const sampleSchemes = [
  schemes.find(s => s.id === 'pmjay-ayushman-bharat'),
  schemes.find(s => s.id === 'pm-svanidhi-micro-credit'),
  schemes.find(s => s.id === 'pm-kisan-samman-nidhi')
].filter(Boolean) as Scheme[];

const answerRef = answerUserQuestion(
  "Can you tell me more about the second scheme?",
  sampleSchemes[0],
  initialProfile,
  'en',
  sampleSchemes
);

assert(answerRef.answer.includes('PM SVANidhi') || answerRef.answer.includes('Street Vendor') || answerRef.answer.includes('स्वनिधि'), "Resolved 'the second scheme' to PM SVANidhi");
console.log(`Second scheme resolution response snippet: "${answerRef.answer.slice(0, 100)}..."\n`);

// Ask about "other schemes"
const answerOther = answerUserQuestion(
  "Are there other schemes for me?",
  sampleSchemes[0],
  initialProfile,
  'en',
  sampleSchemes
);
assert(answerOther.answer.includes('PM SVANidhi') || answerOther.answer.includes('PM-KISAN') || answerOther.answer.includes('Kisan'), "Resolved 'other schemes' with scheme names");
console.log(`Other schemes resolution response snippet: "${answerOther.answer.slice(0, 100)}..."\n`);

console.log('--- TEST 7: Personalized Document Checklist & Defensible Matching ---');
const plan = generateActionPlan(sampleSchemes[0], initialProfile);
assert(plan.documentsToCollect.length > 0, "Personalized document diff computed");
assert(plan.documentsToCollect.some(d => d.status === 'have'), "Identified available Aadhaar document");
assert(plan.orderedSteps.length >= 3, "Concrete application roadmap with steps generated");
assert(plan.officeAndPortal.portalUrl.startsWith('https://'), "Grounded in official portal URL");
console.log(`Action plan generated with ${plan.orderedSteps.length} steps and ${plan.documentsToCollect.length} analyzed documents.\n`);

console.log('========================================================');
console.log('🎉 ALL 7 AUTOMATED INTEGRATION TESTS PASSED PERFECTLY!');
console.log('========================================================');
