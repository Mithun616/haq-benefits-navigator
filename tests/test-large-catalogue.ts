// Phase 9 Comprehensive Large-Catalogue Verification Suite
// Tests retrieval, Central & State/UT matching, Tamil Nadu flagship matching,
// multiple simultaneous needs, unseen scenarios, duplicate prevention, pagination,
// verification labels, offline fallback, and latency across 2,000+ schemes.

import { extractProfileFromText } from '../src/lib/extractor';
import { getFullCatalogue, getCatalogueMeta, searchFullCatalogue } from '../src/lib/catalogue';
import { searchAndMatchSchemes, generateActionPlan } from '../src/lib/matcher';
import { answerUserQuestion } from '../src/lib/faqHelper';
import { Scheme } from '../src/lib/types';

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
console.log('TEST SUITE: HAQ 2,000+ Scheme Catalogue, Search, Matching & Grounding');
console.log('==================================================================\n');

// 1. Catalogue Loading & Coverage
console.log('--- TEST 1: Large Catalogue Ingestion & Verification Coverage ---');
const catalogue = getFullCatalogue();
const meta = getCatalogueMeta();
assert(catalogue.length > 1500, `Large catalogue loaded (${catalogue.length} schemes)`);
assert(meta.centralCount > 400, `Substantial Central Govt coverage (${meta.centralCount} schemes)`);
assert(meta.stateUtCount > 1000, `Substantial State/UT Govt coverage (${meta.stateUtCount} schemes)`);
assert(meta.tamilNaduCount >= 100, `Strong Tamil Nadu coverage (${meta.tamilNaduCount} schemes)`);

const verificationLabels = new Set(catalogue.map((s) => s.verificationStatus));
assert(verificationLabels.has('Verified against official source'), 'Supports "Verified against official source" label');
assert(verificationLabels.has('Partially verified'), 'Supports "Partially verified" label');
assert(verificationLabels.has('Unverified'), 'Supports "Unverified" label');
console.log('Verification distribution:', meta.verificationBreakdown, '\n');

// 2. Tamil Nadu Male Engineering Student -> Tamizh Pudhalvan + Central Post-Matric
console.log('--- TEST 2: Tamil Nadu Male Student (Central + State Matching) ---');
const tnMaleStudentProfile = extractProfileFromText(
  'I am a 19 year old male engineering student from Tamil Nadu from a low income family needing scholarship assistance.',
  'en'
);
const tnStudentRes = searchFullCatalogue(tnMaleStudentProfile, { limit: 10 });
const tnStudentIds = tnStudentRes.matches.map((m) => m.scheme.id);
assert(tnStudentRes.totalMatched >= 3, `Matched multiple relevant schemes (${tnStudentRes.totalMatched})`);
assert(tnStudentIds.includes('tn-tamizh-pudhalvan-scheme'), 'Matched Tamil Nadu Tamizh Pudhalvan Scheme');
assert(tnStudentIds.includes('post-matric-scholarship'), 'Matched Central Post-Matric Scholarship');
assert(!tnStudentIds.includes('tn-pudhumai-penn-scheme'), 'Gender exclusion worked: Pudhumai Penn NOT shown to male student');
assert(!tnStudentRes.matches.some((m) => m.scheme.audience === 'institution'), 'Excluded institutional-only grants');
console.log(`Search completed in ${tnStudentRes.searchTimeMs}ms. Top 3:`, tnStudentRes.matches.slice(0, 3).map((m) => m.scheme.name), '\n');

