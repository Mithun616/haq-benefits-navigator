'use client';

import React, { useState } from 'react';
import { SchemeMatch, SupportedLanguage } from '../lib/types';
import {
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Bookmark,
  MessageSquare,
  FileText,
  Download,
  Building2,
  Calendar,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  ShieldAlert
} from 'lucide-react';

interface SchemeCardProps {
  match: SchemeMatch;
  language: SupportedLanguage;
  onSelectActionPlan: () => void;
  onQuickAsk: (question: string) => void;
  onQuickDownload: () => void;
  isSaved?: boolean;
  onToggleSave?: () => void;
  isSenior?: boolean;
}

export function SchemeCard({
  match,
  language,
  onSelectActionPlan,
  onQuickAsk,
  onQuickDownload,
  isSaved = false,
  onToggleSave,
  isSenior = false
}: SchemeCardProps) {
  const [showDocuments, setShowDocuments] = useState(false);
  const [showEligibility, setShowEligibility] = useState(false);

  const { scheme, status, reasons, missingDetails } = match;

  const getStatusBadge = () => {
    switch (status) {
      case 'Likely eligible':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-civic-emerald-50 text-civic-emerald-700 border border-civic-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-civic-emerald-600" />
            <span>Likely eligible</span>
          </span>
        );
      case 'May be eligible':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-civic-teal-50 text-civic-teal-700 border border-civic-teal-200">
            <Sparkles className="w-3.5 h-3.5 text-civic-teal-600" />
            <span>May be eligible</span>
          </span>
        );
      case 'More information needed':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-civic-amber-50 text-civic-amber-800 border border-civic-amber-200">
            <HelpCircle className="w-3.5 h-3.5 text-civic-amber-600" />
            <span>More information needed</span>
          </span>
        );
    }
  };

  return (
    <div className={`bg-white rounded-3xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all duration-300 ${isSenior ? 'p-6 sm:p-7 space-y-6' : 'p-5 sm:p-6 space-y-5'}`}>
      {/* Top Meta: Category, Level, Status, Save */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider">
            {scheme.category}
          </span>
          <span className="text-xs text-slate-500 font-medium hidden sm:inline">
            {scheme.level}
          </span>
          <span className="text-xs text-slate-400 font-medium">
            • {scheme.lastUpdated || 'Updated FY 2024–25'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {getStatusBadge()}
          {onToggleSave && (
            <button
              type="button"
              onClick={onToggleSave}
              className={`p-1.5 rounded-lg border transition-colors ${
                isSaved
                  ? 'bg-civic-teal-50 border-civic-teal-200 text-civic-teal-700'
                  : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700'
              }`}
              title={isSaved ? 'Scheme saved' : 'Save this scheme'}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-civic-teal-600' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Scheme Title */}
      <div>
        <h3 className={`font-black text-civic-navy leading-tight ${isSenior ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}>
          {scheme.name}
        </h3>
        {language === 'hi' && (
          <p className="text-sm font-semibold text-slate-600 mt-1">
            {scheme.nameHindi}
          </p>
        )}
      </div>

      {/* Benefit Highlight Box */}
      <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-1">
        <span className="text-[11px] uppercase font-bold tracking-wider text-civic-teal-700">
          Key Welfare Benefit
        </span>
        <p className={`font-bold text-slate-900 ${isSenior ? 'text-xl' : 'text-base'}`}>
          {language === 'hi' ? scheme.benefitHindi : scheme.benefit}
        </p>
      </div>

      {/* Match Reasons */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Why this scheme matched your situation:
        </span>
        <ul className="space-y-1 text-xs sm:text-sm">
          {reasons.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-2 text-slate-700">
              <CheckCircle2 className="w-4 h-4 text-civic-emerald-600 shrink-0 mt-0.5" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Missing Information Prompt if any */}
      {missingDetails.length > 0 && (
        <div className="p-3.5 rounded-2xl border border-civic-amber-200 bg-civic-amber-50/60 text-xs sm:text-sm space-y-1 text-slate-800">
          <div className="flex items-center gap-1.5 font-bold text-civic-amber-800">
            <HelpCircle className="w-4 h-4 text-civic-amber-600" />
            <span>Missing conditions to verify:</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 text-slate-700 pl-1 text-xs">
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
          className="w-full py-2.5 px-3.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50/60 text-slate-700 text-xs sm:text-sm font-semibold flex items-center justify-between transition-colors"
        >
          <span>Eligibility criteria in simple language</span>
          {showEligibility ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showEligibility && (
          <div className="mt-2 p-4 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 space-y-2 animate-in fade-in">
            <p className="font-medium leading-relaxed">
              {language === 'hi' ? scheme.eligibilitySummaryHindi : scheme.eligibilitySummary}
            </p>
            {scheme.notes && (
              <p className="text-xs text-slate-500 border-t border-slate-100 pt-2 mt-1">
                <strong>Administrative Note:</strong> {scheme.notes}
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
          className="w-full py-2.5 px-3.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50/60 text-slate-700 text-xs sm:text-sm font-semibold flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-civic-teal-600" />
            <span>Required Documents ({scheme.requiredDocuments.length})</span>
          </span>
          {showDocuments ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showDocuments && (
          <div className="mt-2 p-4 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm space-y-2.5 animate-in fade-in">
            {scheme.requiredDocuments.map((doc, idx) => (
              <div key={idx} className="border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{doc.name}</span>
                  {doc.mandatory ? (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                      Mandatory
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      Optional
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{doc.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Official Link & Application Route */}
      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-1.5 text-slate-600">
          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>Apply: Common Service Centre (CSC) or Online</span>
        </div>

        <a
          href={scheme.officialPortalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-bold text-civic-teal-700 hover:text-civic-teal-800 underline underline-offset-2"
        >
          <span>Official Government Portal</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Quick Action Chips */}
      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={() => onQuickAsk(`What documents do I need for ${scheme.name}?`)}
          className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1 transition-colors"
        >
          <FileText className="w-3 h-3 text-slate-500" />
          <span>Show documents</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickAsk(`Can I apply offline for ${scheme.name}?`)}
          className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1 transition-colors"
        >
          <Building2 className="w-3 h-3 text-slate-500" />
          <span>Apply offline</span>
        </button>

        <button
          type="button"
          onClick={onQuickDownload}
          className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1 transition-colors"
        >
          <Download className="w-3 h-3 text-slate-500" />
          <span>Download plan</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickAsk(`Explain ${scheme.name} in simple language`)}
          className="px-3 py-1.5 rounded-xl border border-civic-teal-200 bg-civic-teal-50 hover:bg-civic-teal-100 text-civic-teal-800 text-xs font-semibold flex items-center gap-1 transition-colors"
        >
          <MessageSquare className="w-3 h-3 text-civic-teal-600" />
          <span>Ask HAQ about this scheme</span>
        </button>
      </div>

      {/* Mandatory Disclaimer on Every Scheme Result */}
      <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-center">
        <p className="text-[11px] font-medium text-slate-600 leading-normal">
          “This is guidance only. Final eligibility and approval are decided by the official government department.”
        </p>
      </div>

      {/* Main Primary Action Button */}
      <div className="pt-1">
        <button
          type="button"
          onClick={onSelectActionPlan}
          className={`w-full rounded-2xl bg-civic-navy hover:bg-civic-navy-hover text-white font-bold flex items-center justify-center gap-2 shadow-xs transition-all ${
            isSenior ? 'py-4 text-lg' : 'py-3.5 text-sm'
          }`}
        >
          <span>View Personalised Application Plan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
