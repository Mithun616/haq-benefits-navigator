'use client';

import React from 'react';
import { MicState } from '../lib/types';
import { Mic, MicOff, Loader2, RefreshCw } from 'lucide-react';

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
  const isDenied = state === 'denied';
  const isFailed = state === 'failed';

  const handleClick = () => {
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

  return (
    <div className={`flex flex-col items-center justify-center ${isSenior ? 'my-8' : 'my-5'}`}>
      {/* High-contrast Black & White Mic Container */}
      <div className="relative flex items-center justify-center">
        {/* Black Pulsing Outline when Listening */}
        {isListening && (
          <>
            <span className="absolute w-full h-full rounded-full border-2 border-black animate-ping" />
            <span className="absolute w-[125%] h-[125%] rounded-full border border-black/40 animate-pulse" />
          </>
        )}

        {/* Central Tactile Mic Button */}
        <button
          type="button"
          onClick={handleClick}
          disabled={isProcessing}
          aria-label={
            isListening
              ? 'Listening, tap to stop'
              : isDenied
              ? 'Microphone permission denied, tap to retry'
              : 'Tap to speak'
          }
          className={`relative z-10 ${buttonSizeClass} rounded-full flex flex-col items-center justify-center transition-all border-2 border-black select-none ${
            isListening
              ? 'bg-white text-black ring-4 ring-neutral-400'
              : isProcessing
              ? 'bg-neutral-800 text-white'
              : isDenied || isFailed
              ? 'bg-neutral-100 text-black hover:bg-neutral-200'
              : 'bg-black text-white hover:bg-neutral-800 active:scale-95'
          }`}
        >
          {isProcessing ? (
            <Loader2 className={`${iconSizeClass} animate-spin`} />
          ) : isListening ? (
            <div className="flex flex-col items-center">
              <span className="w-5 h-5 bg-black rounded-sm mb-1 animate-pulse" />
              <span className={`${isSenior ? 'text-xs' : 'text-[10px]'} font-black uppercase tracking-wider text-black`}>
                STOP
              </span>
            </div>
          ) : isDenied ? (
            <MicOff className={iconSizeClass} />
          ) : isFailed ? (
            <RefreshCw className={iconSizeClass} />
          ) : (
            <Mic className={iconSizeClass} />
          )}
        </button>
      </div>

      {/* State Label Below Button */}
      <div className="mt-4 text-center">
        {isListening ? (
          <div className="flex items-center justify-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-black animate-ping" />
            <span className={`font-black text-black ${isSenior ? 'text-xl' : 'text-base'}`}>
              {language === 'hi' ? 'सुन रहे हैं... बोलिए' : 'Listening... Speak now'}
            </span>
          </div>
        ) : isProcessing ? (
          <span className={`font-bold text-black flex items-center justify-center gap-2 ${isSenior ? 'text-lg' : 'text-sm'}`}>
            <Loader2 className="w-4 h-4 animate-spin text-black" />
            {language === 'hi' ? 'समझ रहे हैं...' : 'Processing your voice...'}
          </span>
        ) : isDenied ? (
          <div className="text-black text-xs sm:text-sm font-bold border border-black p-2 rounded-md bg-neutral-100">
            {language === 'hi'
              ? 'माइक अनुमति अस्वीकृत है। कृपया ब्राउज़र में अनुमति दें या नीचे लिखें।'
              : 'Microphone permission blocked. Please allow mic access or type below.'}
          </div>
        ) : isFailed ? (
          <div className={`text-black font-bold ${isSenior ? 'text-base' : 'text-xs sm:text-sm'}`}>
            {language === 'hi'
              ? 'आवाज़ साफ़ नहीं आई। दोबारा दबाएँ या धीरे बोलें।'
              : 'Could not hear clearly. Tap to try again or speak slower.'}
          </div>
        ) : (
          <div className={`font-black text-black ${isSenior ? 'text-xl' : 'text-sm sm:text-base'}`}>
            {language === 'hi'
              ? 'माइक पर टैप करें और अपनी स्थिति बताएं'
              : 'Tap the microphone and tell us about your situation'}
          </div>
        )}

        {!isSenior && (
          <p className="text-xs text-neutral-600 mt-1">
            {language === 'hi'
              ? 'स्वाभाविक रूप से बोलें — हिन्दी, English या Hinglish'
              : 'Speak naturally in English, Hindi, or Hinglish'}
          </p>
        )}
      </div>
    </div>
  );
}
