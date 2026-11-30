'use client';

import React, { useState } from 'react';
import { ActionPlan, SupportedLanguage } from '../lib/types';
import { generatePlanPDF, generatePlanPlainText } from '../lib/pdfGenerator';
import {
  X,
  Download,
  Copy,
  Check,
  ExternalLink,
  Sparkles
} from 'lucide-react';

interface ActionPlanModalProps {
  plan: ActionPlan;
  language: SupportedLanguage;
  onClose: () => void;
  isSenior?: boolean;
}

export function ActionPlanModal({
  plan,
  language,
  onClose,
  isSenior = false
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-xl bg-white rounded-2xl border-2 border-black overflow-hidden my-4 max-h-[92vh] flex flex-col text-black">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white px-5 py-4 border-b border-black flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-sm bg-black text-white">
                Personalised Action Plan
              </span>
              {plan.isAiGenerated && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-sm border border-black bg-neutral-100 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> AI-generated guidance
                </span>
              )}
            </div>
            <h2 className={`font-black text-black mt-1 ${isSenior ? 'text-2xl' : 'text-lg'}`}>
              {plan.scheme.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md border border-black hover:bg-neutral-100 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-6 text-sm">
          {/* Immediate Next Action */}
          <div className="p-4 rounded-xl border-2 border-black bg-neutral-50 space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-black">
              Immediate Next Action / आज का पहला कदम:
            </span>
            <p className={`font-black text-black ${isSenior ? 'text-xl' : 'text-sm sm:text-base'}`}>
              {language === 'hi' ? plan.immediateNextActionHindi : plan.immediateNextAction}
            </p>
          </div>

          {/* Section 1: Documents Checklist */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className={`font-black text-black uppercase tracking-wider ${isSenior ? 'text-base' : 'text-xs'}`}>
                1. Required Documents Checklist
              </h3>
              <span className="text-xs text-neutral-500 font-medium">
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
                    className={`p-3 rounded-xl border border-black transition-colors cursor-pointer flex items-start gap-3 select-none ${
                      isChecked ? 'bg-neutral-100' : 'bg-white hover:bg-neutral-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleDoc(doc.name)}
                      className="w-4 h-4 mt-0.5 rounded-xs accent-black cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold ${isChecked ? 'line-through text-neutral-500' : 'text-black'}`}>
                          {doc.name}
                        </span>
                        {doc.mandatory ? (
                          <span className="text-[9px] font-bold px-1 rounded-xs bg-black text-white">
                            Mandatory
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold px-1 rounded-xs border border-neutral-300">
                            Optional
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-600 mt-0.5">{doc.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Step-by-Step Roadmap */}
          <div className="space-y-3">
            <h3 className={`font-black text-black uppercase tracking-wider ${isSenior ? 'text-base' : 'text-xs'}`}>
              2. Application Steps in Order
            </h3>

            <div className="space-y-3 pl-2 border-l-2 border-black">
              {plan.orderedSteps.map((step) => (
                <div key={step.stepNumber} className="relative pl-4 space-y-1">
                  <span className="absolute -left-[15px] top-0 w-6 h-6 rounded-full bg-black text-white text-xs font-black flex items-center justify-center">
                    {step.stepNumber}
                  </span>
                  <div className="flex items-center justify-between">
                    <h4 className={`font-black text-black ${isSenior ? 'text-base' : 'text-xs'}`}>
                      {language === 'hi' ? step.titleHindi : step.title}
                    </h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-xs border border-neutral-300 bg-neutral-100">
                      {step.timeline}
                    </span>
                  </div>
                  <p className={`text-neutral-700 font-medium ${isSenior ? 'text-sm' : 'text-xs'}`}>
                    {language === 'hi' ? step.descriptionHindi : step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Where to Apply */}
          <div className="p-4 rounded-xl border border-black bg-neutral-50 space-y-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-black">
              3. Where to Apply
            </h3>
            <div className="text-xs space-y-1 text-black font-medium">
              <div>
                <strong>Online: </strong>
                <a
                  href={plan.officeAndPortal.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline inline-flex items-center gap-1"
                >
                  <span>{plan.officeAndPortal.portalUrl}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div>
                <strong>Offline: </strong>
                <span>
                  {language === 'hi'
                    ? plan.officeAndPortal.offlineOfficeHindi
                    : plan.officeAndPortal.offlineOffice}
                </span>
              </div>
            </div>
          </div>

          {/* Section 4: Warnings & Limitations */}
          <div className="p-3.5 rounded-xl border border-black bg-white space-y-1.5">
            <span className="text-xs font-black text-black uppercase tracking-wider">
              Important Warnings:
            </span>
            <ul className="text-xs text-neutral-800 space-y-1 list-disc list-inside font-medium">
              {plan.warningsAndLimitations.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>

          {/* Mandatory Disclaimer */}
          <div className="p-3 rounded-lg border border-neutral-300 bg-neutral-100 text-center">
            <p className="text-xs font-bold text-black">
              “This is guidance only. Final eligibility and approval are decided by the official government department.”
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-white border-t border-black flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-3 py-2 rounded-md border border-black bg-white hover:bg-neutral-100 text-xs font-bold flex items-center gap-1 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-black" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Text'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadText}
              className="px-3 py-2 rounded-md border border-black bg-white hover:bg-neutral-100 text-xs font-bold transition-colors"
            >
              Download .TXT
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadPDF}
            className={`rounded-md border border-black bg-black text-white font-black hover:bg-neutral-800 flex items-center gap-2 transition-colors ${
              isSenior ? 'px-6 py-3 text-base' : 'px-4 py-2.5 text-xs'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
