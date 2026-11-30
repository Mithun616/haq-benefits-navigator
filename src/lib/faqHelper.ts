import { Scheme, UserProfile, SupportedLanguage } from './types';
import { getLocalizedScheme } from './i18n/schemeTranslations';

export interface AnswerResponse {
  answer: string;
  answerEn: string;
  answerHi: string;
  suggestions: string[];
}

const FAQ_SNIPPETS: Record<
  string,
  Record<SupportedLanguage, string>
> = {
  docsGeneral: {
    en: 'Most welfare schemes require an Aadhaar card, active bank passbook (Aadhaar-seeded for DBT), family income certificate, and residence proof.',
    hi: 'अधिकांश कल्याणकारी योजनाओं के लिए आधार कार्ड, बैंक पासबुक (डीबीटी हेतु आधार लिंक), आय प्रमाण पत्र और निवास प्रमाण पत्र आवश्यक होता है।',
    ta: 'பெரும்பாலான நலத்திட்டங்களுக்கு ஆதார் அட்டை, வங்கி கணக்கு புத்தகம், வருமானச் சான்றிதழ் மற்றும் இருப்பிடச் சான்று தேவை.',
    te: 'చాలా సంక్షేమ పథకాలకు ఆధార్ కార్డు, బ్యాంక్ పాస్‌బుక్, ఆదాయ ధృవీకరణ పత్రం మరియు నివాస ధృవీకరణ అవసరం.',
    ml: 'മിക്ക ക്ഷേമപദ്ധതികൾക്കും ആധാർ കാർഡ്, ബാങ്ക് പാസ്ബുക്ക്, വരുമാന സർട്ടിഫിക്കറ്റ്, താമസരേഖ എന്നിവ ആവശ്യമാണ്.',
    kn: 'ಹೆಚ್ಚಿನ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳಿಗೆ ಆಧಾರ್ ಕಾರ್ಡ್, ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್, ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ ಮತ್ತು ವಾಸಸ್ಥಳ ದೃಢೀಕರಣ ಪತ್ರ ಬೇಕಾಗುತ್ತದೆ.',
    bn: 'অধিকাংশ কল্যাণমূলক প্রকল্পের জন্য আধার কার্ড, ব্যাংক পাসবুক, আয় শংসাপত্র ও ঠিকানার প্রমাণ প্রয়োজন।',
    mr: 'बहुतेक कल्याणकारी योजनांसाठी आधार कार्ड, बँक पासबुक, उत्पन्नाचा दाखला आणि रहिवासी दाखला आवश्यक असतो.',
    gu: 'મોટાભાગની કલ્યાણકારી યોજનાઓ માટે આધાર કાર્ડ, બેંક પાસબુક, આવકનો દાખલો અને રહેઠાણનો પુરાવો જરૂરી છે.',
    pa: 'ਜ਼ਿਆਦਾਤਰ ਭਲਾਈ ਸਕੀਮਾਂ ਲਈ ਆਧਾਰ ਕਾਰਡ, ਬੈਂਕ ਪਾਸਬੁੱਕ, ਆਮਦਨ ਸਰਟੀਫਿਕੇਟ ਅਤੇ ਰਿਹਾਇਸ਼ੀ ਸਬੂਤ ਦੀ ਲੋੜ ਹੁੰਦੀ ਹੈ।',
    or: 'ଅଧିକାଂଶ କଲ୍ୟାଣକାରୀ ଯୋଜନା ପାଇଁ ଆଧାର କାର୍ଡ, ବ୍ୟାଙ୍କ ପାସବୁକ୍, ଆୟ ପ୍ରମାଣପତ୍ର ଓ ବାସସ୍ଥାନ ପ୍ରମାଣପତ୍ର ଆବଶ୍ୟକ।',
    ur: 'زیادہ تر فلاحی اسکیموں کے لیے آدھار کارڈ، بینک پاس بک، انکم سرٹیفکیٹ اور رہائشی ثبوت درکار ہوتے ہیں۔'
  },
  aadhaarYes: {
    en: 'Yes, an Aadhaar card linked to your active bank account (DBT/NPCI mapped) is required for identity verification and receiving direct monthly benefits.',
    hi: 'हाँ, आधार कार्ड पहचान सत्यापन और सीधे बैंक खाते में सहायता (DBT) प्राप्त करने के लिए अनिवार्य है।',
    ta: 'ஆம், நேரடி பணப் பரிமாற்றம் (DBT) மற்றும் அடையாள சரிபார்ப்பிற்கு ஆதார் அட்டையுடன் வங்கி கணக்கு இணைக்கப்பட்டிருக்க வேண்டும்.',
    te: 'అవును, గుర్తింపు ధృవీకరణ మరియు బ్యాంక్ ఖాతాకు నేరుగా నిధుల బదిలీ (DBT) కోసం ఆధార్ అనుసంధానం తప్పనిసరి.',
    ml: 'അതെ, തിരിച്ചറിയൽ പരിശോധനയ്ക്കും ഡിബിടി ആനുകൂല്യങ്ങൾ നേരിട്ട് ലഭിക്കുന്നതിനും ആധാർ കാർഡ് അത്യന്താപേക്ഷിതമാണ്.',
    kn: 'ಹೌದು, ಗುರುತಿನ ಪರಿಶೀಲನೆ ಮತ್ತು ನೇರ ನಗದು ವರ್ಗಾವಣೆಗೆ (DBT) ಆಧಾರ್ ಕಾರ್ಡ್ ಕಡ್ಡಾಯವಾಗಿದೆ.',
    bn: 'হ্যাঁ, পরিচয় যাচাই এবং সরাসরি ব্যাংকে টাকা (DBT) পাওয়ার জন্য আধার কার্ড ও ব্যাংক অ্যাকাউন্ট সংযোগ বাধ্যতামূলক।',
    mr: 'होय, ओळख पडताळणी आणि थेट बँक खात्यात पैसे (DBT) मिळवण्यासाठी आधार कार्ड आवश्यक आहे.',
    gu: 'હા, ઓળખની ચકાસણી અને સીધા બેંક ખાતામાં સહાય (DBT) મેળવવા માટે આધાર કાર્ડ ફરજિયાત છે.',
    pa: 'ਹਾਂ, ਪਛਾਣ ਦੀ ਪੜਤਾਲ ਅਤੇ ਸਿੱਧਾ ਬੈਂਕ ਖਾਤੇ ਵਿੱਚ ਪੈਸੇ (DBT) ਲੈਣ ਲਈ ਆਧਾਰ ਕਾਰਡ ਲਾਜ਼ਮੀ ਹੈ।',
    or: 'ହଁ, ପରିଚୟ ଯାଞ୍ଚ ଏବଂ ସିଧାସଳଖ ବ୍ୟାଙ୍କ ଖାତାରେ ଟଙ୍କା (DBT) ପାଇବା ପାଇଁ ଆଧାର କାର୍ଡ ଅନିବାର୍ଯ୍ୟ।',
    ur: 'ہاں، شناخت کی تصدیق اور براہ راست بینک میں رقم (DBT) حاصل کرنے کے لیے آدھار کارڈ لازمی ہے۔'
  },
  defaultHelp: {
    en: 'I can help you explore government welfare schemes. Please tell me about your age, location, income, or the support you need.',
    hi: 'मैं सरकारी योजनाएं खोजने में आपकी मदद कर सकता हूँ। कृपया मुझे अपनी उम्र, राज्य, आय या आवश्यक सहायता बताएं।',
    ta: 'அரசு நலத்திட்டங்களை கண்டறிய நான் உதவ முடியும். உங்கள் வயது, மாநிலம் அல்லது தேவைப்படும் உதவியைக் கூறுங்கள்.',
    te: 'నేను ప్రభుత్వ పథకాలను కనుగొనడంలో మీకు సహాయపడగలను. మీ వయస్సు, ప్రాంతం లేదా అవసరాన్ని తెలపండి.',
    ml: 'സർക്കാർ പദ്ധതികൾ കണ്ടെത്താൻ എന്നെക്കൊണ്ട് സഹായിക്കാനാകും. നിങ്ങളുടെ പ്രായം, സംസ്ഥാനം, ആവശ്യങ്ങൾ എന്നിവ പറയൂ.',
    kn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಲು ನಾನು ನಿಮಗೆ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ. ನಿಮ್ಮ ವಯಸ್ಸು, ರಾಜ್ಯ ಅಥವಾ ಅಗತ್ಯತೆಗಳನ್ನು ತಿಳಿಸಿ.',
    bn: 'আমি আপনাকে সরকারি প্রকল্প খুঁজে পেতে সাহায্য করতে পারি। আপনার বয়স, রাজ্য বা প্রয়োজনীয় সহায়তা জানান।',
    mr: 'मी तुम्हाला सरकारी योजना शोधण्यात मदत करू शकतो. कृपया तुमचे वय, राज्य किंवा आवश्यक मदत सांगा.',
    gu: 'હું તમને સરકારી યોજનાઓ શોધવામાં મદદ કરી શકું છું. કૃપા કરીને તમારી ઉંમર, રાજ્ય કે જરૂરિયાત જણાવો.',
    pa: 'ਮੈਂ ਸਰਕਾਰੀ ਸਕੀਮਾਂ ਲੱਭਣ ਵਿੱਚ ਤੁਹਾਡੀ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ। ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੀ ਉਮਰ, ਸੂਬਾ ਜਾਂ ਲੋੜ ਦੱਸੋ।',
    or: 'ମୁଁ ସରକାରୀ ଯୋଜନା ଖୋଜିବାରେ ଆପଣଙ୍କୁ ସାହାଯ୍ୟ କରିପାରିବି। ଆପଣଙ୍କ ବୟସ, ରାଜ୍ୟ କିମ୍ବା ଆବଶ୍ୟକତା କୁହନ୍ତୁ।',
    ur: 'میں سرکاری اسکیمیں تلاش کرنے میں آپ کی مدد کر سکتا ہوں۔ براہ کرم اپنی عمر، ریاست یا ضرورت بتائیں۔'
  }
};

