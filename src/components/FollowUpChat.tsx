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
  Loader2
} from 'lucide-react';

interface FollowUpChatProps {
  activeScheme: Scheme | null;
  profile: UserProfile;
  language: SupportedLanguage;
  voiceGuideEnabled: boolean;
  onSpeakText: (text: string) => void;
  onEditDetails: () => void;
  onStartAgain: () => void;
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
  isSenior = false
}: FollowUpChatProps) {
  const [selectedAssistant, setSelectedAssistant] = useState<'gemini' | 'grok'>('gemini');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      text:
        language === 'hi'
          ? `मैं ${activeScheme ? activeScheme.nameHindi : 'योजनाओं'} के बारे में आपके प्रश्नों का उत्तर दे सकता हूँ। आप माइक से बोलें या नीचे लिखें।`
          : `I can answer your questions about ${activeScheme ? activeScheme.name : 'the matched schemes'}. You can speak or type below.`,
      timestamp: 'Just now',
      actionSuggestions: [
        'What documents do I need?',
        'Can I apply offline?',
        'Where should I apply?',
        'Explain this scheme'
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
      // Choose API endpoint based on assistant preference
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
        // Local rule-based fallback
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
      // Local fallback on network error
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
    <div className={`rounded-2xl border border-black bg-white space-y-4 ${isSenior ? 'p-6' : 'p-5'}`}>
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-black text-white flex items-center justify-center font-bold text-xs">
            AI
          </div>
          <div>
            <h3 className={`font-black text-black ${isSenior ? 'text-lg' : 'text-sm'}`}>
              {language === 'hi' ? 'योजना सहायता व सवाल' : 'AI Scheme Assistant'}
            </h3>
            <p className="text-[11px] text-neutral-500 font-medium">
              Voice or text in English, Hindi, or Hinglish
            </p>
          </div>
        </div>

        {/* Assistant Selector & Reset Controls */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-black p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSelectedAssistant('gemini')}
              className={`px-2 py-0.5 rounded-sm font-bold ${
                selectedAssistant === 'gemini' ? 'bg-black text-white' : 'text-black'
              }`}
            >
              Gemini
            </button>
            <button
              type="button"
              onClick={() => setSelectedAssistant('grok')}
              className={`px-2 py-0.5 rounded-sm font-bold ${
                selectedAssistant === 'grok' ? 'bg-black text-white' : 'text-black'
              }`}
            >
              Grok (xAI)
            </button>
          </div>

          <button
            type="button"
            onClick={onStartAgain}
            className="px-2 py-1 rounded-md border border-neutral-300 hover:border-black text-[11px] font-bold text-black"
          >
            Start again
          </button>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[90%] p-3.5 rounded-xl text-xs leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-black text-white'
                  : 'bg-neutral-50 text-black border border-neutral-300 space-y-2'
              }`}
            >
              {msg.isAiGenerated && (
                <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-neutral-700 bg-white border border-neutral-300 px-1.5 py-0.2 rounded-xs">
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>AI-generated guidance ({msg.aiProvider})</span>
                </div>
              )}

              <div className="flex items-start justify-between gap-2">
                <p className={`font-medium ${isSenior ? 'text-base' : 'text-xs'}`}>{msg.text}</p>
                {msg.sender === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => onSpeakText(msg.text)}
                    className="p-1 text-neutral-500 hover:text-black shrink-0"
                    title="Listen aloud"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Action Suggestions */}
              {msg.actionSuggestions && msg.actionSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1 border-t border-neutral-200">
                  {msg.actionSuggestions.map((sug, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSendQuestion(sug)}
                      className="text-[10px] px-2 py-0.5 rounded-xs border border-neutral-300 bg-white hover:border-black text-black font-bold transition-colors"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span className="text-[10px] text-neutral-400 px-1 mt-0.5">{msg.timestamp}</span>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-700 font-bold">
            <Loader2 className="w-4 h-4 animate-spin text-black" />
            <span>Consulting {selectedAssistant === 'grok' ? 'Grok' : 'Gemini'} with curated scheme facts...</span>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendQuestion(inputVal);
        }}
        className="flex items-center gap-2 pt-2 border-t border-neutral-200"
      >
        <button
          type="button"
          onClick={handleMicTapInChat}
          className={`p-2.5 rounded-md border border-black transition-colors ${
            isVoiceInputActive ? 'bg-white text-black ring-2 ring-black' : 'bg-black text-white hover:bg-neutral-800'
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
              ? 'Listening...'
              : 'Ask a question (e.g. Can I apply offline?)...'
          }
          className="flex-1 text-xs sm:text-sm p-2.5 rounded-md border border-black bg-white text-black focus:outline-none focus:ring-1 focus:ring-black"
        />

        <button
          type="submit"
          disabled={!inputVal.trim() || isLoading}
          className="p-2.5 rounded-md bg-black text-white disabled:opacity-40 hover:bg-neutral-800 transition-colors"
          title="Send"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
