'use client';

import React, { useState } from 'react';
import { ActionPlan, ApplicationProgressStatus, SavedActionPlanDocItem, SupportedLanguage } from '../lib/types';
import { useTranslation } from '../lib/i18n/useTranslation';
import { getLocalizedScheme } from '../lib/i18n/schemeTranslations';
import { generatePlanPDF, generatePlanPlainText } from '../lib/pdfGenerator';
import {
  X,
  Download,
  Copy,
  Check,
  Printer,
  ExternalLink,
  Sparkles,
  FileCheck2,
  Calendar,
  Building,
  ShieldAlert,
  HelpCircle
} from 'lucide-react';

interface ActionPlanModalProps {
  plan: ActionPlan;
  language: SupportedLanguage;
  onClose: () => void;
  isSenior?: boolean;
  savedPlanId?: string | null;
  initialApplicationStatus?: ApplicationProgressStatus;
  onUpdateSavedPlanProgress?: (
    planId: string,
    updates: {
      applicationStatus?: ApplicationProgressStatus;
      requiredDocuments?: SavedActionPlanDocItem[];
    }
  ) => Promise<boolean>;
}

const STATUS_OPTIONS: { value: ApplicationProgressStatus; label: string }[] = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'gathering_documents', label: 'Gathering Documents' },
  { value: 'submitted', label: 'Application Submitted' },
  { value: 'under_review', label: 'Under Department Review' },
  { value: 'approved', label: 'Approved / Active Benefit' },
  { value: 'needs_action', label: 'Correction / Follow-up Needed' }
];

