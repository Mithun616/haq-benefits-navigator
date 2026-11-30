'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { MicState, SupportedLanguage } from './types';

// SpeechRecognition typing for standard & webkit
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export interface UseSpeechRecognitionReturn {
  micState: MicState;
  transcript: string;
  interimTranscript: string;
  errorMessage: string | null;
  startListening: () => void;
  stopListening: () => void;
  resetTranscript: () => void;
  setTranscriptManual: (text: string) => void;
  isSupported: boolean;
  audioLevel: number;
  speakText: (text: string, lang?: SupportedLanguage) => void;
  stopSpeaking: () => void;
  isSpeaking: boolean;
}

export function useSpeechRecognition(language: SupportedLanguage = 'en'): UseSpeechRecognitionReturn {
  const [micState, setMicState] = useState<MicState>('idle');
  const [transcript, setTranscript] = useState<string>('');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const microphoneStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Determine BCP 47 language code
  const getLangCode = useCallback((lang: SupportedLanguage) => {
    switch (lang) {
      case 'hi':
        return 'hi-IN';
      case 'hinglish':
        return 'hi-IN'; // hi-IN recognizer in Chrome handles mixed Hinglish naturally
      case 'en':
      default:
        return 'en-IN';
    }
  }, []);

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      setIsSupported(false);
      setMicState('unsupported');
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = getLangCode(language);

    recognition.onstart = () => {
      setMicState('listening');
      setErrorMessage(null);
    };

    recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      setInterimTranscript(interim);
      if (final) {
        setTranscript((prev) => (prev ? `${prev} ${final}` : final));
        setMicState('processing');
      }
    };

    recognition.onerror = (event: any) => {
      console.warn('SpeechRecognition error:', event.error);
      if (event.error === 'not-allowed') {
        setMicState('denied');
        setErrorMessage(
          'Microphone permission was denied. Please allow microphone access in your browser or type your details below.'
        );
      } else if (event.error === 'no-speech') {
        setMicState('failed');
        setErrorMessage('I could not hear that clearly. Please try again in a quieter place or speak a little slower.');
      } else {
        setMicState('failed');
        setErrorMessage('Speech recognition failed. Please try again or type below.');
      }
      stopAudioAnalysis();
    };

    recognition.onend = () => {
      stopAudioAnalysis();
      setInterimTranscript('');
      setMicState((current) => (current === 'listening' ? 'idle' : current));
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore cleanup abort
        }
      }
      stopAudioAnalysis();
    };
  }, [language, getLangCode]);

  // Update speech recognition language when changed
  useEffect(() => {
    if (recognitionRef.current) {
      recognitionRef.current.lang = getLangCode(language);
    }
  }, [language, getLangCode]);

  // Setup real-time audio visualizer if microphone is allowed
  const startAudioAnalysis = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      microphoneStreamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
        animFrameRef.current = requestAnimationFrame(updateVolume);
      };
      updateVolume();
    } catch {
      // Audio stream error handled by recognition.onerror
    }
  };

  const stopAudioAnalysis = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (microphoneStreamRef.current) {
      microphoneStreamRef.current.getTracks().forEach((track) => track.stop());
      microphoneStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAudioLevel(0);
  };

  const startListening = useCallback(() => {
    setErrorMessage(null);
    setInterimTranscript('');

    if (!isSupported) {
      setMicState('unsupported');
      return;
    }

    try {
      recognitionRef.current?.start();
      startAudioAnalysis();
    } catch (err: any) {
      // Already running or not allowed
      try {
        recognitionRef.current?.stop();
        setTimeout(() => {
          recognitionRef.current?.start();
          startAudioAnalysis();
        }, 150);
      } catch {
        setMicState('failed');
      }
    }
  }, [isSupported]);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    stopAudioAnalysis();
    setMicState('idle');
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setErrorMessage(null);
    setMicState('idle');
  }, []);

  const setTranscriptManual = useCallback((text: string) => {
    setTranscript(text);
    setInterimTranscript('');
    setMicState('idle');
  }, []);

  // Text-To-Speech (TTS) for voice companion
  const speakText = useCallback(
    (text: string, lang: SupportedLanguage = language) => {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = getLangCode(lang);
      utterance.rate = 0.95; // slightly slower for senior accessibility

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [language, getLangCode]
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  return {
    micState,
    transcript,
    interimTranscript,
    errorMessage,
    startListening,
    stopListening,
    resetTranscript,
    setTranscriptManual,
    isSupported,
    audioLevel,
    speakText,
    stopSpeaking,
    isSpeaking
  };
}
