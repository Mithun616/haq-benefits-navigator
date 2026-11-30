import { SupportedLanguage } from '../../types';
import { TranslationSchema } from '../types';
import { en } from './en';
import { hi } from './hi';
import { ta } from './ta';
import { te } from './te';
import { ml } from './ml';
import { kn } from './kn';
import { bn } from './bn';
import { mr } from './mr';
import { gu } from './gu';
import { pa } from './pa';
import { or } from './or';
import { ur } from './ur';

export const TRANSLATIONS: Record<SupportedLanguage, TranslationSchema> = {
  en,
  hi,
  ta,
  te,
  ml,
  kn,
  bn,
  mr,
  gu,
  pa,
  or,
  ur
};

export function getTranslation(lang: SupportedLanguage): TranslationSchema {
  return TRANSLATIONS[lang] || TRANSLATIONS.en;
}
