'use client';

import React from 'react';
import { ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import { useTranslation } from '../lib/i18n/useTranslation';

interface FooterProps {
  onClear: () => void;
}

export function Footer({ onClear }: FooterProps) {
  const { t } = useTranslation();

  return (
    <footer className="mt-16 border-t border-slate-200 bg-slate-50/60 py-10 px-4 text-center">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Transparency Notice */}
        <div className="p-4 rounded-2xl border border-slate-200 bg-white text-left space-y-1.5 shadow-card">
          <div className="flex items-center gap-2 text-xs font-bold text-civic-navy uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-civic-teal-600 shrink-0" />
            <span>{t.footer.transparency}</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            {t.footer.disclaimerShort}
          </p>
        </div>

        {/* Official Government Portals */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500 font-medium">
          <a
            href="https://www.myscheme.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-civic-navy inline-flex items-center gap-1 underline underline-offset-2 transition-colors"
          >
            <span>myScheme National Platform</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
          <span>•</span>
          <a
            href="https://nsap.nic.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-civic-navy inline-flex items-center gap-1 underline underline-offset-2 transition-colors"
          >
            <span>NSAP Social Assistance Portal</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
          <span>•</span>
          <a
            href="https://www.india.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-civic-navy inline-flex items-center gap-1 underline underline-offset-2 transition-colors"
          >
            <span>india.gov.in National Portal</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
        </div>

        {/* Reset / Clear Conversation */}
        <div className="pt-1">
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-slate-500 hover:text-red-700 underline underline-offset-2 inline-flex items-center gap-1.5 transition-colors font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.footer.clearButton}</span>
          </button>
        </div>

        <p className="text-[11px] text-slate-400 font-normal">
          {t.footer.sourceAttribution}
        </p>
      </div>
    </footer>
  );
}
