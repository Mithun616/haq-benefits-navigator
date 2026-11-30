import { UserProfile, IncomeLevel, FamilySituation, SupportType, SupportedLanguage } from './types';

// Map Hindi number words to integers (for speech like "athsath saal" or "painsath")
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
  'sau': 100,
  '60': 60,
  '61': 61,
  '62': 62,
  '63': 63,
  '64': 64,
  '65': 65,
  '66': 66,
  '67': 67,
  '68': 68,
  '69': 69,
  '70': 70,
  '75': 75,
  '80': 80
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
  // Match digit age patterns like "68 years", "68 saal", "age 68", "68 varsh", "68 yrs", "68"
  const ageRegex = /(\b\d{1,3}\b)\s*(years?|saal|varsh|yrs|साल|वर्ष|ke\s+hain|ki\s+hain|age)?/i;
  const directNumMatch = normalized.match(ageRegex);
  
  if (directNumMatch && directNumMatch[1]) {
    const parsed = parseInt(directNumMatch[1], 10);
    if (parsed >= 1 && parsed <= 115) {
      age = parsed;
    }
  }

  // Check Hindi word numbers if no numeric digits matched
  if (age === null) {
    for (const [word, num] of Object.entries(HINDI_NUMBER_WORDS)) {
      if (new RegExp(`\\b${word}\\b(\\s*(saal|varsh|साल|वर्ष))?`, 'i').test(normalized)) {
        age = num;
        break;
      }
    }
  }

  // Senior citizen keywords if specific age is not mentioned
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
      age = 65; // realistic default baseline for elderly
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

  // Rural indicator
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
    normalized.includes('paise nahi') ||
    normalized.includes('paise kam') ||
    normalized.includes('mazdoor') ||
    normalized.includes('daily wage') ||
    normalized.includes('income bohot kam') ||
    normalized.includes('kam hai') ||
    normalized.includes('आय कम') ||
    normalized.includes('कम आय') ||
    normalized.includes('no income') ||
    normalized.includes('koi aamadni nahi')
  ) {
    incomeLevel = 'low';
  } else if (normalized.includes('moderate') || normalized.includes('theek thaak')) {
    incomeLevel = 'moderate';
  } else if (normalized.includes('high') || normalized.includes('ameer') || normalized.includes('acchi income')) {
    incomeLevel = 'high';
  }

  // 4. Family Situation & Gender
  let familySituation: FamilySituation | null = null;
  let gender: 'male' | 'female' | 'other' | null = null;

  if (
    normalized.includes('papa') ||
    normalized.includes('pitaji') ||
    normalized.includes('father') ||
    normalized.includes('pitaji ki') ||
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
    normalized.includes('husband expired') ||
    normalized.includes('विधवा')
  ) {
    familySituation = 'widow';
    gender = 'female';
  } else if (
    normalized.includes('mataji') ||
    normalized.includes('maa') ||
    normalized.includes('mother') ||
    normalized.includes('ammi') ||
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
    normalized.includes('छात्र') ||
    normalized.includes('छात्रा')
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
    normalized.includes('ghar wale') ||
    normalized.includes('परिवार')
  ) {
    familySituation = 'family';
  } else if (
    normalized.includes('dada') ||
    normalized.includes('dadi') ||
    normalized.includes('bujurg') ||
    normalized.includes('elderly') ||
    normalized.includes('senior citizen') ||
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
    normalized.includes('divyangjan') ||
    normalized.includes('chal nahi sakte') ||
    normalized.includes('blind') ||
    normalized.includes('dekh nahi sakte') ||
    normalized.includes('दिव्यांग') ||
    normalized.includes('अपंग')
  ) {
    disabilityStatus = true;
  } else if (
    normalized.includes('no disability') ||
    normalized.includes('koi disability nahi') ||
    normalized.includes('theek hain physically')
  ) {
    disabilityStatus = false;
  }

  // 6. Existing Benefits
  const existingBenefits: string[] = [];
  if (
    normalized.includes('no pension') ||
    normalized.includes('pension nahi') ||
    normalized.includes('pension nahi mil') ||
    normalized.includes('does not receive a pension') ||
    normalized.includes('does not receive pension') ||
    normalized.includes('pension nahi aati') ||
    normalized.includes('no govt pension') ||
    normalized.includes('पेंशन नहीं मिलती') ||
    normalized.includes('पेंशन नहीं')
  ) {
    existingBenefits.push('no-pension');
  }

  if (
    normalized.includes('ration card hai') ||
    normalized.includes('ration milta hai') ||
    normalized.includes('have ration card') ||
    normalized.includes('bpl card hai')
  ) {
    existingBenefits.push('ration-card');
  }

  if (
    normalized.includes('pm kisan') ||
    normalized.includes('kisan samman')
  ) {
    existingBenefits.push('pm-kisan');
  }

  // 7. Type of Support Needed
  let supportType: SupportType | null = null;
  if (
    normalized.includes('pension') ||
    normalized.includes('monthly money') ||
    normalized.includes('pension chahiye') ||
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
    normalized.includes('dawa') ||
    normalized.includes('ayushman') ||
    normalized.includes('इलाज') ||
    normalized.includes('अस्पताल')
  ) {
    supportType = 'healthcare';
  } else if (
    normalized.includes('ghar') ||
    normalized.includes('makan') ||
    normalized.includes('awas') ||
    normalized.includes('housing') ||
    normalized.includes('chhat') ||
    normalized.includes('मकान') ||
    normalized.includes('आवास')
  ) {
    supportType = 'housing';
  } else if (
    normalized.includes('ration') ||
    normalized.includes('food') ||
    normalized.includes('anaaj') ||
    normalized.includes('khana') ||
    normalized.includes('gehu') ||
    normalized.includes('chawal') ||
    normalized.includes('राशन')
  ) {
    supportType = 'ration';
  } else if (
    normalized.includes('scholarship') ||
    normalized.includes('padhai') ||
    normalized.includes('fees') ||
    normalized.includes('fee mafi') ||
    normalized.includes('chhatravritti') ||
    normalized.includes('छात्रवृत्ति')
  ) {
    supportType = 'scholarship';
  } else if (
    normalized.includes('naukri') ||
    normalized.includes('rozgar') ||
    normalized.includes('kam chahiye') ||
    normalized.includes('employment') ||
    normalized.includes('mgnrega') ||
    normalized.includes('रोजगार') ||
    normalized.includes('काम')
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
  questionHinglish: string;
  quickOptions: { labelEn: string; labelHi: string; value: any }[];
}

