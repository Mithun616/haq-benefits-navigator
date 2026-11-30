'use client';

import React from 'react';
import { MicState } from '../lib/types';
import { Mic, MicOff, Loader2, AlertCircle, RefreshCw } from 'lucide-react';

interface VoiceMicButtonProps {
  state: MicState;
  audioLevel: number;
  onStart: () => void;
  onStop: () => void;
  language: string;
}

export function VoiceMicButton({
  state,
  audioLevel,
  onStart,
  onStop,
  language
}: VoiceMicButtonProps) {
  const isListening = state === 'listening';
  const isProcessing = state === 'processing';
  const isDenied = state === 'denied';
  const isFailed = state === 'failed';

  const handleClick = () => {
    if (isListening) {
      onStop();
    } else {
      onStart();
    }
  };

  // Dynamic scale calculation based on audio decibel level
  const pulseScale = 1 + (audioLevel / 100) * 0.25;

  return (
    <div className="flex flex-col items-center justify-center my-6">
      {/* Outer Pulse Rings when Listening */}
      <div className="relative flex items-center justify-center">
        {isListening && (
          <>
            <span
              className="absolute w-36 h-36 rounded-full bg-red-400/25 animate-ping duration-1000"
              style={{ transform: `scale(${pulseScale})` }}
            />
            <span className="absolute w-44 h-44 rounded-full bg-red-500/10 animate-pulse duration-700" />
          </>
        )}

        {/* Central Tactical Mic Button */}
        <button
          type="button"
          onClick={handleClick}
          disabled={isProcessing}
          aria-label={
            isListening
              ? 'Listening, click to stop'
              : isDenied
              ? 'Microphone permission denied, click to retry'
              : 'Tap to speak'
          }
          className={`relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-full flex flex-col items-center justify-center shadow-lg transition-all duration-300 transform active:scale-95 focus:outline-none focus:ring-4 ${
            isListening
              ? 'bg-red-600 text-white shadow-red-500/40 focus:ring-red-300 ring-4 ring-red-200'
              : isProcessing
              ? 'bg-civic-blue-800 text-white shadow-civic-blue-500/30'
              : isDenied || isFailed
              ? 'bg-amber-500 text-white shadow-amber-500/30 focus:ring-amber-200'
              : 'bg-civic-blue-900 text-white hover:bg-civic-blue-800 shadow-civic-blue-900/30 focus:ring-civic-blue-300'
          }`}
          style={isListening ? { transform: `scale(${pulseScale})` } : undefined}
        >
          {isProcessing ? (
            <Loader2 className="w-10 h-10 animate-spin" />
          ) : isListening ? (
            <div className="flex flex-col items-center">
              <span className="w-6 h-6 rounded-md bg-white animate-pulse mb-1" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Stop</span>
            </div>
          ) : isDenied ? (
            <MicOff className="w-10 h-10 text-white" />
          ) : isFailed ? (
            <RefreshCw className="w-10 h-10 text-white" />
          ) : (
            <Mic className="w-11 h-11 text-white" />
          )}
        </button>
      </div>

      {/* State Label Below Button */}
      <div className="mt-4 text-center">
        {isListening ? (
          <div className="flex items-center justify-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
            <span className="text-base font-bold text-red-600">
              {language === 'hi' ? 'सुन रहे हैं... बोलिए' : 'Listening... Speak now'}
            </span>
          </div>
        ) : isProcessing ? (
          <span className="text-base font-semibold text-civic-blue-900 flex items-center justify-center gap-1.5">
            <Loader2 className="w-4 h-4 animate-spin text-civic-blue-700" />
            {language === 'hi' ? 'समझ रहे हैं...' : 'Processing your voice...'}
          </span>
        ) : isDenied ? (
          <div className="flex items-center gap-1 text-amber-700 text-sm font-semibold">
            <AlertCircle className="w-4 h-4" />
            <span>
              {language === 'hi'
                ? 'माइक अनुमति अस्वीकृत है'
                : 'Microphone permission blocked'}
            </span>
          </div>
        ) : isFailed ? (
          <div className="text-amber-800 text-sm font-medium">
            {language === 'hi'
              ? 'आवाज़ साफ़ नहीं आई। दोबारा दबाएँ।'
              : 'Could not hear clearly. Tap to try again.'}
          </div>
        ) : (
          <div className="text-sm font-bold tracking-tight text-slate-800">
            {language === 'hi'
              ? 'माइक पर टैप करें और अपनी स्थिति बताएं'
              : 'Tap the microphone and tell us about your situation'}
          </div>
        )}

        <p className="text-xs text-slate-500 mt-0.5">
          {language === 'hi'
            ? 'हिन्दी, English या Hinglish में बोलें'
            : 'Speak naturally in English, Hindi, or Hinglish'}
        </p>
      </div>
    </div>
  );
}
