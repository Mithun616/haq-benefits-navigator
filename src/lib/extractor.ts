import {
  UserProfile,
  IncomeLevel,
  FamilySituation,
  SupportType,
  SupportedLanguage
} from './types';

// Map Hindi / Hinglish number words to integers
const NUMBER_WORDS: Record<string, number> = {
  'ek': 1, 'do': 2, 'teen': 3, 'chaar': 4, 'paanch': 5, 'chhe': 6, 'saat': 7, 'aath': 8, 'nau': 9, 'das': 10,
  'gyarah': 11, 'barah': 12, 'terah': 13, 'chaudah': 14, 'pandrah': 15, 'solah': 16, 'satrah': 17, 'atharah': 18, 'unnees': 19,
  'bees': 20, 'ikkees': 21, 'baees': 22, 'teis': 23, 'chaubees': 24, 'pachees': 25, 'chhabees': 26, 'sattaees': 27, 'atthaees': 28, 'untees': 29,
  'tees': 30, 'pentees': 35, 'chalis': 40, 'pantalis': 45, 'pachas': 50, 'pachpan': 55,
  'saath': 60, 'eksath': 61, 'basath': 62, 'tirsath': 63, 'chaunsath': 64, 'painsath': 65,
  'chhiyasath': 66, 'sadsath': 67, 'athsath': 68, 'unhattar': 69, 'sattar': 70,
  'ikhattar': 71, 'bahattar': 72, 'tihattar': 73, 'chauhattar': 74, 'pachhattar': 75,
  'assi': 80, 'pachasi': 85, 'nabbe': 90, 'pichanve': 95, 'sau': 100
};

export const ALL_INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Puducherry', 'Chandigarh'
];

export interface CorrectionResult {
  profile: UserProfile;
  detectedCorrection: string | null;
}

/**
 * Detects user corrections (e.g. "Actually, my father is 72, not 68", "Change my state to Bihar")
 */
export function detectAndApplyCorrection(
  text: string,
  currentProfile: UserProfile
): CorrectionResult {
  const norm = text.toLowerCase().trim();
  const updated = { ...currentProfile };
  let detectedCorrection: string | null = null;

  // 1. Age correction: e.g. "actually ... is 72, not 68" or "age is 72" or "not 68, 72"
  const ageCorrectionMatch = norm.match(/(?:actually|correction|change|not|nahi|galti se|instead of)?\s*(?:age|umr|umar|father|mother|pita|baap|dad|daada)?\s*(?:is|to|h|hain)?\s*(\d{1,3})\s*(?:years?|saal|varsh|yr)?\s*(?:not|nahi|na ki)?\s*(\d{1,3})?/i);
  if (
    norm.includes('actually') ||
    norm.includes('not ') ||
    norm.includes('nahi') ||
    norm.includes('correction') ||
    norm.includes('change') ||
    norm.includes('galti se') ||
    norm.includes('badal')
  ) {
    // Check if new number is provided
    const numbers = norm.match(/\b\d{1,3}\b/g);
    if (numbers && numbers.length > 0) {
      const candidates = numbers.map(n => parseInt(n, 10)).filter(n => n >= 1 && n <= 115);
      const newAge = candidates.find(n => n !== currentProfile.age);
      if (newAge !== undefined) {
        const oldAge = currentProfile.age;
        updated.age = newAge;
        detectedCorrection = `Age updated to ${newAge}${oldAge ? ` (was ${oldAge})` : ''}`;
      }
    }

    // Check state correction
    for (const st of ALL_INDIAN_STATES) {
      if (norm.includes(st.toLowerCase()) && st.toLowerCase() !== currentProfile.state?.toLowerCase()) {
        const oldState = currentProfile.state;
        updated.state = st;
        detectedCorrection = `State updated to ${st}${oldState ? ` (was ${oldState})` : ''}`;
        break;
      }
    }

    // Check income correction
    if (norm.includes('bpl') || norm.includes('garibi rekha')) {
      updated.incomeLevel = 'bpl';
      detectedCorrection = 'Income level updated to Below Poverty Line (BPL)';
    } else if (norm.includes('low income') || norm.includes('kam aay') || norm.includes('कम आय')) {
      updated.incomeLevel = 'low';
      detectedCorrection = 'Income level updated to Low Income';
    }

    // Check occupation/situation correction
    if (norm.includes('farmer') || norm.includes('kisan') || norm.includes('किसान')) {
      updated.isFarmer = true;
      updated.occupation = 'Farmer';
      updated.familySituation = 'farmer';
      detectedCorrection = 'Profile updated to Farmer';
    } else if (norm.includes('student') || norm.includes('padhai') || norm.includes('college')) {
      updated.studentStatus = true;
      updated.occupation = 'Student';
      updated.familySituation = 'student';
      detectedCorrection = 'Profile updated to Student';
    }
  }

  if (detectedCorrection) {
    updated.correctionsHistory = [
      ...(currentProfile.correctionsHistory || []),
      detectedCorrection
    ];
  }

  return { profile: updated, detectedCorrection };
}

/**
 * Context-sensitive extraction engine supporting arbitrary real-world citizen requests
 */
