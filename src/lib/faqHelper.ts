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

  // 1. Documents question
  if (
    q.includes('document') ||
    q.includes('kagaz') ||
    q.includes('documents') ||
    q.includes('praman patra') ||
    q.includes('dastawez') ||
    q.includes('दस्तावेज') ||
    q.includes('कागजात')
  ) {
    if (scheme) {
      const docListEn = scheme.requiredDocuments.map((d) => d.name).join(', ');
      const docListHi = scheme.requiredDocuments.map((d) => d.nameHindi).join(', ');

      return {
        answerEn: `For ${scheme.name}, you need: ${docListEn}. Ensure your Aadhaar is linked to your bank account for DBT payments.`,
        answerHi: `${scheme.nameHindi} के लिए आवश्यक दस्तावेज हैं: ${docListHi}। सुनिश्चित करें कि आपका आधार बैंक खाते से जुड़ा हो।`,
        answerHinglish: `${scheme.name} ke liye aapko yeh documents chahiye: ${docListEn}. Aapka Aadhaar bank khate se linked hona zaroori hai.`,
        suggestions: ['Where should I apply?', 'Can I apply offline?', 'Download action plan']
      };
    } else {
      return {
        answerEn: `Generally, you need an Aadhaar card, Bank Passbook, Income Certificate, and Age/Residence proof for most welfare schemes.`,
        answerHi: `अधिकांश योजनाओं के लिए आधार कार्ड, बैंक पासबुक, आय प्रमाण पत्र और निवास प्रमाण पत्र की आवश्यकता होती है।`,
        answerHinglish: `Aamtaur par aapko Aadhaar card, bank passbook, aay praman patra aur niwas praman patra ki zaroorat hoti hai.`,
        suggestions: ['Check schemes for 60+ father', 'Ayushman health card']
      };
    }
  }

  // 2. Where to apply / Offline application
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
        answerEn: `You can apply online at ${scheme.officialPortalUrl}. If you prefer offline, visit your nearest Common Service Centre (CSC Jan Seva Kendra) or your Gram Panchayat / Block Development Office (BDO) with your Aadhaar and bank passbook.`,
        answerHi: `आप ${scheme.officialPortalUrl} पर ऑनलाइन आवेदन कर सकते हैं। यदि ऑफलाइन आवेदन करना चाहते हैं, तो अपने नजदीकी जन सेवा केंद्र (CSC) या ग्राम पंचायत/ब्लॉक कार्यालय जाएं।`,
        answerHinglish: `Aap ${scheme.officialPortalUrl} par online apply kar sakte hain. Ya phir apne paas ke Jan Seva Kendra (CSC) ya Gram Panchayat/Block office jaakar offline form jama kar sakte hain.`,
        suggestions: ['What documents do I need?', 'Explain this scheme', 'Download action plan']
      };
    } else {
      return {
        answerEn: `You can apply at your nearest Common Service Centre (CSC / Jan Seva Kendra) or your local Gram Panchayat / Tehsil office.`,
        answerHi: `आप अपने नजदीकी जन सेवा केंद्र (सीएससी) या ग्राम पंचायत/तहसील कार्यालय में जाकर आवेदन कर सकते हैं।`,
        answerHinglish: `Aap apne paas ke Jan Seva Kendra (CSC) ya Gram Panchayat/Tehsil office mein apply kar sakte hain.`,
        suggestions: ['Show schemes', 'Edit details']
      };
    }
  }

  // 3. Explain the scheme / Benefit inquiry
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
        answerHinglish: `${scheme.name}: ${scheme.benefit} Kaun yogya hai: ${scheme.eligibilitySummary}`,
        suggestions: ['What documents do I need?', 'Where should I apply?', 'Can I apply offline?']
      };
    }
  }

  // 4. Aadhaar / Bank account question
  if (
    q.includes('aadhaar') ||
    q.includes('adhar') ||
    q.includes('bank') ||
    q.includes('khata') ||
    q.includes('dbt') ||
    q.includes('खाता') ||
    q.includes('आधार')
  ) {
    return {
      answerEn: `Yes, having an active savings bank account seeded with Aadhaar (NPCI DBT enabled) is mandatory to receive monthly pension or financial benefits directly into your account.`,
      answerHi: `हाँ, पेंशन या आर्थिक सहायता सीधे बैंक में पाने के लिए आधार से जुड़ा (NPCI DBT सीडेड) सक्रिय बैंक खाता होना अनिवार्य है।`,
      answerHinglish: `Haan, monthly pension ya benefits paane ke liye aapka bank account Aadhaar se linked (DBT enabled) hona bohot zaroori hai.`,
      suggestions: ['What documents do I need?', 'Where to apply?']
    };
  }

  // 5. Unrelated question handling (as explicitly required by prompt)
  return {
    answerEn: `I can help you find government schemes. Please tell me about your age, location, income, or the support you need.`,
    answerHi: `मैं सरकारी योजनाएं खोजने में आपकी मदद कर सकता हूँ। कृपया मुझे अपनी उम्र, राज्य, आय या आवश्यक सहायता के बारे में बताएं।`,
    answerHinglish: `Main sarkari yojanaayein dhoondhne mein aapki madad kar sakta hoon. Kripya mujhe apni umar, state, income ya zaroori sahayata ke baare mein batayein.`,
    suggestions: ['What documents do I need?', 'Where should I apply?', 'Explain this scheme']
  };
}
