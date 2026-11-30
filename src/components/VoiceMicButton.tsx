'use client';

import React from 'react';
import { MicState } from '../lib/types';
import { Mic, MicOff, Loader2, RefreshCw, CheckCircle2, Volume2, HelpCircle } from 'lucide-react';

interface VoiceMicButtonProps {
  state: MicState;
  audioLevel: number;
  onStart: () => void;
  onStop: () => void;
  language: string;
  isSenior?: boolean;
}

export function VoiceMicButton({
  state,
  audioLevel,
  onStart,
  onStop,
  language,
  isSenior = false
}: VoiceMicButtonProps) {
  const isListening = state === 'listening';
  const isProcessing = state === 'processing';
  const isTranscriptReady = state === 'transcript_ready';
  const isConfirming = state === 'confirming';
  const isResponding = state === 'responding';
  const isDenied = state === 'denied';
  const isFailed = state === 'failed';
  const isError = state === 'error' || state === 'failed';
  const isUnsupported = state === 'unsupported';

  const handleClick = () => {
    if (isUnsupported) return;
    if (isListening) {
      onStop();
    } else {
      onStart();
    }
  };

  const buttonSizeClass = isSenior
    ? 'w-36 h-36 sm:w-40 sm:h-40'
    : 'w-24 h-24 sm:w-28 sm:h-28';

  const iconSizeClass = isSenior ? 'w-16 h-16' : 'w-10 h-10';

  // Dynamic scale calculation based on real microphone volume
  const pulseScale = 1 + (audioLevel / 100) * 0.2;

  return (
    <div className={`flex flex-col items-center justify-center ${isSenior ? 'my-8' : 'my-5'}`}>
      <div className="relative flex items-center justify-center">
        {/* Animated concentric rings during active listening */}
        {isListening && (
          <>
            <span
              className="absolute w-full h-full rounded-full bg-civic-teal-500/20 animate-ping duration-1000"
              style={{ transform: `scale(${pulseScale})` }}
            />
            <span className="absolute w-[130%] h-[130%] rounded-full bg-civic-teal-500/10 animate-pulse duration-700" />
            <span className="absolute w-[160%] h-[160%] rounded-full bg-civic-teal-500/5 animate-pulse duration-1000" />
          </>
        )}

        {/* Tactile Primary Button */}
        <button
          type="button"
          onClick={handleClick}
          disabled={isProcessing || isUnsupported}
          aria-label={
            isUnsupported
              ? 'Speech recognition is not supported in this browser'
              : isDenied
              ? 'Microphone permission denied, click to retry'
              : isListening
              ? 'Listening to your voice, click to stop'
              : isError
              ? 'Microphone issue, tap to retry'
              : 'Tap to speak'
          }
          className={`relative z-10 ${buttonSizeClass} rounded-full flex flex-col items-center justify-center transition-all duration-300 transform active:scale-95 focus:outline-none focus:ring-4 ${
            isUnsupported
              ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-sm'
              : isDenied
              ? 'bg-amber-600 text-white shadow-mic hover:bg-amber-700'
              : isListening
              ? 'bg-civic-teal-600 text-white shadow-mic-listening ring-4 ring-civic-teal-200'
              : isProcessing
              ? 'bg-civic-navy text-white shadow-mic'
              : isTranscriptReady
              ? 'bg-civic-emerald-600 text-white shadow-mic ring-4 ring-civic-emerald-100'
              : isResponding
              ? 'bg-civic-blue-600 text-white shadow-mic animate-pulse'
              : isConfirming
              ? 'bg-civic-amber-600 text-white shadow-mic'
              : isError
              ? 'bg-rose-600 text-white shadow-mic hover:bg-rose-700'
              : 'bg-civic-navy text-white hover:bg-civic-navy-hover shadow-mic hover:shadow-card-hover'
          }`}
          style={isListening ? { transform: `scale(${pulseScale})` } : undefined}
        >
          {isUnsupported || isDenied ? (
            <MicOff className={`${iconSizeClass} ${isUnsupported ? 'text-slate-500' : 'text-white'}`} />
          ) : isProcessing ? (
            <Loader2 className={`${iconSizeClass} animate-spin text-white`} />
          ) : isListening ? (
            <div className="flex flex-col items-center">
              <span className="w-5 h-5 bg-white rounded-md mb-1 animate-pulse" />
              <span className={`${isSenior ? 'text-xs' : 'text-[10px]'} font-bold uppercase tracking-wider text-white`}>
                Done
              </span>
            </div>
          ) : isTranscriptReady ? (
            <CheckCircle2 className={`${iconSizeClass} text-white`} />
          ) : isResponding ? (
            <Volume2 className={`${iconSizeClass} text-white`} />
          ) : isConfirming ? (
            <HelpCircle className={`${iconSizeClass} text-white`} />
          ) : isError ? (
            <RefreshCw className={`${iconSizeClass} text-white`} />
          ) : (
            <Mic className={`${iconSizeClass} text-white`} />
          )}
        </button>
      </div>

      {/* State Label Below Button */}
      <div className="mt-4 text-center">
        {isListening ? (
          <div className="flex items-center justify-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-civic-teal-600 animate-ping" />
            <span className={`font-bold text-civic-teal-700 ${isSenior ? 'text-xl' : 'text-base'}`}>
              {language === 'hi' ? 'सुन रहे हैं... बोलिए' : 'Listening... Speak naturally'}
            </span>
          </div>
        ) : isProcessing ? (
          <span className={`font-semibold text-civic-navy flex items-center justify-center gap-2 ${isSenior ? 'text-lg' : 'text-sm'}`}>
            <Loader2 className="w-4 h-4 animate-spin text-civic-teal-600" />
            {language === 'hi' ? 'समझ रहे हैं...' : 'Understanding your situation...'}
          </span>
        ) : isTranscriptReady ? (
          <span className="font-bold text-civic-emerald-700 text-sm">
            {language === 'hi' ? 'आवाज़ रिकॉर्ड हो गई है' : 'Speech captured successfully'}
          </span>
        ) : isResponding ? (
          <span className="font-bold text-civic-blue-700 text-sm flex items-center justify-center gap-1.5">
            <Volume2 className="w-4 h-4 animate-pulse" />
            <span>{language === 'hi' ? 'HAQ बोल रहा है...' : 'Reading guidance aloud...'}</span>
          </span>
        ) : isUnsupported ? (
          <div className="text-slate-600 text-xs sm:text-sm font-semibold p-2.5 rounded-xl bg-slate-100 border border-slate-200">
            {language === 'hi'
              ? 'इस ब्राउज़र में माइक उपलब्ध नहीं है। कृपया नीचे लिखकर बताएं।'
              : 'Microphone is not supported in this browser. Please type your situation below.'}
          </div>
        ) : isDenied ? (
          <div className="text-amber-800 text-xs sm:text-sm font-semibold p-2.5 rounded-xl bg-amber-50 border border-amber-200">
            {language === 'hi'
              ? 'माइक की अनुमति नहीं मिली। कृपया ब्राउज़र सेटिंग्स में अनुमति दें या नीचे लिखें।'
              : 'Microphone permission was denied. Tap to retry or use the text input below.'}
          </div>
        ) : isFailed ? (
          <div className="text-rose-700 text-xs sm:text-sm font-semibold p-2 rounded-xl bg-rose-50 border border-rose-200">
            {language === 'hi'
              ? 'पहचानने में असमर्थ। कृपया पुनः प्रयास करें या नीचे लिखें।'
              : 'Speech recognition failed. Tap to try again or use text input below.'}
          </div>
        ) : isError ? (
          <div className="text-rose-700 text-xs sm:text-sm font-semibold p-2 rounded-xl bg-rose-50 border border-rose-200">
            {language === 'hi'
              ? 'आवाज़ स्पष्ट नहीं आई। पुनः प्रयास करें या नीचे लिखें।'
              : 'Could not hear clearly. Tap to retry or use text input below.'}
          </div>
        ) : (
          <div className={`font-bold text-slate-800 ${isSenior ? 'text-xl' : 'text-base'}`}>
            {language === 'hi'
              ? 'माइक पर टैप करें और अपनी स्थिति बताएं'
              : 'Tap the microphone and tell us about your situation'}
          </div>
        )}

        {!isSenior && (
          <p className="text-xs text-slate-500 mt-1">
            {language === 'hi'
              ? 'स्वाभाविक रूप से बोलें — हिन्दी, English या Hinglish'
              : 'Speak naturally in English, Hindi, or Hinglish'}
          </p>
        )}
      </div>
    </div>
  );
}
