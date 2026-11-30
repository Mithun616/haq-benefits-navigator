import { Scheme, UserProfile, SchemeMatch, MatchStatus, ActionPlan, ActionPlanStep } from './types';
import rawSchemes from '../data/schemes.json';

export const ALL_SCHEMES: Scheme[] = rawSchemes as Scheme[];

export function matchSchemes(profile: UserProfile): SchemeMatch[] {
  const matches: SchemeMatch[] = [];

  for (const scheme of ALL_SCHEMES) {
    let score = 0;
    const reasons: string[] = [];
    const missingDetails: string[] = [];

    const { criteria } = scheme;

    // 1. Direct Support Type Match (High Intent Weight)
    if (profile.supportType) {
      if (
        (profile.supportType === 'pension' && scheme.category.toLowerCase().includes('pension')) ||
        (profile.supportType === 'healthcare' && scheme.category.toLowerCase().includes('health')) ||
        (profile.supportType === 'housing' && scheme.category.toLowerCase().includes('housing')) ||
        (profile.supportType === 'ration' && scheme.category.toLowerCase().includes('food')) ||
        (profile.supportType === 'employment' && scheme.category.toLowerCase().includes('employment')) ||
        (profile.supportType === 'scholarship' && scheme.category.toLowerCase().includes('scholarship')) ||
        (profile.supportType === 'disability' && scheme.category.toLowerCase().includes('disability'))
      ) {
        score += 35;
        reasons.push(`Target support aligns with ${scheme.category}`);
      }
    }

    // 2. Age Check
    if (profile.age !== null) {
      const minAge = criteria.minAge ?? 0;
      const maxAge = criteria.maxAge ?? 120;

      if (profile.age >= minAge && profile.age <= maxAge) {
        score += 30;
        reasons.push(`Age requirement matches (${profile.age} years within eligible range of ${minAge}+)`);
      } else {
        // Incompatible age
        score -= 50;
      }
    } else {
      missingDetails.push('Exact age verification needed');
    }

    // 3. Location / State Check
    if (profile.state) {
      const isStateApplicable =
        criteria.applicableStates?.includes('All India') ||
        criteria.applicableStates?.some(
          (s) => s.toLowerCase() === profile.state?.toLowerCase()
        );

      if (isStateApplicable) {
        score += 15;
        reasons.push(`Location matches (Active implementation in ${profile.state})`);
      } else {
        score -= 20;
      }
    } else {
      missingDetails.push('State of residence confirmation needed');
    }

    // 4. Income Level Check
    if (profile.incomeLevel) {
      if (criteria.requiresBplOrLowIncome) {
        if (profile.incomeLevel === 'bpl') {
          score += 25;
          reasons.push('Meets below-poverty-line (BPL) economic qualification');
        } else if (profile.incomeLevel === 'low') {
          score += 20;
          reasons.push('Low household income condition matches requirement');
        } else if (profile.incomeLevel === 'moderate') {
          // Some schemes (like Ayushman for 70+) allow moderate income
          if (scheme.id === 'pmjay-ayushman-bharat' && profile.age && profile.age >= 70) {
            score += 20;
            reasons.push('Ayushman Vay Vandana covers 70+ seniors irrespective of income');
          } else {
            score -= 10;
            missingDetails.push('Income limit proof or certificate required');
          }
        } else if (profile.incomeLevel === 'high') {
          score -= 40;
        }
      }
    } else {
      missingDetails.push('Income condition verification needed (BPL / Low Income Certificate)');
    }

    // 5. Disability Condition
    if (criteria.disabilityRequired) {
      if (profile.disabilityStatus === true) {
        score += 35;
        reasons.push('Benchmark disability status identified (40%+ UDID required)');
      } else if (profile.disabilityStatus === false) {
        score -= 50; // Incompatible
      } else {
        missingDetails.push('Disability / UDID certificate status needs confirmation');
      }
    }

    // 6. Family Situation & Gender
    if (criteria.gender && profile.gender) {
      if (criteria.gender === profile.gender) {
        score += 15;
        reasons.push(`Target gender requirement matches (${criteria.gender})`);
      } else {
        score -= 40;
      }
    }

    if (profile.familySituation) {
      if (criteria.targetGroup?.includes(profile.familySituation)) {
        score += 15;
        reasons.push(`Target beneficiary group aligns with ${profile.familySituation}`);
      }
    }

    // 7. Existing Benefits Check (e.g. no existing pension for IGNOAPS)
    if (criteria.existingBenefitsAllowed?.includes('no-pension')) {
      if (profile.existingBenefits.includes('no-pension')) {
        score += 15;
        reasons.push('Confirmed not receiving any other government pension');
      } else if (profile.existingBenefits.includes('has-pension')) {
        score -= 40;
      }
    }

    // Determine status
    let status: MatchStatus = 'More information needed';
    if (score >= 65) {
      status = 'Likely eligible';
    } else if (score >= 35) {
      status = 'May be eligible';
    } else {
      status = 'More information needed';
    }

    // Filter out completely disqualified schemes
    if (score > 10) {
      matches.push({
        scheme,
        score,
        status,
        reasons: reasons.slice(0, 4),
        missingDetails: missingDetails.slice(0, 3)
      });
    }
  }

  // Sort descending by score
  matches.sort((a, b) => b.score - a.score);

  // Return top matches (minimum 2, up to 4)
  return matches.slice(0, 4);
}

