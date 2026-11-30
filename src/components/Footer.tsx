'use client';

import React from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';

interface FooterProps {
  onClear: () => void;
}

export function Footer({ onClear }: FooterProps) {
  return (
    <footer className="mt-12 border-t border-neutral-300 bg-white py-8 px-4 text-center">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Transparency Notice */}
        <div className="p-3.5 rounded-xl border border-black bg-neutral-50 text-left space-y-1">
          <span className="text-xs font-black text-black uppercase tracking-wider">
            Civic Transparency Notice:
          </span>
          <p className="text-[11px] text-neutral-700 leading-relaxed font-medium">
            HAQ is an independent, voice-first civic technology prototype designed to assist elderly, rural, and first-generation digital citizens in discovering public welfare schemes. HAQ does not access restricted government databases, does not issue identity cards, and does not charge any fees.
          </p>
        </div>

        {/* Official Links */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-neutral-600 font-medium">
          <a
            href="https://www.myscheme.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-black inline-flex items-center gap-1 underline underline-offset-2"
          >
            <span>myScheme National Portal</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span>•</span>
          <a
            href="https://nsap.nic.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-black inline-flex items-center gap-1 underline underline-offset-2"
          >
            <span>NSAP Pension Portal</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span>•</span>
          <a
            href="https://www.india.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-black inline-flex items-center gap-1 underline underline-offset-2"
          >
            <span>india.gov.in</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Clear & Reset */}
        <div className="pt-1">
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-neutral-500 hover:text-black underline underline-offset-2 inline-flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Clear conversation and reset data</span>
          </button>
        </div>

        <p className="text-[10px] text-neutral-400">
          HAQ Benefits Navigator • Minimal Accessible Civic Interface
        </p>
      </div>
    </footer>
  );
}
