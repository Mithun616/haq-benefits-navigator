'use client';

import React, { useState } from 'react';
import { SchemeMatch, SupportedLanguage } from '../lib/types';
import {
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ArrowRight
} from 'lucide-react';

interface SchemeCardProps {
  match: SchemeMatch;
  language: SupportedLanguage;
  onSelectActionPlan: () => void;
  onQuickAsk: (question: string) => void;
  onQuickDownload: () => void;
  isSenior?: boolean;
}

export function SchemeCard({
  match,
  language,
  onSelectActionPlan,
  onQuickAsk,
  onQuickDownload,
  isSenior = false
}: SchemeCardProps) {
  const [showDocuments, setShowDocuments] = useState(false);
  const [showEligibility, setShowEligibility] = useState(false);

  const { scheme, status, reasons, missingDetails } = match;

  const getStatusBadge = () => {
    switch (status) {
      case 'Likely eligible':
        return (
          <span className="px-2.5 py-1 rounded-md text-xs font-black bg-black text-white border border-black uppercase tracking-wider">
            Likely eligible
          </span>
        );
      case 'May be eligible':
        return (
          <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-neutral-100 text-black border border-black uppercase tracking-wider">
            May be eligible
          </span>
        );
      case 'More information needed':
      default:
        return (
          <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-white text-black border border-dashed border-black uppercase tracking-wider">
            More info needed
          </span>
        );
    }
  };

  return (
    <div className={`bg-white rounded-2xl border border-black transition-all ${isSenior ? 'p-6 space-y-6' : 'p-5 space-y-4'}`}>
      {/* Header: Category & Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-sm border border-black text-[11px] font-bold text-black uppercase">
            {scheme.category}
          </span>
          <span className="text-[11px] text-neutral-600 font-medium">
            {scheme.level}
          </span>
        </div>
        {getStatusBadge()}
      </div>

      {/* Scheme Title */}
      <div>
        <h3 className={`font-black text-black leading-snug ${isSenior ? 'text-2xl' : 'text-lg'}`}>
          {scheme.name}
        </h3>
        {language === 'hi' && (
          <p className="text-xs font-bold text-neutral-600 mt-0.5">
            {scheme.nameHindi}
          </p>
        )}
      </div>

      {/* Benefit Box */}
      <div className="p-3.5 rounded-xl border border-black bg-neutral-50 space-y-1">
        <span className="text-[10px] uppercase font-black tracking-wider text-black">
          Financial / Welfare Benefit
        </span>
        <p className={`font-black text-black ${isSenior ? 'text-lg' : 'text-sm'}`}>
          {language === 'hi' ? scheme.benefitHindi : scheme.benefit}
        </p>
      </div>

      {/* Match Reasons */}
      <div className="space-y-1">
        <span className="text-[11px] font-black uppercase tracking-wider text-neutral-600">
          Why this matched:
        </span>
        <ul className="space-y-1 text-xs">
          {reasons.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-1.5 text-black font-medium">
              <span className="font-bold">•</span>
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Missing Information Prompt */}
      {missingDetails.length > 0 && (
        <div className="p-3 rounded-lg border border-neutral-300 bg-neutral-50 text-xs space-y-1">
          <span className="font-bold text-black">Condition to verify:</span>
          <ul className="list-disc list-inside space-y-0.5 text-neutral-700 pl-1 text-[11px]">
            {missingDetails.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Expandable Eligibility Breakdown */}
      <div>
        <button
          type="button"
          onClick={() => setShowEligibility(!showEligibility)}
          className="w-full py-2 px-3 rounded-md border border-neutral-300 hover:border-black bg-white text-black text-xs font-bold flex items-center justify-between transition-colors"
        >
          <span>Explain eligibility criteria</span>
          {showEligibility ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showEligibility && (
          <div className="mt-2 p-3 rounded-md border border-neutral-200 bg-neutral-50 text-xs text-black space-y-1 animate-in fade-in">
            <p className="font-medium">
              {language === 'hi' ? scheme.eligibilitySummaryHindi : scheme.eligibilitySummary}
            </p>
            {scheme.notes && (
              <p className="text-[11px] text-neutral-600 border-t border-neutral-200 pt-1 mt-1">
                <strong>Note:</strong> {scheme.notes}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Expandable Documents */}
      <div>
        <button
          type="button"
          onClick={() => setShowDocuments(!showDocuments)}
          className="w-full py-2 px-3 rounded-md border border-neutral-300 hover:border-black bg-white text-black text-xs font-bold flex items-center justify-between transition-colors"
        >
          <span>Required Documents ({scheme.requiredDocuments.length})</span>
          {showDocuments ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showDocuments && (
          <div className="mt-2 p-3 rounded-md border border-neutral-200 bg-neutral-50 text-xs space-y-2 animate-in fade-in">
            {scheme.requiredDocuments.map((doc, idx) => (
              <div key={idx} className="border-b border-neutral-200 pb-1.5 last:border-0 last:pb-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-black">{doc.name}</span>
                  {doc.mandatory && (
                    <span className="text-[9px] font-bold px-1 rounded-xs bg-black text-white">
                      Mandatory
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-neutral-600">{doc.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Official Link */}
      <div className="pt-1 flex items-center justify-between text-xs">
        <span className="text-neutral-500 font-medium">Application Route: CSC / Online</span>
        <a
          href={scheme.officialPortalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-bold text-black underline underline-offset-2"
        >
          <span>Official Portal</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Quick Action Chips */}
      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-neutral-200">
        <button
          type="button"
          onClick={() => onQuickAsk('What documents do I need?')}
          className="px-2.5 py-1 rounded-md border border-neutral-300 hover:border-black bg-white text-black text-[11px] font-bold transition-colors"
        >
          Show documents
        </button>
        <button
          type="button"
          onClick={() => onQuickAsk('Can I apply offline?')}
          className="px-2.5 py-1 rounded-md border border-neutral-300 hover:border-black bg-white text-black text-[11px] font-bold transition-colors"
        >
          Apply offline
        </button>
        <button
          type="button"
          onClick={onQuickDownload}
          className="px-2.5 py-1 rounded-md border border-neutral-300 hover:border-black bg-white text-black text-[11px] font-bold transition-colors"
        >
          Download plan
        </button>
        <button
          type="button"
          onClick={() => onQuickAsk('Explain this scheme simply')}
          className="px-2.5 py-1 rounded-md border border-neutral-300 hover:border-black bg-white text-black text-[11px] font-bold transition-colors"
        >
          Ask question
        </button>
      </div>

      {/* Mandatory Scheme Result Disclaimer */}
      <div className="p-2.5 rounded-md border border-neutral-200 bg-neutral-50 text-center">
        <p className="text-[10px] sm:text-[11px] font-medium text-neutral-700">
          “This is guidance only. Final eligibility and approval are decided by the official government department.”
        </p>
      </div>

      {/* Main Action Plan Button */}
      <div className="pt-1">
        <button
          type="button"
          onClick={onSelectActionPlan}
          className={`w-full rounded-md border border-black bg-black text-white font-black hover:bg-neutral-800 flex items-center justify-center gap-2 transition-colors ${
            isSenior ? 'py-4 text-lg' : 'py-3 text-sm'
          }`}
        >
          <span>View Personalised Action Plan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
