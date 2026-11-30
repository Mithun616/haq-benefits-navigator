'use client';

import React, { useState } from 'react';
import { Scheme, UserProfile, SupportedLanguage, ChatMessage } from '../lib/types';
import { answerUserQuestion } from '../lib/faqHelper';
import {
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  HelpCircle,
  FileText,
  Building,
  CheckCircle2
} from 'lucide-react';

interface FollowUpChatProps {
  activeScheme: Scheme | null;
  profile: UserProfile;
  language: SupportedLanguage;
  voiceGuideEnabled: boolean;
  onSpeakText: (text: string) => void;
  onEditDetails: () => void;
  onStartAgain: () => void;
}

export function FollowUpChat({
  activeScheme,
  profile,
  language,
  voiceGuideEnabled,
  onSpeakText,
  onEditDetails,
  onStartAgain
}: FollowUpChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      text:
        language === 'hi'
          ? `मैं ${activeScheme ? activeScheme.nameHindi : 'योजनाओं'} के बारे में आपके सवालों के जवाब दे सकता हूँ। आप माइक दबाकर बोल सकते हैं या नीचे लिख सकते हैं।`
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
  const [isVoiceInputActive, setIsVoiceInputActive] = useState(false);

  const handleSendQuestion = (questionText: string) => {
    if (!questionText.trim()) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: questionText.trim(),
      timestamp: 'Just now'
    };

    const res = answerUserQuestion(questionText, activeScheme, profile, language);
    const chosenAnswer =
      language === 'hi' ? res.answerHi : language === 'hinglish' ? res.answerHinglish : res.answerEn;

    const assistantMsg: ChatMessage = {
      id: `asst-${Date.now() + 1}`,
      sender: 'assistant',
      text: chosenAnswer,
      timestamp: 'Just now',
      actionSuggestions: res.suggestions
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInputVal('');

    // If voice guidance is enabled, speak aloud
    if (voiceGuideEnabled) {
      onSpeakText(chosenAnswer);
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
      alert('Could not hear speech clearly. Please try speaking closer to the mic or type your question.');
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
    <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-civic-blue-50 text-civic-blue-800 flex items-center justify-center">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-civic-blue-950">
              {language === 'hi' ? 'योजना सहायता व सवाल' : 'Follow-Up Assistance'}
            </h3>
            <p className="text-[11px] text-slate-500">
              Ask by voice or text in English, Hindi, or Hinglish
            </p>
          </div>
        </div>

        {/* Small controls */}
        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={onEditDetails}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px]"
          >
            Edit details
          </button>
          <button
            type="button"
            onClick={onStartAgain}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 font-semibold text-[11px]"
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
            className={`flex flex-col ${
              msg.sender === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[88%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-civic-blue-900 text-white rounded-tr-xs'
                  : 'bg-slate-50 text-slate-800 border border-slate-200/80 rounded-tl-xs space-y-2'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p>{msg.text}</p>
                {msg.sender === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => onSpeakText(msg.text)}
                    className="p-1 rounded-md text-slate-400 hover:text-civic-blue-700 shrink-0"
                    title="Listen aloud"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Action Suggestion Chips */}
              {msg.actionSuggestions && msg.actionSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-200/60">
                  {msg.actionSuggestions.map((sug, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSendQuestion(sug)}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-civic-blue-50 hover:text-civic-blue-900 hover:border-civic-blue-200 transition-all"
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
      </div>

      {/* Input Bar with Voice Mic & Text */}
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
          className={`p-2.5 rounded-xl border transition-all ${
            isVoiceInputActive
              ? 'bg-red-600 text-white border-red-600 animate-pulse'
              : 'bg-civic-blue-50 text-civic-blue-900 border-civic-blue-200 hover:bg-civic-blue-100'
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
          className="flex-1 text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-civic-blue-500 focus:border-civic-blue-500"
        />

        <button
          type="submit"
          disabled={!inputVal.trim()}
          className="p-2.5 rounded-xl bg-civic-blue-900 text-white disabled:opacity-40 hover:bg-civic-blue-800 transition-colors"
          title="Send"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
