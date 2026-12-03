import {
  Scheme,
  UserProfile,
  SchemeMatch,
  MatchStatus,
  ActionPlan,
  ActionPlanStep,
  SupportType
} from './types';
import rawSchemes from '../data/schemes.json';

export const ALL_SCHEMES: Scheme[] = rawSchemes as Scheme[];

export interface MatchOptions {
  schemes?: Scheme[];
  excludeSchemeIds?: string[];
  limit?: number;
  offset?: number;
  categoryFilter?: string;
  levelFilter?: 'all' | 'central' | 'state';
  query?: string;
  includeInactive?: boolean;
  includeInstitutions?: boolean;
}

export interface SearchFacetCounts {
  centralCount: number;
  stateUtCount: number;
  verifiedCount: number;
  partiallyVerifiedCount: number;
  unverifiedCount: number;
  topCategories: { name: string; count: number }[];
}

export interface SchemeSearchResult {
  matches: SchemeMatch[];
  totalMatched: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  searchTimeMs: number;
  catalogueSize: number;
  facets: SearchFacetCounts;
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'need', 'want',
  'help', 'scheme', 'schemes', 'government', 'govt', 'yojana', 'india', 'indian',
  'please', 'live', 'living', 'year', 'years', 'old', 'lakh', 'lakhs', 'rupees',
  'family', 'income', 'below', 'under', 'above', 'looking', 'seeking', 'support',
  'financial', 'assistance', 'benefit', 'benefits', 'state', 'district', 'my',
  'am', 'are', 'is', 'was', 'in', 'on', 'at', 'to', 'of', 'a', 'an', 'i', 'me'
]);

function extractQueryTokens(text: string): string[] {
  if (!text) return [];
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return Array.from(new Set(words));
}

