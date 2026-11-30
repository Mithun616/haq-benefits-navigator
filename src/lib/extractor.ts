import { UserProfile, IncomeLevel, FamilySituation, SupportType, SupportedLanguage } from './types';

// Map Hindi number words to integers
const HINDI_NUMBER_WORDS: Record<string, number> = {
  'bees': 20,
  'pachees': 25,
  'tees': 30,
  'pentees': 35,
  'chalis': 40,
  'pantalis': 45,
  'pachas': 50,
  'pachpan': 55,
  'saath': 60,
  'saat': 60,
  'eksath': 61,
  'basath': 62,
  'tirsath': 63,
  'chaunsath': 64,
  'painsath': 65,
  'chhiyasath': 66,
  'sadsath': 67,
  'athsath': 68,
  'unhattar': 69,
  'sattar': 70,
  'ikhattar': 71,
  'bahattar': 72,
  'tihattar': 73,
  'chauhattar': 74,
  'pachhattar': 75,
  'assi': 80,
  'pachasi': 85,
  'nabbe': 90,
  'sau': 100
};

const INDIAN_STATES = [
  'Uttar Pradesh',
  'Bihar',
  'Rajasthan',
  'Madhya Pradesh',
  'Maharashtra',
  'West Bengal',
  'Delhi',
  'Gujarat',
  'Haryana',
  'Punjab',
  'Jharkhand',
  'Odisha',
  'Chhattisgarh',
  'Tamil Nadu',
  'Karnataka',
  'Kerala',
  'Andhra Pradesh',
  'Telangana',
  'Assam',
  'Uttarakhand',
  'Himachal Pradesh'
];

