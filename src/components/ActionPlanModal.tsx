'use client';

import React, { useState } from 'react';
import { ActionPlan, SupportedLanguage } from '../lib/types';
import { generatePlanPDF, generatePlanPlainText } from '../lib/pdfGenerator';
import {
  X,
  Download,
  FileCheck,
  CheckCircle,
  AlertCircle,
  Building,
  Calendar,
  ExternalLink,
  ShieldAlert,
  Share2,
  Copy,
  Check,
  Sparkles
} from 'lucide-react';

interface ActionPlanModalProps {
  plan: ActionPlan;
  language: SupportedLanguage;
  onClose: () => void;
  onAskQuestionAboutPlan: (question: string) => void;
}

export function ActionPlanModal({
  plan,
  language,
  onClose,
  onAskQuestionAboutPlan
}: ActionPlanModalProps) {
  const [copied, setCopied] = useState(false);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    plan.documentsToCollect.forEach((d) => {
      initial[d.name] = d.status === 'have';
    });
    return initial;
  });

  const toggleDoc = (name: string) => {
    setCheckedDocs((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const handleDownloadPDF = () => {
    generatePlanPDF(plan);
  };

  const handleDownloadText = () => {
    const text = generatePlanPlainText(plan);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HAQ_Action_Plan_${plan.scheme.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopySummary = () => {
    const text = generatePlanPlainText(plan);
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-6 max-h-[92vh] flex flex-col">
        {/* Header Bar */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-civic-blue-50 text-civic-blue-800 border border-civic-blue-200">
              Personalised Roadmap
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-civic-blue-950 mt-0.5">
              Action Plan: {plan.scheme.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
            aria-label="Close action plan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-sm">
          {/* Immediate Next Action Highlight */}
          <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 shadow-xs space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-800">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>Immediate Next Action / आज का पहला कदम</span>
            </div>
            <p className="text-sm font-bold text-slate-950">
              {language === 'hi' ? plan.immediateNextActionHindi : plan.immediateNextAction}
            </p>
          </div>

          {/* Section 1: Documents Checklist */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-civic-blue-950 flex items-center gap-1.5">
                <FileCheck className="w-4 h-4 text-civic-blue-700" />
                <span>1. Documents to Collect (चेकलिस्ट)</span>
              </h3>
              <span className="text-xs text-slate-500 font-medium">
                Tap to check items you have
              </span>
            </div>

            <div className="space-y-2">
              {plan.documentsToCollect.map((doc, idx) => {
                const isChecked = !!checkedDocs[doc.name];
                return (
                  <div
                    key={idx}
                    onClick={() => toggleDoc(doc.name)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                      isChecked
                        ? 'bg-emerald-50/70 border-emerald-300'
                        : 'bg-slate-50/90 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleDoc(doc.name)}
                      className="w-4 h-4 mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold ${
                            isChecked ? 'text-emerald-950 line-through opacity-80' : 'text-slate-900'
                          }`}
                        >
                          {doc.name}
                        </span>
                        {doc.mandatory ? (
                          <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-red-100 text-red-700">
                            Mandatory
                          </span>
                        ) : (
                          <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">
                            Optional
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{doc.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Step-by-Step Application Roadmap */}
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-civic-blue-950 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-civic-blue-700" />
              <span>2. Application Steps in Order</span>
            </h3>

            <div className="space-y-3 pl-2 border-l-2 border-civic-blue-200">
              {plan.orderedSteps.map((step) => (
                <div key={step.stepNumber} className="relative pl-4 space-y-1">
                  <span className="absolute -left-[17px] top-0 w-6 h-6 rounded-full bg-civic-blue-900 text-white text-xs font-bold flex items-center justify-center">
                    {step.stepNumber}
                  </span>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900">
                      {language === 'hi' ? step.titleHindi : step.title}
                    </h4>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {step.timeline}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {language === 'hi' ? step.descriptionHindi : step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Where to Apply (Portal & Offline Office) */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-civic-blue-700" />
              <span>3. Where to Apply (Online & Offline)</span>
            </h3>

            <div className="text-xs space-y-1.5">
              <div>
                <span className="font-bold text-slate-900">Official Portal: </span>
                <a
                  href={plan.officeAndPortal.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-civic-blue-700 hover:underline font-semibold inline-flex items-center gap-1"
                >
                  <span>{plan.officeAndPortal.portalUrl}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div>
                <span className="font-bold text-slate-900">Offline Location: </span>
                <span className="text-slate-700">
                  {language === 'hi'
                    ? plan.officeAndPortal.offlineOfficeHindi
                    : plan.officeAndPortal.offlineOffice}
                </span>
              </div>
            </div>
          </div>

          {/* Section 4: Warnings & Limitations */}
          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1.5">
            <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
              <span>Important Warnings:</span>
            </h4>
            <ul className="text-[11px] text-amber-900 space-y-1 list-disc list-inside">
              {plan.warningsAndLimitations.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>

          {/* Mandatory Civic Disclaimer */}
          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-center">
            <p className="text-[11px] font-semibold text-slate-600">
              “This is guidance only. Final eligibility and approval are decided by the official government department.”
            </p>
          </div>
        </div>

        {/* Footer Actions: Download PDF / Copy */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Summary'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadText}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <span>Download .TXT</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadPDF}
            className="px-5 py-2.5 rounded-xl bg-civic-blue-900 hover:bg-civic-blue-800 text-white text-xs font-bold flex items-center gap-2 shadow-sm shadow-civic-blue-900/20 transition-all active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>Download Official PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
