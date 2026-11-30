'use client';

import React, { useState } from 'react';
import { Scheme, UserProfile, SupportedLanguage, ChatMessage } from '../lib/types';
import { answerUserQuestion } from '../lib/faqHelper';
import {
  MessageSquare,
  Mic,
  Send,
  Volume2,
  Sparkles,
  Loader2,
  RotateCcw,
  Compass,
  ArrowLeft
} from 'lucide-react';

interface FollowUpChatProps {
  activeScheme: Scheme | null;
  profile: UserProfile;
  language: SupportedLanguage;
  voiceGuideEnabled: boolean;
  onSpeakText: (text: string) => void;
  onEditDetails: () => void;
  onStartAgain: () => void;
  onBackToResults?: () => void;
  isSenior?: boolean;
}

export function FollowUpChat({
  activeScheme,
  profile,
  language,
  voiceGuideEnabled,
  onSpeakText,
  onEditDetails,
  onStartAgain,
  onBackToResults,
  isSenior = false
}: FollowUpChatProps) {
  const [selectedAssistant, setSelectedAssistant] = useState<'gemini' | 'grok'>('gemini');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      text:
        language === 'hi'
          ? `मैं ${activeScheme ? activeScheme.nameHindi : 'योजनाओं'} के बारे में आपके सभी सवालों का उत्तर दे सकता हूँ। आप माइक दबाकर बोल सकते हैं या नीचे लिख सकते हैं।`
          : `I am here to answer any questions about ${activeScheme ? activeScheme.name : 'the recommended schemes'}. You can speak or type below.`,
      timestamp: 'Just now',
      actionSuggestions: [
        'What documents do I need?',
        'Can I apply offline?',
        'Where should I apply?',
        'What is the next step?'
      ]
    }
  ]);

  const [inputVal, setInputVal] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceInputActive, setIsVoiceInputActive] = useState(false);

  const handleSendQuestion = async (questionText: string) => {
    if (!questionText.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: questionText.trim(),
      timestamp: 'Just now'
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal('');
    setIsLoading(true);

    try {
      const endpoint = selectedAssistant === 'grok' ? '/api/grok' : '/api/gemini/chat';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: questionText.trim(),
          scheme: activeScheme,
          profile,
          language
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
        const local = answerUserQuestion(questionText, activeScheme, profile, language);
        finalText = language === 'hi' ? local.answerHi : language === 'hinglish' ? local.answerHinglish : local.answerEn;
        isAi = false;
        provider = 'Local';
      }

      const asstMsg: ChatMessage = {
        id: `asst-${Date.now() + 1}`,
        sender: 'assistant',
        text: finalText,
        timestamp: 'Just now',
        isAiGenerated: isAi,
        aiProvider: provider,
        actionSuggestions: [
          'What documents do I need?',
          'Where should I apply?',
          'Can I apply offline?'
        ]
      };

      setMessages((prev) => [...prev, asstMsg]);

      if (voiceGuideEnabled) {
        onSpeakText(finalText);
      }
    } catch {
      const local = answerUserQuestion(questionText, activeScheme, profile, language);
      const finalText = language === 'hi' ? local.answerHi : language === 'hinglish' ? local.answerHinglish : local.answerEn;

      const asstMsg: ChatMessage = {
        id: `asst-${Date.now() + 1}`,
        sender: 'assistant',
        text: finalText,
        timestamp: 'Just now',
        isAiGenerated: false,
        aiProvider: 'Local'
      };

      setMessages((prev) => [...prev, asstMsg]);
      if (voiceGuideEnabled) onSpeakText(finalText);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMicTapInChat = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      alert('Speech recognition is not supported in this browser. Please type below.');
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = language === 'hi' || language === 'hinglish' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;

    recognition.onstart = () => setIsVoiceInputActive(true);
    recognition.onend = () => setIsVoiceInputActive(false);
    recognition.onerror = () => {
      setIsVoiceInputActive(false);
      alert('Could not hear speech clearly. Please try again or type below.');
    };

    recognition.onresult = (event: any) => {
      const heard = event.results[0][0].transcript;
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

  return (
    <div className={`rounded-3xl border border-slate-200 bg-white shadow-card space-y-4 ${isSenior ? 'p-6 sm:p-7' : 'p-5 sm:p-6'}`}>
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-civic-teal-50 text-civic-teal-700 flex items-center justify-center font-bold text-xs">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className={`font-bold text-civic-navy ${isSenior ? 'text-xl' : 'text-base'}`}>
              {language === 'hi' ? 'योजना सहायता व सवाल' : 'Follow-Up Voice & Text Assistant'}
            </h3>
            <p className="text-xs text-slate-500">
              Active Context: <strong className="text-slate-800">{activeScheme ? activeScheme.name : 'Matched Schemes'}</strong>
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
              <span>Back to cards</span>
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
              Grok (xAI)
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
                  : 'bg-slate-50 text-slate-800 border border-slate-200/80 rounded-tl-xs space-y-2'
              }`}
            >
              {msg.isAiGenerated && (
                <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-civic-teal-800 bg-civic-teal-50 border border-civic-teal-200 px-2 py-0.5 rounded-full">
                  <Sparkles className="w-2.5 h-2.5 text-civic-teal-600" />
                  <span>AI-generated guidance ({msg.aiProvider})</span>
                </div>
              )}

              <div className="flex items-start justify-between gap-2">
                <p className={`font-normal ${isSenior ? 'text-lg' : 'text-xs sm:text-sm'}`}>{msg.text}</p>
                {msg.sender === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => onSpeakText(msg.text)}
                    className="p-1 text-slate-400 hover:text-civic-navy shrink-0"
                    title="Read aloud"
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
          title="Speak your question"
        >
          <Mic className="w-4 h-4" />
        </button>

        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder={
            isVoiceInputActive
              ? 'Listening to question...'
              : 'Ask a question (e.g. Can I apply offline?)...'
          }
          className="flex-1 text-xs sm:text-sm p-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-civic-teal-500 focus:border-civic-teal-500 transition-all"
        />

        <button
          type="submit"
          disabled={!inputVal.trim() || isLoading}
          className="p-3 rounded-2xl bg-civic-navy text-white disabled:opacity-40 hover:bg-civic-navy-hover transition-colors shadow-xs"
          title="Send"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
