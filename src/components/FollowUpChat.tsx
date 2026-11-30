'use client';

import React, { useState, useEffect } from 'react';
import { Scheme, UserProfile, SupportedLanguage, ChatMessage } from '../lib/types';
import { answerUserQuestion } from '../lib/faqHelper';
import { detectAndApplyCorrection } from '../lib/extractor';
import { useTranslation } from '../lib/i18n/useTranslation';
import { getLocalizedScheme } from '../lib/i18n/schemeTranslations';
import {
  MessageSquare,
  Mic,
  Send,
  Volume2,
  Sparkles,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  Layers
} from 'lucide-react';

interface FollowUpChatProps {
  activeScheme: Scheme | null;
  allSchemes?: Scheme[];
  profile: UserProfile;
  language?: SupportedLanguage;
  voiceGuideEnabled: boolean;
  onSpeakText: (text: string) => void;
  onEditDetails: () => void;
  onStartAgain: () => void;
  onBackToResults?: () => void;
  onProfileUpdate?: (updatedProfile: UserProfile) => void;
  onSelectScheme?: (scheme: Scheme) => void;
  onRequestMoreSchemes?: () => void;
  isSenior?: boolean;
}

function renderFormattedMessage(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

export function FollowUpChat({
  activeScheme,
  allSchemes = [],
  profile,
  language: propLanguage,
  voiceGuideEnabled,
  onSpeakText,
  onEditDetails,
  onStartAgain,
  onBackToResults,
  onProfileUpdate,
  onSelectScheme,
  onRequestMoreSchemes,
  isSenior = false
}: FollowUpChatProps) {
  const { t, language: contextLang, currentLanguageMeta } = useTranslation();
  const language = propLanguage || contextLang;

  const [selectedAssistant, setSelectedAssistant] = useState<'gemini' | 'grok'>('gemini');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputVal, setInputVal] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceInputActive, setIsVoiceInputActive] = useState(false);

  // Dynamic quick prompt chips
  const dynamicSuggestions = [
    t.chat.promptDocs,
    t.chat.promptWhere,
    allSchemes.length > 1 ? 'What about the 2nd scheme?' : t.chat.promptOffline,
    'Are there other schemes?'
  ];

  // Initialize or update initial greeting when scheme or language changes
  useEffect(() => {
    const locScheme = activeScheme ? getLocalizedScheme(activeScheme, language) : null;
    const schemeDisplayName = locScheme ? locScheme.name : (language === 'hi' ? 'योजनाओं' : 'recommended schemes');

    const greetingText =
      language === 'hi'
        ? `मैं ${schemeDisplayName} के बारे में आपके सभी सवालों का उत्तर दे सकता हूँ। आप कोई भी सवाल पूछ सकते हैं या अपने विवरण सुधार सकते हैं (जैसे "मेरी उम्र 70 वर्ष है")।`
        : language === 'ta'
        ? `நான் ${schemeDisplayName} குறித்த உங்கள் கேள்விகளுக்கு பதிலளிக்க முடியும். நீங்கள் மைக்கை அழுத்தி பேசலாம் அல்லது ஏதேனும் விவரங்களை மாற்றலாம்.`
        : language === 'te'
        ? `నేను ${schemeDisplayName} గురించిన మీ ప్రశ్నలకు సమాధానం ఇవ్వగలను. మీరు మైక్ నొక్కి మాట్లాడవచ్చు లేదా వివరాలు సవరించవచ్చు.`
        : language === 'ml'
        ? `${schemeDisplayName} സംബന്ധിച്ച നിങ്ങളുടെ സംശയങ്ങൾക്ക് മറുപടി നൽകാൻ ഞാൻ ഇവിടെയുണ്ട്. വിവരങ്ങൾ തിരുത്താനും ചോദിക്കാം.`
        : language === 'kn'
        ? `ನಾನು ${schemeDisplayName} ಕುರಿತು ನಿಮ್ಮ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಬಲ್ಲೆ. ನೀವು ಮೈಕ್ ಒತ್ತಿ ಮಾತನಾಡಬಹುದು.`
        : language === 'bn'
        ? `আমি ${schemeDisplayName} সম্পর্কে আপনার প্রশ্নের উত্তর দিতে প্রস্তুত। মাইক চেপে কথা বলতে পারেন বা তথ্য সংশোধন করতে পারেন।`
        : language === 'mr'
        ? `मी ${schemeDisplayName} बद्दलच्या आपल्या प्रश्नांची उत्तरे देऊ शकतो. आपण माहिती बदलण्यासाठीही सांगू शकता.`
        : language === 'gu'
        ? `હું ${schemeDisplayName} વિશેના તમારા પ્રશ્નોના જવાબ આપી શકું છું. તમે વિગતો સુધારી પણ શકો છો.`
        : language === 'pa'
        ? `ਮੈਂ ${schemeDisplayName} ਬਾਰੇ ਤੁਹਾਡੇ ਸਵਾਲਾਂ ਦੇ ਜਵਾਬ ਦੇ ਸਕਦਾ ਹਾਂ। ਤੁਸੀਂ ਵੇਰਵੇ ਸੋਧ ਵੀ ਸਕਦੇ ਹੋ।`
        : language === 'or'
        ? `ମୁଁ ${schemeDisplayName} ବିଷୟରେ ଆପଣଙ୍କ ପ୍ରଶ୍ନର ଉତ୍ତର ଦେଇପାରିବି। ଆପଣ ବିବରଣୀ ସଂଶୋଧନ ବି କରିପାରିବେ।`
        : language === 'ur'
        ? `میں ${schemeDisplayName} کے بارے میں آپ کے سوالات کے جوابات دے سکتا ہوں۔ آپ تفصیلات درست بھی کر سکتے ہیں۔`
        : `I am here to answer any questions about ${schemeDisplayName}. You can ask about eligibility, documents, or correct your details (e.g., "Actually, my father is 72, not 68").`;

    setMessages([
      {
        id: `init-${Date.now()}`,
        sender: 'assistant',
        text: greetingText,
        timestamp: 'Just now',
        actionSuggestions: dynamicSuggestions
      }
    ]);
  }, [activeScheme?.id, language]);

  const handleSendQuestion = async (questionText: string) => {
    if (!questionText.trim() || isLoading) return;

    const trimmed = questionText.trim();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: 'Just now'
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal('');
    setIsLoading(true);

    // 1. Detect if the user is making a correction (e.g. "Actually my father is 72, not 68")
    const correctionResult = detectAndApplyCorrection(trimmed, profile);
    let correctionNotice: string | null = null;
    if (correctionResult.detectedCorrection && onProfileUpdate) {
      onProfileUpdate(correctionResult.profile);
      correctionNotice = `Noted your correction: ${correctionResult.detectedCorrection}. Recalculated your eligible schemes above!`;
    }

    // 2. Check if referencing second scheme:
    const lower = trimmed.toLowerCase();
    if (
      allSchemes.length > 1 &&
      (lower.includes('second scheme') || lower.includes('2nd scheme') || lower.includes('doosri yojana') || lower.includes('doosra') || lower.includes('இரண்டாவது'))
    ) {
      if (onSelectScheme) {
        onSelectScheme(allSchemes[1]);
      }
    }

    // 3. Check if asking for more schemes
    if (lower.includes('other scheme') || lower.includes('aur yojana') || lower.includes('more scheme') || lower.includes('வேறு திட்டம்')) {
      if (onRequestMoreSchemes) {
        onRequestMoreSchemes();
      }
    }

    try {
      const endpoint = selectedAssistant === 'grok' ? '/api/grok' : '/api/gemini/chat';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          scheme: activeScheme,
          allSchemes,
          profile: correctionResult.profile || profile,
          language,
          conversationHistory: messages.slice(-5)
        })
      });

      const data = await res.json();

      let finalText = '';
      let isAi = false;
      let provider: 'Gemini' | 'Grok' | 'Local' = 'Local';

      if (data && !data.usedFallback && data.answer) {
        finalText = data.answer;
        isAi = true;
        provider = data.aiProvider || (selectedAssistant === 'grok' ? 'Grok' : 'Gemini');
      } else {
        const local = answerUserQuestion(trimmed, activeScheme, correctionResult.profile || profile, language, allSchemes);
        finalText = local.answer || local.answerEn;
        isAi = false;
        provider = 'Local';
      }

      if (correctionNotice) {
        finalText = `${correctionNotice}\n\n${finalText}`;
      }

      const asstMsg: ChatMessage = {
        id: `asst-${Date.now() + 1}`,
        sender: 'assistant',
        text: finalText,
        timestamp: 'Just now',
        isAiGenerated: isAi,
        aiProvider: provider,
        isCorrectionNotice: Boolean(correctionNotice),
        actionSuggestions: dynamicSuggestions
      };

      setMessages((prev) => [...prev, asstMsg]);

      if (voiceGuideEnabled) {
        onSpeakText(finalText);
      }
    } catch {
      const local = answerUserQuestion(trimmed, activeScheme, correctionResult.profile || profile, language, allSchemes);
      let finalText = local.answer || local.answerEn;

      if (correctionNotice) {
        finalText = `${correctionNotice}\n\n${finalText}`;
      }

      const asstMsg: ChatMessage = {
        id: `asst-${Date.now() + 1}`,
        sender: 'assistant',
        text: finalText,
        timestamp: 'Just now',
        isAiGenerated: false,
        aiProvider: 'Local',
        isCorrectionNotice: Boolean(correctionNotice),
        actionSuggestions: dynamicSuggestions
      };

      setMessages((prev) => [...prev, asstMsg]);
      if (voiceGuideEnabled) onSpeakText(finalText);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMicTapInChat = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognitionAPI =
      (window as unknown as { SpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      alert(t.mic.unsupported || 'Speech recognition is not supported in this browser. Please type below.');
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = currentLanguageMeta.speechLocale;
    recognition.interimResults = false;

    recognition.onstart = () => setIsVoiceInputActive(true);
    recognition.onend = () => setIsVoiceInputActive(false);
    recognition.onerror = () => {
      setIsVoiceInputActive(false);
    };

    recognition.onresult = (event: any) => {
      const heard = event.results?.[0]?.[0]?.transcript;
      if (heard) {
        handleSendQuestion(heard);
      }
    };

    try {
      recognition.start();
    } catch {
      setIsVoiceInputActive(false);
    }
  };

  const locActiveScheme = activeScheme ? getLocalizedScheme(activeScheme, language) : null;

  return (
    <div className={`rounded-3xl border border-slate-200 bg-white shadow-card space-y-4 ${isSenior ? 'p-6 sm:p-7' : 'p-5 sm:p-6'}`}>
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-civic-teal-50 text-civic-teal-700 flex items-center justify-center font-bold text-xs shrink-0">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className={`font-bold text-civic-navy ${isSenior ? 'text-xl' : 'text-base'}`}>
              {t.chat.title}
            </h3>
            <p className="text-xs text-slate-500">
              {t.chat.subtitle}: <strong className="text-slate-800">{locActiveScheme ? locActiveScheme.name : activeScheme?.name || t.results.title}</strong>
            </p>
          </div>
        </div>

        {/* Assistant Preference Toggle & Return Button */}
        <div className="flex items-center gap-2">
          {onBackToResults && (
            <button
              type="button"
              onClick={onBackToResults}
              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-700 flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.results.title}</span>
            </button>
          )}

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedAssistant('gemini')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                selectedAssistant === 'gemini'
                  ? 'bg-white text-civic-navy shadow-xs border border-slate-200/80 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Gemini
            </button>
            <button
              type="button"
              onClick={() => setSelectedAssistant('grok')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                selectedAssistant === 'grok'
                  ? 'bg-white text-civic-navy shadow-xs border border-slate-200/80 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Grok
            </button>
          </div>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="space-y-3.5 max-h-80 overflow-y-auto pr-1">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-civic-navy text-white rounded-tr-xs shadow-xs'
                  : msg.isCorrectionNotice
                  ? 'bg-civic-emerald-50 text-slate-800 border border-civic-emerald-200 rounded-tl-xs space-y-2'
                  : 'bg-slate-50 text-slate-800 border border-slate-200/80 rounded-tl-xs space-y-2'
              }`}
            >
              {msg.isAiGenerated && (
                <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-civic-teal-800 bg-civic-teal-50 border border-civic-teal-200 px-2 py-0.5 rounded-full">
                  <Sparkles className="w-2.5 h-2.5 text-civic-teal-600" />
                  <span>{t.chat.aiBadge} ({msg.aiProvider})</span>
                </div>
              )}

              {msg.isCorrectionNotice && (
                <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-civic-emerald-800 bg-civic-emerald-100 border border-civic-emerald-300 px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="w-2.5 h-2.5 text-civic-emerald-600" />
                  <span>Profile Corrected</span>
                </div>
              )}

              <div className="flex items-start justify-between gap-2">
                <p className={`font-normal whitespace-pre-line ${isSenior ? 'text-lg' : 'text-xs sm:text-sm'}`}>{renderFormattedMessage(msg.text)}</p>
                {msg.sender === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => onSpeakText(msg.text)}
                    className="p-1 text-slate-400 hover:text-civic-navy shrink-0"
                    title={t.chat.readAloud}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Action Suggestion Pills */}
              {msg.actionSuggestions && msg.actionSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-slate-200/60">
                  {msg.actionSuggestions.map((sug, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSendQuestion(sug)}
                      className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:border-civic-teal-300 hover:bg-civic-teal-50/50 text-slate-700 font-semibold transition-all shadow-2xs"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span className="text-[10px] text-slate-400 px-1 mt-0.5">{msg.timestamp}</span>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium">
            <Loader2 className="w-4 h-4 animate-spin text-civic-teal-600" />
            <span>Consulting {selectedAssistant === 'grok' ? 'Grok' : 'Gemini'} with verified scheme facts...</span>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendQuestion(inputVal);
        }}
        className="flex items-center gap-2 pt-2 border-t border-slate-100"
      >
        <button
          type="button"
          onClick={handleMicTapInChat}
          className={`p-3 rounded-2xl border transition-all ${
            isVoiceInputActive
              ? 'bg-civic-teal-600 text-white border-civic-teal-600 ring-4 ring-civic-teal-100 animate-pulse'
              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
          title={t.chat.listening}
        >
          <Mic className="w-4 h-4" />
        </button>

        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder={
            isVoiceInputActive
              ? t.chat.listening
              : 'Ask a question or correct details (e.g., "Change age to 72")...'
          }
          className="flex-1 text-xs sm:text-sm p-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-civic-teal-500 focus:border-civic-teal-500 transition-all"
        />

        <button
          type="submit"
          disabled={!inputVal.trim() || isLoading}
          className="p-3 rounded-2xl bg-civic-navy text-white disabled:opacity-40 hover:bg-civic-navy-hover transition-colors shadow-xs"
          title={t.chat.sendButton}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
