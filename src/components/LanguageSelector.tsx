'use client';

import React, { useState, useRef, useEffect } from 'react';
import { SupportedLanguage } from '../lib/types';
import { SUPPORTED_LANGUAGES, getLanguageMeta } from '../lib/i18n/languages';
import { Globe, Check, ChevronDown, X } from 'lucide-react';

interface LanguageSelectorProps {
  currentLanguage: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  isSenior?: boolean;
}

export function LanguageSelector({
  currentLanguage,
  onLanguageChange,
  isSenior = false
}: LanguageSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const currentMeta = getLanguageMeta(currentLanguage);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSelect = (code: SupportedLanguage) => {
    onLanguageChange(code);
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`Select language, currently ${currentMeta.nativeName} (${currentMeta.name})`}
        className={`inline-flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 shadow-xs hover:bg-slate-50 hover:border-slate-300 transition-all focus:outline-none focus:ring-2 focus:ring-civic-teal-500 ${
          isSenior
            ? 'px-4 py-2.5 text-base sm:text-lg min-h-[52px]'
            : 'px-3 py-1.5 text-xs sm:text-sm min-h-[38px]'
        }`}
      >
        <Globe className={`text-civic-teal-600 shrink-0 ${isSenior ? 'w-5 h-5' : 'w-4 h-4'}`} />
        <span className="font-semibold tracking-tight">
          {currentMeta.nativeName}
          {currentMeta.code !== 'en' && (
            <span className="text-slate-500 text-xs ml-1 font-normal hidden sm:inline">
              ({currentMeta.name})
            </span>
          )}
        </span>
        <ChevronDown
          className={`text-slate-400 transition-transform shrink-0 ${
            isOpen ? 'rotate-180' : ''
          } ${isSenior ? 'w-5 h-5' : 'w-3.5 h-3.5'}`}
        />
      </button>

      {/* Accessible Dropdown Popover */}
      {isOpen && (
        <>
          {/* Mobile backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-50 md:hidden"
            onClick={() => setIsOpen(false)}
          />

          <div
            role="listbox"
            aria-label="Indian Languages"
            className={`fixed md:absolute top-1/2 left-1/2 md:top-full md:left-auto md:right-0 -translate-x-1/2 -translate-y-1/2 md:translate-x-0 md:translate-y-0 mt-2 z-50 w-[90vw] sm:w-[380px] md:w-[320px] max-h-[80vh] overflow-y-auto rounded-2xl bg-white p-3 shadow-2xl border border-slate-200 transition-all`}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Choose Language (12 Indian Languages)
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 md:hidden"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Language Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-1">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = lang.code === currentLanguage;
                return (
                  <button
                    key={lang.code}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(lang.code)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all ${
                      isSelected
                        ? 'bg-civic-teal-50 text-civic-teal-900 font-bold border border-civic-teal-200'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    } ${isSenior ? 'text-base py-3 min-h-[54px]' : 'text-sm'}`}
                  >
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-900 text-sm sm:text-base">
                        {lang.nativeName}
                      </span>
                      <span className="text-xs text-slate-500">
                        {lang.name}
                      </span>
                    </div>

                    {isSelected && (
                      <Check className="w-4 h-4 text-civic-teal-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
