import { LanguageMeta } from './types';
import { SupportedLanguage } from '../types';

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    speechLocale: 'en-IN',
    dir: 'ltr',
    sampleGreeting: 'Welcome to HAQ'
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    speechLocale: 'hi-IN',
    dir: 'ltr',
    sampleGreeting: 'हक़ में आपका स्वागत है'
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    speechLocale: 'ta-IN',
    dir: 'ltr',
    sampleGreeting: 'HAQ-க்கு நல்வரவு'
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    speechLocale: 'te-IN',
    dir: 'ltr',
    sampleGreeting: 'HAQ కు స్వాగతం'
  },
  {
    code: 'ml',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    speechLocale: 'ml-IN',
    dir: 'ltr',
    sampleGreeting: 'HAQ-ലേക്ക് സ്വാഗതം'
  },
  {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    speechLocale: 'kn-IN',
    dir: 'ltr',
    sampleGreeting: 'HAQ ಗೆ ಸುಸ್ವಾಗತ'
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    speechLocale: 'bn-IN',
    dir: 'ltr',
    sampleGreeting: 'HAQ-এ আপনাকে স্বাগতম'
  },
  {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    speechLocale: 'mr-IN',
    dir: 'ltr',
    sampleGreeting: 'HAQ मध्ये आपले स्वागत आहे'
  },
  {
    code: 'gu',
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    speechLocale: 'gu-IN',
    dir: 'ltr',
    sampleGreeting: 'HAQ માં આપનું સ્વાગત છે'
  },
  {
    code: 'pa',
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    speechLocale: 'pa-IN',
    dir: 'ltr',
    sampleGreeting: 'HAQ ਵਿੱਚ ਤੁਹਾਡਾ ਸਵਾਗਤ ਹੈ'
  },
  {
    code: 'or',
    name: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    speechLocale: 'or-IN',
    dir: 'ltr',
    sampleGreeting: 'HAQ କୁ ଆପଣଙ୍କୁ ସ୍ୱାଗତ'
  },
  {
    code: 'ur',
    name: 'Urdu',
    nativeName: 'اردو',
    speechLocale: 'ur-IN',
    dir: 'rtl',
    sampleGreeting: 'حق میں آپ کا خیر مقدم ہے'
  }
];

export function getLanguageMeta(code: SupportedLanguage): LanguageMeta {
  const meta = SUPPORTED_LANGUAGES.find((l) => l.code === code);
  return (
    meta || {
      code: 'en',
      name: 'English',
      nativeName: 'English',
      speechLocale: 'en-IN',
      dir: 'ltr',
      sampleGreeting: 'Welcome to HAQ'
    }
  );
}