export function getEssentialFollowUpQuestion(profile: UserProfile): FollowUpQuestion | null {
  // Check in order of priority: 1. Age, 2. State, 3. Income, 4. Existing pension (if elderly)
  if (profile.age === null) {
    return {
      field: 'age',
      questionEn: 'What is the applicant\'s approximate age?',
      questionHi: 'आवेदक की उम्र कितने वर्ष है?',
      questionHinglish: 'Aavedak ki umar kitne saal hai?',
      quickOptions: [
        { labelEn: '60+ years (Senior Citizen)', labelHi: '60+ वर्ष (वरिष्ठ नागरिक)', value: 65 },
        { labelEn: '40–59 years', labelHi: '40-59 वर्ष', value: 50 },
        { labelEn: '18–39 years', labelHi: '18-39 वर्ष', value: 28 },
        { labelEn: 'Below 18 (Student/Child)', labelHi: '18 से कम (छात्र)', value: 16 }
      ]
    };
  }

  if (!profile.state) {
    return {
      field: 'state',
      questionEn: 'Which state do you live in?',
      questionHi: 'आप किस राज्य में रहते हैं?',
      questionHinglish: 'Aap kaunse state mein rehte hain?',
      quickOptions: [
        { labelEn: 'Uttar Pradesh', labelHi: 'उत्तर प्रदेश', value: 'Uttar Pradesh' },
        { labelEn: 'Bihar', labelHi: 'बिहार', value: 'Bihar' },
        { labelEn: 'Rajasthan', labelHi: 'राजस्थान', value: 'Rajasthan' },
        { labelEn: 'Madhya Pradesh', labelHi: 'मध्य प्रदेश', value: 'Madhya Pradesh' },
        { labelEn: 'Delhi', labelHi: 'दिल्ली', value: 'Delhi' },
        { labelEn: 'Other State', labelHi: 'अन्य राज्य', value: 'All India' }
      ]
    };
  }

  if (!profile.incomeLevel) {
    return {
      field: 'incomeLevel',
      questionEn: 'What is your household financial situation?',
      questionHi: 'आपके परिवार की आर्थिक स्थिति कैसी है?',
      questionHinglish: 'Aapke parivar ki aarthik sthiti kaisi hai?',
      quickOptions: [
        { labelEn: 'Low Income / BPL Card Holder', labelHi: 'कम आय / बीपीएल परिवार', value: 'low' },
        { labelEn: 'Daily Wage / Very Low', labelHi: 'दिहाड़ी मजदूर / बहुत कम आय', value: 'bpl' },
        { labelEn: 'Moderate Income', labelHi: 'मध्यम आय', value: 'moderate' }
      ]
    };
  }

  // If age >= 60 and we don't know if they receive pension
  if (profile.age >= 60 && !profile.existingBenefits.includes('no-pension')) {
    return {
      field: 'existingBenefits',
      questionEn: 'Does the applicant currently receive any government pension?',
      questionHi: 'क्या आवेदक को वर्तमान में कोई सरकारी पेंशन मिलती है?',
      questionHinglish: 'Kya aavedak ko abhi koi sarkari pension milti hai?',
      quickOptions: [
        { labelEn: 'No Pension Received', labelHi: 'नहीं, कोई पेंशन नहीं मिलती', value: ['no-pension'] },
        { labelEn: 'Already Receiving Pension', labelHi: 'हाँ, पहले से पेंशन मिलती है', value: ['has-pension'] }
      ]
    };
  }

  return null;
}