export function extractProfileFromText(text: string, currentLanguage: SupportedLanguage = 'en'): UserProfile {
  const normalized = text.toLowerCase().trim();

  // 1. Extract Age
  let age: number | null = null;
  const ageRegex = /(\b\d{1,3}\b)\s*(years?|saal|varsh|yrs|साल|वर्ष|ke\s+hain|ki\s+hain|age)?/i;
  const directNumMatch = normalized.match(ageRegex);
  
  if (directNumMatch && directNumMatch[1]) {
    const parsed = parseInt(directNumMatch[1], 10);
    if (parsed >= 1 && parsed <= 115) {
      age = parsed;
    }
  }

  if (age === null) {
    for (const [word, num] of Object.entries(HINDI_NUMBER_WORDS)) {
      if (new RegExp(`\\b${word}\\b(\\s*(saal|varsh|साल|वर्ष))?`, 'i').test(normalized)) {
        age = num;
        break;
      }
    }
  }

  if (age === null) {
    if (
      normalized.includes('senior citizen') ||
      normalized.includes('bujurg') ||
      normalized.includes('vriddh') ||
      normalized.includes('buddhe') ||
      normalized.includes('elderly') ||
      normalized.includes('बुजुर्ग') ||
      normalized.includes('वृद्ध')
    ) {
      age = 65;
    }
  }

  // 2. Extract State / Location
  let state: string | null = null;
  if (
    normalized.includes('uttar pradesh') ||
    normalized.includes('up mein') ||
    normalized.includes('u.p.') ||
    /\bup\b/i.test(normalized) ||
    normalized.includes('उत्तर प्रदेश') ||
    normalized.includes('up se')
  ) {
    state = 'Uttar Pradesh';
  } else if (normalized.includes('bihar') || normalized.includes('बिहार')) {
    state = 'Bihar';
  } else if (normalized.includes('rajasthan') || normalized.includes('राजस्थान')) {
    state = 'Rajasthan';
  } else if (
    normalized.includes('madhya pradesh') ||
    normalized.includes('mp mein') ||
    normalized.includes('m.p.') ||
    /\bmp\b/i.test(normalized) ||
    normalized.includes('मध्य प्रदेश')
  ) {
    state = 'Madhya Pradesh';
  } else if (normalized.includes('delhi') || normalized.includes('dilli') || normalized.includes('दिल्ली')) {
    state = 'Delhi';
  } else if (normalized.includes('maharashtra') || normalized.includes('महाराष्ट्र')) {
    state = 'Maharashtra';
  } else if (normalized.includes('west bengal') || normalized.includes('bengal') || normalized.includes('पश्चिम बंगाल')) {
    state = 'West Bengal';
  } else {
    for (const s of INDIAN_STATES) {
      if (normalized.includes(s.toLowerCase())) {
        state = s;
        break;
      }
    }
  }

  const isRural =
    normalized.includes('gaon') ||
    normalized.includes('gram') ||
    normalized.includes('village') ||
    normalized.includes('rural') ||
    normalized.includes('panchayat') ||
    normalized.includes('गाँव') ||
    normalized.includes('ग्रामीण');

  // 3. Extract Income Level
  let incomeLevel: IncomeLevel | null = null;
  if (
    normalized.includes('bpl') ||
    normalized.includes('garib') ||
    normalized.includes('nirdhan') ||
    normalized.includes('गरीब') ||
    normalized.includes('बीपीएल') ||
    normalized.includes('antodaya') ||
    normalized.includes('antyodaya')
  ) {
    incomeLevel = 'bpl';
  } else if (
    normalized.includes('low income') ||
    normalized.includes('income kam') ||
    normalized.includes('kam income') ||
    normalized.includes('income is low') ||
    normalized.includes('income is very low') ||
    normalized.includes('very low') ||
    normalized.includes('paise nahi') ||
    normalized.includes('paise kam') ||
    normalized.includes('mazdoor') ||
    normalized.includes('daily wage') ||
    normalized.includes('kam hai') ||
    normalized.includes('आय कम') ||
    normalized.includes('कम आय') ||
    normalized.includes('no income')
  ) {
    incomeLevel = 'low';
  } else if (normalized.includes('moderate') || normalized.includes('theek thaak')) {
    incomeLevel = 'moderate';
  } else if (normalized.includes('high') || normalized.includes('ameer')) {
    incomeLevel = 'high';
  }

  // 4. Family Situation & Gender
  let familySituation: FamilySituation | null = null;
  let gender: 'male' | 'female' | 'other' | null = null;

  if (
    normalized.includes('papa') ||
    normalized.includes('pitaji') ||
    normalized.includes('father') ||
    normalized.includes('पिता') ||
    normalized.includes('बाबूजी')
  ) {
    familySituation = 'father';
    gender = 'male';
  } else if (
    normalized.includes('vidhwa') ||
    normalized.includes('widow') ||
    normalized.includes('pati nahi') ||
    normalized.includes('husband passed away') ||
    normalized.includes('विधवा')
  ) {
    familySituation = 'widow';
    gender = 'female';
  } else if (
    normalized.includes('mataji') ||
    normalized.includes('maa') ||
    normalized.includes('mother') ||
    normalized.includes('माता')
  ) {
    familySituation = 'mother';
    gender = 'female';
  } else if (
    normalized.includes('student') ||
    normalized.includes('padhai') ||
    normalized.includes('college') ||
    normalized.includes('school') ||
    normalized.includes('chhatra') ||
    normalized.includes('छात्र')
  ) {
    familySituation = 'student';
  } else if (
    normalized.includes('kisan') ||
    normalized.includes('farmer') ||
    normalized.includes('kheti') ||
    normalized.includes('किसान')
  ) {
    familySituation = 'farmer';
  } else if (
    normalized.includes('family') ||
    normalized.includes('parivar') ||
    normalized.includes('परिवार')
  ) {
    familySituation = 'family';
  } else if (
    normalized.includes('dada') ||
    normalized.includes('dadi') ||
    normalized.includes('bujurg') ||
    normalized.includes('elderly') ||
    (age !== null && age >= 60)
  ) {
    familySituation = 'elderly';
  }

  // 5. Disability Status
  let disabilityStatus: boolean | null = null;
  if (
    normalized.includes('disab') ||
    normalized.includes('divyang') ||
    normalized.includes('handicap') ||
    normalized.includes('apang') ||
    normalized.includes('chal nahi sakte') ||
    normalized.includes('blind') ||
    normalized.includes('दिव्यांग')
  ) {
    disabilityStatus = true;
  } else if (
    normalized.includes('no disability') ||
    normalized.includes('koi disability nahi')
  ) {
    disabilityStatus = false;
  }

  // 6. Existing Benefits
  const existingBenefits: string[] = [];
  if (
    normalized.includes('no pension') ||
    normalized.includes('pension nahi') ||
    normalized.includes('does not receive a pension') ||
    normalized.includes('does not receive pension') ||
    normalized.includes('no govt pension') ||
    normalized.includes('पेंशन नहीं मिलती')
  ) {
    existingBenefits.push('no-pension');
  }

  if (
    normalized.includes('ration card hai') ||
    normalized.includes('ration milta hai') ||
    normalized.includes('have ration card')
  ) {
    existingBenefits.push('ration-card');
  }

  // 7. Documents Available
  const documentsAvailable: string[] = [];
  if (normalized.includes('aadhaar') || normalized.includes('aadhar') || normalized.includes('आधार')) {
    documentsAvailable.push('Aadhaar Card');
  }
  if (normalized.includes('ration card') || normalized.includes('राशन कार्ड')) {
    documentsAvailable.push('Ration Card');
  }
  if (normalized.includes('bank passbook') || normalized.includes('bank account') || normalized.includes('खाता')) {
    documentsAvailable.push('Bank Passbook');
  }
  if (normalized.includes('udid') || normalized.includes('disability certificate')) {
    documentsAvailable.push('Disability Certificate / UDID');
  }

  // 8. Type of Support Needed
  let supportType: SupportType | null = null;
  if (
    normalized.includes('pension') ||
    normalized.includes('वृद्धावस्था पेंशन') ||
    normalized.includes('पेंशन')
  ) {
    supportType = 'pension';
  } else if (
    normalized.includes('health') ||
    normalized.includes('hospital') ||
    normalized.includes('bimari') ||
    normalized.includes('doctor') ||
    normalized.includes('ilaj') ||
    normalized.includes('ayushman') ||
    normalized.includes('इलाज')
  ) {
    supportType = 'healthcare';
  } else if (
    normalized.includes('ghar') ||
    normalized.includes('makan') ||
    normalized.includes('awas') ||
    normalized.includes('housing') ||
    normalized.includes('आवास')
  ) {
    supportType = 'housing';
  } else if (
    normalized.includes('ration') ||
    normalized.includes('food') ||
    normalized.includes('anaaj') ||
    normalized.includes('राशन')
  ) {
    supportType = 'ration';
  } else if (
    normalized.includes('scholarship') ||
    normalized.includes('padhai') ||
    normalized.includes('chhatravritti') ||
    normalized.includes('छात्रवृत्ति')
  ) {
    supportType = 'scholarship';
  } else if (
    normalized.includes('naukri') ||
    normalized.includes('rozgar') ||
    normalized.includes('kam chahiye') ||
    normalized.includes('mgnrega') ||
    normalized.includes('रोजगार')
  ) {
    supportType = 'employment';
  } else if (disabilityStatus === true) {
    supportType = 'disability';
  }

  return {
    age,
    state,
    incomeLevel,
    familySituation,
    disabilityStatus,
    existingBenefits,
    documentsAvailable,
    supportType,
    gender,
    isRural: isRural ? true : null,
    rawTranscript: text,
    language: currentLanguage
  };
}