export function answerUserQuestion(
  question: string,
  scheme: Scheme | null,
  profile: UserProfile,
  language: SupportedLanguage,
  allSchemes?: Scheme[]
): AnswerResponse {
  const q = question.toLowerCase().trim();

  // Reference to 2nd scheme: e.g. "second scheme", "2nd scheme", "doosri", "இரண்டாவது"
  let targetScheme = scheme;
  if (
    allSchemes &&
    allSchemes.length > 1 &&
    (q.includes('second scheme') ||
      q.includes('2nd scheme') ||
      q.includes('doosri yojana') ||
      q.includes('doosra') ||
      q.includes('இரண்டாவது') ||
      q.includes('రెండవ'))
  ) {
    targetScheme = allSchemes[1];
  } else if (
    allSchemes &&
    allSchemes.length > 0 &&
    (q.includes('first scheme') ||
      q.includes('1st scheme') ||
      q.includes('pehli yojana') ||
      q.includes('முதல் திட்டம்'))
  ) {
    targetScheme = allSchemes[0];
  }

  const locScheme = targetScheme ? getLocalizedScheme(targetScheme, language) : null;

  // 1. Explicit reference to another scheme (e.g. "tell me more about the second scheme", "what about 2nd scheme")
  if (targetScheme && targetScheme !== scheme) {
    if (
      q.includes('tell me') ||
      q.includes('about') ||
      q.includes('what') ||
      q.includes('detail') ||
      q.includes('kya') ||
      q.includes('batao') ||
      q.includes('second') ||
      q.includes('2nd') ||
      q.includes('doosri') ||
      q.includes('first') ||
      q.includes('1st') ||
      q.includes('pehli')
    ) {
      const answer = `${locScheme ? locScheme.name : targetScheme.name}: ${locScheme ? locScheme.benefit : targetScheme.benefit} — ${locScheme ? locScheme.eligibilitySummary : targetScheme.eligibilitySummary}`;
      return {
        answer,
        answerEn: `${targetScheme.name}: ${targetScheme.benefit} Eligibility: ${targetScheme.eligibilitySummary}`,
        answerHi: `${targetScheme.nameHindi}: ${targetScheme.benefitHindi} पात्रता: ${targetScheme.eligibilitySummaryHindi}`,
        suggestions: ['What documents do I need for this?', 'Where should I apply?', 'Can I apply offline?']
      };
    }
  }

  // 2. Are there other schemes?
  if (
    q.includes('other scheme') ||
    q.includes('aur yojana') ||
    q.includes('more scheme') ||
    q.includes('aur scheme') ||
    q.includes('வேறு திட்டம்') ||
    q.includes('మరే ఇతర') ||
    q.includes('മറ്റ് പദ്ധതികൾ')
  ) {
    if (allSchemes && allSchemes.length > 1) {
      const otherNames = allSchemes
        .slice(1)
        .map((s, i) => `${i + 2}. ${getLocalizedScheme(s, language).name}`)
        .join(', ');
      const answer = `${locScheme ? locScheme.name : 'Schemes'}: ${otherNames}.`;
      return {
        answer,
        answerEn: `Other matching schemes available for your profile: ${allSchemes.map((s) => s.name).join('; ')}.`,
        answerHi: `आपकी प्रोफ़ाइल के लिए उपलब्ध अन्य योजनाएं: ${allSchemes.map((s) => s.nameHindi).join('; ')}।`,
        suggestions: ['What documents do I need?', 'Where should I apply?']
      };
    }
  }

  // 2. Documents question
  if (
    q.includes('document') ||
    q.includes('kagaz') ||
    q.includes('praman patra') ||
    q.includes('dastawez') ||
    q.includes('दस्तावेज') ||
    q.includes('ஆவணம்') ||
    q.includes('పత్రాలు') ||
    q.includes('രേഖകൾ') ||
    q.includes('ದಾಖಲೆ') ||
    q.includes('কাগজ') ||
    q.includes('कागदपत्रे') ||
    q.includes('દસ્તાવેજ') ||
    q.includes('ਦਸਤਾਵੇਜ਼') ||
    q.includes('ଦସ୍ତାବିଜ') ||
    q.includes('دستاویز')
  ) {
    if (targetScheme && locScheme) {
      const docList = locScheme.requiredDocuments.map((d) => d.name).join(', ');
      const answer = `${locScheme.name}: ${docList}.`;

      return {
        answer,
        answerEn: `For ${targetScheme.name}, you need: ${targetScheme.requiredDocuments.map((d) => d.name).join(', ')}. Ensure your bank account is Aadhaar-seeded for DBT payments.`,
        answerHi: `${targetScheme.nameHindi} के लिए आवश्यक दस्तावेज हैं: ${targetScheme.requiredDocuments.map((d) => d.nameHindi).join(', ')}। सुनिश्चित करें कि आपका बैंक खाता आधार से जुड़ा हो।`,
        suggestions: ['Where should I apply?', 'Can I apply offline?', 'What is the next step?']
      };
    } else {
      const answer = FAQ_SNIPPETS.docsGeneral[language] || FAQ_SNIPPETS.docsGeneral.en;
      return {
        answer,
        answerEn: FAQ_SNIPPETS.docsGeneral.en,
        answerHi: FAQ_SNIPPETS.docsGeneral.hi,
        suggestions: ['How to apply?', 'Is Aadhaar mandatory?']
      };
    }
  }

  // 3. Where to apply / Offline centers
  if (
    q.includes('where') ||
    q.includes('apply') ||
    q.includes('kahan') ||
    q.includes('kaise') ||
    q.includes('offline') ||
    q.includes('csc') ||
    q.includes('panchayat') ||
    q.includes('कहाँ') ||
    q.includes('आवेदन') ||
    q.includes('எங்கே') ||
    q.includes('ఎక్కడ') ||
    q.includes('എവിടെ') ||
    q.includes('ಎಲ್ಲಿ') ||
    q.includes('কোথায়') ||
    q.includes('कुठे') ||
    q.includes('ક્યાં') ||
    q.includes('ਕਿੱਥੇ') ||
    q.includes('କେଉଁଠି') ||
    q.includes('کہاں')
  ) {
    if (targetScheme && locScheme) {
      const answer = `${locScheme.name}: ${locScheme.applicationMethod} Portal: ${targetScheme.officialPortalUrl}`;
      return {
        answer,
        answerEn: `For ${targetScheme.name}, apply online at ${targetScheme.officialPortalUrl} or visit your nearest Common Service Centre (CSC) / Gram Panchayat office.`,
        answerHi: `${targetScheme.nameHindi} के लिए ${targetScheme.officialPortalUrl} पर ऑनलाइन या नजदीकी जन सेवा केंद्र (CSC)/ग्राम पंचायत में आवेदन करें।`,
        suggestions: ['What documents do I need?', 'What is the next step?']
      };
    }
  }

  // 4. Next step
  if (
    q.includes('next step') ||
    q.includes('agla kadam') ||
    q.includes('kya karein') ||
    q.includes('what to do') ||
    q.includes('अगला कदम') ||
    q.includes('அடுத்த படி') ||
    q.includes('తదుపరి దశ') ||
    q.includes('അടുത്ത പടി') ||
    q.includes('ಮುಂದಿನ ಹಂತ') ||
    q.includes('পরবর্তী পদক্ষেপ') ||
    q.includes('पुढील पाऊल') ||
    q.includes('આગળનું પગલું') ||
    q.includes('ਅਗਲਾ ਕਦਮ') ||
    q.includes('ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ') ||
    q.includes('اگلا قدم')
  ) {
    if (targetScheme && locScheme) {
      const answer = locScheme.urgentAction;
      return {
        answer,
        answerEn: `Your immediate next step is: ${targetScheme.urgentAction} Make photocopies of your Aadhaar card and bank passbook today.`,
        answerHi: `आपका अगला कदम है: ${targetScheme.urgentAction} आज ही अपने आधार कार्ड और बैंक पासबुक की फोटोकॉपी तैयार रखें।`,
        suggestions: ['Show documents', 'Where should I apply?', 'Can I apply offline?']
      };
    }
  }

  // 5. Aadhaar card question
  if (
    q.includes('aadhaar') ||
    q.includes('aadhar') ||
    q.includes('आधार') ||
    q.includes('ஆதார்') ||
    q.includes('ఆధార్') ||
    q.includes('ആധാർ') ||
    q.includes('ಆಧಾರ್') ||
    q.includes('আধার') ||
    q.includes('ਆਧਾਰ') ||
    q.includes('ଆଧାର') ||
    q.includes('آدھار')
  ) {
    const answer = FAQ_SNIPPETS.aadhaarYes[language] || FAQ_SNIPPETS.aadhaarYes.en;
    return {
      answer,
      answerEn: FAQ_SNIPPETS.aadhaarYes.en,
      answerHi: FAQ_SNIPPETS.aadhaarYes.hi,
      suggestions: ['What documents do I need?', 'What is the next step?']
    };
  }

  // 6. Explain the scheme
  if (
    q.includes('explain') ||
    q.includes('benefit') ||
    q.includes('fayda') ||
    q.includes('samjhao') ||
    q.includes('விளக்கு') ||
    q.includes('వివరించు') ||
    q.includes('വിശദീകരിക്കുക') ||
    q.includes('ವಿವರಿಸಿ') ||
    q.includes('বুঝিয়ে বলুন') ||
    q.includes('समजावून सांगा') ||
    q.includes('સમજાવો') ||
    q.includes('ਸਮਝਾਓ') ||
    q.includes('ବୁଝାନ୍ତୁ') ||
    q.includes('سمجھائیں')
  ) {
    if (targetScheme && locScheme) {
      const answer = `${locScheme.name}: ${locScheme.benefit} — ${locScheme.eligibilitySummary}`;
      return {
        answer,
        answerEn: `${targetScheme.name}: ${targetScheme.benefit} Eligibility: ${targetScheme.eligibilitySummary}`,
        answerHi: `${targetScheme.nameHindi}: ${targetScheme.benefitHindi} पात्रता: ${targetScheme.eligibilitySummaryHindi}`,
        suggestions: ['What documents do I need?', 'Where should I apply?', 'Can I apply offline?']
      };
    }
  }

  // Default fallback
  const answer = FAQ_SNIPPETS.defaultHelp[language] || FAQ_SNIPPETS.defaultHelp.en;
  return {
    answer,
    answerEn: FAQ_SNIPPETS.defaultHelp.en,
    answerHi: FAQ_SNIPPETS.defaultHelp.hi,
    suggestions: ['What documents do I need?', 'Where should I apply?', 'Explain this scheme']
  };
}
