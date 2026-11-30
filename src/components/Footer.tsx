'use client';

import React from 'react';
import { ShieldCheck, ExternalLink, RefreshCw } from 'lucide-react';

interface FooterProps {
  onClear: () => void;
}

export function Footer({ onClear }: FooterProps) {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white/70 py-8 px-4 text-center">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Civic Prototype Disclaimer */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Civic Tech Transparency Notice</span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            HAQ is an independent, voice-first civic technology prototype designed to assist elderly, rural, and first-generation digital citizens in discovering public welfare schemes. HAQ does not access restricted government databases, does not issue identity cards, and does not charge any fees.
          </p>
        </div>

        {/* Official Portals Links */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
          <a
            href="https://www.myscheme.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-civic-blue-900 inline-flex items-center gap-1 underline underline-offset-2"
          >
            <span>myScheme National Portal</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span>•</span>
          <a
            href="https://nsap.nic.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-civic-blue-900 inline-flex items-center gap-1 underline underline-offset-2"
          >
            <span>NSAP Pension Portal</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span>•</span>
          <a
            href="https://www.india.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-civic-blue-900 inline-flex items-center gap-1 underline underline-offset-2"
          >
            <span>india.gov.in</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Clear & Reset */}
        <div className="pt-2">
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-slate-400 hover:text-red-600 inline-flex items-center gap-1 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Clear conversation and reset data</span>
          </button>
        </div>

        <p className="text-[10px] text-slate-400">
          HAQ Benefits Navigator • Mobile-First Offline-Ready Prototype
        </p>
      </div>
    </footer>
  );
}
