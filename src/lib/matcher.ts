import {
  Scheme,
  UserProfile,
  SchemeMatch,
  MatchStatus,
  ActionPlan,
  ActionPlanStep
} from './types';
import rawSchemes from '../data/schemes.json';

export const ALL_SCHEMES: Scheme[] = rawSchemes as Scheme[];

export interface MatchOptions {
  excludeSchemeIds?: string[];
  limit?: number;
  categoryFilter?: string;
}

/**
 * Dynamic, criteria-based welfare scheme matching engine.
 * Evaluates citizen circumstances against real government scheme rules.
 */
export function matchSchemes(
  profile: UserProfile,
  options: MatchOptions = {}
): SchemeMatch[] {
  const matches: SchemeMatch[] = [];
  const { excludeSchemeIds = [], limit = 3, categoryFilter } = options;

  for (const scheme of ALL_SCHEMES) {
    if (excludeSchemeIds.includes(scheme.id)) {
      continue;
    }

    if (categoryFilter && !scheme.category.toLowerCase().includes(categoryFilter.toLowerCase())) {
      continue;
    }

    let score = 0;
    const reasons: string[] = [];
    const missingDetails: string[] = [];
    const confirmedCriteria: string[] = [];
    const unconfirmedCriteria: string[] = [];
    const disqualificationRisks: string[] = [];

    const { criteria } = scheme;

    // --- Hard Disqualification Checks ---
    // 1. Gender Disqualification
    if (criteria.gender && criteria.gender !== 'all' && profile.gender) {
      if (criteria.gender !== profile.gender) {
        // Hard exclusion: e.g. male applicant for widow/women scheme
        continue;
      }
      score += 20;
      confirmedCriteria.push(`Gender requirement met (${criteria.gender})`);
      reasons.push(`Target gender aligns with scheme focus (${criteria.gender})`);
    } else if (criteria.gender && criteria.gender !== 'all' && !profile.gender) {
      if (criteria.widowOnly) {
        if (!profile.isWidow && profile.familySituation !== 'widow') {
          continue;
        }
      }
    }

    // 2. Rural vs Urban Disqualification
    if (criteria.ruralOnly && profile.isRural === false) {
      // Disqualified from rural-only scheme
      continue;
    }
    if (criteria.urbanOnly && profile.isRural === true) {
      // Disqualified from urban-only scheme
      continue;
    }
    if (criteria.ruralOnly && profile.isRural === true) {
      score += 15;
      confirmedCriteria.push('Rural residency confirmed for rural development scheme');
      reasons.push('Location aligns with rural area focus');
    }
    if (criteria.urbanOnly && profile.isRural === false) {
      score += 15;
      confirmedCriteria.push('Urban residency confirmed for municipal scheme');
      reasons.push('Location aligns with urban area focus');
    }

    // 3. Occupation / Specialized Category Exclusions
    if (criteria.studentOnly) {
      if (profile.studentStatus === false || (profile.age !== null && profile.age > 40 && !profile.studentStatus)) {
        continue;
      }
      if (profile.studentStatus === true) {
        score += 35;
        confirmedCriteria.push('Student enrollment status verified');
        reasons.push('Student education profile matches target beneficiary');
      } else {
        missingDetails.push('Student enrollment / college admission proof needed');
      }
    }

    if (criteria.farmerOnly) {
      if (profile.isFarmer === false || (profile.occupation && !profile.occupation.toLowerCase().includes('farm') && !profile.isFarmer)) {
        continue;
      }
      if (profile.isFarmer === true) {
        score += 35;
        confirmedCriteria.push('Farming / agricultural background confirmed');
        reasons.push('Agricultural profile matches farmer welfare criteria');
      } else {
        missingDetails.push('Cultivable land record / farmer registration proof needed');
      }
    }

    if (criteria.streetVendorOnly) {
      if (profile.isStreetVendor === false || (profile.occupation && !profile.occupation.toLowerCase().includes('vendor') && !profile.isStreetVendor)) {
        continue;
      }
      if (profile.isStreetVendor === true) {
        score += 40;
        confirmedCriteria.push('Street vendor vending activity confirmed');
        reasons.push('Urban street vending profile matches PM SVANidhi criteria');
      } else {
        missingDetails.push('Municipal vending certificate / LoR needed');
      }
    }

    if (criteria.widowOnly) {
      if (profile.isWidow === false) {
        continue;
      }
      if (profile.isWidow === true || profile.familySituation === 'widow') {
        score += 40;
        confirmedCriteria.push('Widow status confirmed');
        reasons.push('Widow welfare assistance aligns with applicant circumstance');
      } else {
        missingDetails.push('Husband death certificate required for confirmation');
      }
    }

    if (criteria.disabilityRequired) {
      if (profile.disabilityStatus === false) {
        continue;
      }
      if (profile.disabilityStatus === true) {
        score += 35;
        confirmedCriteria.push('Benchmark disability status identified');
        reasons.push('Divyangjan assistance aligns with disability profile');

        if (criteria.minDisabilityPercentage) {
          if (profile.disabilityPercentage !== undefined && profile.disabilityPercentage !== null) {
            if (profile.disabilityPercentage < criteria.minDisabilityPercentage) {
              disqualificationRisks.push(`Scheme requires ${criteria.minDisabilityPercentage}%+ benchmark disability`);
              score -= 20;
            } else {
              score += 15;
              confirmedCriteria.push(`${profile.disabilityPercentage}% disability meets ${criteria.minDisabilityPercentage}% threshold`);
            }
          } else {
            unconfirmedCriteria.push(`Medical board UDID rating must be at least ${criteria.minDisabilityPercentage}%`);
          }
        }
      } else {
        missingDetails.push('Disability certificate (UDID / CMO) verification needed');
      }
    }

    // --- Intent & Domain Relevance ---
    if (profile.supportType) {
      const cat = scheme.category.toLowerCase();
      const st = profile.supportType;
      if (
        (st === 'pension' && cat.includes('pension')) ||
        (st === 'healthcare' && (cat.includes('health') || cat.includes('hospital'))) ||
        (st === 'housing' && cat.includes('housing')) ||
        (st === 'ration' && (cat.includes('food') || cat.includes('nutrition'))) ||
        (st === 'employment' && (cat.includes('employment') || cat.includes('livelihood'))) ||
        (st === 'scholarship' && (cat.includes('scholarship') || cat.includes('education'))) ||
        (st === 'agriculture' && (cat.includes('agriculture') || cat.includes('farmer'))) ||
        (st === 'skill_training' && (cat.includes('skill') || cat.includes('apprenticeship'))) ||
        (st === 'micro_business' && (cat.includes('micro') || cat.includes('vendor') || cat.includes('livelihood'))) ||
        (st === 'women_empowerment' && (cat.includes('women') || cat.includes('fuel'))) ||
        (st === 'disability' && cat.includes('disability'))
      ) {
        score += 35;
        reasons.push(`Directly addresses requested support for ${scheme.category}`);
      }
    }

    // --- Age Range Evaluation ---
    if (profile.age !== null) {
      const minAge = criteria.minAge ?? 0;
      const maxAge = criteria.maxAge ?? 120;

      if (profile.age >= minAge && profile.age <= maxAge) {
        score += 25;
        confirmedCriteria.push(`Age ${profile.age} is within eligible bracket (${minAge}–${maxAge} yrs)`);
        reasons.push(`Age eligibility matches (${profile.age} years within eligible range of ${minAge}+)`);

        // Special 70+ Universal Ayushman check
        if (scheme.id === 'pmjay-ayushman-bharat' && profile.age >= 70) {
          score += 30;
          confirmedCriteria.push('Universal 70+ Senior Ayushman Vay Vandana coverage applies irrespective of income');
          reasons.push('Universal 70+ senior citizen healthcare cover applies without income barrier');
        }
      } else {
        // Disqualified if outside hard age requirement
        continue;
      }
    } else {
      unconfirmedCriteria.push('Official age verification document required');
    }

    // --- State / Geographic Applicability ---
    if (profile.state) {
      const applicable =
        criteria.applicableStates?.includes('All India') ||
        criteria.applicableStates?.some(
          (s) => s.toLowerCase() === profile.state?.toLowerCase()
        );

      if (applicable) {
        score += 15;
        confirmedCriteria.push(`Active state implementation in ${profile.state}`);
        reasons.push(`Location matches (Active implementation in ${profile.state})`);
      } else {
        score -= 25;
        disqualificationRisks.push(`Scheme may not be active in ${profile.state}`);
      }
    } else {
      unconfirmedCriteria.push('State of residence confirmation needed for state-specific quotas');
    }

    // --- Income Level & Economic Criteria ---
    if (profile.incomeLevel) {
      if (criteria.requiresBplOrLowIncome) {
        if (profile.incomeLevel === 'bpl' || profile.incomeLevel === 'none') {
          score += 25;
          confirmedCriteria.push('Meets Below Poverty Line (BPL) economic threshold');
          reasons.push('Economic criteria matches below poverty line requirement');
        } else if (profile.incomeLevel === 'low') {
          score += 20;
          confirmedCriteria.push('Meets low household income requirement');
          reasons.push('Household income is within low-income eligibility limits');
        } else if (profile.incomeLevel === 'moderate') {
          if (scheme.id === 'pmjay-ayushman-bharat' && profile.age && profile.age >= 70) {
            score += 20;
            // 70+ has no income barrier
          } else if (scheme.id === 'sukanya-samriddhi-yojana' || scheme.id === 'pmkvy-skill-training' || scheme.id === 'adip-scheme-assistive-devices') {
            score += 10;
          } else {
            score -= 20;
            disqualificationRisks.push('Household income exceeds standard BPL threshold; may require income certificate verification');
            missingDetails.push('Income certificate required to verify official threshold');
          }
        } else if (profile.incomeLevel === 'high') {
          if (scheme.id !== 'sukanya-samriddhi-yojana' && !(scheme.id === 'pmjay-ayushman-bharat' && profile.age && profile.age >= 70)) {
            continue; // Exclude from BPL schemes if high income
          }
        }
      }
    } else {
      if (criteria.requiresBplOrLowIncome) {
        unconfirmedCriteria.push('BPL Card or valid Income Certificate must be verified at Tehsil / CSC');
        missingDetails.push('Income status verification needed (BPL / Low Income)');
      }
    }

    // --- Housing Condition Check ---
    if (criteria.housingConditionRequired && profile.housingType) {
      if (profile.housingType === 'kutcha' || profile.housingType === 'homeless') {
        score += 20;
        confirmedCriteria.push(`Dwelling condition (${profile.housingType}) meets pucca house assistance criteria`);
        reasons.push(`Housing condition (${profile.housingType}) qualifies for housing grant`);
      } else if (profile.housingType === 'pucca') {
        disqualificationRisks.push('Households owning a pucca house are generally ineligible for fresh housing grants');
        score -= 30;
      }
    }

    // --- Target Beneficiary Group Alignment ---
    if (profile.familySituation) {
      if (criteria.targetGroup?.includes(profile.familySituation)) {
        score += 15;
        confirmedCriteria.push(`Target beneficiary group aligns with ${profile.familySituation}`);
        reasons.push(`Target beneficiary group aligns with ${profile.familySituation}`);
      }
    }

    // --- Existing Benefits & Exclusions ---
    if (scheme.exclusions && scheme.exclusions.length > 0) {
      for (const exc of scheme.exclusions) {
        if (exc.toLowerCase().includes('civil service') || exc.toLowerCase().includes('government employee')) {
          disqualificationRisks.push('Must not be receiving another government service pension');
        }
        if (exc.toLowerCase().includes('income tax')) {
          disqualificationRisks.push('Must not be an income tax payer in the previous assessment year');
        }
      }
    }

    // --- Match Status Determination ---
    let status: MatchStatus = 'More information needed';
    if (score >= 70) {
      status = 'Likely compatible with available criteria';
    } else if (score >= 45) {
      status = 'Potential match';
    } else if (score >= 20) {
      status = 'More information needed';
    } else {
      status = 'Not matched based on available information';
    }

    if (score >= 20) {
      matches.push({
        scheme,
        score,
        status,
        reasons: reasons.slice(0, 4),
        missingDetails: missingDetails.slice(0, 3),
        confirmedCriteria: confirmedCriteria.slice(0, 4),
        unconfirmedCriteria: unconfirmedCriteria.slice(0, 3),
        disqualificationRisks: disqualificationRisks.slice(0, 2)
      });
    }
  }

  // Sort descending by calculated score
  matches.sort((a, b) => b.score - a.score);

  return matches.slice(0, limit);
}