export function ActionPlanModal({
  plan,
  language,
  onClose,
  isSenior = false,
  savedPlanId,
  initialApplicationStatus = 'not_started',
  onUpdateSavedPlanProgress
}: ActionPlanModalProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [appStatus, setAppStatus] = useState<ApplicationProgressStatus>(initialApplicationStatus);
  const [savingProgress, setSavingProgress] = useState(false);
  const locScheme = getLocalizedScheme(plan.scheme, language);

  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    plan.documentsToCollect.forEach((d) => {
      initial[d.name] = d.status === 'have';
    });
    return initial;
  });

  const buildUpdatedDocItems = (nextChecked: Record<string, boolean>): SavedActionPlanDocItem[] =>
    plan.documentsToCollect.map((d) => ({
      name: d.name,
      nameHindi: d.nameHindi,
      mandatory: d.mandatory,
      description: d.description,
      checked: Boolean(nextChecked[d.name])
    }));

  const toggleDoc = async (name: string) => {
    const next = { ...checkedDocs, [name]: !checkedDocs[name] };
    setCheckedDocs(next);
    if (savedPlanId && onUpdateSavedPlanProgress) {
      setSavingProgress(true);
      await onUpdateSavedPlanProgress(savedPlanId, {
        requiredDocuments: buildUpdatedDocItems(next)
      });
      setSavingProgress(false);
    }
  };

  const handleStatusChange = async (nextStatus: ApplicationProgressStatus) => {
    setAppStatus(nextStatus);
    if (savedPlanId && onUpdateSavedPlanProgress) {
      setSavingProgress(true);
      await onUpdateSavedPlanProgress(savedPlanId, {
        applicationStatus: nextStatus,
        requiredDocuments: buildUpdatedDocItems(checkedDocs)
      });
      setSavingProgress(false);
    }
  };

  const handleDownloadPDF = () => {
    generatePlanPDF(plan);
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden my-6 max-h-[92vh] flex flex-col text-slate-900 print-card">
        {/* Header Bar */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur px-6 py-4 border-b border-slate-200 flex items-center justify-between no-print">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-civic-teal-50 text-civic-teal-700 border border-civic-teal-200">
                {t.actionPlan.modalTitle}
              </span>
              {plan.isAiGenerated && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-civic-teal-600" />
                  AI Verified
                </span>
              )}
            </div>
            <h2 className={`font-black text-civic-navy mt-1 ${isSenior ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}>
              {locScheme.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
            aria-label={t.actionPlan.closeButton}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {/* Application Progress Tracker (persisted to Firestore / Guest Storage) */}
          {savedPlanId && onUpdateSavedPlanProgress && (
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                  Application Progress Tracker
                </span>
                <p className="text-xs text-slate-500">
                  {savingProgress ? 'Saving progress...' : 'Track your progress — updates sync to your account.'}
                </p>
              </div>
              <select
                value={appStatus}
                onChange={(e) => handleStatusChange(e.target.value as ApplicationProgressStatus)}
                aria-label="Application progress status"
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-civic-navy focus:outline-none focus:border-civic-teal-600"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Highlighted Immediate Next Action */}
          <div className="p-4 rounded-2xl border border-civic-teal-200 bg-civic-teal-50/60 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-civic-teal-800">
              {t.actionPlan.immediateActionTitle}:
            </span>
            <p className={`font-bold text-slate-900 ${isSenior ? 'text-xl' : 'text-base'}`}>
              {locScheme.urgentAction}
            </p>
          </div>

          {/* Section 1: Documents Checklist (Available vs Still Required) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className={`font-bold text-civic-navy uppercase tracking-wider flex items-center gap-2 ${isSenior ? 'text-base' : 'text-xs'}`}>
                <FileCheck2 className="w-4 h-4 text-civic-teal-600" />
                <span>{t.actionPlan.checklistTitle}</span>
              </h3>
            </div>

            <div className="space-y-2.5">
              {(savedPlanId ? plan.documentsToCollect : locScheme.requiredDocuments).map((doc, idx) => {
                const isChecked = !!checkedDocs[doc.name];
                return (
                  <div
                    key={idx}
                    onClick={() => toggleDoc(doc.name)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                      isChecked
                        ? 'bg-civic-emerald-50/70 border-civic-emerald-200 shadow-2xs'
                        : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleDoc(doc.name)}
                      className="w-4 h-4 mt-1 rounded text-civic-emerald-600 focus:ring-civic-emerald-500 cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs sm:text-sm font-bold ${
                            isChecked ? 'line-through text-slate-500' : 'text-slate-900'
                          }`}
                        >
                          {doc.name}
                        </span>
                        {doc.mandatory ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                            {t.actionPlan.mandatoryBadge}
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-200/80 text-slate-700">
                            {t.actionPlan.optionalBadge}
                          </span>
                        )}
                        {isChecked && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-civic-emerald-100 text-civic-emerald-800">
                            {t.actionPlan.statusHave} ✓
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{doc.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Eligibility Conditions to Verify */}
          {plan.eligibilityDetailsToConfirm.length > 0 && (
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
              <h3 className={`font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 ${isSenior ? 'text-sm' : 'text-xs'}`}>
                <HelpCircle className="w-4 h-4 text-civic-teal-600" />
                <span>{t.results.thingsToConfirm}</span>
              </h3>
              <ul className="text-xs sm:text-sm text-slate-700 space-y-1 list-disc list-inside">
                {plan.eligibilityDetailsToConfirm.map((cond, idx) => (
                  <li key={idx}>{cond}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Section 3: Step-by-Step Application Roadmap */}
          <div className="space-y-3">
            <h3 className={`font-bold text-civic-navy uppercase tracking-wider flex items-center gap-2 ${isSenior ? 'text-base' : 'text-xs'}`}>
              <Calendar className="w-4 h-4 text-civic-teal-600" />
              <span>{t.actionPlan.roadmapTitle}</span>
            </h3>

            <div className="space-y-3 pl-3 border-l-2 border-civic-teal-200">
              {plan.orderedSteps.map((step) => (
                <div key={step.stepNumber} className="relative pl-4 space-y-1">
                  <span className="absolute -left-[18px] top-0.5 w-6 h-6 rounded-full bg-civic-navy text-white text-xs font-bold flex items-center justify-center shadow-xs">
                    {step.stepNumber}
                  </span>
                  <div className="flex items-center justify-between">
                    <h4 className={`font-bold text-slate-900 ${isSenior ? 'text-lg' : 'text-sm'}`}>
                      {language === 'hi' ? step.titleHindi : step.title}
                    </h4>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {step.timeline}
                    </span>
                  </div>
                  <p className={`text-slate-600 leading-relaxed ${isSenior ? 'text-base' : 'text-xs sm:text-sm'}`}>
                    {language === 'hi' ? step.descriptionHindi : step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Where to Apply (Portal & Offline Office) */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Building className="w-4 h-4 text-civic-teal-600" />
              <span>{t.actionPlan.whereToApplyTitle}</span>
            </h3>
            <div className="text-xs sm:text-sm space-y-1.5 text-slate-800">
              <div>
                <strong className="text-slate-900">{t.actionPlan.onlinePortalLabel} </strong>
                <a
                  href={plan.officeAndPortal.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-civic-teal-700 hover:text-civic-teal-800 font-semibold underline underline-offset-2 inline-flex items-center gap-1"
                >
                  <span>{plan.officeAndPortal.portalUrl}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div>
                <strong className="text-slate-900">{t.actionPlan.offlineCenterLabel} </strong>
                <span>{locScheme.applicationMethod}</span>
              </div>
            </div>
          </div>

          {/* Section 5: Warnings & Limitations */}
          <div className="p-4 rounded-2xl border border-civic-amber-200 bg-civic-amber-50/50 space-y-2">
            <span className="text-xs font-bold text-civic-amber-800 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-civic-amber-600" />
              <span>{t.actionPlan.warningsTitle}:</span>
            </span>
            <ul className="text-xs sm:text-sm text-slate-800 space-y-1 list-disc list-inside">
              {plan.warningsAndLimitations.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>

          {/* Mandatory Disclaimer */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-center">
            <p className="text-xs font-medium text-slate-600 leading-normal">
              “{t.results.disclaimer}”
            </p>
          </div>
        </div>

        {/* Footer Actions (Print, PDF, Text, Copy) */}
        <div className="p-4 bg-slate-50/90 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5 no-print">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition-colors text-slate-700"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-civic-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
              <span>{copied ? t.actionPlan.copiedNotice : t.actionPlan.copySummary}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition-colors text-slate-700"
              title="Print action plan"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>{t.actionPlan.printPlan}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadText}
              className="px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold transition-colors text-slate-700 hidden sm:inline-block"
            >
              {t.actionPlan.downloadText}
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadPDF}
            className={`rounded-2xl bg-civic-navy text-white font-bold hover:bg-civic-navy-hover flex items-center gap-2 shadow-xs transition-all ${
              isSenior ? 'px-6 py-3.5 text-base' : 'px-5 py-2.5 text-xs sm:text-sm'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>{t.actionPlan.downloadPdf}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