export interface FollowUpQuestion {
  field: 'age' | 'state' | 'incomeLevel' | 'existingBenefits' | 'disabilityStatus';
  questionEn: string;
  questionHi: string;
  questionHinglish?: string;
  questionByLang?: Record<SupportedLanguage, string>;
  quickOptions: {
    labelEn: string;
    labelHi: string;
    labelByLang?: Record<SupportedLanguage, string>;
    value: any;
  }[];
}

const FOLLOW_UP_TRANSLATIONS: Record<
  'age' | 'state' | 'incomeLevel' | 'existingBenefits',
  {
    question: Record<SupportedLanguage, string>;
    options: {
      labels: Record<SupportedLanguage, string>;
      value: any;
    }[];
  }
> = {
  age: {
    question: {
      en: "What is the applicant's approximate age?",
      hi: 'आवेदक की उम्र कितने वर्ष है?',
      ta: 'விண்ணப்பதாரரின் தோராயமான வயது என்ன?',
      te: 'దరఖాస్తుదారుడి సుమారు వయస్సు ఎంత?',
      ml: 'അപേക്ഷകന്റെ ഏകദേശ പ്രായം എത്രയാണ്?',
      kn: 'ಅರ್ಜಿದಾರರ ಅಂದಾಜು ವಯಸ್ಸು ಎಷ್ಟು?',
      bn: 'আবেদনকারীর আনুমানিক বয়স কত?',
      mr: 'अर्जदाराचे अंदाजे वय किती आहे?',
      gu: 'અરજદારની અંદાજિત ઉંમર કેટલી છે?',
      pa: 'ਬਿਨੈਕਾਰ ਦੀ ਅੰਦਾਜ਼ਨ ਉਮਰ ਕਿੰਨੀ ਹੈ?',
      or: 'ଆବେଦନକାରୀଙ୍କ ଆନୁମାନିକ ବୟସ କେତେ?',
      ur: 'درخواست گزار کی متوقع عمر کتنی ہے؟'
    },
    options: [
      {
        labels: {
          en: '60+ years (Senior Citizen)',
          hi: '60+ वर्ष (वरिष्ठ नागरिक)',
          ta: '60+ வயது (முதியவர்)',
          te: '60+ సంవత్సరాలు (సీనియర్ సిటిజన్)',
          ml: '60+ വയസ്സ് (മുതിർന്ന പൗരൻ)',
          kn: '60+ ವರ್ಷ (ಹಿರಿಯ ನಾಗರಿಕ)',
          bn: '৬০+ বছর (প্রবীণ নাগরিক)',
          mr: '६०+ वर्षे (ज्येष्ठ नागरिक)',
          gu: '૬૦+ વર્ષ (વરિષ્ઠ નાગરિક)',
          pa: '60+ ਸਾਲ (ਬਜ਼ੁਰਗ ਨਾਗਰਿਕ)',
          or: '୬୦+ ବର୍ଷ (ବରିଷ୍ଠ ନାଗରିକ)',
          ur: '60+ سال (سینئر شہری)'
        },
        value: 65
      },
      {
        labels: {
          en: '40–59 years',
          hi: '40–59 वर्ष',
          ta: '40–59 வயது',
          te: '40–59 సంవత్సరాలు',
          ml: '40–59 വയസ്സ്',
          kn: '40–59 ವರ್ಷ',
          bn: '৪০–৫৯ বছর',
          mr: '४०–५९ वर्षे',
          gu: '૪૦–૫૯ વર્ષ',
          pa: '40–59 ਸਾਲ',
          or: '୪୦–୫୯ ବର୍ଷ',
          ur: '40–59 سال'
        },
        value: 50
      },
      {
        labels: {
          en: '18–39 years',
          hi: '18–39 वर्ष',
          ta: '18–39 வயது',
          te: '18–39 సంవత్సరాలు',
          ml: '18–39 വയസ്സ്',
          kn: '18–39 ವರ್ಷ',
          bn: '১৮–৩৯ বছর',
          mr: '१८–३९ वर्षे',
          gu: '૧૮–૩૯ વર્ષ',
          pa: '18–39 ਸਾਲ',
          or: '୧୮–୩୯ ବର୍ଷ',
          ur: '18–39 سال'
        },
        value: 28
      },
      {
        labels: {
          en: 'Below 18 (Student/Child)',
          hi: '18 से कम (छात्र)',
          ta: '18க்கு கீழ் (மாணவர்)',
          te: '18 కంటే తక్కువ (విద్యార్థి)',
          ml: '18 വയസ്സിൽ താഴെ (വിദ്യാർത്ഥി)',
          kn: '18 ಕ್ಕಿಂತ ಕಡಿಮೆ (ವಿದ್ಯಾರ್ಥಿ)',
          bn: '১৮ বছরের নিচে (শিক্ষার্থী)',
          mr: '१८ पेक्षा कमी (विद्यार्थी)',
          gu: '૧૮ થી ઓછી (વિદ્યાર્થી)',
          pa: '18 ਤੋਂ ਘੱਟ (ਵਿਦਿਆਰਥੀ)',
          or: '୧୮ ରୁ କମ (ଛାତ୍ର)',
          ur: '18 سے کم (طالب علم)'
        },
        value: 16
      }
    ]
  },
  state: {
    question: {
      en: 'Which state do you live in?',
      hi: 'आप किस राज्य में रहते हैं?',
      ta: 'நீங்கள் எந்த மாநிலத்தில் வசிக்கிறீர்கள்?',
      te: 'మీరు ఏ రాష్ట్రంలో నివసిస్తున్నారు?',
      ml: 'നിങ്ങൾ ഏത് സംസ്ഥാനത്താണ് താമസിക്കുന്നത്?',
      kn: 'ನೀವು ಯಾವ ರಾಜ್ಯದಲ್ಲಿ ವಾಸಿಸುತ್ತಿದ್ದೀರಿ?',
      bn: 'আপনি কোন রাজ্যে বসবাস করেন?',
      mr: 'तुम्ही कोणत्या राज्यात राहता?',
      gu: 'તમે કયા રાજ્યમાં રહો છો?',
      pa: 'ਤੁਸੀਂ ਕਿਹੜੇ ਸੂਬੇ ਵਿੱਚ ਰਹਿੰਦੇ ਹੋ?',
      or: 'ଆପଣ କେଉଁ ରାଜ୍ୟରେ ବାସ କରନ୍ତି?',
      ur: 'آپ کس ریاست میں رہتے ہیں؟'
    },
    options: [
      {
        labels: {
          en: 'Uttar Pradesh',
          hi: 'उत्तर प्रदेश',
          ta: 'உத்தரப் பிரதேசம்',
          te: 'ఉత్తర ప్రదేశ్',
          ml: 'ഉത്തർപ്രദേശ്',
          kn: 'ಉತ್ತರ ಪ್ರದೇಶ',
          bn: 'উত্তর প্রদেশ',
          mr: 'उत्तर प्रदेश',
          gu: 'ઉત્તર પ્રદેશ',
          pa: 'ਉੱਤਰ ਪ੍ਰਦੇਸ਼',
          or: 'ଉତ୍ତର ପ୍ରଦେଶ',
          ur: 'اتر پردیش'
        },
        value: 'Uttar Pradesh'
      },
      {
        labels: {
          en: 'Tamil Nadu',
          hi: 'तमिलनाडु',
          ta: 'தமிழ்நாடு',
          te: 'తమిళనాడు',
          ml: 'തമിഴ്നാട്',
          kn: 'ತಮಿಳುನಾಡು',
          bn: 'তামিলনাড়ু',
          mr: 'तामिळनाडू',
          gu: 'તમિલનાડુ',
          pa: 'ਤਾਮਿਲਨਾਡੂ',
          or: 'ତାମିଲନାଡୁ',
          ur: 'تمل ناڈو'
        },
        value: 'Tamil Nadu'
      },
      {
        labels: {
          en: 'Bihar / Rajasthan',
          hi: 'बिहार / राजस्थान',
          ta: 'பீகார் / ராஜஸ்தான்',
          te: 'బీహార్ / రాజస్థాన్',
          ml: 'ബീഹാർ / രാജസ്ഥാൻ',
          kn: 'ಬಿಹಾರ / ರಾಜಸ್ಥಾನ',
          bn: 'বিহার / রাজস্থান',
          mr: 'बिहार / राजस्थान',
          gu: 'બિહાર / રાજસ્થાન',
          pa: 'ਬਿਹਾਰ / ਰਾਜਸਥਾਨ',
          or: 'ବିହାର / ରାଜସ୍ଥାନ',
          ur: 'بہار / راجستھان'
        },
        value: 'Bihar'
      },
      {
        labels: {
          en: 'Maharashtra / Gujarat',
          hi: 'महाराष्ट्र / गुजरात',
          ta: 'மகாராஷ்டிரா / குஜராத்',
          te: 'మహారాష్ట్ర / గుజరాత్',
          ml: 'മഹാരാഷ്ട്ര / ഗുജറാത്ത്',
          kn: 'ಮಹಾರಾಷ್ಟ್ರ / ಗುಜರಾತ್',
          bn: 'মহারাষ্ট্র / গুজরাট',
          mr: 'महाराष्ट्र / गुजरात',
          gu: 'મહારાષ્ટ્ર / ગુજરાત',
          pa: 'ਮਹਾਰਾਸ਼ਟਰ / ਗੁਜਰਾਤ',
          or: 'ମହାରାଷ୍ଟ୍ର / ଗୁଜୁରାଟ',
          ur: 'مہاراشٹر / گجرات'
        },
        value: 'Maharashtra'
      },
      {
        labels: {
          en: 'West Bengal / Odisha',
          hi: 'पश्चिम बंगाल / ओडिशा',
          ta: 'மேற்கு வங்கம் / ஒடிசா',
          te: 'పశ్ಚಿమ బెంగాల్ / ఒడిశా',
          ml: 'പശ്ചിമ ബംഗാൾ / ഒഡീഷ',
          kn: 'ಪಶ್ಚಿಮ ಬಂಗಾಳ / ಒಡಿಶಾ',
          bn: 'পশ্চিমবঙ্গ / ওড়িশা',
          mr: 'पश्चिम बंगाल / ओडिशा',
          gu: 'પશ્ચિમ બંગાળ / ઓડિશા',
          pa: 'ਪੱਛਮੀ ਬੰਗਾਲ / ਓਡੀਸ਼ਾ',
          or: 'ପଶ୍ଚିମବଙ୍ଗ / ଓଡ଼ିଶା',
          ur: 'مغربی بنگال / اوڈیشہ'
        },
        value: 'West Bengal'
      },
      {
        labels: {
          en: 'All India / Other',
          hi: 'अन्य राज्य (संपूर्ण भारत)',
          ta: 'மற்ற மாநிலம் (அனைத்திந்தியா)',
          te: 'ఇతర రాష్ట్రం (అఖిల భారతదేశం)',
          ml: 'മറ്റ് സംസ്ഥാനങ്ങൾ',
          kn: 'ಇತರ ರಾಜ್ಯ (ಸಮಗ್ರ ಭಾರತ)',
          bn: 'অন্যান্য রাজ্য (সমগ্র ভারত)',
          mr: 'इतर राज्य (संपूर्ण भारत)',
          gu: 'અન્ય રાજ્ય (સમગ્ર ભારત)',
          pa: 'ਹੋਰ ਸੂਬਾ (ਸਮੁੱਚਾ ਭਾਰਤ)',
          or: 'ଅନ୍ୟ ରାଜ୍ୟ (ସମଗ୍ର ଭାରତ)',
          ur: 'دیگر ریاست (کل ہند)'
        },
        value: 'All India'
      }
    ]
  },
  incomeLevel: {
    question: {
      en: 'What is your household financial situation?',
      hi: 'आपके परिवार की आर्थिक स्थिति कैसी है?',
      ta: 'உங்கள் குடும்பத்தின் நிதி நிலைமை என்ன?',
      te: 'మీ కుటుంబ ఆర్థిక పరిస్థితి ఎలా ఉంది?',
      ml: 'നിങ്ങളുടെ കുടുംബത്തിന്റെ സാമ്പത്തിക സ്ഥിതി എന്താണ്?',
      kn: 'ನಿಮ್ಮ ಕುಟುಂಬದ ಆರ್ಥಿಕ ಪರಿಸ್ಥಿತಿ ಹೇಗಿದೆ?',
      bn: 'আপনার পরিবারের আর্থিক অবস্থা কেমন?',
      mr: 'तुमच्या कुटुंबाची आर्थिक परिस्थिती कशी आहे?',
      gu: 'તમારા પરિવારની આર્થિક સ્થિતિ કેવી છે?',
      pa: 'ਤੁਹਾਡੇ ਪਰਿਵਾਰ ਦੀ ਆਰਥਿਕ ਹਾਲਤ ਕਿਹੋ ਜਿਹੀ ਹੈ?',
      or: 'ଆପଣଙ୍କ ପରିବାରର ଆର୍ଥିକ ସ୍ଥିତି କିପରି?',
      ur: 'آپ کے خاندان کی مالی حالت کیسی ہے؟'
    },
    options: [
      {
        labels: {
          en: 'Low Income / BPL Card Holder',
          hi: 'कम आय / बीपीएल परिवार',
          ta: 'குறைந்த வருமானம் / BPL அட்டை',
          te: 'తక్కువ ఆదాయం / BPL కార్డుదారు',
          ml: 'കുറഞ്ഞ വരുമാനം / BPL കാർഡ്',
          kn: 'ಕಡಿಮೆ ಆದಾಯ / BPL ಕಾರ್ಡ್',
          bn: 'স্বল্প আয় / BPL কার্ডধারী',
          mr: 'अल्प उत्पन्न / BPL कुटुंब',
          gu: 'ઓછી આવક / BPL કાર્ડ ધારક',
          pa: 'ਘੱਟ ਆਮਦਨ / BPL ਕਾਰਡ ਧਾਰਕ',
          or: 'ସ୍ୱଳ୍ପ ଆୟ / BPL କାର୍ଡଧାରୀ',
          ur: 'کم آمدنی / BPL کارڈ ہولڈر'
        },
        value: 'low'
      },
      {
        labels: {
          en: 'Daily Wage / Very Low Income',
          hi: 'दिहाड़ी मजदूर / बहुत कम आय',
          ta: 'தினக்கூலி / மிகக் குறைந்த வருமானம்',
          te: 'దినసరి కూలీ / చాలా తక్కువ ఆదాయం',
          ml: 'ദിവസവേതനം / വളരെ കുറഞ്ഞ വരുമാനം',
          kn: 'ದೈನಂದಿನ ಕೂಲಿ / ಅತ್ಯಂತ ಕಡಿಮೆ ಆದಾಯ',
          bn: 'দিনমজুর / অতি স্বল্প আয়',
          mr: 'रोजंदारी मजूर / अतिशय कमी उत्पन्न',
          gu: 'દૈનિક મજૂર / ખૂબ ઓછી આવક',
          pa: 'ਦਿਹਾੜੀਦਾਰ / ਬਹੁਤ ਘੱਟ ਆਮਦਨ',
          or: 'ଦିନ ମଜୁରିଆ / ବହୁତ କମ ଆୟ',
          ur: 'دیہاڑی دار مزدور / بہت کم آمدنی'
        },
        value: 'bpl'
      },
      {
        labels: {
          en: 'Moderate Income',
          hi: 'मध्यम आय',
          ta: 'நடுத்தர வருமானம்',
          te: 'మధ్యస్థ ఆదాయం',
          ml: 'ഇടത്തരം വരുമാനം',
          kn: 'ಮಧ್ಯಮ ಆದಾಯ',
          bn: 'মধ্যম আয়',
          mr: 'मध्यम उत्पन्न',
          gu: 'મધ્યમ આવક',
          pa: 'ਦਰਮਿਆਨੀ ਆਮਦਨ',
          or: 'ମଧ୍ୟମ ଆୟ',
          ur: 'درمیانی آمدنی'
        },
        value: 'moderate'
      }
    ]
  },
  existingBenefits: {
    question: {
      en: 'Is the applicant currently receiving any government pension?',
      hi: 'क्या आवेदक को वर्तमान में कोई सरकारी पेंशन मिलती है?',
      ta: 'விண்ணப்பதாரருக்கு தற்போது ஏதேனும் அரசு ஓய்வூதியம் கிடைக்கிறதா?',
      te: 'దరఖాస్తుదారుడికి ప్రస్తుతం ఏదైనా ప్రభుత్వ పెన్షన్ అందుతోందా?',
      ml: 'അപേക്ഷകന് നിലവിൽ എന്തെങ്കിലും സർക്കാർ പെൻഷൻ ലഭിക്കുന്നുണ്ടോ?',
      kn: 'ಅರ್ಜಿದಾರರಿಗೆ ಪ್ರಸ್ತುತ ಯಾವುದೇ ಸರ್ಕಾರಿ ಪಿಂಚಣಿ ದೊರೆಯುತ್ತಿದೆಯೇ?',
      bn: 'আবেদনকারী কি বর্তমানে কোনো সরকারি ভাতা বা পেনশন পান?',
      mr: 'अर्जदाराला सध्या कोणतीही सरकारी पेन्शन मिळते का?',
      gu: 'શું અરજદારને હાલમાં કોઈ સરકારી પેન્શન મળે છે?',
      pa: 'ਕੀ ਬਿਨੈਕਾਰ ਨੂੰ ਇਸ ਵੇਲੇ ਕੋਈ ਸਰਕਾਰੀ ਪੈਨਸ਼ਨ ਮਿਲਦੀ ਹੈ?',
      or: 'ଆବେଦନକାରୀଙ୍କୁ ବର୍ତ୍ତମାନ କୌଣସି ସରକାରୀ ଭତ୍ତା ମିଳୁଛି କି?',
      ur: 'کیا درخواست گزار کو فی الحال کوئی سرکاری پنشن ملتی ہے؟'
    },
    options: [
      {
        labels: {
          en: 'No Pension Received',
          hi: 'नहीं, कोई पेंशन नहीं मिलती',
          ta: 'இல்லை, எந்த ஓய்வூதியமும் இல்லை',
          te: 'లేదు, ఎటువంటి పెన్షన్ అందట్లేదు',
          ml: 'ഇല്ല, പെൻഷൻ ലഭിക്കുന്നില്ല',
          kn: 'ಇಲ್ಲ, ಯಾವುದೇ ಪಿಂಚಣಿ ಬರುತ್ತಿಲ್ಲ',
          bn: 'না, কোনো ভাতা বা পেনশন পাই না',
          mr: 'नाही, कोणतीही पेन्शन मिळत नाही',
          gu: 'ના, કોઈ પેન્શન મળતું નથી',
          pa: 'ਨਹੀਂ, ਕੋਈ ਪੈਨਸ਼ਨ ਨਹੀਂ ਮਿਲਦੀ',
          or: 'ନାହିଁ, କୌଣସି ଭତ୍ତା ମିଳୁନାହିଁ',
          ur: 'نہیں، کوئی پنشن نہیں ملتی'
        },
        value: ['no-pension']
      },
      {
        labels: {
          en: 'Already Receiving Pension',
          hi: 'हाँ, पहले से पेंशन मिलती है',
          ta: 'ஆம், ஏற்கனவே ஓய்வூதியம் பெறுகிறேன்',
          te: 'అవును, ఇప్పటికే పెన్షన్ వస్తోంది',
          ml: 'അതെ, നിലവിൽ പെൻഷൻ ലഭിക്കുന്നുണ്ട്',
          kn: 'ಹೌದು, ಈಗಾಗಲೇ ಪಿಂಚಣಿ ಸಿಗುತ್ತಿದೆ',
          bn: 'হ্যাঁ, ইতিমধ্যে পেনশন পাচ্ছি',
          mr: 'होय, आधीच पेन्शन मिळते',
          gu: 'હા, પહેલાથી પેન્શન મળે છે',
          pa: 'ਹਾਂ, ਪਹਿਲਾਂ ਤੋਂ ਪੈਨਸ਼ਨ ਮਿਲਦੀ ਹੈ',
          or: 'ହଁ, ଆଗରୁ ଭତ୍ତା ମିଳୁଛି',
          ur: 'ہاں، پہلے سے پنشن ملتی ہے'
        },
        value: ['has-pension']
      }
    ]
  }
};

export function getEssentialFollowUpQuestion(
  profile: UserProfile,
  language: SupportedLanguage = 'en'
): FollowUpQuestion | null {
  let targetField: 'age' | 'state' | 'incomeLevel' | 'existingBenefits' | null = null;

  if (profile.age === null) {
    targetField = 'age';
  } else if (!profile.state) {
    targetField = 'state';
  } else if (!profile.incomeLevel) {
    targetField = 'incomeLevel';
  } else if (
    profile.age >= 60 &&
    !profile.existingBenefits.includes('no-pension') &&
    !profile.existingBenefits.includes('has-pension')
  ) {
    targetField = 'existingBenefits';
  }

  if (!targetField) return null;

  const data = FOLLOW_UP_TRANSLATIONS[targetField];
  return {
    field: targetField,
    questionEn: data.question.en,
    questionHi: data.question.hi,
    questionByLang: data.question,
    quickOptions: data.options.map((opt) => ({
      labelEn: opt.labels.en,
      labelHi: opt.labels.hi,
      labelByLang: opt.labels,
      value: opt.value
    }))
  };
}
