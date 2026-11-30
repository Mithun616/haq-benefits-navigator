import { Scheme, UserProfile, SupportedLanguage } from './types';

export interface AnswerResponse {
  answerEn: string;
  answerHi: string;
  answerHinglish: string;
  suggestions: string[];
}

export function answerUserQuestion(
  question: string,
  scheme: Scheme | null,
  profile: UserProfile,
  language: SupportedLanguage
): AnswerResponse {
  const q = question.toLowerCase().trim();

  // 1. Documents question: "What documents do I need?"
  if (
    q.includes('document') ||
    q.includes('kagaz') ||
    q.includes('praman patra') ||
    q.includes('dastawez') ||
    q.includes('दस्तावेज') ||
    q.includes('कागजात')
  ) {
    if (scheme) {
      const docListEn = scheme.requiredDocuments.map((d) => d.name).join(', ');
      const docListHi = scheme.requiredDocuments.map((d) => d.nameHindi).join(', ');

      return {
        answerEn: `For ${scheme.name}, you need: ${docListEn}. Ensure your bank account is linked to your Aadhaar card for direct payments.`,
        answerHi: `${scheme.nameHindi} के लिए आवश्यक दस्तावेज हैं: ${docListHi}। सुनिश्चित करें कि आपका बैंक खाता आधार से जुड़ा हो।`,
        answerHinglish: `${scheme.name} ke liye aapko yeh documents chahiye: ${docListEn}. Aapka bank account Aadhaar se linked hona zaroori hai.`,
        suggestions: ['Where should I apply?', 'Can I apply offline?', 'What is the next step?']
      };
    } else {
      return {
        answerEn: `Most welfare schemes require an Aadhaar card, active bank passbook, family income certificate, and residence proof.`,
        answerHi: `अधिकांश योजनाओं के लिए आधार कार्ड, बैंक पासबुक, आय प्रमाण पत्र और निवास प्रमाण पत्र आवश्यक होता है।`,
        answerHinglish: `Aamtaur par Aadhaar card, bank passbook, aay praman patra aur niwas praman patra chahiye hota hai.`,
        suggestions: ['Check schemes', 'Edit details']
      };
    }
  }

  // 2. Where to apply / Offline application: "Where should I apply?", "Can I apply offline?"
  if (
    q.includes('where') ||
    q.includes('apply') ||
    q.includes('kahan') ||
    q.includes('offline') ||
    q.includes('portal') ||
    q.includes('csc') ||
    q.includes('center') ||
    q.includes('कहाँ') ||
    q.includes('आवेदन')
  ) {
    if (scheme) {
      return {
        answerEn: `You can apply online at ${scheme.officialPortalUrl}, or offline at your nearest Common Service Centre (CSC / Jan Seva Kendra) or your Gram Panchayat / Block Development Office (BDO).`,
        answerHi: `आप ${scheme.officialPortalUrl} पर ऑनलाइन या अपने नजदीकी जन सेवा केंद्र (CSC), ग्राम पंचायत या ब्लॉक विकास कार्यालय (BDO) में ऑफलाइन आवेदन कर सकते हैं।`,
        answerHinglish: `Aap ${scheme.officialPortalUrl} par online ya apne paas ke Jan Seva Kendra (CSC), Gram Panchayat ya Block office jaakar offline form jama kar sakte hain.`,
        suggestions: ['What is the next step?', 'What documents do I need?', 'Download plan']
      };
    }
  }

  // 3. What is the next step?: "What is the next step?"
  if (
    q.includes('next step') ||
    q.includes('agla kadam') ||
    q.includes('kya karein') ||
    q.includes('what should i do') ||
    q.includes('what next') ||
    q.includes('अगला कदम') ||
    q.includes('आगे क्या करें')
  ) {
    if (scheme) {
      return {
        answerEn: `Your immediate next step is: ${scheme.urgentAction} Make photocopies of your Aadhaar card and bank passbook today.`,
        answerHi: `आपका अगला कदम है: ${scheme.urgentAction} आज ही अपने आधार कार्ड और बैंक पासबुक की फोटोकॉपी तैयार रखें।`,
        answerHinglish: `Aapka agla step hai: ${scheme.urgentAction} Apne Aadhaar aur bank passbook ki photocopy ready rakhein.`,
        suggestions: ['Show documents', 'Where should I apply?', 'Can I apply offline?']
      };
    }
  }

  // 4. Aadhaar card question: "Do I need an Aadhaar card?"
  if (
    q.includes('aadhaar') ||
    q.includes('adhar') ||
    q.includes('आधार')
  ) {
    return {
      answerEn: `Yes, having an Aadhaar card linked to an active bank account (DBT/NPCI enabled) is mandatory for identity verification and receiving direct monthly benefits.`,
      answerHi: `हाँ, आधार कार्ड पहचान सत्यापन और सीधे बैंक में आर्थिक सहायता (DBT) पाने के लिए अनिवार्य है। आपका बैंक खाता आधार से जुड़ा होना चाहिए।`,
      answerHinglish: `Haan, identity verify karne aur DBT payment paane ke liye Aadhaar card aur bank account link hona mandatory hai.`,
      suggestions: ['What documents do I need?', 'What is the next step?']
    };
  }

  // 5. Family / Wife question: "Can my wife also apply?"
  if (
    q.includes('wife') ||
    q.includes('patni') ||
    q.includes('spouse') ||
    q.includes('parivar') ||
    q.includes('family member') ||
    q.includes('पत्नी') ||
    q.includes('परिवार')
  ) {
    if (scheme && scheme.id === 'pmjay-ayushman-bharat') {
      return {
        answerEn: `Yes. Under Ayushman Bharat, health coverage of up to ₹5 Lakh covers the entire family, including your wife and dependent children.`,
        answerHi: `हाँ। आयुष्मान भारत योजना पूरे परिवार के लिए है, जिसमें आपकी पत्नी और बच्चे सभी शामिल हैं।`,
        answerHinglish: `Haan. Ayushman Bharat poore parivar ke liye hota hai, jismein aapki patni aur bachhe shaamil hain.`,
        suggestions: ['What documents do I need?', 'Where should I apply?']
      };
    } else if (scheme && scheme.category.toLowerCase().includes('pension')) {
      return {
        answerEn: `For individual old-age pensions, both husband and wife can apply separately if both are 60 years or older and meet the household income criteria.`,
        answerHi: `वृद्धावस्था पेंशन के लिए यदि पति और पत्नी दोनों की आयु 60 वर्ष या उससे अधिक है और आय सीमा के अंतर्गत हैं, तो दोनों अलग-अलग आवेदन कर सकते हैं।`,
        answerHinglish: `Old age pension ke liye agar pati aur patni dono 60+ hain aur low income category mein aate hain, toh dono separately apply kar sakte hain.`,
        suggestions: ['What documents do I need?', 'What is the next step?']
      };
    } else {
      return {
        answerEn: `Family members can benefit depending on the scheme. Family-based schemes (like Ayushman or Ration) cover the household, while pensions are evaluated individually.`,
        answerHi: `परिवार के सदस्य योजना के अनुसार लाभ पा सकते हैं। राशन और स्वास्थ्य योजनाएं पूरे परिवार को कवर करती हैं, जबकि पेंशन व्यक्तिगत रूप से मिलती है।`,
        answerHinglish: `Ration aur Ayushman jaise schemes poore parivar ke liye hoti hain, jabki pension individual basis par milti hai.`,
        suggestions: ['What documents do I need?', 'Explain this scheme']
      };
    }
  }

  // 6. Explain the scheme / Benefit inquiry: "Explain this scheme."
  if (
    q.includes('explain') ||
    q.includes('benefit') ||
    q.includes('fayda') ||
    q.includes('paisa') ||
    q.includes('kitna') ||
    q.includes('how much') ||
    q.includes('samjhao') ||
    q.includes('फायदा') ||
    q.includes('समझाइए')
  ) {
    if (scheme) {
      return {
        answerEn: `${scheme.name}: ${scheme.benefit} Eligibility: ${scheme.eligibilitySummary}`,
        answerHi: `${scheme.nameHindi}: ${scheme.benefitHindi} पात्रता: ${scheme.eligibilitySummaryHindi}`,
        answerHinglish: `${scheme.name}: ${scheme.benefit} Kaun paatra hai: ${scheme.eligibilitySummary}`,
        suggestions: ['What documents do I need?', 'Where should I apply?', 'Can I apply offline?']
      };
    }
  }

  // 7. Unrelated question handling (as explicitly required by prompt)
  return {
    answerEn: `I can help you find government schemes. Please tell me about your age, location, income, or the support you need.`,
    answerHi: `मैं सरकारी योजनाएं खोजने में आपकी मदद कर सकता हूँ। कृपया मुझे अपनी उम्र, राज्य, आय या आवश्यक सहायता के बारे में बताएं।`,
    answerHinglish: `Main sarkari yojanaayein dhoondhne mein aapki madad kar sakta hoon. Kripya mujhe apni umar, state, income ya zaroori sahayata ke baare mein batayein.`,
    suggestions: ['What documents do I need?', 'Where should I apply?', 'Explain this scheme']
  };
}