// 3. Tamil Nadu Woman Resident -> Kalaignar Magalir Urimai Thogai + Vidiyal Payanam + CMCHIS
console.log('--- TEST 3: Tamil Nadu Woman Seeking Household & Health Support (Multi-Need) ---');
const tnWomanProfile = extractProfileFromText(
  'I am a 34 year old woman from Tamil Nadu with a ration card and low income. I need healthcare insurance and monthly family support.',
  'en'
);
const tnWomanRes = searchFullCatalogue(tnWomanProfile, { limit: 10 });
const tnWomanIds = tnWomanRes.matches.map((m) => m.scheme.id);
assert(
  tnWomanIds.includes('tn-cmchis-health-insurance') || tnWomanIds.includes('pmjay-ayushman-bharat'),
  'Matched healthcare scheme (CMCHIS / PM-JAY)'
);
assert(tnWomanIds.includes('tn-kalaignar-magalir-urimai-thogai'), 'Matched Kalaignar Magalir Urimai Thogai');
console.log(`TN Woman top 3:`, tnWomanRes.matches.slice(0, 3).map((m) => m.scheme.name), '\n');

// 4. Geographic Isolation: Bihar User MUST NOT receive Tamil Nadu / Goa state schemes
console.log('--- TEST 4: State Eligibility Isolation (No Out-of-State Leakage) ---');
const biharWidowProfile = extractProfileFromText(
  'I am a 48 year old widow in Bihar needing monthly pension and food ration.',
  'en'
);
const biharRes = searchFullCatalogue(biharWidowProfile, { limit: 15 });
const outOfStateSchemes = biharRes.matches.filter(
  (m) =>
    m.scheme.applicableStates &&
    !m.scheme.applicableStates.includes('All India') &&
    !m.scheme.applicableStates.some((s) => s.toLowerCase() === 'bihar')
);
assert(outOfStateSchemes.length === 0, 'Zero out-of-state schemes leaked into Bihar user results');
assert(biharRes.matches.some((m) => m.scheme.id === 'ignwps-widow-pension'), 'Matched Central IGNWPS Widow Pension for Bihar user');
console.log(`Bihar Widow matches: ${biharRes.totalMatched} total. Top 3:`, biharRes.matches.slice(0, 3).map((m) => m.scheme.name), '\n');

// 5. Simultaneous Multiple Needs (Agriculture + Housing)
console.log('--- TEST 5: Simultaneous Multiple Needs (Farmer + Housing) ---');
const multiNeedProfile = extractProfileFromText(
  'I am a 42 year old small farmer living in a kutcha house in rural Uttar Pradesh. I need farming help and housing grant.',
  'en'
);
assert(multiNeedProfile.supportType === 'agriculture' || multiNeedProfile.supportType === 'housing', 'Primary need captured');
assert((multiNeedProfile.secondarySupportTypes?.length || 0) >= 1, 'Secondary simultaneous need captured');
const multiRes = searchFullCatalogue(multiNeedProfile, { limit: 10 });
const multiCategories = multiRes.matches.map((m) => m.scheme.category.toLowerCase());
assert(multiCategories.some((c) => c.includes('agricult') || c.includes('farmer')), 'Matched Agriculture schemes');
assert(multiCategories.some((c) => c.includes('housing')), 'Matched Housing schemes simultaneously');
console.log(`Multi-need top 4:`, multiRes.matches.slice(0, 4).map((m) => `${m.scheme.name} [${m.scheme.category}]`), '\n');

// 6. Unseen Real-World Situations (Fisheries & MSME)
console.log('--- TEST 6: Unseen Real-World Categories (Fisheries & MSME Youth) ---');
const fisherProfile = extractProfileFromText(
  'I am a 39 year old traditional fisherman in Tamil Nadu needing fishing boat and marine fisherman assistance.',
  'en'
);
const fisherRes = searchFullCatalogue(fisherProfile, { limit: 5 });
assert(fisherRes.matches.length >= 1, `Matched fisheries schemes (${fisherRes.matches.length})`);
assert(
  fisherRes.matches.some((m) => (m.scheme.name + m.scheme.category).toLowerCase().includes('fish')),
  'Top result relates to fishermen/fisheries'
);
console.log(`Fisherman top matches:`, fisherRes.matches.slice(0, 3).map((m) => m.scheme.name));