/**
 * Generates a practical, personalized application plan comparing available vs needed documents
 */
export function generateActionPlan(scheme: Scheme, profile: UserProfile): ActionPlan {
  const availableDocsLower = (profile.documentsAvailable || []).map((d) => d.toLowerCase());

  // Compare required documents against available documents
  const documentsToCollect = scheme.requiredDocuments.map((doc) => {
    const docLower = doc.name.toLowerCase();
    const likelyHas =
      (docLower.includes('aadhaar') && (availableDocsLower.some((d) => d.includes('aadhaar')) || availableDocsLower.length > 0)) ||
      (docLower.includes('ration') && (profile.existingBenefits.includes('ration-card') || availableDocsLower.some((d) => d.includes('ration')))) ||
      (docLower.includes('bank') && availableDocsLower.some((d) => d.includes('bank') || d.includes('passbook'))) ||
      (docLower.includes('land') && (availableDocsLower.some((d) => d.includes('land') || d.includes('patta')) || profile.isFarmer)) ||
      (docLower.includes('disability') && availableDocsLower.some((d) => d.includes('disability') || d.includes('udid')));

    return {
      name: doc.name,
      nameHindi: doc.nameHindi,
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
    eligibilityDetailsToConfirm.push('Valid Income Certificate (Aay Praman Patra) under state threshold');
  }
  if (scheme.criteria.farmerOnly && !profile.landHolding) {
    eligibilityDetailsToConfirm.push('Revenue Record / Khatauni Jamabandi verification at Tehsil / Patwari');
  }
  if (scheme.criteria.disabilityRequired) {
    eligibilityDetailsToConfirm.push('Government Medical Board / UDID Disability Certificate with benchmark rating');
  }
  if (scheme.criteria.widowOnly && !profile.isWidow) {
    eligibilityDetailsToConfirm.push('Official Death Certificate of spouse from Municipality / Gram Panchayat');
  }

  const stateName = profile.state || 'your local district';

  let step3Description = `Apply directly via ${scheme.officialPortalUrl} or visit your nearest Common Service Centre (CSC) in ${stateName}.`;
  let step3Hindi = `${scheme.officialPortalUrl} पर ऑनलाइन या ${stateName} में नजदीकी जन सेवा केंद्र (CSC) में आवेदन जमा करें।`;

  if (scheme.id.includes('pm-kisan')) {
    step3Description = 'Apply online at pmkisan.gov.in under "New Farmer Registration" or at your local Agriculture Department / CSC.';
    step3Hindi = 'pmkisan.gov.in पर "New Farmer Registration" के जरिए या नजदीकी कृषि विभाग / सीएससी में पंजीकरण करें।';
  } else if (scheme.id.includes('ayushman')) {
    step3Description = 'Check eligibility on beneficiary.nha.gov.in or visit the Ayushman Helpdesk at your nearest empaneled hospital.';
    step3Hindi = 'beneficiary.nha.gov.in पर आयुष्मान कार्ड बनाएं या नजदीकी सरकारी/पैनलबद्ध अस्पताल में आयुष्मान मित्र से संपर्क करें।';
  } else if (scheme.id.includes('pmayg')) {
    step3Description = 'Submit your household details to your Gram Panchayat Secretary for geo-tagged registration on AwaasSoft.';
    step3Hindi = 'ग्राम पंचायत सचिव को दस्तावेज दें ताकि आवास-सॉफ्ट (AwaasSoft) पर पंजीकरण व जियो-टैगिंग की जा सके।';
  } else if (scheme.id.includes('svanidhi')) {
    step3Description = 'Apply online at pmsvanidhi.mohua.gov.in or through any nationalized commercial bank branch.';
    step3Hindi = 'pmsvanidhi.mohua.gov.in पर ऑनलाइन या किसी भी राष्ट्रीयकृत बैंक शाखा में आवेदन करें।';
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
      description: `Visit local Tehsil / Gram Panchayat or CSC in ${stateName} for any pending Income / Land / Caste certificate.`,
      descriptionHindi: `${stateName} में स्थानीय तहसील या ग्राम पंचायत से आय / भूमि / जाति प्रमाण पत्र तैयार कराएं।`,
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
      title: 'Inspection & Direct Benefit Transfer',
      titleHindi: 'सत्यापन और बैंक खाते में भुगतान',
      description: 'Keep your tracking slip / application acknowledgement number safe. Benefits will be disbursed directly via DBT.',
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

  const offlineOffice = `${stateName} District Office / Common Service Centre (CSC) / Gram Panchayat`;
  const offlineOfficeHindi = `${stateName} जिला कार्यालय / जन सेवा केंद्र (CSC) / ग्राम पंचायत`;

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
    warningsAndLimitations: [
      'Savings bank account must be seeded with Aadhaar (NPCI mapped) to receive Direct Benefit Transfer (DBT).',
      'Never pay unauthorized intermediaries. Official government application forms at Gram Panchayat/BDO are free.',
      'This guidance is based on locally available scheme data; final approval rests solely with the designated government authority.'
    ],
    immediateNextAction: scheme.urgentAction || `Visit your nearest Common Service Centre (CSC) in ${stateName} with your Aadhaar and Bank Passbook.`,
    immediateNextActionHindi: 'आज ही अपने आधार कार्ड और बैंक पासबुक की प्रति तैयार करें और नजदीकी जन सेवा केंद्र (CSC) जाएं।',
    generatedAt: new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  };
}
