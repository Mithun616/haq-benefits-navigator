'use client';

import React, { useState } from 'react';
import { SchemeMatch, SupportedLanguage } from '../lib/types';
import {
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ExternalLink,
  FileText,
  Building2,
  ChevronDown,
  ChevronUp,
  Download,
  MessageSquare,
  Sparkles,
  ArrowRight
} from 'lucide-react';

interface SchemeCardProps {
  match: SchemeMatch;
  language: SupportedLanguage;
  onSelectActionPlan: () => void;
  onQuickAsk: (question: string) => void;
  onQuickDownload: () => void;
}

export function SchemeCard({
  match,
  language,
  onSelectActionPlan,
  onQuickAsk,
  onQuickDownload
}: SchemeCardProps) {
  const [showDocuments, setShowDocuments] = useState(false);
  const [showEligibilityDetails, setShowEligibilityDetails] = useState(false);

  const { scheme, status, reasons, missingDetails } = match;

  // Status Styling Badge
  const getStatusBadge = () => {
    switch (status) {
      case 'Likely eligible':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Likely eligible</span>
          </span>
        );
      case 'May be eligible':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-civic-blue-50 text-civic-blue-800 border border-civic-blue-300">
            <Sparkles className="w-3.5 h-3.5 text-civic-blue-600" />
            <span>May be eligible</span>
          </span>
        );
      case 'More information needed':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-300">
            <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
            <span>More information needed</span>
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm hover:shadow-md transition-all space-y-4">
      {/* Header: Level & Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
            {scheme.category}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {scheme.level}
          </span>
        </div>
        {getStatusBadge()}
      </div>

      {/* Scheme Title */}
      <div>
        <h3 className="text-lg font-extrabold text-civic-blue-950 leading-snug">
          {scheme.name}
        </h3>
        {language === 'hi' && (
          <p className="text-xs font-semibold text-slate-600 mt-0.5">
            {scheme.nameHindi}
          </p>
        )}
      </div>

      {/* Benefit Box */}
      <div className="p-3.5 rounded-2xl bg-civic-blue-50/70 border border-civic-blue-100 space-y-1">
        <span className="text-[10px] uppercase font-bold tracking-wider text-civic-blue-800">
          Key Benefit / आर्थिक लाभ
        </span>
        <p className="text-sm font-semibold text-civic-blue-950">
          {language === 'hi' ? scheme.benefitHindi : scheme.benefit}
        </p>
      </div>

      {/* Why this matched (Match reasons) */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Why this matched:
        </span>
        <ul className="space-y-1 text-xs">
          {reasons.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-1.5 text-slate-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Missing information notes if any */}
      {missingDetails.length > 0 && (
        <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 space-y-1">
          <div className="flex items-center gap-1 font-bold text-amber-800">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>To confirm eligibility:</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 text-amber-800 pl-1 text-[11px]">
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
          onClick={() => setShowEligibilityDetails(!showEligibilityDetails)}
          className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-between transition-colors"
        >
          <span>Explain eligibility criteria</span>
          {showEligibilityDetails ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
        </button>

        {showEligibilityDetails && (
          <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5 animate-in fade-in">
            <p className="font-medium">
              {language === 'hi' ? scheme.eligibilitySummaryHindi : scheme.eligibilitySummary}
            </p>
            {scheme.notes && (
              <p className="text-[11px] text-slate-500 border-t border-slate-200 pt-1.5 mt-1">
                <strong>Note:</strong> {scheme.notes}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Expandable Required Documents */}
      <div>
        <button
          type="button"
          onClick={() => setShowDocuments(!showDocuments)}
          className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-civic-blue-700" />
            <span>Required Documents ({scheme.requiredDocuments.length})</span>
          </span>
          {showDocuments ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
        </button>

        {showDocuments && (
          <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2 animate-in fade-in">
            {scheme.requiredDocuments.map((doc, idx) => (
              <div key={idx} className="flex items-start gap-2 border-b border-slate-200/60 pb-1.5 last:border-0 last:pb-0">
                <span className="w-1.5 h-1.5 rounded-full bg-civic-blue-600 mt-1.5 shrink-0" />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-900">{doc.name}</span>
                    {doc.mandatory && (
                      <span className="text-[9px] uppercase px-1 py-0.2 rounded bg-red-100 text-red-700 font-bold">
                        Mandatory
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">{doc.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Application Method & Official Portal Link */}
      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-1 text-[11px]">
          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>CSC / Gram Panchayat / Online</span>
        </div>

        <a
          href={scheme.officialPortalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-civic-blue-700 hover:text-civic-blue-900 font-bold text-xs"
        >
          <span>Official Portal</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Quick Action Chips */}
      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={() => onQuickAsk('What documents do I need?')}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 transition-colors"
        >
          <FileText className="w-3 h-3 text-slate-500" />
          <span>Show documents</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickAsk('Can I apply offline?')}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 transition-colors"
        >
          <Building2 className="w-3 h-3 text-slate-500" />
          <span>Apply offline</span>
        </button>

        <button
          type="button"
          onClick={onQuickDownload}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 transition-colors"
        >
          <Download className="w-3 h-3 text-slate-500" />
          <span>Download plan</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickAsk('Explain this scheme')}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 transition-colors"
        >
          <MessageSquare className="w-3 h-3 text-slate-500" />
          <span>Ask question</span>
        </button>
      </div>

      {/* Main Primary CTA: View Action Plan */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onSelectActionPlan}
          className="w-full py-3 px-4 rounded-2xl bg-civic-blue-900 hover:bg-civic-blue-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm shadow-civic-blue-900/20 transition-all active:scale-95"
        >
          <span>View Personalised Action Plan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