function normalizeTitleKey(title: string): string {
  return String(title || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function doesSupportTypeMatchScheme(st: SupportType, scheme: Scheme): boolean {
  const corpus = `${scheme.category} ${scheme.subcategory || ''} ${(scheme.searchKeywords || []).join(' ')}`.toLowerCase();
  switch (st) {
    case 'pension':
      return /pension|old age|widow|social security/.test(corpus);
    case 'healthcare':
      return /health|hospital|medical|maternity|clinic|treatment/.test(corpus);
    case 'housing':
      return /housing|awas|shelter|house/.test(corpus);
    case 'ration':
      return /food|nutrition|ration|anna|grain|breakfast/.test(corpus);
    case 'employment':
      return /employment|livelihood|mgnrega|nrega|job/.test(corpus);
    case 'scholarship':
      return /scholarship|education|student|fellowship|tuition|school|college/.test(corpus);
    case 'agriculture':
      return /agriculture|farmer|kisan|crop|krishi|irrigation/.test(corpus);
    case 'skill_training':
      return /skill|training|apprentice|vocational|mudhalvan/.test(corpus);
    case 'micro_business':
      return /micro|vendor|svanidhi|livelihood|self-employment/.test(corpus);
    case 'msme':
      return /msme|entrepreneur|startup|industry|capital subsidy|uyegp|business/.test(corpus);
    case 'women_empowerment':
      return /women|girl child|mahila|magalir|shg|maternity|fuel|ujjwala/.test(corpus);
    case 'disability':
      return /disab|divyang|differently abled|assistive/.test(corpus);
    case 'fisheries':
      return /fish|aquaculture|matsya|marine/.test(corpus);
    case 'animal_husbandry':
      return /animal husbandry|dairy|livestock|goat|cattle|poultry/.test(corpus);
    case 'labour':
      return /labour|labor|worker|construction|bocw|shramik|unorganised/.test(corpus);
    case 'insurance':
      return /insurance|bima|accident/.test(corpus);
    case 'transport':
      return /transport|bus|mobility|travel/.test(corpus);
    case 'sanitation':
      return /sanitation|toilet|water|lpg|solar|utility/.test(corpus);
    case 'disaster_relief':
      return /disaster|flood|cyclone|calamity|relief/.test(corpus);
    default:
      return false;
  }
}

function approxProfileIncomeInr(incomeLevel: UserProfile['incomeLevel']): number | null {
  switch (incomeLevel) {
    case 'none':
      return 0;
    case 'bpl':
      return 100000;
    case 'low':
      return 250000;
    case 'moderate':
      return 600000;
    case 'high':
      return 1200000;
    default:
      return null;
  }
}

/**
 * Full-featured scalable search, filtering, deterministic eligibility checking,
 * ranking, deduplication, and pagination over any size scheme catalogue.
 */
export function searchAndMatchSchemes(
  profile: UserProfile,
  options: MatchOptions = {}
): SchemeSearchResult {
  const startTime = Date.now();
  const catalogue = options.schemes && options.schemes.length > 0 ? options.schemes : ALL_SCHEMES;
  const {
    excludeSchemeIds = [],
    limit = 6,
    offset = 0,
    categoryFilter,
    levelFilter = 'all',
    query = '',
    includeInactive = false,
    includeInstitutions = false
  } = options;

  const combinedText = `${profile.rawTranscript || ''} ${query || ''}`.toLowerCase().trim();
  const queryTokens = extractQueryTokens(combinedText);

  const requestedNeeds: SupportType[] = Array.from(
    new Set([
      ...(profile.supportType && profile.supportType !== 'general' ? [profile.supportType] : []),
      ...(profile.secondarySupportTypes || [])
    ])
  );

  const rawMatches: SchemeMatch[] = [];
  const hasExplicitQuery = Boolean(query && query.trim().length > 0);
  const queryMentions = (re: RegExp) => re.test(combinedText);

  for (const scheme of catalogue) {
    if (excludeSchemeIds.includes(scheme.id)) continue;

    // 1. Lifecycle & Audience Guard (Phase 7 & 5)
    if (!includeInactive && (scheme.lifecycleStatus === 'Inactive or discontinued' || scheme.verificationStatus === 'Inactive or discontinued')) {
      continue;
    }
    if (!includeInstitutions && scheme.audience === 'institution') {
      continue;
    }

    // 2. Category & Level Filters
    if (categoryFilter && categoryFilter !== 'all') {
      const catNorm = `${scheme.category} ${scheme.subcategory || ''}`.toLowerCase();
      if (!catNorm.includes(categoryFilter.toLowerCase())) continue;
    }
    const isCentralScheme = scheme.level.toLowerCase().includes('central');
    if (levelFilter === 'central' && !isCentralScheme) continue;
    if (levelFilter === 'state' && isCentralScheme) continue;

    const { criteria } = scheme;
    let score = 0;
    const reasons: string[] = [];
    const missingDetails: string[] = [];
    const confirmedCriteria: string[] = [];
    const unconfirmedCriteria: string[] = [];
    const disqualificationRisks: string[] = [];

    // 3. Geographic / State Applicability (Hard Exclusion when user's state is known)
    const schemeStates = criteria.applicableStates || scheme.applicableStates || ['All India'];
    const isAllIndia = schemeStates.includes('All India');
    if (profile.state) {
      const stateMatch = isAllIndia || schemeStates.some((s) => s.toLowerCase() === profile.state?.toLowerCase());
      if (!stateMatch) {
        continue; // Hard exclusion: scheme belongs to another state
      }
      if (!isAllIndia) {
        score += 18; // Relevant State scheme for that state resident
        confirmedCriteria.push(`State-specific ${profile.state} welfare scheme`);
        reasons.push(`Dedicated ${profile.state} Government scheme`);
      } else {
        score += 10;
        confirmedCriteria.push(`Central scheme applicable across ${profile.state}`);
        reasons.push(`Applicable nationwide including ${profile.state}`);
      }
    } else if (isAllIndia) {
      score += 6; // Prioritize Central schemes slightly when state is unknown
    } else {
      unconfirmedCriteria.push(`Restricted to ${schemeStates.join(', ')}`);
    }

    // 4. Gender Disqualification
    if (criteria.gender && criteria.gender !== 'all') {
      if (profile.gender && criteria.gender !== profile.gender) {
        continue; // Hard exclusion
      }
      if (profile.gender && criteria.gender === profile.gender) {
        score += 18;
        confirmedCriteria.push(`Gender requirement met (${criteria.gender})`);
        reasons.push(`Designed for ${criteria.gender === 'female' ? 'women / girl' : 'male'} beneficiaries`);
      } else {
        unconfirmedCriteria.push(`Restricted to ${criteria.gender} applicants`);
      }
    }

    // 5. Rural vs Urban Disqualification
    if (criteria.ruralOnly && profile.isRural === false) continue;
    if (criteria.urbanOnly && profile.isRural === true) continue;
    if (criteria.ruralOnly && profile.isRural === true) {
      score += 12;
      confirmedCriteria.push('Rural residency verified');
    } else if (criteria.urbanOnly && profile.isRural === false) {
      score += 12;
      confirmedCriteria.push('Urban residency verified');
    }

    // 6. Age Eligibility Check
    if (profile.age !== null) {
      const minAge = criteria.minAge ?? 0;
      const maxAge = criteria.maxAge ?? 120;
      if (profile.age < minAge || profile.age > maxAge) {
        continue; // Hard exclusion
      }
      if (criteria.minAge !== undefined || criteria.maxAge !== undefined) {
        score += 18;
        confirmedCriteria.push(`Age ${profile.age} is within eligible range (${minAge}–${maxAge} yrs)`);
        reasons.push(`Age (${profile.age} yrs) meets eligibility bracket`);
      }
      if (scheme.id === 'pmjay-ayushman-bharat' && profile.age >= 70) {
        score += 32;
        confirmedCriteria.push('Universal 70+ Senior Ayushman coverage applies irrespective of income');
        reasons.push('70+ senior universal healthcare benefit applies');
      }
    } else if (criteria.minAge !== undefined || criteria.maxAge !== undefined) {
      unconfirmedCriteria.push(`Age verification required (${criteria.minAge ?? 0}–${criteria.maxAge ?? 120} yrs)`);
    }

    // 7. Social Category / Community Check
    if (criteria.casteCategories && criteria.casteCategories.length > 0) {
      if (profile.casteCategory) {
        if (!criteria.casteCategories.includes(profile.casteCategory)) {
          continue; // Hard exclusion when user stated a non-matching social category
        }
        score += 22;
        confirmedCriteria.push(`Community category (${profile.casteCategory.toUpperCase()}) matches`);
        reasons.push(`Supports ${profile.casteCategory.toUpperCase()} applicants`);
      } else {
        missingDetails.push(`Reserved for ${criteria.casteCategories.map((c) => c.toUpperCase()).join(' / ')} category`);
        unconfirmedCriteria.push(`Community certificate (${criteria.casteCategories.map((c) => c.toUpperCase()).join('/')}) verification needed`);
      }
    }

    // 8. Specialized Beneficiary Gates (prevent irrelevant specialized schemes!)
    if (criteria.studentOnly) {
      if (profile.studentStatus === false || (profile.age !== null && profile.age > 38 && !profile.studentStatus)) {
        continue;
      }
      if (profile.studentStatus === true || requestedNeeds.includes('scholarship')) {
        score += 34;
        confirmedCriteria.push('Student education status aligns');
        reasons.push('Matches student educational support profile');
      } else if (!hasExplicitQuery) {
        continue;
      }
    }

    if (criteria.farmerOnly) {
      if (profile.isFarmer === false) continue;
      if (profile.isFarmer === true || requestedNeeds.includes('agriculture')) {
        score += 34;
        confirmedCriteria.push('Agricultural / farmer profile aligns');
        reasons.push('Targets agricultural & farmer beneficiaries');
      } else if (!hasExplicitQuery && !queryMentions(/farm|kisan|crop|agricult|land/)) {
        continue;
      }
    }

    if (criteria.streetVendorOnly) {
      if (profile.isStreetVendor === false) continue;
      if (profile.isStreetVendor === true || requestedNeeds.includes('micro_business')) {
        score += 36;
        confirmedCriteria.push('Street vending profile matches');
        reasons.push('Designed for street vendors & hawkers');
      } else if (!hasExplicitQuery && !queryMentions(/vendor|hawker|thela|cart|svanidhi/)) {
        continue;
      }
    }

    if (criteria.widowOnly) {
      if (profile.isWidow === false) continue;
      if (profile.isWidow === true || profile.familySituation === 'widow') {
        score += 38;
        confirmedCriteria.push('Widow beneficiary status confirmed');
        reasons.push('Dedicated widow support & pension scheme');
      } else if (!hasExplicitQuery && !queryMentions(/widow/)) {
        continue;
      }
    }

    if (criteria.disabilityRequired) {
      if (profile.disabilityStatus === false) continue;
      if (profile.disabilityStatus === true || requestedNeeds.includes('disability')) {
        score += 34;
        confirmedCriteria.push('Disability support criteria align');
        reasons.push('Designed for Persons with Benchmark Disabilities');
        if (criteria.minDisabilityPercentage) {
          if (profile.disabilityPercentage !== undefined && profile.disabilityPercentage !== null) {
            if (profile.disabilityPercentage < criteria.minDisabilityPercentage) {
              disqualificationRisks.push(`Requires ${criteria.minDisabilityPercentage}%+ disability rating`);
              score -= 25;
            } else {
              score += 14;
              confirmedCriteria.push(`${profile.disabilityPercentage}% meets ${criteria.minDisabilityPercentage}% threshold`);
            }
          } else {
            unconfirmedCriteria.push(`Requires ${criteria.minDisabilityPercentage}%+ UDID disability certificate`);
          }
        }
      } else if (!hasExplicitQuery && !queryMentions(/disab|divyang|wheelchair|blind|deaf|udid|spectacle/)) {
        continue;
      }
    }

    if (criteria.fisheriesOnly) {
      if (!requestedNeeds.includes('fisheries') && !queryMentions(/fish|marine|boat|matsya|aquaculture/)) {
        continue;
      }
      score += 35;
      confirmedCriteria.push('Fisheries / marine livelihood focus aligns');
    }

    if (criteria.msmeOrEntrepreneurOnly) {
      if (
        !requestedNeeds.includes('msme') &&
        !requestedNeeds.includes('micro_business') &&
        !queryMentions(/business|msme|enterprise|startup|loan|subsidy|shop|self-employ|self employ|industry|uyegp/)
      ) {
        continue;
      }
      score += 32;
      confirmedCriteria.push('Entrepreneurship / MSME focus aligns');
      reasons.push('Supports micro-enterprise & business setup');
    }

    if (criteria.labourWorkerOnly) {
      if (
        !requestedNeeds.includes('labour') &&
        !requestedNeeds.includes('employment') &&
        !queryMentions(/labour|labor|worker|construction|mazdoor|migrant|unorganised|unorganized/)
      ) {
        continue;
      }
      score += 32;
      confirmedCriteria.push('Worker / labour welfare focus aligns');
    }

    // 9. Income Threshold Evaluation
    const userIncomeInr = approxProfileIncomeInr(profile.incomeLevel);
    if (profile.incomeLevel) {
      if (criteria.maxAnnualIncomeInr && userIncomeInr !== null) {
        if (userIncomeInr <= criteria.maxAnnualIncomeInr) {
          score += 18;
          confirmedCriteria.push(`Income aligns with ≤ ₹${criteria.maxAnnualIncomeInr.toLocaleString('en-IN')}/yr limit`);
          reasons.push(`Income matches scheme limit (≤ ₹${criteria.maxAnnualIncomeInr.toLocaleString('en-IN')}/yr)`);
        } else {
          if (profile.incomeLevel === 'high') continue;
          disqualificationRisks.push(`Verify income does not exceed ₹${criteria.maxAnnualIncomeInr.toLocaleString('en-IN')}/year`);
          score -= 18;
        }
      } else if (criteria.requiresBplOrLowIncome) {
        if (profile.incomeLevel === 'bpl' || profile.incomeLevel === 'none') {
          score += 20;
          confirmedCriteria.push('Meets BPL / low-income threshold');
          reasons.push('Economic criteria matches low-income / BPL household');
        } else if (profile.incomeLevel === 'low') {
          score += 16;
          confirmedCriteria.push('Meets low household income limit');
        } else if (profile.incomeLevel === 'high') {
          if (!(scheme.id === 'pmjay-ayushman-bharat' && profile.age && profile.age >= 70) && scheme.id !== 'sukanya-samriddhi-yojana') {
            continue;
          }
        } else if (profile.incomeLevel === 'moderate') {
          disqualificationRisks.push('Scheme targets low-income / BPL households; check exact state income limit');
          score -= 15;
        }
      }
    } else if (criteria.requiresBplOrLowIncome || criteria.maxAnnualIncomeInr) {
      missingDetails.push('Household income certificate / BPL verification needed');
      unconfirmedCriteria.push('Valid Income Certificate or Ration Card required');
    }

    // 10. Housing Condition Check
    if (criteria.housingConditionRequired && profile.housingType) {
      if (profile.housingType === 'kutcha' || profile.housingType === 'homeless') {
        score += 22;
        confirmedCriteria.push(`Dwelling status (${profile.housingType}) matches housing grant criteria`);
        reasons.push(`Housing condition (${profile.housingType}) qualifies`);
      } else if (profile.housingType === 'pucca') {
        disqualificationRisks.push('Pucca house owners are typically excluded from fresh housing grants');
        score -= 28;
      }
    }

    // 11. Multi-Need Support Matching
    let matchedNeedCount = 0;
    for (const need of requestedNeeds) {
      if (doesSupportTypeMatchScheme(need, scheme)) {
        matchedNeedCount++;
      }
    }
    if (matchedNeedCount > 0) {
      score += 52 + (matchedNeedCount - 1) * 18;
      reasons.push(`Directly addresses ${scheme.category}`);
    }

    // Specialized niche profession/military exclusions unless user mentions them
    const schemeTitleLower = scheme.name.toLowerCase();
    if (
      (/\b(?:ex-servicemen|ex servicemen|affdf|kendriya sainik)\b/.test(schemeTitleLower) &&
        !queryMentions(/army|navy|air force|ex-servicemen|sainik|defence|veteran|military/)) ||
      (/\b(?:law graduate|advocate|journalist)\b/.test(schemeTitleLower) &&
        !queryMentions(/law|advocate|lawyer|journalist|press|media/))
    ) {
      continue;
    }

    // 12. Natural-Language Keyword Retrieval & Relevance Scoring
    if (queryTokens.length > 0) {
      const titleLower = `${scheme.name} ${(scheme.alternativeNames || []).join(' ')}`.toLowerCase();
      const tagsLower = `${scheme.category} ${scheme.subcategory || ''} ${(scheme.searchKeywords || []).join(' ')}`.toLowerCase();
      const bodyLower = `${scheme.eligibilitySummary} ${scheme.benefit}`.toLowerCase();

      let tokenScore = 0;
      let titleHits = 0;
      let tagHits = 0;
      for (const tok of queryTokens) {
        if (titleLower.includes(tok)) {
          tokenScore += 14;
          titleHits++;
        } else if (tagsLower.includes(tok)) {
          tokenScore += 8;
          tagHits++;
        } else if (bodyLower.includes(tok)) {
          tokenScore += 3;
        }
      }
      // Require meaningful semantic density if relying primarily on text match
      score += Math.min(tokenScore, 45);
      if (titleHits > 0 || tagHits >= 2) {
        reasons.push(`Matches search terms in ${scheme.category}`);
      }
    }

    // 13. Verification Quality Weight (prioritize verified schemes over unverified when scores tie)
    if (scheme.verificationStatus === 'Verified against official source') {
      score += 18;
    } else if (scheme.verificationStatus === 'Partially verified') {
      score += 6;
    }

    // Avoid surfacing completely irrelevant low-signal entries across 2,000+ records
    const minThreshold = hasExplicitQuery ? 16 : 32;
    if (score < minThreshold) continue;

    // 14. Defensible Civic Status Label
    let status: MatchStatus = 'More information needed';
    if (
      score >= 72 &&
      disqualificationRisks.length === 0 &&
      missingDetails.length <= 1
    ) {
      status = 'Likely compatible with available criteria';
    } else if (score >= 48) {
      status = 'Potential match';
    } else {
      status = 'More information needed';
    }

    if (reasons.length === 0) {
      reasons.push(`Relevant under ${scheme.category} (${scheme.level})`);
    }

    rawMatches.push({
      scheme,
      score,
      status,
      reasons: Array.from(new Set(reasons)).slice(0, 4),
      missingDetails: Array.from(new Set(missingDetails)).slice(0, 3),
      confirmedCriteria: Array.from(new Set(confirmedCriteria)).slice(0, 4),
      unconfirmedCriteria: Array.from(new Set(unconfirmedCriteria)).slice(0, 3),
      disqualificationRisks: Array.from(new Set(disqualificationRisks)).slice(0, 2)
    });
  }

  // Sort descending by score, breaking ties by verification status
  const verRank = (s: Scheme) =>
    s.verificationStatus === 'Verified against official source'
      ? 3
      : s.verificationStatus === 'Partially verified'
      ? 2
      : 1;

  rawMatches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return verRank(b.scheme) - verRank(a.scheme);
  });

  // Deduplicate by normalized title to guarantee zero near-duplicate cards
  const dedupedMatches: SchemeMatch[] = [];
  const seenTitles = new Set<string>();
  const facets: SearchFacetCounts = {
    centralCount: 0,
    stateUtCount: 0,
    verifiedCount: 0,
    partiallyVerifiedCount: 0,
    unverifiedCount: 0,
    topCategories: []
  };
  const catCounter: Record<string, number> = {};

  for (const m of rawMatches) {
    const tKey = normalizeTitleKey(m.scheme.name);
    if (seenTitles.has(tKey)) continue;
    seenTitles.add(tKey);
    dedupedMatches.push(m);

    if (m.scheme.level.toLowerCase().includes('central')) facets.centralCount++;
    else facets.stateUtCount++;

    if (m.scheme.verificationStatus === 'Verified against official source') facets.verifiedCount++;
    else if (m.scheme.verificationStatus === 'Partially verified') facets.partiallyVerifiedCount++;
    else facets.unverifiedCount++;

    catCounter[m.scheme.category] = (catCounter[m.scheme.category] || 0) + 1;
  }

  facets.topCategories = Object.entries(catCounter)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  const safeOffset = Math.max(0, offset);
  const safeLimit = Math.max(1, limit);
  const paged = dedupedMatches.slice(safeOffset, safeOffset + safeLimit);

  return {
    matches: paged,
    totalMatched: dedupedMatches.length,
    offset: safeOffset,
    limit: safeLimit,
    hasMore: safeOffset + paged.length < dedupedMatches.length,
    searchTimeMs: Date.now() - startTime,
    catalogueSize: catalogue.length,
    facets
  };
}