export function generateActionPlan(scheme: Scheme, profile: UserProfile): ActionPlan {
  // Map documents into checklist items
  const documentsToCollect = scheme.requiredDocuments.map((doc) => {
    // Check if user likely has it
    const likelyHas =
      doc.name.toLowerCase().includes('aadhaar') ||
      (doc.name.toLowerCase().includes('ration') && profile.existingBenefits.includes('ration-card'));

    return {
      name: doc.name,
      nameHindi: doc.nameHindi,
      mandatory: doc.mandatory,
      description: doc.description,
      status: likelyHas ? ('have' as const) : ('need' as const)
    };
  });

  // Eligibility details still needing confirmation
  const eligibilityDetailsToConfirm: string[] = [];
  if (profile.age === null) {
    eligibilityDetailsToConfirm.push('Official age verification document (Voter ID or Aadhaar)');
  }
  if (!profile.incomeLevel || profile.incomeLevel === 'low') {
    eligibilityDetailsToConfirm.push('Valid Income Certificate (Aay Praman Patra) under state threshold');
  }
  if (scheme.criteria.existingBenefitsAllowed?.includes('no-pension') && !profile.existingBenefits.includes('no-pension')) {
    eligibilityDetailsToConfirm.push('Non-receipt of civil service or other central/state pension certificate');
  }
  if (scheme.criteria.disabilityRequired) {
    eligibilityDetailsToConfirm.push('Government Medical Board / UDID Disability Certificate with 40%+ rating');
  }

  // Ordered steps for execution
  const orderedSteps: ActionPlanStep[] = [
    {
      stepNumber: 1,
      title: 'Assemble Core Documents',
      titleHindi: 'आवश्यक दस्तावेज एकत्रित करें',
      description: 'Collect your original Aadhaar Card, active Bank Passbook (Aadhaar linked), passport photos, and family ration card.',
      descriptionHindi: 'अपना मूल आधार कार्ड, आधार से जुड़ा बैंक खाता पासबुक, पासपोर्ट फोटो और राशन कार्ड एकत्रित करें।',
      timeline: 'Day 1'
    },
    {
      stepNumber: 2,
      title: 'Obtain Required Local Certificates',
      titleHindi: 'आवश्यक स्थानीय प्रमाण पत्र प्राप्त करें',
      description: `Visit your local Tehsil office or apply online for your Income Certificate / BPL verification if you do not already possess a valid certificate.`,
      descriptionHindi: 'यदि आपके पास वैध आय प्रमाण पत्र या बीपीएल कार्ड नहीं है तो स्थानीय तहसील या सीएससी से बनवाएं।',
      timeline: 'Days 2–4'
    },
    {
      stepNumber: 3,
      title: 'Submit Application (Online or CSC / Office)',
      titleHindi: 'आवेदन जमा करें (ऑनलाइन या जन सेवा केंद्र)',
      description: `Apply directly via ${scheme.officialPortalUrl} or visit your nearest Common Service Centre (CSC) or Gram Panchayat office with your document bundle.`,
      descriptionHindi: `${scheme.officialPortalUrl} पर ऑनलाइन या अपने नजदीकी जन सेवा केंद्र (CSC)/ग्राम पंचायत में फॉर्म जमा करें।`,
      timeline: 'Days 5–7'
    },
    {
      stepNumber: 4,
      title: 'Verification & Direct Benefit Transfer (DBT)',
      titleHindi: 'सत्यापन और बैंक खाते में भुगतान',
      description: 'Your application will be inspected by the Block Development Officer / Social Welfare Officer. Keep your application tracking slip safe.',
      descriptionHindi: 'ब्लॉक अधिकारी या समाज कल्याण विभाग द्वारा सत्यापन किया जाएगा। अपनी आवेदन रसीद संभाल कर रखें।',
      timeline: '2–4 Weeks'
    }
  ];

  // Offline office based on state
  const stateName = profile.state || 'your local district';
  const offlineOffice = `${stateName} Social Welfare Department / Block Development Office (BDO) / Gram Panchayat`;
  const offlineOfficeHindi = `${stateName} समाज कल्याण विभाग / ब्लॉक विकास अधिकारी (BDO) / ग्राम पंचायत कार्यालय`;

  return {
    scheme,
    userProfile: profile,
    documentsToCollect,
    eligibilityDetailsToConfirm,
    officeAndPortal: {
      portalName: new URL(scheme.officialPortalUrl).hostname,
      portalUrl: scheme.officialPortalUrl,
      offlineOffice,
      offlineOfficeHindi
    },
    orderedSteps,
    warningsAndLimitations: [
      'Bank account must be seeded with Aadhaar (NPCI mapped) to receive Direct Benefit Transfer (DBT).',
      'Never pay any unauthorized middlemen or agents. Government application forms are free.',
      'Keep the biometric and mobile number on your Aadhaar card updated for OTP and e-KYC.'
    ],
    immediateNextAction: scheme.urgentAction,
    immediateNextActionHindi: 'आज ही अपने आधार कार्ड और बैंक पासबुक की फोटोकॉपी तैयार करें और नजदीकी जन सेवा केंद्र (CSC) जाएं।',
    generatedAt: new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  };
}