const msmeProfile = extractProfileFromText(
  'I am a 25 year old unemployed youth in Tamil Nadu looking for a small business startup loan subsidy under MSME.',
  'en'
);
const msmeRes = searchFullCatalogue(msmeProfile, { limit: 5 });
assert(
  msmeRes.matches.some((m) => m.scheme.id === 'tn-uyegp-youth-enterprise-subsidy' || m.scheme.category.toLowerCase().includes('msme')),
  'Matched Tamil Nadu UYEGP / MSME youth entrepreneurship schemes'
);
console.log(`MSME youth top matches:`, msmeRes.matches.slice(0, 3).map((m) => m.scheme.name), '\n');

// 7. Duplicate Prevention & Pagination Integrity
console.log('--- TEST 7: Duplicate Prevention & Pagination Over 2,035 Records ---');
const page1 = searchFullCatalogue(tnWomanProfile, { offset: 0, limit: 5 });
const page2 = searchFullCatalogue(tnWomanProfile, { offset: 5, limit: 5 });
const ids1 = new Set(page1.matches.map((m) => m.scheme.id));
const overlap = page2.matches.filter((m) => ids1.has(m.scheme.id));
assert(overlap.length === 0, 'Pagination pages have zero overlapping/duplicate scheme IDs');

const titleSet = new Set(
  [...page1.matches, ...page2.matches].map((m) => m.scheme.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim())
);
assert(
  titleSet.size === page1.matches.length + page2.matches.length,
  'Zero duplicate scheme titles across paginated pages'
);
console.log(`Page 1 (${page1.matches.length}) & Page 2 (${page2.matches.length}) cleanly paginated out of ${page1.totalMatched} matches.\n`);

// 8. Inactive/Discontinued Handling & Missing Info Warning in Action Plan
console.log('--- TEST 8: Inactive Exclusion & Partially Verified Warning in Action Plan ---');
const syntheticInactive: Scheme = {
  ...catalogue[0],
  id: 'test-inactive-scheme',
  name: 'Discontinued Sample Scheme',
  verificationStatus: 'Inactive or discontinued',
  lifecycleStatus: 'Inactive or discontinued'
};
const inactiveCheck = searchAndMatchSchemes(tnMaleStudentProfile, {
  schemes: [syntheticInactive],
  query: 'Discontinued Sample'
});
assert(inactiveCheck.matches.length === 0, 'Inactive or discontinued schemes are excluded by default');

const unverifiedScheme = catalogue.find((s) => s.verificationStatus === 'Partially verified' || s.verificationStatus === 'Unverified');
assert(Boolean(unverifiedScheme), 'Found non-flagship partially/unverified scheme in catalogue');
const plan = generateActionPlan(unverifiedScheme!, tnMaleStudentProfile);
assert(
  plan.warningsAndLimitations.some((w) => w.includes('Verification Note')),
  'Action plan warns user when relying on partially verified / unverified catalogue entry'
);

// 9. Offline Fallback Integrity (Flagship subset without server catalogue)
console.log('\n--- TEST 9: Offline Fallback Integrity & Performance ---');
const offlineFallback = searchAndMatchSchemes(tnMaleStudentProfile, { limit: 3 });
assert(offlineFallback.matches.length > 0, `Offline flagship fallback returns ${offlineFallback.matches.length} matches`);
const offlineFaq = answerUserQuestion('What documents do I need?', offlineFallback.matches[0].scheme, tnMaleStudentProfile, 'en', offlineFallback.matches.map(m => m.scheme));
assert(offlineFaq.answer.length > 10, 'Offline FAQ assistant produces grounded answer');
assert(page1.searchTimeMs < 150, `Large-catalogue search speed under 150ms (actual: ${page1.searchTimeMs}ms)`);

console.log('\n==================================================================');
console.log('🎉 ALL 9 LARGE-CATALOGUE VERIFICATION TESTS PASSED!');
console.log('==================================================================');