/**
 * Backward-compatible synchronous helper returning top ranked SchemeMatch[]
 */
export function matchSchemes(
  profile: UserProfile,
  options: MatchOptions = {}
): SchemeMatch[] {
  return searchAndMatchSchemes(profile, {
    limit: 5,
    ...options
  }).matches;
}

/**
 * Generates a practical, personalized application plan comparing available vs needed documents
 */
export function generateActionPlan(scheme: Scheme, profile: UserProfile): ActionPlan {
  const availableDocsLower = (profile.documentsAvailable || []).map((d) => d.toLowerCase());

  const documentsToCollect = (scheme.requiredDocuments || []).map((doc) => {
    const docLower = doc.name.toLowerCase();
    const likelyHas =
      (docLower.includes('aadhaar') && (availableDocsLower.some((d) => d.includes('aadhaar')) || availableDocsLower.length > 0)) ||
      (docLower.includes('ration') && (profile.existingBenefits.includes('ration-card') || availableDocsLower.some((d) => d.includes('ration')))) ||
      (docLower.includes('bank') && availableDocsLower.some((d) => d.includes('bank') || d.includes('passbook'))) ||
      (docLower.includes('land') && (availableDocsLower.some((d) => d.includes('land') || d.includes('patta')) || profile.isFarmer)) ||
      (docLower.includes('disability') && availableDocsLower.some((d) => d.includes('disability') || d.includes('udid')));

    return {
      name: doc.name,
      nameHindi: doc.nameHindi || doc.name,
      mandatory: doc.mandatory,
      description: doc.description,
      status: likelyHas ? ('have' as const) : ('need' as const)
    };
  });

  const eligibilityDetailsToConfirm: string[] = [];
  if (profile.age === null) {
    eligibilityDetailsToConfirm.push('Official age verification document (Voter ID, Birth certificate or Aadhaar)');
  }
  if (!profile.incomeLevel || profile.incomeLevel === 'low') {
    eligibilityDetailsToConfirm.push('Valid Income Certificate (Aay Praman Patra) under scheme threshold');
  }
  if (scheme.criteria.farmerOnly && !profile.landHolding) {
    eligibilityDetailsToConfirm.push('Revenue Record / Patta / Khatauni verification at local Tehsil / VAO');
  }
  if (scheme.criteria.disabilityRequired) {
    eligibilityDetailsToConfirm.push('Government Medical Board / UDID Disability Certificate with benchmark rating');
  }
  if (scheme.criteria.widowOnly && !profile.isWidow) {
    eligibilityDetailsToConfirm.push('Official Death Certificate of spouse from Municipality / Gram Panchayat');
  }
  if (scheme.criteria.casteCategories && scheme.criteria.casteCategories.length > 0 && !profile.casteCategory) {
    eligibilityDetailsToConfirm.push(`Community / Caste Certificate confirming ${scheme.criteria.casteCategories.map(c => c.toUpperCase()).join('/')} status`);
  }

  const stateName = profile.state || 'your local district';

  let step3Description = `Apply via ${scheme.officialPortalUrl} or visit your nearest Common Service Centre (CSC) / e-Sevai in ${stateName}.`;
  let step3Hindi = `${scheme.officialPortalUrl} पर ऑनलाइन या ${stateName} में नजदीकी जन सेवा केंद्र (CSC) में आवेदन जमा करें।`;

  if (scheme.id.includes('pm-kisan')) {
    step3Description = 'Apply online at pmkisan.gov.in under "New Farmer Registration" or at your local Agriculture Department / CSC.';
    step3Hindi = 'pmkisan.gov.in पर "New Farmer Registration" के जरिए या नजदीकी कृषि विभाग / सीएससी में पंजीकरण करें।';
  } else if (scheme.id.includes('ayushman')) {
    step3Description = 'Check eligibility on beneficiary.nha.gov.in or visit the Ayushman Helpdesk at your nearest empaneled hospital.';
    step3Hindi = 'beneficiary.nha.gov.in पर आयुष्मान कार्ड बनाएं या नजदीकी सरकारी/पैनलबद्ध अस्पताल में आयुष्मान मित्र से संपर्क करें।';
  } else if (scheme.id.includes('cmchis')) {
    step3Description = 'Verify Income Certificate and apply at your Tamil Nadu District Collectorate CMCHIS Kiosk or Medical College Helpdesk.';
    step3Hindi = 'आय प्रमाण पत्र के साथ तमिलनाडु जिला कलेक्टर कार्यालय में CMCHIS कियोस्क पर कार्ड बनवाएं।';
  } else if (scheme.id.includes('pudhumai') || scheme.id.includes('pudhalvan')) {
    step3Description = 'Submit your EMIS School ID & Aadhaar to your college Nodal Officer for registration on https://umis.tn.gov.in/.';
    step3Hindi = 'अपने कॉलेज के नोडल अधिकारी को स्कूल EMIS आईडी और आधार जमा कर umis.tn.gov.in पर पंजीकरण कराएं।';
  }

  const orderedSteps: ActionPlanStep[] = [
    {
      stepNumber: 1,
      title: 'Assemble Core Documents',
      titleHindi: 'आवश्यक दस्तावेज एकत्रित करें',
      description: 'Gather original Aadhaar Card, active Bank Passbook (NPCI/DBT enabled), passport photographs, and family ration card.',
      descriptionHindi: 'मूल आधार कार्ड, बैंक पासबुक (डीबीटी लिंक), पासपोर्ट साइज फोटो और राशन कार्ड एकत्रित करें।',
      timeline: 'Day 1'
    },
    {
      stepNumber: 2,
      title: 'Obtain Local Verifications',
      titleHindi: 'स्थानीय प्रमाण पत्र प्राप्त करें',
      description: `Visit local Tehsil / VAO / e-Sevai / Gram Panchayat in ${stateName} for any pending Income, Community, or Land certificates.`,
      descriptionHindi: `${stateName} में स्थानीय तहसील / ग्राम पंचायत / ई-सेवा केंद्र से आय, जाति या भूमि प्रमाण पत्र तैयार कराएं।`,
      timeline: 'Days 2–4'
    },
    {
      stepNumber: 3,
      title: 'Submit Application & Complete e-KYC',
      titleHindi: 'आवेदन जमा करें और ई-केवाईसी पूर्ण करें',
      description: step3Description,
      descriptionHindi: step3Hindi,
      timeline: 'Days 5–7'
    },
    {
      stepNumber: 4,
      title: 'Verification & Direct Benefit Transfer',
      titleHindi: 'सत्यापन और बैंक खाते में भुगतान',
      description: 'Keep your tracking slip / acknowledgement number safe. Approved benefits are disbursed directly via DBT.',
      descriptionHindi: 'अपनी आवेदन रसीद संभाल कर रखें। स्वीकृति के उपरांत लाभ सीधे बैंक खाते में भेजा जाएगा।',
      timeline: '2–4 Weeks'
    }
  ];

  let portalHostname = 'gov.in';
  try {
    portalHostname = new URL(scheme.officialPortalUrl).hostname;
  } catch {
    portalHostname = scheme.officialPortalUrl;
  }

  const offlineOffice = `${stateName} District Office / e-Sevai / Common Service Centre (CSC) / Gram Panchayat`;
  const offlineOfficeHindi = `${stateName} जिला कार्यालय / जन सेवा केंद्र (CSC) / ग्राम पंचायत`;

  const warnings: string[] = [
    'HAQ checks eligibility criteria compatibility only — official approval is determined by the implementing government department.',
    'Do not pay any unauthorized middlemen for government welfare registration.'
  ];
  if (scheme.verificationStatus && scheme.verificationStatus !== 'Verified against official source') {
    warnings.unshift(
      `Verification Note (${scheme.verificationStatus}): Please confirm latest guidelines on ${portalHostname} before submitting documents.`
    );
  }

  return {
    scheme,
    userProfile: profile,
    documentsToCollect,
    eligibilityDetailsToConfirm,
    officeAndPortal: {
      portalName: portalHostname,
      portalUrl: scheme.officialPortalUrl,
      offlineOffice,
      offlineOfficeHindi
    },
    orderedSteps,
    warningsAndLimitations: warnings,
    immediateNextAction: scheme.urgentAction,
    immediateNextActionHindi: scheme.applicationMethodHindi || scheme.urgentAction,
    generatedAt: new Date().toISOString(),
    isAiGenerated: false,
    aiProvider: 'Local'
  };
}