export function extractProfileFromText(
  text: string,
  currentLanguage: SupportedLanguage = 'en',
  previousProfile?: UserProfile | null
): UserProfile {
  const norm = text.toLowerCase().trim();

  // 1. Extract Age
  let age: number | null = previousProfile?.age ?? null;
  const ageRegex = /\b(\d{1,3})\s*(?:years?|saal|varsh|yrs|साल|वर्ष|ke\s+hain|ki\s+hain|age|வயது|సంవత్సరాలు|വയസ്സ്|ವರ್ಷ|বছর|वर्षे|વર્ષ|ਸਾਲ|ବର୍ଷ|سال)?\b/i;
  const numMatch = norm.match(ageRegex);

  if (numMatch && numMatch[1]) {
    const parsed = parseInt(numMatch[1], 10);
    if (parsed >= 1 && parsed <= 115) {
      age = parsed;
    }
  }

  if (age === null) {
    for (const [word, num] of Object.entries(NUMBER_WORDS)) {
      if (new RegExp(`\\b${word}\\b(\\s*(saal|varsh|साल|वर्ष|age))?`, 'i').test(norm)) {
        age = num;
        break;
      }
    }
  }

  // Common descriptive age keywords
  if (age === null) {
    if (
      norm.includes('senior citizen') ||
      norm.includes('bujurg') ||
      norm.includes('vriddh') ||
      norm.includes('elderly') ||
      norm.includes('बुजुर्ग') ||
      norm.includes('முதியவர்') ||
      norm.includes('వృద్ధ') ||
      norm.includes('പ്രായം ചെന്ന') ||
      norm.includes('ಹಿರಿಯ') ||
      norm.includes('বয়স্ক') ||
      norm.includes('વૃદ્ધ') ||
      norm.includes('ਬਜ਼ੁਰਗ') ||
      norm.includes('ବରିଷ୍ଠ') ||
      norm.includes('بزرگ')
    ) {
      age = 65;
    } else if (norm.includes('teenager') || norm.includes('minor') || norm.includes('bachha')) {
      age = 16;
    }
  }

  // 2. Extract State
  let state: string | null = previousProfile?.state ?? null;
  for (const st of ALL_INDIAN_STATES) {
    if (norm.includes(st.toLowerCase())) {
      state = st;
      break;
    }
  }

  // Multilingual state names
  if (!state) {
    if (norm.includes('तमिलनाडु') || norm.includes('தமிழ்நாடு') || norm.includes('tamil nadu') || norm.includes('chennai') || norm.includes('salem') || norm.includes('madurai')) state = 'Tamil Nadu';
    else if (norm.includes('उत्तर प्रदेश') || norm.includes('uttar pradesh') || norm.includes('up') || norm.includes('lucknow') || norm.includes('varanasi') || norm.includes('kanpur')) state = 'Uttar Pradesh';
    else if (norm.includes('बिहार') || norm.includes('bihar') || norm.includes('patna') || norm.includes('gaya')) state = 'Bihar';
    else if (norm.includes('राजस्थान') || norm.includes('rajasthan') || norm.includes('jaipur')) state = 'Rajasthan';
    else if (norm.includes('महाराष्ट्र') || norm.includes('maharashtra') || norm.includes('mumbai') || norm.includes('pune')) state = 'Maharashtra';
    else if (norm.includes('पश्चिम बंगाल') || norm.includes('পশ্চিমবঙ্গ') || norm.includes('west bengal') || norm.includes('kolkata')) state = 'West Bengal';
    else if (norm.includes('दिल्ली') || norm.includes('delhi')) state = 'Delhi';
    else if (norm.includes('कर्नाटक') || norm.includes('ಕರ್ನಾಟಕ') || norm.includes('karnataka') || norm.includes('bengaluru')) state = 'Karnataka';
    else if (norm.includes('केरल') || norm.includes('കേരളം') || norm.includes('kerala') || norm.includes('kochi')) state = 'Kerala';
    else if (norm.includes('आंध्र प्रदेश') || norm.includes('ఆంధ్ర') || norm.includes('andhra pradesh')) state = 'Andhra Pradesh';
    else if (norm.includes('तेलंगाना') || norm.includes('తెలంగాణ') || norm.includes('telangana') || norm.includes('hyderabad')) state = 'Telangana';
    else if (norm.includes('गुजरात') || norm.includes('ગુજરાત') || norm.includes('gujarat') || norm.includes('ahmedabad')) state = 'Gujarat';
    else if (norm.includes('पंजाब') || norm.includes('ਪੰਜਾਬ') || norm.includes('punjab') || norm.includes('amritsar')) state = 'Punjab';
    else if (norm.includes('ओडिशा') || norm.includes('ଓଡ଼ିଆ') || norm.includes('odisha') || norm.includes('bhubaneswar')) state = 'Odisha';
    else if (norm.includes('मध्य प्रदेश') || norm.includes('madhya pradesh') || norm.includes('mp') || norm.includes('bhopal')) state = 'Madhya Pradesh';
    else if (norm.includes('झारखंड') || norm.includes('jharkhand') || norm.includes('ranchi')) state = 'Jharkhand';
    else if (norm.includes('हरियाणा') || norm.includes('haryana')) state = 'Haryana';
  }

  // 3. Extract Income Level
  let incomeLevel: IncomeLevel | null = previousProfile?.incomeLevel ?? null;
  if (
    norm.includes('bpl') ||
    norm.includes('below poverty') ||
    norm.includes('garibi rekha') ||
    norm.includes('गरीबी रेखा') ||
    norm.includes('வறுமைக் கோடு') ||
    norm.includes('దారిద్య్రరేఖ') ||
    norm.includes('ബിപിഎൽ') ||
    norm.includes('ಬಡತನ ರೇಖೆ') ||
    norm.includes('দারিদ্র্যসীমা') ||
    norm.includes('antodaya') ||
    norm.includes('antyodaya')
  ) {
    incomeLevel = 'bpl';
  } else if (
    norm.includes('low income') ||
    norm.includes('kam aay') ||
    norm.includes('kam kamai') ||
    norm.includes('poor family') ||
    norm.includes('financially weak') ||
    norm.includes('struggling financially') ||
    norm.includes('کم آمدنی') ||
    norm.includes('குறைந்த வருமானம்') ||
    norm.includes('తక్కువ ఆదాయం') ||
    norm.includes('കുറഞ്ഞ വരുമാനം') ||
    norm.includes('ಕಡಿಮೆ ಆದಾಯ') ||
    norm.includes('স্বল্প আয়') ||
    norm.includes('गरीब') ||
    norm.includes('कम आय')
  ) {
    incomeLevel = 'low';
  } else if (
    norm.includes('moderate income') ||
    norm.includes('middle class') ||
    norm.includes('madhyam varg') ||
    norm.includes('मध्यम वर्ग')
  ) {
    incomeLevel = 'moderate';
  } else if (
    norm.includes('no income') ||
    norm.includes('unemployed') ||
    norm.includes('berozgar') ||
    norm.includes('zero income') ||
    norm.includes('बेरोजगार') ||
    norm.includes('வேலையில்லை') ||
    norm.includes('வருமானம் இல்லை')
  ) {
    incomeLevel = 'none';
  } else if (norm.includes('high income') || norm.includes('rich') || norm.includes('tax payer')) {
    incomeLevel = 'high';
  }

  // Numerical income parsing (e.g. "50000 per year", "less than 2.5 lakh")
  if (incomeLevel === null) {
    if (norm.includes('2.5 lakh') || norm.includes('2.50 lakh') || norm.includes('2.5 लाख')) {
      incomeLevel = 'low';
    } else if (norm.includes('lakh') || norm.includes('lac')) {
      const lakhMatch = norm.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|लाख)/i);
      if (lakhMatch && lakhMatch[1]) {
        const val = parseFloat(lakhMatch[1]);
        if (val <= 1.5) incomeLevel = 'bpl';
        else if (val <= 3) incomeLevel = 'low';
        else if (val <= 8) incomeLevel = 'moderate';
        else incomeLevel = 'high';
      }
    }
  }

  // 4. Student Status & Education Level
  let studentStatus: boolean | null = previousProfile?.studentStatus ?? null;
  let educationLevel: string | null = previousProfile?.educationLevel ?? null;
  if (
    norm.includes('student') ||
    norm.includes('studying') ||
    norm.includes('college') ||
    norm.includes('school') ||
    norm.includes('vidyarthi') ||
    norm.includes('chhatra') ||
    norm.includes('engineering') ||
    norm.includes('degree') ||
    norm.includes('diploma') ||
    norm.includes('iti') ||
    norm.includes('scholarship') ||
    norm.includes('छात्र') ||
    norm.includes('विद्यार्थी') ||
    norm.includes('மாணவர்') ||
    norm.includes('విద్యార్థి') ||
    norm.includes('വിദ്യാർത്ഥി') ||
    norm.includes('ವಿದ್ಯಾರ್ಥಿ') ||
    norm.includes('ছাত্র') ||
    norm.includes('طالب علم') ||
    norm.includes('fees')
  ) {
    studentStatus = true;
    if (norm.includes('engineering') || norm.includes('b.tech') || norm.includes('btech')) educationLevel = 'Engineering';
    else if (norm.includes('college') || norm.includes('degree') || norm.includes('graduation')) educationLevel = 'Higher Education (College)';
    else if (norm.includes('class 10') || norm.includes('10th') || norm.includes('matric')) educationLevel = 'Class 10 (Matric)';
    else if (norm.includes('class 12') || norm.includes('12th') || norm.includes('intermediate')) educationLevel = 'Class 12 (Intermediate)';
    else if (norm.includes('iti') || norm.includes('diploma')) educationLevel = 'ITI / Polytechnic Diploma';
    else if (norm.includes('class 8') || norm.includes('8th')) educationLevel = 'Class 8';
  }

  // 5. Farmer Status & Agriculture
  let isFarmer: boolean | null = previousProfile?.isFarmer ?? null;
  let landHolding: string | null = previousProfile?.landHolding ?? null;
  if (
    norm.includes('farmer') ||
    norm.includes('kisan') ||
    norm.includes('farming') ||
    norm.includes('kheti') ||
    norm.includes('crop') ||
    norm.includes('agriculture') ||
    norm.includes('fasal') ||
    norm.includes('krishi') ||
    norm.includes('किसान') ||
    norm.includes('खेती') ||
    norm.includes('விவசாயி') ||
    norm.includes('రైతు') ||
    norm.includes('കർഷകൻ') ||
    norm.includes('ರೈತ') ||
    norm.includes('কৃষক') ||
    norm.includes('کسان')
  ) {
    isFarmer = true;
    if (norm.includes('small farmer') || norm.includes('chhota kisan') || norm.includes('marginal')) {
      landHolding = 'Small/Marginal Farmer (< 2 hectares)';
    } else if (norm.includes('landless') || norm.includes('bataidar') || norm.includes('tenant') || norm.includes('bhoomiheen')) {
      landHolding = 'Landless / Tenant Farmer';
    } else if (norm.includes('acre') || norm.includes('bigha') || norm.includes('hectare')) {
      landHolding = 'Landholding Cultivator';
    }
  }

  // 6. Street Vendor / Micro-Business
  let isStreetVendor: boolean | null = previousProfile?.isStreetVendor ?? null;
  if (
    norm.includes('vendor') ||
    norm.includes('street vendor') ||
    norm.includes('rehri') ||
    norm.includes('patri') ||
    norm.includes('thela') ||
    norm.includes('feriwala') ||
    norm.includes('hawker') ||
    norm.includes('cart') ||
    norm.includes('fruit seller') ||
    norm.includes('vegetable seller') ||
    norm.includes('chai') ||
    norm.includes('रेहड़ी') ||
    norm.includes('पटरी') ||
    norm.includes('ठेला') ||
    norm.includes('தெருவோர வியாபாரி') ||
    norm.includes('వీధి వ్యాపారి')
  ) {
    isStreetVendor = true;
  }

  // 7. Widowhood & Family Situation
  let isWidow: boolean | null = previousProfile?.isWidow ?? null;
  let familySituation: FamilySituation | null = previousProfile?.familySituation ?? null;

  if (
    norm.includes('widow') ||
    norm.includes('vidhwa') ||
    norm.includes('husband passed away') ||
    norm.includes('husband died') ||
    norm.includes('pati ka deces') ||
    norm.includes('pati nahi rahe') ||
    norm.includes('विधवा') ||
    norm.includes('விதவை') ||
    norm.includes('వితంతువు') ||
    norm.includes('വിധവ') ||
    norm.includes('ವಿಧವೆ') ||
    norm.includes('বিধবা') ||
    norm.includes('بیوہ')
  ) {
    isWidow = true;
    familySituation = 'widow';
  } else if (studentStatus) {
    familySituation = 'student';
  } else if (isFarmer) {
    familySituation = 'farmer';
  } else if (isStreetVendor) {
    familySituation = 'street_vendor';
  } else if (age && age >= 60) {
    familySituation = 'elderly';
  } else if (
    norm.includes('father') ||
    norm.includes('pitaji') ||
    norm.includes('papa') ||
    norm.includes('पिता') ||
    norm.includes('அப்பா')
  ) {
    familySituation = 'father';
  } else if (
    norm.includes('mother') ||
    norm.includes('mataji') ||
    norm.includes('mummy') ||
    norm.includes('माता') ||
    norm.includes('அம்மா')
  ) {
    familySituation = 'mother';
  } else if (norm.includes('family') || norm.includes('parivar') || norm.includes('bache')) {
    familySituation = 'family';
  }

  // 8. Disability Status
  let disabilityStatus: boolean | null = previousProfile?.disabilityStatus ?? null;
  let disabilityPercentage: number | null = previousProfile?.disabilityPercentage ?? null;
  if (
    norm.includes('disabled') ||
    norm.includes('disability') ||
    norm.includes('handicap') ||
    norm.includes('divyang') ||
    norm.includes('divyangjan') ||
    norm.includes('wheelchair') ||
    norm.includes('blind') ||
    norm.includes('deaf') ||
    norm.includes('udid') ||
    norm.includes('दिव्यांग') ||
    norm.includes('विकलांग') ||
    norm.includes('மாற்றுத்திறனாளி') ||
    norm.includes('దివ్యాంగులు') ||
    norm.includes('ഭിന്നശേഷി') ||
    norm.includes('ವಿಕಲಚೇತನ') ||
    norm.includes('প্রতিবন্ধী') ||
    norm.includes('معذور')
  ) {
    disabilityStatus = true;
    const pctMatch = norm.match(/(\d{1,3})\s*%/);
    if (pctMatch && pctMatch[1]) {
      disabilityPercentage = parseInt(pctMatch[1], 10);
    }
  } else if (norm.includes('no disability') || norm.includes('not disabled')) {
    disabilityStatus = false;
  }

  // 9. Housing Circumstances
  let housingType: 'kutcha' | 'pucca' | 'homeless' | 'rented' | null = previousProfile?.housingType ?? null;
  if (
    norm.includes('kutcha') ||
    norm.includes('kaccha makan') ||
    norm.includes('kachha') ||
    norm.includes('thatched') ||
    norm.includes('mud house') ||
    norm.includes('jhuggi') ||
    norm.includes('झोपड़ी') ||
    norm.includes('कच्चा मकान')
  ) {
    housingType = 'kutcha';
  } else if (norm.includes('homeless') || norm.includes('beghar') || norm.includes('no house') || norm.includes('ghar nahi hai')) {
    housingType = 'homeless';
  } else if (norm.includes('pucca') || norm.includes('pakka ghar')) {
    housingType = 'pucca';
  }

  // 10. Rural vs Urban Location
  let isRural: boolean | null = previousProfile?.isRural ?? null;
  if (
    norm.includes('village') ||
    norm.includes('gaon') ||
    norm.includes('rural') ||
    norm.includes('dehat') ||
    norm.includes('panchayat') ||
    norm.includes('गाँव') ||
    norm.includes('ग्रामीण') ||
    norm.includes('கிராமப்புறம்') ||
    norm.includes('గ్రామీణ') ||
    norm.includes('ഗ്രാമം') ||
    norm.includes('ಹಳ್ಳಿ') ||
    norm.includes('গ্রাম') ||
    norm.includes('دیہات')
  ) {
    isRural = true;
  } else if (
    norm.includes('city') ||
    norm.includes('town') ||
    norm.includes('urban') ||
    norm.includes('shahar') ||
    norm.includes('municipality') ||
    norm.includes('metro') ||
    norm.includes('शहर') ||
    norm.includes('शहरी') ||
    norm.includes('நகர்ப்புறம்') ||
    norm.includes('నగరం') ||
    norm.includes('നഗരം') ||
    norm.includes('ನಗರ') ||
    norm.includes('শহর') ||
    norm.includes('شہر')
  ) {
    isRural = false;
  }

  // 11. Multi-Need Intent Extraction (supports multiple simultaneous needs!)
  const detectedNeeds: SupportType[] = [];
  if (
    norm.includes('pension') ||
    norm.includes('old age') ||
    norm.includes('vriddha') ||
    norm.includes('पेंशन') ||
    norm.includes('ஓய்வூதியம்') ||
    norm.includes('పెన్షన్')
  ) {
    detectedNeeds.push('pension');
  }
  if (
    norm.includes('health') ||
    norm.includes('hospital') ||
    norm.includes('medical') ||
    norm.includes('illness') ||
    norm.includes('ayushman') ||
    norm.includes('bimar') ||
    norm.includes('ilaj') ||
    norm.includes('इलाज') ||
    norm.includes('स्वास्थ्य') ||
    norm.includes('மருத்துவ') ||
    norm.includes('ఆరోగ్య')
  ) {
    detectedNeeds.push('healthcare');
  }
  if (
    norm.includes('scholarship') ||
    norm.includes('college fees') ||
    norm.includes('school fees') ||
    norm.includes('fee assistance') ||
    norm.includes('study') ||
    norm.includes('education') ||
    norm.includes('छात्रवृत्ति') ||
    norm.includes('கல்வி உதவித்தொகை') ||
    norm.includes('స్కాలర్‌షిప్')
  ) {
    detectedNeeds.push('scholarship');
  }
  if (
    norm.includes('house') ||
    norm.includes('housing') ||
    norm.includes('makan') ||
    norm.includes('awas') ||
    norm.includes('घर') ||
    norm.includes('मकान') ||
    norm.includes('வீடு') ||
    norm.includes('ఇల్లు')
  ) {
    detectedNeeds.push('housing');
  }
  if (
    norm.includes('fisherman') ||
    norm.includes('fishermen') ||
    norm.includes('fisheries') ||
    norm.includes('fishing boat') ||
    norm.includes('aquaculture') ||
    norm.includes('matsya') ||
    norm.includes('மீனவர்')
  ) {
    detectedNeeds.push('fisheries');
  }
  if (
    norm.includes('dairy') ||
    norm.includes('cattle') ||
    norm.includes('goat') ||
    norm.includes('sheep') ||
    norm.includes('poultry') ||
    norm.includes('livestock') ||
    norm.includes('animal husbandry')
  ) {
    detectedNeeds.push('animal_husbandry');
  }
  if (
    norm.includes('farmer') ||
    norm.includes('kisan') ||
    norm.includes('farming') ||
    norm.includes('crop') ||
    norm.includes('fasal') ||
    norm.includes('agricult') ||
    norm.includes('कृषि') ||
    norm.includes('விவசாயம்') ||
    norm.includes('వ్యవసాయ')
  ) {
    detectedNeeds.push('agriculture');
  }
  if (
    norm.includes('ration') ||
    norm.includes('food') ||
    norm.includes('grain') ||
    norm.includes('ration card') ||
    norm.includes('anaaj') ||
    norm.includes('राशन') ||
    norm.includes('अनाज') ||
    norm.includes('ரேஷன்') ||
    norm.includes('రేషన్')
  ) {
    detectedNeeds.push('ration');
  }
  if (
    norm.includes('skill') ||
    norm.includes('training') ||
    norm.includes('course') ||
    norm.includes('learn trade') ||
    norm.includes('hunar') ||
    norm.includes('apprentice') ||
    norm.includes('कौशल') ||
    norm.includes('திறன் பயிற்சி')
  ) {
    detectedNeeds.push('skill_training');
  }
  if (
    norm.includes('msme') ||
    norm.includes('startup') ||
    norm.includes('enterprise') ||
    norm.includes('business loan') ||
    norm.includes('small business') ||
    norm.includes('shop loan') ||
    norm.includes('subsidy') ||
    norm.includes('uyegp')
  ) {
    detectedNeeds.push('msme');
  }
  if (
    norm.includes('vendor') ||
    norm.includes('thela') ||
    norm.includes('rehri') ||
    norm.includes('micro loan') ||
    norm.includes('working capital') ||
    norm.includes('स्वनिधि')
  ) {
    detectedNeeds.push('micro_business');
  }
  if (
    norm.includes('construction worker') ||
    norm.includes('labour') ||
    norm.includes('labor') ||
    norm.includes('mazdoor') ||
    norm.includes('migrant worker') ||
    norm.includes('unorganised worker')
  ) {
    detectedNeeds.push('labour');
  }
  if (
    norm.includes('shg') ||
    norm.includes('self help') ||
    norm.includes('gas') ||
    norm.includes('cylinder') ||
    norm.includes('ujjwala') ||
    norm.includes('lakhpati didi') ||
    norm.includes('magalir') ||
    norm.includes('maternity') ||
    norm.includes('pregnant')
  ) {
    detectedNeeds.push('women_empowerment');
  }
  if (
    norm.includes('job') ||
    norm.includes('employment') ||
    norm.includes('nrega') ||
    norm.includes('mgnrega') ||
    norm.includes('kam') ||
    norm.includes('काम') ||
    norm.includes('रोजगार')
  ) {
    detectedNeeds.push('employment');
  }
  if (
    norm.includes('disability') ||
    norm.includes('wheelchair') ||
    norm.includes('assistive') ||
    norm.includes('differently abled') ||
    norm.includes('udid')
  ) {
    detectedNeeds.push('disability');
  }
  if (norm.includes('insurance') || norm.includes('bima') || norm.includes('accident cover')) {
    detectedNeeds.push('insurance');
  }
  if (norm.includes('bus pass') || norm.includes('free bus') || norm.includes('transport') || norm.includes('tricycle')) {
    detectedNeeds.push('transport');
  }
  if (norm.includes('flood') || norm.includes('cyclone') || norm.includes('disaster') || norm.includes('drought')) {
    detectedNeeds.push('disaster_relief');
  }

  let supportType: SupportType | null = detectedNeeds[0] || previousProfile?.supportType || null;
  const secondarySupportTypes: SupportType[] = Array.from(
    new Set([...(previousProfile?.secondarySupportTypes || []), ...detectedNeeds.slice(1)])
  );

  let casteCategory: UserProfile['casteCategory'] = previousProfile?.casteCategory ?? null;
  if (/\b(?:scheduled caste|sc category|sc community|adi dravidar|dalit)\b/i.test(norm)) casteCategory = 'sc';
  else if (/\b(?:scheduled tribe|st category|st community|tribal|adivasi)\b/i.test(norm)) casteCategory = 'st';
  else if (/\b(?:most backward|mbc)\b/i.test(norm)) casteCategory = 'mbc';
  else if (/\b(?:obc|other backward)\b/i.test(norm)) casteCategory = 'obc';
  else if (/\b(?:minority|muslim|christian|sikh|jain|buddhist|parsi)\b/i.test(norm)) casteCategory = 'minority';
  else if (/\b(?:ews|economically weaker section)\b/i.test(norm)) casteCategory = 'ews';

  // 12. Gender
  let gender: 'male' | 'female' | 'other' | null = previousProfile?.gender ?? null;
  if (
    norm.includes('woman') ||
    norm.includes('female') ||
    norm.includes('lady') ||
    norm.includes('aurat') ||
    norm.includes('mahila') ||
    norm.includes('mother') ||
    norm.includes('widow') ||
    norm.includes('girl') ||
    norm.includes('महिला') ||
    norm.includes('பெண்') ||
    norm.includes('మహిళ')
  ) {
    gender = 'female';
  } else if (
    norm.includes('man') ||
    norm.includes('male') ||
    norm.includes('aadmi') ||
    norm.includes('purush') ||
    norm.includes('father') ||
    norm.includes('boy') ||
    norm.includes('पुरुष') ||
    norm.includes('ஆண்') ||
    norm.includes('పురుషుడు')
  ) {
    gender = 'male';
  }

  // 13. Existing benefits & documents
  const existingBenefits = [...(previousProfile?.existingBenefits || [])];
  if (norm.includes('ration card') && !existingBenefits.includes('ration-card')) existingBenefits.push('ration-card');
  if (norm.includes('job card') && !existingBenefits.includes('job-card')) existingBenefits.push('job-card');
  if (norm.includes('no pension') || norm.includes('pension nahi')) existingBenefits.push('no-pension');

  const documentsAvailable = [...(previousProfile?.documentsAvailable || [])];
  if (norm.includes('aadhaar') || norm.includes('aadhar')) documentsAvailable.push('Aadhaar Card');
  if (norm.includes('ration card')) documentsAvailable.push('Ration Card');
  if (norm.includes('bank') || norm.includes('passbook') || norm.includes('khata')) documentsAvailable.push('Bank Passbook');
  if (norm.includes('patta') || norm.includes('khatauni') || norm.includes('jamabandi')) documentsAvailable.push('Land Records');
  if (norm.includes('disability certificate') || norm.includes('udid')) documentsAvailable.push('Disability Certificate / UDID');

  return {
    age,
    state,
    district: previousProfile?.district ?? null,
    incomeLevel,
    familySituation,
    disabilityStatus,
    disabilityPercentage,
    existingBenefits: Array.from(new Set(existingBenefits)),
    documentsAvailable: Array.from(new Set(documentsAvailable)),
    supportType,
    secondarySupportTypes,
    gender,
    isRural,
    occupation: isFarmer ? 'Farmer' : studentStatus ? 'Student' : isStreetVendor ? 'Street Vendor' : previousProfile?.occupation ?? null,
    employmentStatus: studentStatus ? 'student' : isFarmer ? 'self_employed' : isStreetVendor ? 'self_employed' : previousProfile?.employmentStatus ?? null,
    studentStatus,
    educationLevel,
    isFarmer,
    isStreetVendor,
    isWidow,
    rationCardType: previousProfile?.rationCardType ?? null,
    housingType,
    landHolding,
    casteCategory,
    rawTranscript: text,
    language: currentLanguage
  };
}

