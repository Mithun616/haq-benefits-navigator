'use client';

import React, { useState } from 'react';
import { SchemeMatch, SupportedLanguage } from '../lib/types';
import { useTranslation } from '../lib/i18n/useTranslation';
import { getLocalizedScheme } from '../lib/i18n/schemeTranslations';
import {
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Bookmark,
  MessageSquare,
  FileText,
  Download,
  Building2,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';

interface SchemeCardProps {
  match: SchemeMatch;
  language: SupportedLanguage;
  onSelectActionPlan: () => void;
  onQuickAsk: (question: string) => void;
  onQuickDownload: () => void;
  onInspectScheme?: (activityType: 'viewed_details' | 'viewed_eligibility') => void;
  isSaved?: boolean;
  onToggleSave?: () => void;
  isSenior?: boolean;
}

function localizeMatchReason(reason: string, lang: SupportedLanguage): string {
  if (lang === 'en') return reason;
  const lower = reason.toLowerCase();
  if (lower.includes('age requirement') || lower.includes('age matches') || lower.includes('age')) {
    const map: Record<SupportedLanguage, string> = {
      en: reason,
      hi: 'आयु पात्रता योजना के अनुरूप है',
      ta: 'வயது தகுதி திட்டத்தின் விதிகளுடன் பொருந்துகிறது',
      te: 'వయస్సు అర్హత పథకం నిబంధనలకు సరిపోలుతుంది',
      ml: 'പ്രായപരിധി പദ്ധതി മാനദണ്ഡങ്ങളുമായി പൊരുത്തപ്പെടുന്നു',
      kn: 'ವಯಸ್ಸಿನ ಅರ್ಹತೆ ಯೋಜನೆಯ ನಿಯಮಗಳಿಗೆ ಹೊಂದಿಕೆಯಾಗುತ್ತದೆ',
      bn: 'বয়সের যোগ্যতা প্রকল্পের সাথে মিলে গেছে',
      mr: 'वयाची पात्रता योजनेच्या निकषानुसार जुळते',
      gu: 'ઉંમરની પાત્રતા યોજનાના નિયમો મુજબ મેળ ખાય છે',
      pa: 'ਉਮਰ ਦੀ ਯੋਗਤਾ ਸਕੀਮ ਅਨੁਸਾਰ ਪੂਰੀ ਹੁੰਦੀ ਹੈ',
      or: 'ବୟସ ଯୋଗ୍ୟତା ଯୋଜନା ନିୟମ ସହ ମେଳ ଖାଉଛି',
      ur: 'عمر کی اہلیت اسکیم کے اصولوں کے مطابق ہے'
    };
    return map[lang] || reason;
  }
  if (lower.includes('location') || lower.includes('state') || lower.includes('residence')) {
    const map: Record<SupportedLanguage, string> = {
      en: reason,
      hi: 'निवास स्थान व राज्य योजना में लागू है',
      ta: 'வசிப்பிட இடம் மற்றும் மாநிலம் திட்டத்தில் பொருந்துகிறது',
      te: 'నివాస ప్రాంతం మరియు రాష్ట్రం పథకానికి వర్తిస్తుంది',
      ml: 'താമസസ്ഥലവും സംസ്ഥാനവും പദ്ധതിയിൽ ഉൾപ്പെടുന്നു',
      kn: 'ವಾಸಸ್ಥಳ ಮತ್ತು ರಾಜ್ಯವು ಯೋಜನೆಗೆ ಅನ್ವಯಿಸುತ್ತದೆ',
      bn: 'বাসস্থান ও রাজ্য প্রকল্পের অন্তর্ভুক্ত',
      mr: 'रहिवासी ठिकाण आणि राज्य योजनेत समाविष्ट आहे',
      gu: 'રહેઠાણ અને રાજ્ય યોજના હેઠળ આવરી લેવાયેલ છે',
      pa: 'ਰਿਹਾਇਸ਼ੀ ਸਥਾਨ ਅਤੇ ਸੂਬਾ ਸਕੀਮ ਵਿੱਚ ਸ਼ਾਮਲ ਹੈ',
      or: 'ବାସସ୍ଥାନ ଓ ରାଜ୍ୟ ଯୋଜନାରେ ଅନ୍ତର୍ଭୁକ୍ତ',
      ur: 'رہائش کا مقام اور ریاست اسکیم کے دائرے میں ہے'
    };
    return map[lang] || reason;
  }
  if (lower.includes('bpl') || lower.includes('poverty') || lower.includes('low household income') || lower.includes('economic')) {
    const map: Record<SupportedLanguage, string> = {
      en: reason,
      hi: 'आर्थिक स्थिति (BPL / कम आय) योजना के अनुकूल है',
      ta: 'பொருளாதார நிலை (BPL / குறைந்த வருமானம்) தகுதியுடன் பொருந்துகிறது',
      te: 'ఆర్థిక స్థితి (BPL / తక్కువ ఆదాయం) పథకానికి అనుకూలంగా ఉంది',
      ml: 'സാമ്പത്തിക സ്ഥിതി (ബിപിഎൽ / കുറഞ്ഞ വരുമാനം) മാനദണ്ഡങ്ങളുമായി പൊരുത്തപ്പെടുന്നു',
      kn: 'ಆರ್ಥಿಕ ಸ್ಥಿತಿ (BPL / ಕಡಿಮೆ ಆದಾಯ) ಯೋಜನೆಗೆ ಹೊಂದಿಕೆಯಾಗುತ್ತದೆ',
      bn: 'অর্থনৈতিক মানদণ্ড (BPL / স্বল্প আয়) প্রকল্পের সাথে মিলে গেছে',
      mr: 'आर्थिक निकष (BPL / अल्प उत्पन्न) योजनेनुसार जुळतात',
      gu: 'આર્થિક સ્થિતિ (BPL / ઓછી આવક) યોજનાને અનુરૂપ છે',
      pa: 'ਆਰਥਿਕ ਸਥਿਤੀ (BPL / ਘੱਟ ਆਮਦਨ) ਸਕੀਮ ਦੇ ਅਨੁਕੂਲ ਹੈ',
      or: 'ଆର୍ଥିକ ସ୍ଥିତି (BPL / କମ୍ ଆୟ) ଯୋଜନା ସହ ମେଳ ଖାଉଛି',
      ur: 'معاشی صورتحال (BPL / کم آمدنی) اسکیم کے مطابق ہے'
    };
    return map[lang] || reason;
  }
  if (lower.includes('target') || lower.includes('senior') || lower.includes('beneficiary')) {
    const map: Record<SupportedLanguage, string> = {
      en: reason,
      hi: 'लक्षित लाभार्थी श्रेणी योजना के अनुरूप है',
      ta: 'பயனாளர் பிரிவு தகுதியுடன் பொருந்துகிறது',
      te: 'లబ్ధిదారుల వర్గం పథకానికి సరిపోలుతుంది',
      ml: 'ഗുണഭോക്തൃ വിഭാഗം പദ്ധതിയുമായി പൊരുത്തപ്പെടുന്നു',
      kn: 'ಫಲಾನುಭವಿ ವರ್ಗವು ಯೋಜನೆಗೆ ಹೊಂದಾಣಿಕೆಯಾಗಿದೆ',
      bn: 'উপভোক্তা শ্রেণী প্রকল্পের সাথে মিলে গেছে',
      mr: 'लाभार्थी वर्ग योजनेनुसार जुळतो',
      gu: 'લાભાર્થી જૂથ યોજના સાથે મેળ ખાય છે',
      pa: 'ਲਾਭਪਾਤਰੀ ਵਰਗ ਸਕੀਮ ਨਾਲ ਮੇਲ ਖਾਂਦਾ ਹੈ',
      or: 'ହିତାଧିକାରୀ ବର୍ଗ ଯୋଜନା ସହ ମେଳ ଖାଉଛି',
      ur: 'مستفید گروپ کی کیٹیگری مطابقت رکھتی ہے'
    };
    return map[lang] || reason;
  }
  return reason;
}

function localizeMissingDetail(detail: string, lang: SupportedLanguage): string {
  if (lang === 'en') return detail;
  const lower = detail.toLowerCase();
  if (lower.includes('state') || lower.includes('residence')) {
    const map: Record<SupportedLanguage, string> = {
      en: detail,
      hi: 'निवास के राज्य की पुष्टि आवश्यक है',
      ta: 'வசிக்கும் மாநிலத்தை உறுதிப்படுத்த வேண்டும்',
      te: 'నివాస రాష్ట్రాన్ని ధృవీకరించాలి',
      ml: 'താമസിക്കുന്ന സംസ്ഥാനം സ്ഥിരീകരിക്കേണ്ടതുണ്ട്',
      kn: 'ವಾಸಿಸುವ ರಾಜ್ಯವನ್ನು ದೃಢೀಕರಿಸಬೇಕಾಗಿದೆ',
      bn: 'বাসস্থানের রাজ্য নিশ্চিত করা প্রয়োজন',
      mr: 'रहिवासी राज्याची खात्री करणे आवश्यक आहे',
      gu: 'રહેઠાણના રાજ્યની ચકાસણી જરૂરી છે',
      pa: 'ਰਿਹਾਇਸ਼ ਦੇ ਸੂਬੇ ਦੀ ਪੁਸ਼ਟੀ ਲੋੜੀਂਦੀ ਹੈ',
      or: 'ବାସସ୍ଥାନ ରାଜ୍ୟ ନିଶ୍ଚିତ କରିବା ଆବଶ୍ୟକ',
      ur: 'رہائشی ریاست کی تصدیق درکار ہے'
    };
    return map[lang] || detail;
  }
  if (lower.includes('income') || lower.includes('bpl')) {
    const map: Record<SupportedLanguage, string> = {
      en: detail,
      hi: 'आय प्रमाण पत्र या बीपीएल सत्यापन आवश्यक है',
      ta: 'வருமானச் சான்றிதழ் அல்லது BPL சரிபார்ப்பு தேவை',
      te: 'ఆదాయ ధృవీకరణ పత్రం లేదా BPL ధృవీకరణ అవసరం',
      ml: 'വരുമാന സർട്ടിഫിക്കറ്റ് അല്ലെങ്കിൽ ബിപിഎൽ രേഖ ആവശ്യമാണ്',
      kn: 'ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ ಅಥವಾ BPL ಪರಿಶೀಲನೆ ಅಗತ್ಯವಿದೆ',
      bn: 'আয় শংসাপত্র বা বিপিএল যাচাইকরণ প্রয়োজন',
      mr: 'उत्पन्नाचा दाखला किंवा BPL पडताळणी आवश्यक आहे',
      gu: 'આવકનો દાખલો અથવા BPL ચકાસણી જરૂરી છે',
      pa: 'ਆਮਦਨ ਸਰਟੀਫਿਕੇਟ ਜਾਂ BPL ਪੜਤਾਲ ਲੋੜੀਂਦੀ ਹੈ',
      or: 'ଆୟ ପ୍ରମାଣପତ୍ର କିମ୍ବା BPL ଯାଞ୍ଚ ଆବଶ୍ୟକ',
      ur: 'انکم سرٹیفکیٹ یا بی پی ایل کی تصدیق درکار ہے'
    };
    return map[lang] || detail;
  }
  if (lower.includes('disability') || lower.includes('udid')) {
    const map: Record<SupportedLanguage, string> = {
      en: detail,
      hi: 'दिव्यांगता / यूडीआईडी प्रमाण पत्र की पुष्टि आवश्यक है',
      ta: 'மாற்றுத்திறனாளி / UDID சான்றிதழ் நிலை உறுதிப்படுத்தப்பட வேண்டும்',
      te: 'దివ్యాంగుల / UDID ధృవీకరణ స్థితిని నిర్ధారించాలి',
      ml: 'ഭിന്നശേഷി / യുഡിഐഡി സർട്ടിഫിക്കറ്റ് സ്ഥിരീകരിക്കണം',
      kn: 'ವಿಕಲಚೇತನ / UDID ಪ್ರಮಾಣಪತ್ರದ ಸ್ಥಿತಿ ದೃಢೀಕರಿಸಬೇಕಾಗಿದೆ',
      bn: 'প্রতিবন্ধী / ইউডিআইডি শংসাপত্র নিশ্চিত করা প্রয়োজন',
      mr: 'दिव्यांगत्व / UDID दाखल्याची पडताळणी आवश्यक आहे',
      gu: 'દિવ્યાંગતા / UDID પ્રમાણપત્રની સ્થિતિ ચકાસવી જરૂરી છે',
      pa: 'ਦਿਵਿਆਂਗਤਾ / UDID ਸਰਟੀਫਿਕੇਟ ਦੀ ਪੁਸ਼ਟੀ ਲੋੜੀਂਦੀ ਹੈ',
      or: 'ଭିନ୍ନକ୍ଷମ / UDID ପ୍ରମାଣପତ୍ର ସ୍ଥିତି ନିଶ୍ଚିତ କରିବା ଆବଶ୍ୟକ',
      ur: 'معذوری / یو ڈی آئی ڈی سرٹیفکیٹ کی تصدیق درکار ہے'
    };
    return map[lang] || detail;
  }
  return detail;
}

export function SchemeCard({
  match,
  language,
  onSelectActionPlan,
  onQuickAsk,
  onQuickDownload,
  onInspectScheme,
  isSaved = false,
  onToggleSave,
  isSenior = false
}: SchemeCardProps) {
  const { t } = useTranslation();
  const [showDocuments, setShowDocuments] = useState(false);
  const [showEligibility, setShowEligibility] = useState(false);

  const { scheme, status, reasons, missingDetails } = match;
  const locScheme = getLocalizedScheme(scheme, language);

  const getStatusBadge = () => {
    switch (status) {
      case 'Likely compatible with available criteria':
      case 'Likely eligible':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-civic-emerald-50 text-civic-emerald-700 border border-civic-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-civic-emerald-600" />
            <span>{t.results.likelyEligible}</span>
          </span>
        );
      case 'Potential match':
      case 'May be eligible':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-civic-teal-50 text-civic-teal-700 border border-civic-teal-200">
            <Sparkles className="w-3.5 h-3.5 text-civic-teal-600" />
            <span>{t.results.mayBeEligible}</span>
          </span>
        );
      case 'More information needed':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-civic-amber-50 text-civic-amber-800 border border-civic-amber-200">
            <HelpCircle className="w-3.5 h-3.5 text-civic-amber-600" />
            <span>{t.results.moreInfoNeeded}</span>
          </span>
        );
    }
  };

  const getVerificationPill = () => {
    const vStatus = scheme.verificationStatus || 'Unverified';
    if (vStatus === 'Verified against official source') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
          <ShieldCheck className="w-3 h-3" />
          <span>{vStatus}</span>
        </span>
      );
    }
    if (vStatus === 'Partially verified') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-semibold">
          <ShieldCheck className="w-3 h-3" />
          <span>{vStatus}</span>
        </span>
      );
    }
    if (vStatus === 'Inactive or discontinued' || vStatus === 'Outdated') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
          <AlertTriangle className="w-3 h-3" />
          <span>{vStatus}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
        <HelpCircle className="w-3 h-3" />
        <span>{vStatus}</span>
      </span>
    );
  };

  const applicableLabel =
    scheme.applicableStates && scheme.applicableStates.length > 0 && !scheme.applicableStates.includes('All India')
      ? `${scheme.level} • ${scheme.applicableStates[0]}`
      : scheme.level;

  return (
    <div className={`bg-white rounded-3xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all duration-300 ${isSenior ? 'p-6 sm:p-7 space-y-6' : 'p-5 sm:p-6 space-y-5'}`}>
      {/* Top Meta: Category, Level, Verification, Status, Save */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider">
            {locScheme.category}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600 text-[11px] font-semibold">
            {applicableLabel}
          </span>
          {getVerificationPill()}
        </div>

        <div className="flex items-center gap-2">
          {getStatusBadge()}
          {onToggleSave && (
            <button
              type="button"
              onClick={onToggleSave}
              className={`p-1.5 rounded-lg border transition-colors ${
                isSaved
                  ? 'bg-civic-teal-50 border-civic-teal-200 text-civic-teal-700'
                  : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700'
              }`}
              title={isSaved ? t.results.savedScheme : t.results.saveScheme}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-civic-teal-600' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Scheme Title */}
      <div>
        <h3 className={`font-black text-civic-navy leading-tight ${isSenior ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}>
          {locScheme.name}
        </h3>
      </div>

      {/* Benefit Highlight Box */}
      <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-1">
        <span className="text-[11px] uppercase font-bold tracking-wider text-civic-teal-700">
          {t.results.keyBenefit}
        </span>
        <p className={`font-bold text-slate-900 ${isSenior ? 'text-xl' : 'text-base'}`}>
          {locScheme.benefit}
        </p>
      </div>

      {/* Match Reasons */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {t.results.whyYouMatch}
        </span>
        <ul className="space-y-1 text-xs sm:text-sm">
          {reasons.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-2 text-slate-700">
              <CheckCircle2 className="w-4 h-4 text-civic-emerald-600 shrink-0 mt-0.5" />
              <span>{localizeMatchReason(reason, language)}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Missing Information Prompt if any */}
      {missingDetails.length > 0 && (
        <div className="p-3.5 rounded-2xl border border-civic-amber-200 bg-civic-amber-50/60 text-xs sm:text-sm space-y-1 text-slate-800">
          <div className="flex items-center gap-1.5 font-bold text-civic-amber-800">
            <HelpCircle className="w-4 h-4 text-civic-amber-600" />
            <span>{t.results.thingsToConfirm}</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 text-slate-700 pl-1 text-xs">
            {missingDetails.map((item, idx) => (
              <li key={idx}>{localizeMissingDetail(item, language)}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Expandable Eligibility Breakdown */}
      <div>
        <button
          type="button"
          onClick={() => {
            const next = !showEligibility;
            setShowEligibility(next);
            if (next && onInspectScheme) onInspectScheme('viewed_eligibility');
          }}
          className="w-full py-2.5 px-3.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50/60 text-slate-700 text-xs sm:text-sm font-semibold flex items-center justify-between transition-colors"
        >
          <span>{t.results.eligibilitySummary}</span>
          {showEligibility ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showEligibility && (
          <div className="mt-2 p-4 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 space-y-2.5 animate-in fade-in">
            {scheme.implementingDepartment && (
              <p className="text-xs font-semibold text-slate-600">
                Implementing Dept: <span className="text-slate-800">{scheme.implementingDepartment}</span>
              </p>
            )}
            <p className="font-medium leading-relaxed">
              {locScheme.eligibilitySummary}
            </p>
            {scheme.exclusions && scheme.exclusions.length > 0 && (
              <div className="bg-rose-50/70 border border-rose-200/70 rounded-lg p-2.5 text-xs space-y-1">
                <span className="font-bold text-rose-800">Known Exclusions / Ineligibility:</span>
                <ul className="list-disc list-inside text-rose-700 space-y-0.5">
                  {scheme.exclusions.map((ex, i) => (
                    <li key={i}>{ex}</li>
                  ))}
                </ul>
              </div>
            )}
            {scheme.sourceReferences && scheme.sourceReferences.length > 0 && (
              <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2">
                Sources: {scheme.sourceReferences.join(' • ')} (Checked: {scheme.lastVerifiedDate || scheme.lastUpdated})
              </p>
            )}
            {scheme.notes && (
              <p className="text-xs text-slate-500 border-t border-slate-100 pt-2 mt-1">
                {scheme.notes}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Expandable Documents */}
      <div>
        <button
          type="button"
          onClick={() => {
            const next = !showDocuments;
            setShowDocuments(next);
            if (next && onInspectScheme) onInspectScheme('viewed_details');
          }}
          className="w-full py-2.5 px-3.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50/60 text-slate-700 text-xs sm:text-sm font-semibold flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-civic-teal-600" />
            <span>{t.results.requiredDocs} ({locScheme.requiredDocuments.length})</span>
          </span>
          {showDocuments ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showDocuments && (
          <div className="mt-2 p-4 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm space-y-2.5 animate-in fade-in">
            {locScheme.requiredDocuments.map((doc, idx) => (
              <div key={idx} className="border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{doc.name}</span>
                  {doc.mandatory ? (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                      {t.actionPlan.mandatoryBadge}
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      {t.actionPlan.optionalBadge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{doc.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Official Link & Application Route */}
      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-1.5 text-slate-600">
          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>{locScheme.applicationMethod}</span>
        </div>

        <a
          href={scheme.officialPortalUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onInspectScheme?.('viewed_details')}
          className="inline-flex items-center gap-1 font-bold text-civic-teal-700 hover:text-civic-teal-800 underline underline-offset-2 shrink-0"
        >
          <span>{t.results.officialPortal}</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Quick Action Chips */}
      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={() => onQuickAsk(`What documents do I need for ${scheme.name}?`)}
          className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1 transition-colors"
        >
          <FileText className="w-3 h-3 text-slate-500" />
          <span>{t.chat.promptDocs}</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickAsk(`Where should I apply for ${scheme.name}?`)}
          className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1 transition-colors"
        >
          <Building2 className="w-3 h-3 text-slate-500" />
          <span>{t.chat.promptWhere}</span>
        </button>

        <button
          type="button"
          onClick={onQuickDownload}
          className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1 transition-colors"
        >
          <Download className="w-3 h-3 text-slate-500" />
          <span>{t.actionPlan.downloadPdf}</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickAsk(`Explain ${scheme.name} in simple terms`)}
          className="px-3 py-1.5 rounded-xl border border-civic-teal-200 bg-civic-teal-50 hover:bg-civic-teal-100 text-civic-teal-800 text-xs font-semibold flex items-center gap-1 transition-colors"
        >
          <MessageSquare className="w-3 h-3 text-civic-teal-600" />
          <span>{t.results.askQuestion}</span>
        </button>
      </div>

      {/* Mandatory Disclaimer on Every Scheme Result */}
      <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-center">
        <p className="text-[11px] font-medium text-slate-600 leading-normal">
          “{t.results.disclaimer}”
        </p>
      </div>

      {/* Main Primary Action Button */}
      <div className="pt-1">
        <button
          type="button"
          onClick={onSelectActionPlan}
          className={`w-full rounded-2xl bg-civic-navy hover:bg-civic-navy-hover text-white font-bold flex items-center justify-center gap-2 shadow-xs transition-all ${
            isSenior ? 'py-4 text-lg' : 'py-3.5 text-sm'
          }`}
        >
          <span>{t.results.viewActionPlan}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