export interface SmartFollowUp {
  field: string;
  category: string;
  question: Record<SupportedLanguage, string>;
  options: {
    label: Record<SupportedLanguage, string>;
    value: string;
  }[];
}

/**
 * Smart, context-sensitive follow-up question generator.
 * Never asks redundant questions if details are already provided.
 * Never asks students about pensions, or farmers about college scholarships.
 */
export function getSmartFollowUpQuestion(
  profile: UserProfile,
  language: SupportedLanguage = 'en'
): SmartFollowUp | null {
  // Scenario 1: Completely generic / unclear initial input
  // e.g. "My family is struggling financially and I need government help."
  if (
    !profile.supportType &&
    profile.familySituation !== 'elderly' &&
    !profile.studentStatus &&
    !profile.isFarmer &&
    !profile.isWidow &&
    !profile.disabilityStatus &&
    !profile.isStreetVendor
  ) {
    return {
      field: 'supportType',
      category: 'general',
      question: {
        en: 'What kind of assistance does your family need most right now?',
        hi: 'इस समय आपके परिवार को किस प्रकार की सरकारी सहायता की सबसे अधिक आवश्यकता है?',
        ta: 'தற்போது உங்கள் குடும்பத்திற்கு எந்த வகையான அரசு உதவி மிகவும் தேவைப்படுகிறது?',
        te: 'ప్రస్తుతం మీ కుటుంబానికి ఏ విధమైన ప్రభుత్వ సహాయం అత్యవసరం?',
        ml: 'ഇപ്പോൾ നിങ്ങളുടെ കുടുംബത്തിന് ഏത് തരത്തിലുള്ള സർക്കാർ സഹായമാണ് ഏറ്റവും ആവശ്യം?',
        kn: 'ಪ್ರಸ್ತುತ ನಿಮ್ಮ ಕುಟುಂಬಕ್ಕೆ ಯಾವ ರೀತಿಯ ಸರ್ಕಾರಿ ನೆರವು ಅತ್ಯಂತ ಅಗತ್ಯವಾಗಿದೆ?',
        bn: 'বর্তমানে আপনার পরিবারের জন্য কোন ধরণের সরকারি সহায়তা সবচেয়ে বেশি প্রয়োজন?',
        mr: 'सध्या आपल्या कुटुंबाला कोणत्या प्रकारच्या सरकारी मदतीची सर्वाधिक गरज आहे?',
        gu: 'હાલમાં તમારા પરિવારને કયા પ્રકારની સરકારી સહાયની સૌથી વધુ જરૂર છે?',
        pa: 'ਇਸ ਸਮੇਂ ਤੁਹਾਡੇ ਪਰਿਵਾਰ ਨੂੰ ਕਿਸ ਕਿਸਮ ਦੀ ਸਰਕਾਰੀ ਸਹਾਇਤਾ ਦੀ ਸਭ ਤੋਂ ਵੱਧ ਲੋੜ ਹੈ?',
        or: 'ବର୍ତ୍ତମାନ ଆପଣଙ୍କ ପରିବାରକୁ କେଉଁ ପ୍ରକାରର ସରକାରୀ ସହାୟତା ଆବଶ୍ୟକ?',
        ur: 'اس وقت آپ کے خاندان کو کس قسم کی سرکاری مدد کی سب سے زیادہ ضرورت ہے؟'
      },
      options: [
        {
          label: {
            en: 'Healthcare (Free Hospitalization)',
            hi: 'स्वास्थ्य एवं मुफ्त इलाज (आयुष्मान भारत)',
            ta: 'மருத்துவ சிகிச்சை (ஆயுஷ்மான் பாரத்)',
            te: 'ఆరోగ్యం & ఉచిత వైద్యం (ఆయుష్మాన్)',
            ml: 'ആരോഗ്യവും സൗജന്യ ചികിത്സയും',
            kn: 'ಆರೋಗ್ಯ & ಉಚಿತ ಚಿಕಿತ್ಸೆ',
            bn: 'স্বাস্থ্য ও বিনামূল্যে চিকিৎসা',
            mr: 'आरोग्य आणि मोफत उपचार',
            gu: 'આરોગ્ય અને મફત સારવાર',
            pa: 'ਸਿਹਤ ਅਤੇ ਮੁਫ਼ਤ ਇਲਾਜ',
            or: 'ସ୍ୱାସ୍ଥ୍ୟ ଏବଂ ମାଗଣା ଚିକିତ୍ସା',
            ur: 'صحت اور مفت علاج'
          },
          value: 'healthcare'
        },
        {
          label: {
            en: 'Student Education / Scholarship',
            hi: 'शिक्षा एवं कॉलेज छात्रवृत्ति',
            ta: 'கல்வி மற்றும் உதவித்தொகை',
            te: 'విద్య & స్కాలర్‌షిప్',
            ml: 'വിദ്യാഭ്യാസവും സ്കോളർഷിപ്പും',
            kn: 'ಶಿಕ್ಷಣ & ವಿದ್ಯಾರ್ಥಿವೇತನ',
            bn: 'শিক্ষা ও স্কলারশিপ',
            mr: 'शिक्षण आणि शिष्यवृत्ती',
            gu: 'શિક્ષણ અને શિષ્યવૃત્તિ',
            pa: 'ਸਿੱਖਿਆ ਅਤੇ ਵਜ਼ੀਫ਼ਾ',
            or: 'ଶିକ୍ଷା ଓ ଛାତ୍ରବୃତ୍ତି',
            ur: 'تعلیم اور اسکالرشپ'
          },
          value: 'scholarship'
        },
        {
          label: {
            en: 'Farming / Agriculture Support',
            hi: 'कृषि एवं किसान सहायता (PM-KISAN)',
            ta: 'வேளாண்மை உதவி (PM-KISAN)',
            te: 'వ్యవసాయం & రైతు సాయం',
            ml: 'കൃഷി സഹായം (പിഎം കിസാൻ)',
            kn: 'ಕೃಷಿ & ರೈತ ನೆರವು',
            bn: 'কৃষি সহায়তা (পিএম কিষাণ)',
            mr: 'शेती आणि शेतकरी मदत',
            gu: 'ખેતી અને કિસાન સહાય',
            pa: 'ਖੇਤੀਬਾੜੀ ਅਤੇ ਕਿਸਾਨ ਸਹਾਇਤਾ',
            or: 'କୃଷି ସହାୟତା',
            ur: 'زراعت اور کسانوں کی مدد'
          },
          value: 'agriculture'
        },
        {
          label: {
            en: 'Housing / Pucca House Grant',
            hi: 'मकान / आवास निर्माण सहायता (PMAY)',
            ta: 'வீடு கட்டும் உதவி (PMAY)',
            te: 'పక్కా గృహ నిర్మాణం (PMAY)',
            ml: 'ഭവന നിർമ്മാണ സഹായം',
            kn: 'ಮನೆ ನಿರ್ಮಾಣ ನೆರವು (PMAY)',
            bn: 'বাড়ি তৈরির সরকারি অনুদান',
            mr: 'घरकुल योजना (PMAY)',
            gu: 'આવાસ સહાય (PMAY)',
            pa: 'ਮਕਾਨ ਬਣਾਉਣ ਦੀ ਸਹਾਇਤਾ',
            or: 'ଘର ତିଆରି ସହାୟତା',
            ur: 'مکان کی تعمیر کے لیے گرانٹ'
          },
          value: 'housing'
        },
        {
          label: {
            en: 'Monthly Pension (Elderly / Widow / Disability)',
            hi: 'मासिक पेंशन (वृद्धावस्था / विधवा / दिव्यांग)',
            ta: 'மாதாந்திர ஓய்வூதியம் (முதியோர்/விதவை)',
            te: 'నెలవారీ పెన్షన్ (వృద్ధాప్య/వితంతు)',
            ml: 'പ്രതിമാസ പെൻഷൻ (വാർദ്ധക്യ/വിധവ)',
            kn: 'ಮಾಸಿಕ ಪಿಂಚಣಿ (ವೃದ್ಧಾಪ್ಯ/ವಿಧವಾ)',
            bn: 'মাসিক ভাতা (বার্ধক্য/বিধবা/প্রতিবন্ধী)',
            mr: 'मासिक पेन्शन (वृद्धापकाळ/विधवा)',
            gu: 'માસિક પેન્શન (વૃદ્ધાવસ્થા/વિધવા)',
            pa: 'ਮਹੀਨਾਵਾਰ ਪੈਨਸ਼ਨ (ਬੁਢਾਪਾ/ਵਿਧਵਾ)',
            or: 'ମାସିକ ଭତ୍ତା (ବାର୍ଦ୍ଧକ୍ୟ/ବିଧବା)',
            ur: 'ماہانہ پنشن (بزرگ/بیوہ/معذور)'
          },
          value: 'pension'
        }
      ]
    };
  }

  // Scenario 2: Student seeking assistance
  if (profile.studentStatus || profile.supportType === 'scholarship') {
    // If student has stated college/school, ask income or state if missing
    if (!profile.state) {
      return {
        field: 'state',
        category: 'student',
        question: {
          en: 'Which state or union territory is your college / educational institute located in?',
          hi: 'आपका कॉलेज या शिक्षण संस्थान किस राज्य में स्थित है?',
          ta: 'உங்கள் கல்லூரி அல்லது கல்வி நிறுவனம் எந்த மாநிலத்தில் அமைந்துள்ளது?',
          te: 'మీ కళాశాల లేదా విద్యా సంస్థ ఏ రాష్ట్రంలో ఉంది?',
          ml: 'നിങ്ങളുടെ കോളേജ് അല്ലെങ്കിൽ വിദ്യാലയം ഏത് സംസ്ഥാനത്താണ് സ്ഥിതി ചെയ്യുന്നത്?',
          kn: 'ನಿಮ್ಮ ಕಾಲೇಜು ಅಥವಾ ಶಿಕ್ಷಣ ಸಂಸ್ಥೆ ಯಾವ ರಾಜ್ಯದಲ್ಲಿದೆ?',
          bn: 'আপনার কলেজ বা শিক্ষা প্রতিষ্ঠানটি কোন রাজ্যে অবস্থিত?',
          mr: 'आपले कॉलेज किंवा शैक्षणिक संस्था कोणत्या राज्यात आहे?',
          gu: 'તમારી કોલેજ કે શૈક્ષણિક સંસ્થા કયા રાજ્યમાં આવેલી છે?',
          pa: 'ਤੁਹਾਡਾ ਕਾਲਜ ਜਾਂ ਵਿੱਦਿਅਕ ਅਦਾਰਾ ਕਿਸ ਸੂਬੇ ਵਿੱਚ ਹੈ?',
          or: 'ଆପଣଙ୍କ କଲେଜ କେଉଁ ରାଜ୍ୟରେ ଅବସ୍ଥିତ?',
          ur: 'آپ کا کالج یا تعلیمی ادارہ کس ریاست میں واقع ہے؟'
        },
        options: [
          { label: { en: 'Tamil Nadu', hi: 'तमिलनाडु', ta: 'தமிழ்நாடு', te: 'తమిళనాడు', ml: 'തമിഴ്നാട്', kn: 'ತಮಿಳುನಾಡು', bn: 'তামিলনাড়ু', mr: 'तामिळनाडू', gu: 'તમિલનાડુ', pa: 'ਤਾਮਿਲਨਾਡੂ', or: 'ତାମିଲନାଡୁ', ur: 'تمل ناڈو' }, value: 'Tamil Nadu' },
          { label: { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', ta: 'உத்தரப் பிரதேசம்', te: 'ఉత్తర ప్రదేశ్', ml: 'ഉത്തർപ്രദേശ്', kn: 'ಉತ್ತರ ಪ್ರದೇಶ', bn: 'উত্তর প্রদেশ', mr: 'उत्तर प्रदेश', gu: 'ઉત્તર પ્રદેશ', pa: 'ਉੱਤਰ ਪ੍ਰਦੇਸ਼', or: 'ଉତ୍ତର ପ୍ରଦେଶ', ur: 'اتر پردیش' }, value: 'Uttar Pradesh' },
          { label: { en: 'Bihar', hi: 'बिहार', ta: 'பீகார்', te: 'బీహార్', ml: 'ബീഹാർ', kn: 'ಬಿಹಾರ', bn: 'বিহার', mr: 'बिहार', gu: 'બિહાર', pa: 'ਬਿਹਾਰ', or: 'ବିହାର', ur: 'بہار' }, value: 'Bihar' },
          { label: { en: 'Maharashtra', hi: 'महाराष्ट्र', ta: 'மகாராஷ்டிரா', te: 'మహారాష్ట్ర', ml: 'മഹാരാഷ്ട്ര', kn: 'ಮಹಾರಾಷ್ಟ್ರ', bn: 'মহারাষ্ট্র', mr: 'महाराष्ट्र', gu: 'મહારાષ્ટ્ર', pa: 'ਮਹਾਰਾਸ਼ਟਰ', or: 'ମହାରାଷ୍ଟ୍ର', ur: 'مہاراشٹر' }, value: 'Maharashtra' }
        ]
      };
    }

    if (!profile.incomeLevel) {
      return {
        field: 'incomeLevel',
        category: 'student',
        question: {
          en: 'What is your family\'s approximate annual household income?',
          hi: 'आपके परिवार की वार्षिक पारिवारिक आय लगभग कितनी है?',
          ta: 'உங்கள் குடும்பத்தின் தோராயமான ஆண்டு வருமானம் எவ்வளவு?',
          te: 'మీ కుటుంబ సుమారు వార్షిక ఆదాయం ఎంత?',
          ml: 'നിങ്ങളുടെ കുടുംബത്തിന്റെ വാർഷിക വരുമാനം എത്രയാണ്?',
          kn: 'ನಿಮ್ಮ ಕುಟುಂಬದ ಅಂದಾಜು ವಾರ್ಷಿಕ ಆದಾಯ ಎಷ್ಟು?',
          bn: 'আপনার পরিবারের আনুমানিক বার্ষিক আয় কত?',
          mr: 'आपल्या कुटुंबाचे अंदाजे वार्षिक उत्पन्न किती आहे?',
          gu: 'તમારા પરિવારની અંદાજિત વાર્ષિક આવક કેટલી છે?',
          pa: 'ਤੁਹਾਡੇ ਪਰਿਵਾਰ ਦੀ ਸਾਲਾਨਾ ਆਮਦਨ ਲਗਭਗ ਕਿੰਨੀ ਹੈ?',
          or: 'ଆପଣଙ୍କ ପାରିବାରିକ ବାର୍ଷିକ ଆୟ କେତେ?',
          ur: 'آپ کے خاندان کی سالانہ آمدنی کا تخمینہ کتنا ہے؟'
        },
        options: [
          { label: { en: 'Below ₹2.5 Lakhs / year', hi: '₹2.5 लाख से कम प्रति वर्ष', ta: 'ஆண்டுக்கு ₹2.5 லட்சத்திற்குள்', te: 'సంవత్సరానికి ₹2.5 లక్షల లోపు', ml: '2.5 ലക്ഷത്തിൽ താഴെ', kn: 'ವರ್ಷಕ್ಕೆ ₹2.5 ಲಕ್ಷಕ್ಕಿಂತ ಕಡಿಮೆ', bn: 'বছরে ₹২.৫ লাখের কম', mr: 'वार्षिक ₹२.५ लाखांपेक्षा कमी', gu: 'વાર્ષિક ₹૨.૫ લાખથી ઓછી', pa: 'ਸਾਲਾਨਾ ₹2.5 ਲੱਖ ਤੋਂ ਘੱਟ', or: 'ବାର୍ଷିକ ₹୨.୫ ଲକ୍ଷରୁ କମ୍', ur: 'سالانہ 2.5 لاکھ سے کم' }, value: 'low' },
          { label: { en: 'Below Poverty Line (BPL Card holder)', hi: 'बीपीएल परिवार / गरीबी रेखा से नीचे', ta: 'வறுமைக் கோட்டிற்கு கீழ் (BPL)', te: 'దారిద్య్రరేఖకు దిగువన (BPL)', ml: 'ദാരിദ്ര്യരേഖയ്ക്ക് താഴെ (BPL)', kn: 'ಬಡತನ ರೇಖೆಗಿಂತ ಕೆಳಗೆ (BPL)', bn: 'দারিদ্র্যসীমার নিচে (বিপিএল)', mr: 'दारिद्र्यरेषेखालील (BPL)', gu: 'ગરીબી રેખા હેઠળ (BPL)', pa: 'ਗ਼ਰੀਬੀ ਰੇਖਾ ਤੋਂ ਹੇਠਾਂ (BPL)', or: 'ଦାରିଦ୍ର୍ୟ ସୀମାରେଖା ତଳେ (BPL)', ur: 'غربت کی لکیر سے نیچے (BPL)' }, value: 'bpl' },
          { label: { en: '₹2.5 Lakhs to ₹8 Lakhs / year', hi: '₹2.5 लाख से ₹8 लाख प्रति वर्ष', ta: '₹2.5 லட்சம் முதல் ₹8 லட்சம் வரை', te: '₹2.5 లక్షల నుండి ₹8 లక్షలు', ml: '2.5 മുതൽ 8 ലക്ഷം വരെ', kn: '₹2.5 ಲಕ್ಷದಿಂದ ₹8 ಲಕ್ಷ', bn: '₹২.৫ থেকে ₹৮ লাখ', mr: '₹२.५ लाख ते ₹८ लाख', gu: '₹૨.૫ લાખ થી ₹૮ લાખ', pa: '₹2.5 ਲੱਖ ਤੋਂ ₹8 ਲੱਖ', or: '₹୨.୫ ରୁ ₹୮ ଲକ୍ଷ', ur: '2.5 سے 8 لاکھ روپے' }, value: 'moderate' }
        ]
      };
    }

    if (!profile.casteCategory) {
      return {
        field: 'casteCategory',
        category: 'student',
        question: {
          en: 'Which category do you belong to for scholarship fee concession eligibility?',
          hi: 'छात्रवृत्ति शुल्क रियायत के लिए आप किस श्रेणी (वर्ग) से संबंधित हैं?',
          ta: 'கல்வி உதவித்தொகைக்கு நீங்கள் எந்தப் பிரிவைச் சேர்ந்தவர்?',
          te: 'ఫీజు రాయితీ కోసం మీరు ఏ సామాజिक వర్గానికి చెందినవారు?',
          ml: 'ഫീസ് ഇളവിനായി നിങ്ങൾ ഏത് വിഭാഗത്തിൽ ഉൾപ്പെടുന്നു?',
          kn: 'ಶುಲ್ಕ ವಿನಾಯಿತಿಗಾಗಿ ನೀವು ಯಾವ ವರ್ಗಕ್ಕೆ ಸೇರಿದವರು?',
          bn: 'স্কলারশিপের জন্য আপনি কোন শ্রেণির অন্তর্ভুক্ত?',
          mr: 'शिष्यवृत्ती सवलतीसाठी आपण कोणत्या प्रवर्गात मोडता?',
          gu: 'શિષ્યવૃત્તિ માટે તમે કયા વર્ગમાં આવો છો?',
          pa: 'ਵਜ਼ੀਫ਼ੇ ਲਈ ਤੁਸੀਂ ਕਿਸ ਸ਼੍ਰੇਣੀ ਨਾਲ ਸੰਬੰਧਿਤ ਹੋ?',
          or: 'ଛାତ୍ରବୃତ୍ତି ପାଇଁ ଆପଣ କେଉଁ ବର୍ଗର ଅନ୍ତର୍ଭୁକ୍ତ?',
          ur: 'اسکالرشپ کے لیے آپ کا تعلق کس زمرے سے ہے؟'
        },
        options: [
          { label: { en: 'SC (Scheduled Caste)', hi: 'अनुसूचित जाति (SC)', ta: 'ஆதிதிராவிடர் (SC)', te: 'షెడ్యూల్డ్ కులం (SC)', ml: 'പട്ടികജാതി (SC)', kn: 'ಪರಿಶಿಷ್ಟ ಜಾತಿ (SC)', bn: 'তপশিলি জাতি (SC)', mr: 'अनुसूचित जाती (SC)', gu: 'અનુસૂચિત જાતિ (SC)', pa: 'ਅਨੁਸੂਚਿਤ ਜਾਤੀ (SC)', or: 'ଅନୁସୂଚିତ ଜାତି (SC)', ur: 'شیڈولڈ کاسٹ (SC)' }, value: 'sc' },
          { label: { en: 'ST (Scheduled Tribe)', hi: 'अनुसूचित जनजाति (ST)', ta: 'பழங்குடியினர் (ST)', te: 'షెడ్యూల్డ్ తెగ (ST)', ml: 'പട്ടികവർഗ്ഗം (ST)', kn: 'ಪರಿಶಿಷ್ಟ ಪಂಗಡ (ST)', bn: 'তপশিলি উপজাতি (ST)', mr: 'अनुसूचित जमाती (ST)', gu: 'અનુસૂચિત જનજાતિ (ST)', pa: 'ਅਨੁਸੂਚਿਤ ਜਨਜਾਤੀ (ST)', or: 'ଅନୁସୂଚିତ ଜନଜାତି (ST)', ur: 'شیڈولڈ ٹرائب (ST)' }, value: 'st' },
          { label: { en: 'OBC / MBC', hi: 'अन्य पिछड़ा वर्ग (OBC)', ta: 'பிற்படுத்தப்பட்டோர் (OBC/MBC)', te: 'బీసీ (OBC)', ml: 'ഒബിസി (OBC)', kn: 'ಹಿಂದುಳಿದ ವರ್ಗ (OBC)', bn: 'ওবিসি (OBC)', mr: 'इतर मागासवर्ग (OBC)', gu: 'ઓબીસી (OBC)', pa: 'ਪੱਛੜੀਆਂ ਸ਼੍ਰੇਣੀਆਂ (OBC)', or: 'ପଛୁଆ ବର୍ଗ (OBC)', ur: 'پسماندہ طبقات (OBC)' }, value: 'obc' },
          { label: { en: 'General / EWS', hi: 'सामान्य वर्ग / ईडब्ल्यूएस', ta: 'பொதுப் பிரிவு (General/EWS)', te: 'జనరల్ / EWS', ml: 'ജനറൽ / EWS', kn: 'ಸಾಮಾನ್ಯ / EWS', bn: 'সাধারণ (General/EWS)', mr: 'खुला प्रवर्ग / EWS', gu: 'જનરલ / EWS', pa: 'ਜਨਰਲ / EWS', or: 'ସାଧାରଣ / EWS', ur: 'جنرل / EWS' }, value: 'general' }
        ]
      };
    }
  }

  // Scenario 3: Farmer seeking agricultural benefits
  if (profile.isFarmer || profile.supportType === 'agriculture') {
    if (!profile.landHolding) {
      return {
        field: 'landHolding',
        category: 'farmer',
        question: {
          en: 'Do you have cultivable land registered in your name?',
          hi: 'क्या आपके नाम पर खेती योग्य भूमि का मालिकाना हक (खतौनी/जमाबंदी) दर्ज है?',
          ta: 'உங்கள் பெயரில் பதிவு செய்யப்பட்ட விவசாய நிலம் உள்ளதா?',
          te: 'మీ పేరిట సాగు భూమి పట్టా లేదా యాజమాన్య హక్కులు ఉన్నాయా?',
          ml: 'നിങ്ങളുടെ പേരിൽ രജിസ്റ്റർ ചെയ്ത കൃഷിഭൂമിയുണ്ടോ?',
          kn: 'ನಿಮ್ಮ ಹೆಸರಿನಲ್ಲಿ ಕೃಷಿ ಭೂಮಿಯ ಖಾತೆ ಅಥವಾ ಹಕ್ಕುಪತ್ರವಿದೆಯೇ?',
          bn: 'আপনার নামে কোনো চাষযোগ্য কৃষিজমি নথিভুক্ত আছে কি?',
          mr: 'आपल्या नावावर शेतजमीन (७/१२ उतारा) नोंदणीकृत आहे का?',
          gu: 'તમારા નામે ખેતીની જમીન (૭/૧૨ ઉતારો) નોંધાયેલી છે?',
          pa: 'ਕੀ ਤੁਹਾਡੇ ਨਾਮ \'ਤੇ ਖੇਤੀਯੋਗ ਜ਼ਮੀਨ ਦੀ ਮਲਕੀਅਤ ਦਰਜ ਹੈ?',
          or: 'ଆପଣଙ୍କ ନାମରେ ଚାଷଜମି ପଟ୍ଟା ଅଛି କି?',
          ur: 'کیا آپ کے نام پر قابل کاشت اراضی درج ہے؟'
        },
        options: [
          { label: { en: 'Yes, Small / Marginal (< 5 Acres)', hi: 'हाँ, छोटा किसान (5 एकड़ से कम)', ta: 'ஆம், சிறு விவசாயி (5 ஏக்கருக்குள்)', te: 'అవును, చిన్న రైతు (5 ఎకరాల లోపు)', ml: 'അതെ, ചെറുകിട കർഷകൻ (5 ഏക്കറിൽ താഴെ)', kn: 'ಹೌದು, ಸಣ್ಣ ರೈತ (5 ಎಕರೆಗಿಂತ ಕಡಿಮೆ)', bn: 'হ্যাঁ, প্রান্তিক কৃষক (৫ একরের কম)', mr: 'होय, लहान शेतकरी (५ एकरांपेक्षा कमी)', gu: 'હા, નાના ખેડૂત (૫ એકરથી ઓછી)', pa: 'ਹਾਂ, ਛੋਟਾ ਕਿਸਾਨ (5 ਏਕੜ ਤੋਂ ਘੱਟ)', or: 'ହଁ, କ୍ଷୁଦ୍ର ଚାଷୀ (୫ ଏକରରୁ କମ୍)', ur: 'ہاں، چھوٹے کسان (5 ایکڑ سے کم)' }, value: 'small_farmer' },
          { label: { en: 'Yes, Large Cultivator (5+ Acres)', hi: 'हाँ, 5 एकड़ से अधिक भूमि', ta: 'ஆம், 5 ஏக்கருக்கு மேல்', te: 'అవును, 5 ఎకరాలకు పైగా', ml: 'അതെ, 5 ഏക്കറിൽ കൂടുതൽ', kn: 'ಹೌದು, 5 ಎಕರೆಗಿಂತ ಹೆಚ್ಚು', bn: 'হ্যাঁ, ৫ একরের বেশি', mr: 'होय, ५ एकरांपेक्षा जास्त', gu: 'હા, ૫ એકરથી વધુ', pa: 'ਹਾਂ, 5 ਏਕੜ ਤੋਂ ਵੱਧ', or: 'ହଁ, ୫ ଏକରରୁ ଅଧିକ', ur: 'ہاں، 5 ایکڑ سے زیادہ' }, value: 'large_farmer' },
          { label: { en: 'No, Tenant Farmer / Sharecropper (Bataidar)', hi: 'नहीं, बटाईदार / किराए पर खेती करने वाला', ta: 'இல்லை, குத்தகை விவசாயி', te: 'కాదు, కౌలు రైతు', ml: 'അല്ല, പാട്ടക്കർഷകൻ', kn: 'ಇಲ್ಲ, ಗೇಣಿ ರೈತ', bn: 'না, ভাগচাষী বা বর্গাদার', mr: 'नाही, कुळ / बटाईदार शेतकरी', gu: 'ના, ભાગીદાર / ગણોતિયા ખેડૂત', pa: 'ਨਹੀਂ, ਹਿੱਸੇਦਾਰ / ਬਟਾਈਦਾਰ ਕਿਸਾਨ', or: 'ନା, ଭାଗଚାଷୀ', ur: 'نہیں، مزارع / کرایہ دار کسان' }, value: 'tenant_farmer' }
        ]
      };
    }
  }

  // Scenario 4: Housing support requested
  if (profile.supportType === 'housing') {
    if (!profile.housingType) {
      return {
        field: 'housingType',
        category: 'housing',
        question: {
          en: 'What is your current residential house condition?',
          hi: 'वर्तमान में आपके रहने के मकान की क्या स्थिति है?',
          ta: 'தற்போது நீங்கள் வசிக்கும் வீட்டின் நிலை என்ன?',
          te: 'ప్రస్తుతం మీ నివాస గృహ పరిస్థితి ఏమిటి?',
          ml: 'നിലവിൽ നിങ്ങളുടെ താമസസ്ഥലത്തിന്റെ അവസ്ഥ എന്താണ്?',
          kn: 'ಪ್ರಸ್ತುತ ನೀವು ವಾಸಿಸುವ ಮನೆಯ ಪರಿಸ್ಥಿತಿ ಏನು?',
          bn: 'বর্তমানে আপনার বসবাসের বাড়ির অবস্থা কেমন?',
          mr: 'सध्या आपल्या घराची परिस्थिती काय आहे?',
          gu: 'હાલમાં તમારા રહેઠાણના મકાનની સ્થિતિ શું છે?',
          pa: 'ਮੌਜੂਦਾ ਸਮੇਂ ਤੁਹਾਡੇ ਰਿਹਾਇਸ਼ੀ ਮਕਾਨ ਦੀ ਸਥਿਤੀ ਕੀ ਹੈ?',
          or: 'ବର୍ତ୍ତମାନ ଆପଣଙ୍କ ଘରର ଅବସ୍ଥା କିପରି?',
          ur: 'فی الوقت آپ کی رہائش کی کیا صورتحال ہے؟'
        },
        options: [
          { label: { en: 'Kutcha / Thatched / Mud house', hi: 'कच्चा मकान / मिट्टी व घास-फूस का घर', ta: 'கூரை வீடு / மண் சுவர் கொண்ட வீடு', te: 'కచ్చా ఇల్లు / మట్టి లేదా పూరిల్లు', ml: 'മൺവീട് / ഓലമേഞ്ഞ വീട്', kn: 'ಕಚ್ಚಾ ಮನೆ / ಮಣ್ಣಿನ ಮನೆ', bn: 'কাঁচা ঘর / মাটির বাড়ি', mr: 'कच्चे घर / मातीचे घर', gu: 'કાચું મકાન / માટીનું ઘર', pa: 'ਕੱਚਾ ਮਕਾਨ / ਝੁੱਗੀ', or: 'କଞ୍ଚା ଘର / ମାଟି ଘର', ur: 'کچا مکان / جھگی' }, value: 'kutcha' },
          { label: { en: 'Homeless / No Land of my own', hi: 'घरविहीन / बेघर', ta: 'வீடற்றவர் / சொந்த நிலம் இல்லை', te: 'నివాసం లేనివారు / సొంత స్థలం లేదు', ml: 'ഭവനരഹിതൻ / സ്വന്തമായി സ്ഥലമില്ല', kn: 'ಮನೆ ಇಲ್ಲದವರು / ನಿವೇಶನವಿಲ್ಲದವರು', bn: 'গৃহহীন / নিজস্ব জমি নেই', mr: 'घर नसलेले / बेघर', gu: 'ઘરવિહોણા / બેઘર', pa: 'ਬੇਘਰ', or: 'ବେସହାରା / ଘର ନାହିଁ', ur: 'بے گھر' }, value: 'homeless' },
          { label: { en: 'Pucca house needing repair', hi: 'पक्का मकान (मरम्मत योग्य)', ta: 'பழுது பார்க்க வேண்டிய கான்கிரீட் வீடு', te: 'పక్కా ఇల్లు (మరమ్మతు అవసరం)', ml: 'കോൺക്രീറ്റ് വീട്', kn: 'ಪಕ್ಕಾ ಮನೆ', bn: 'পাকা বাড়ি', mr: 'पक्के घर', gu: 'પાકું મકાન', pa: 'ਪੱਕਾ ਮਕਾਨ', or: 'ପକ୍କା ଘର', ur: 'پکا مکان' }, value: 'pucca' }
        ]
      };
    }
  }

  // Scenario 5: Elderly citizen needing pension support
  if ((profile.age && profile.age >= 60) || profile.familySituation === 'elderly') {
    if (!profile.state) {
      return {
        field: 'state',
        category: 'elderly',
        question: {
          en: 'Which state or union territory do you reside in?',
          hi: 'आप किस राज्य में निवास करते हैं?',
          ta: 'நீங்கள் எந்த மாநிலத்தில் வசிக்கிறீர்கள்?',
          te: 'మీరు ఏ రాష్ట్రంలో నివసిస్తున్నారు?',
          ml: 'നിങ്ങൾ ഏത് സംസ്ഥാനത്താണ് താമസിക്കുന്നത്?',
          kn: 'ನೀವು ಯಾವ ರಾಜ್ಯದಲ್ಲಿ ವಾಸಿಸುತ್ತಿದ್ದೀರಿ?',
          bn: 'আপনি কোন রাজ্যে বসবাস করেন?',
          mr: 'आपण कोणत्या राज्यात राहता?',
          gu: 'તમે કયા રાજ્યમાં રહો છો?',
          pa: 'ਤੁਸੀਂ ਕਿਸ ਸੂਬੇ ਵਿੱਚ ਰਹਿੰਦੇ ਹੋ?',
          or: 'ଆପଣ କେଉଁ ରାଜ୍ୟରେ ବାସ କରନ୍ତି?',
          ur: 'آپ کس ریاست میں رہائش پذیر ہیں؟'
        },
        options: [
          { label: { en: 'Tamil Nadu', hi: 'तमिलनाडु', ta: 'தமிழ்நாடு', te: 'తమిళనాడు', ml: 'തമിഴ്നാട്', kn: 'ತಮಿಳುನಾಡು', bn: 'তামিলনাড়ু', mr: 'तामिळनाडू', gu: 'તમિલનાડુ', pa: 'ਤਾਮਿਲਨਾਡੂ', or: 'ତାମିଲନାଡୁ', ur: 'تمل ناڈو' }, value: 'Tamil Nadu' },
          { label: { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', ta: 'உத்தரப் பிரதேசம்', te: 'உత్తర ప్రదేశ్', ml: 'ഉത്തർപ്രദേശ്', kn: 'ಉತ್ತರ ಪ್ರದೇಶ', bn: 'উত্তর প্রদেশ', mr: 'उत्तर प्रदेश', gu: 'ઉત્તર પ્રદેશ', pa: 'ਉੱਤਰ ਪ੍ਰਦੇਸ਼', or: 'ଉତ୍ତର ପ୍ରଦେଶ', ur: 'اتر پردیش' }, value: 'Uttar Pradesh' },
          { label: { en: 'Bihar', hi: 'बिहार', ta: 'பீகார்', te: 'బీహార్', ml: 'ബീഹാർ', kn: 'ಬಿಹಾರ', bn: 'বিহার', mr: 'बिहार', gu: 'બિહાર', pa: 'ਬਿਹਾਰ', or: 'ବିହାର', ur: 'بہار' }, value: 'Bihar' },
          { label: { en: 'Rajasthan', hi: 'राजस्थान', ta: 'ராஜஸ்தான்', te: 'రాజస్థాన్', ml: 'രാജസ്ഥാൻ', kn: 'ರಾಜಸ್ಥಾನ', bn: 'রাজস্থান', mr: 'राजस्थान', gu: 'રાજસ્થાન', pa: 'ਰਾਜਸਥਾਨ', or: 'ରାଜସ୍ଥାନ', ur: 'راجستھان' }, value: 'Rajasthan' }
        ]
      };
    }
  }

  // Fallback: If state is still missing for any category
  if (!profile.state) {
    return {
      field: 'state',
      category: 'general',
      question: {
        en: 'Which state or union territory do you reside in?',
        hi: 'आप किस राज्य में निवास करते हैं?',
        ta: 'நீங்கள் எந்த மாநிலத்தில் வசிக்கிறீர்கள்?',
        te: 'మీరు ఏ రాష్ట్రంలో నివసిస్తున్నారు?',
        ml: 'നിങ്ങൾ ഏത് സംസ്ഥാനത്താണ് താമസിക്കുന്നത്?',
        kn: 'ನೀವು ಯಾವ ರಾಜ್ಯದಲ್ಲಿ ವಾಸಿಸುತ್ತಿದ್ದೀರಿ?',
        bn: 'আপনি কোন রাজ্যে বসবাস করেন?',
        mr: 'आपण कोणत्या राज्यात राहता?',
        gu: 'તમે કયા રાજ્યમાં રહો છો?',
        pa: 'ਤੁਸੀਂ ਕਿਸ ਸੂਬੇ ਵਿੱਚ ਰਹਿੰਦੇ ਹੋ?',
        or: 'ଆପଣ କେଉଁ ରାଜ୍ୟରେ ବାସ କରନ୍ତି?',
        ur: 'آپ کس ریاست میں رہائش پذیر ہیں؟'
      },
      options: [
        { label: { en: 'Tamil Nadu', hi: 'तमिलनाडु', ta: 'தமிழ்நாடு', te: 'తమిళనాడు', ml: 'തമിഴ്നാട്', kn: 'ತಮಿಳುನಾಡು', bn: 'তামিলনাড়ু', mr: 'तामिळनाडू', gu: 'તમિલનાડુ', pa: 'ਤਾਮਿਲਨਾਡੂ', or: 'ତାମିଲନାଡୁ', ur: 'تمل ناڈو' }, value: 'Tamil Nadu' },
        { label: { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', ta: 'உத்தரப் பிரதேசம்', te: 'உత్తర ప్రదేశ్', ml: 'ഉത്തർപ്രദേശ്', kn: 'ಉತ್ತರ ಪ್ರದೇಶ', bn: 'উত্তর প্রদেশ', mr: 'उत्तर प्रदेश', gu: 'ઉત્તર પ્રદેશ', pa: 'ਉੱਤਰ ਪ੍ਰਦੇਸ਼', or: 'ଉତ୍ତର ପ୍ରଦେଶ', ur: 'اتر پردیش' }, value: 'Uttar Pradesh' },
        { label: { en: 'Bihar', hi: 'बिहार', ta: 'பீகார்', te: 'బీహార్', ml: 'ബീഹാർ', kn: 'ಬಿಹಾರ', bn: 'বিহার', mr: 'बिहार', gu: 'બિહાર', pa: 'ਬਿਹਾਰ', or: 'ବିହାର', ur: 'بہار' }, value: 'Bihar' },
        { label: { en: 'Maharashtra', hi: 'महाराष्ट्र', ta: 'மகாராஷ்டிரா', te: 'మహారాష్ట్ర', ml: 'മഹാരാഷ്ട്ര', kn: 'ಮಹಾರಾಷ್ಟ್ರ', bn: 'মহারাষ্ট্র', mr: 'महाराष्ट्र', gu: 'મહારાષ્ટ્ર', pa: 'ਮਹਾਰਾਸ਼ਟਰ', or: 'ମହାରାଷ୍ଟ୍ର', ur: 'مہاراشٹر' }, value: 'Maharashtra' }
      ]
    };
  }

  return null;
}
