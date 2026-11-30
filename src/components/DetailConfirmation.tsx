'use client';

import React, { useState } from 'react';
import { UserProfile, SupportedLanguage, IncomeLevel, FamilySituation, SupportType } from '../lib/types';
import { getSmartFollowUpQuestion, SmartFollowUp, extractProfileFromText } from '../lib/extractor';
import { useTranslation } from '../lib/i18n/useTranslation';
import {
  Edit3,
  Mic,
  HelpCircle,
  ArrowRight,
  Sparkles,
  Check,
  CheckCircle2,
  User,
  MapPin,
  IndianRupee,
  Users,
  Award,
  GraduationCap,
  Sprout,
  Store,
  Home as HomeIcon,
  RotateCcw
} from 'lucide-react';

interface DetailConfirmationProps {
  profile: UserProfile;
  transcript: string;
  onConfirm: (finalProfile: UserProfile) => void;
  onSpeakAgain: () => void;
  language: SupportedLanguage;
  isSenior?: boolean;
}

export function DetailConfirmation({
  profile,
  transcript,
  onConfirm,
  onSpeakAgain,
  language,
  isSenior = false
}: DetailConfirmationProps) {
  const { t } = useTranslation();
  const [currentProfile, setCurrentProfile] = useState<UserProfile>(profile);
  const [isEditingFields, setIsEditingFields] = useState<boolean>(false);
  const [isEditingTranscript, setIsEditingTranscript] = useState<boolean>(false);
  const [editableTranscript, setEditableTranscript] = useState<string>(
    transcript || profile.rawTranscript || ''
  );

  const smartFollowUp: SmartFollowUp | null = getSmartFollowUpQuestion(currentProfile, language);

  const handleQuickAnswer = (field: string, value: any) => {
    const updated = { ...currentProfile };
    if (field === 'age') updated.age = parseInt(value, 10);
    else if (field === 'state') updated.state = value;
    else if (field === 'incomeLevel') updated.incomeLevel = value;
    else if (field === 'supportType') updated.supportType = value as SupportType;
    else if (field === 'landHolding') updated.landHolding = value;
    else if (field === 'housingType') updated.housingType = value;
    else if (field === 'existingBenefits') updated.existingBenefits = [value];
    else if (field === 'disabilityStatus') updated.disabilityStatus = value === 'yes';

    // Auto-align familySituation / flags based on answer
    if (value === 'scholarship') updated.studentStatus = true;
    if (value === 'agriculture') updated.isFarmer = true;

    setCurrentProfile(updated);
  };

  const handleSaveTranscript = () => {
    setIsEditingTranscript(false);
    const reExtracted = extractProfileFromText(editableTranscript, language, currentProfile);
    setCurrentProfile({
      ...reExtracted,
      rawTranscript: editableTranscript
    });
  };

  const handleSaveAndConfirm = () => {
    onConfirm(currentProfile);
  };

  return (
    <div className={`w-full max-w-4xl mx-auto px-4 sm:px-6 ${isSenior ? 'py-6 space-y-8' : 'py-6 space-y-6'}`}>
      {/* Step Header */}
      <div className="space-y-1 text-center sm:text-left">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-civic-teal-50 border border-civic-teal-100 text-civic-teal-800 text-xs font-semibold">
          <span className="w-5 h-5 rounded-full bg-civic-teal-600 text-white text-[11px] font-bold flex items-center justify-center">
            2
          </span>
          <span>{t.nav.stepConfirm}</span>
        </div>

        <h2 className={`font-black text-civic-navy ${isSenior ? 'text-3xl' : 'text-2xl'}`}>
          {t.confirm.title}
        </h2>
        <p className={`text-slate-600 ${isSenior ? 'text-lg' : 'text-sm'}`}>
          {t.confirm.subtitle}
        </p>

        {/* Real-time Correction Notice if applicable */}
        {currentProfile.correctionsHistory && currentProfile.correctionsHistory.length > 0 && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-civic-emerald-50 border border-civic-emerald-200 text-xs font-semibold text-civic-emerald-800 mt-2">
            <CheckCircle2 className="w-4 h-4 text-civic-emerald-600 shrink-0" />
            <span>
              {currentProfile.correctionsHistory[currentProfile.correctionsHistory.length - 1]}
            </span>
          </div>
        )}

        {profile.isAiGenerated && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700 mt-1 ml-2">
            <Sparkles className="w-3.5 h-3.5 text-civic-teal-600" />
            <span>AI Verified</span>
          </div>
        )}
      </div>

      {/* Transcript Box */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-card space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100 pb-2">
          <span>{t.confirm.transcriptTitle}</span>
          {!isEditingTranscript ? (
            <button
              type="button"
              onClick={() => setIsEditingTranscript(true)}
              className="text-civic-teal-700 hover:text-civic-teal-800 font-bold flex items-center gap-1 normal-case"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{t.confirm.editTranscript}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSaveTranscript}
              className="text-civic-emerald-700 hover:text-civic-emerald-800 font-bold flex items-center gap-1 normal-case"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t.confirm.saveTranscript}</span>
            </button>
          )}
        </div>

        {isEditingTranscript ? (
          <div className="space-y-2">
            <textarea
              value={editableTranscript}
              onChange={(e) => setEditableTranscript(e.target.value)}
              rows={3}
              className="w-full text-sm sm:text-base p-3 rounded-2xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-civic-teal-500 text-slate-800 font-normal"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingTranscript(false)}
                className="px-3 py-1 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                {t.confirm.cancelEdit}
              </button>
              <button
                type="button"
                onClick={handleSaveTranscript}
                className="px-3 py-1 rounded-lg text-xs font-bold bg-civic-navy text-white hover:bg-civic-navy-hover"
              >
                {t.confirm.saveTranscript}
              </button>
            </div>
          </div>
        ) : (
          <p className={`text-slate-800 italic font-medium leading-relaxed ${isSenior ? 'text-lg' : 'text-sm sm:text-base'}`}>
            "{editableTranscript || profile.rawTranscript || t.confirm.notSpecified}"
          </p>
        )}
      </div>

      {/* Smart Context-Sensitive Follow-Up Question */}
      {smartFollowUp && (
        <div className="rounded-3xl border border-civic-teal-200 bg-civic-teal-50/50 p-5 sm:p-6 space-y-3.5 shadow-card">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-civic-teal-600 text-white flex items-center justify-center shrink-0">
              <HelpCircle className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-civic-teal-800">
                {t.confirm.followUpBadge}
              </span>
              <h3 className={`font-bold text-civic-navy ${isSenior ? 'text-xl' : 'text-base'}`}>
                {smartFollowUp.question[language] || smartFollowUp.question.en}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {smartFollowUp.options.map((opt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleQuickAnswer(smartFollowUp.field, opt.value)}
                className={`px-4 py-2 rounded-xl border border-slate-200 bg-white hover:border-civic-teal-400 hover:bg-civic-teal-50 text-slate-800 font-bold transition-all shadow-2xs hover:shadow-xs ${
                  isSenior ? 'text-base py-3' : 'text-xs sm:text-sm'
                }`}
              >
                {opt.label[language] || opt.label.en}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Extracted Details Grid */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">
            {t.confirm.extractedTitle}
          </h3>
          <button
            type="button"
            onClick={() => setIsEditingFields(!isEditingFields)}
            className="text-xs font-bold text-civic-teal-700 hover:text-civic-teal-800 flex items-center gap-1"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{isEditingFields ? t.confirm.saveTranscript : t.confirm.editManualPrompt}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Age */}
          <div className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <User className="w-3.5 h-3.5 text-civic-teal-600" />
              <span>{t.confirm.fieldAge}</span>
            </div>
            {isEditingFields ? (
              <input
                type="number"
                value={currentProfile.age ?? ''}
                onChange={(e) =>
                  setCurrentProfile({
                    ...currentProfile,
                    age: e.target.value ? parseInt(e.target.value, 10) : null
                  })
                }
                placeholder="e.g. 65"
                className="mt-1 w-full text-sm p-2 rounded-lg border border-slate-300 bg-white"
              />
            ) : (
              <p className={`font-bold text-slate-900 mt-1 ${isSenior ? 'text-xl' : 'text-sm'}`}>
                {currentProfile.age !== null ? `${currentProfile.age} ${t.confirm.yearsUnit}` : t.confirm.notSpecified}
              </p>
            )}
          </div>

          {/* State */}
          <div className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <MapPin className="w-3.5 h-3.5 text-civic-teal-600" />
              <span>{t.confirm.fieldState}</span>
            </div>
            {isEditingFields ? (
              <input
                type="text"
                value={currentProfile.state ?? ''}
                onChange={(e) =>
                  setCurrentProfile({ ...currentProfile, state: e.target.value || null })
                }
                placeholder="e.g. Tamil Nadu / Uttar Pradesh"
                className="mt-1 w-full text-sm p-2 rounded-lg border border-slate-300 bg-white"
              />
            ) : (
              <p className={`font-bold text-slate-900 mt-1 ${isSenior ? 'text-xl' : 'text-sm'}`}>
                {currentProfile.state || t.confirm.notSpecified}
              </p>
            )}
          </div>

          {/* Income Level */}
          <div className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <IndianRupee className="w-3.5 h-3.5 text-civic-teal-600" />
              <span>{t.confirm.fieldIncome}</span>
            </div>
            {isEditingFields ? (
              <select
                value={currentProfile.incomeLevel ?? 'low'}
                onChange={(e) =>
                  setCurrentProfile({
                    ...currentProfile,
                    incomeLevel: e.target.value as IncomeLevel
                  })
                }
                className="mt-1 w-full text-sm p-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="low">{t.confirm.lowIncomeLabel}</option>
                <option value="bpl">{t.confirm.bplLabel}</option>
                <option value="moderate">{t.confirm.moderateIncomeLabel}</option>
                <option value="none">{t.confirm.noIncomeLabel}</option>
              </select>
            ) : (
              <p className={`font-bold text-slate-900 mt-1 ${isSenior ? 'text-xl' : 'text-sm'}`}>
                {currentProfile.incomeLevel === 'bpl'
                  ? t.confirm.bplLabel
                  : currentProfile.incomeLevel === 'moderate'
                  ? t.confirm.moderateIncomeLabel
                  : currentProfile.incomeLevel === 'none'
                  ? t.confirm.noIncomeLabel
                  : currentProfile.incomeLevel === 'low'
                  ? t.confirm.lowIncomeLabel
                  : t.confirm.notSpecified}
              </p>
            )}
          </div>

          {/* Category / Situation */}
          <div className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Users className="w-3.5 h-3.5 text-civic-teal-600" />
              <span>{t.confirm.fieldSituation}</span>
            </div>
            {isEditingFields ? (
              <select
                value={currentProfile.familySituation ?? 'individual'}
                onChange={(e) =>
                  setCurrentProfile({
                    ...currentProfile,
                    familySituation: e.target.value as FamilySituation
                  })
                }
                className="mt-1 w-full text-sm p-2 rounded-lg border border-slate-300 bg-white capitalize"
              >
                <option value="student">{t.confirm.studentLabel}</option>
                <option value="farmer">{t.confirm.farmerLabel}</option>
                <option value="elderly">{t.confirm.elderlyLabel}</option>
                <option value="widow">{t.confirm.widowLabel}</option>
                <option value="street_vendor">Street Vendor / सूक्ष्म व्यवसायी</option>
                <option value="individual">{t.confirm.individualLabel}</option>
              </select>
            ) : (
              <p className={`font-bold text-slate-900 mt-1 capitalize ${isSenior ? 'text-xl' : 'text-sm'}`}>
                {currentProfile.studentStatus
                  ? `${t.confirm.studentLabel}${currentProfile.educationLevel ? ` (${currentProfile.educationLevel})` : ''}`
                  : currentProfile.isFarmer
                  ? `${t.confirm.farmerLabel}${currentProfile.landHolding ? ` (${currentProfile.landHolding})` : ''}`
                  : currentProfile.isStreetVendor
                  ? 'Street Vendor (रेहड़ी-पटरी)'
                  : currentProfile.familySituation === 'widow'
                  ? t.confirm.widowLabel
                  : currentProfile.familySituation === 'elderly'
                  ? t.confirm.elderlyLabel
                  : currentProfile.familySituation === 'farmer'
                  ? t.confirm.farmerLabel
                  : currentProfile.familySituation === 'student'
                  ? t.confirm.studentLabel
                  : t.confirm.individualLabel}
              </p>
            )}
          </div>

          {/* Support Type Requested */}
          {currentProfile.supportType && (
            <div className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 sm:col-span-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Award className="w-3.5 h-3.5 text-civic-teal-600" />
                <span>Requested Welfare Category</span>
              </div>
              <p className={`font-bold text-civic-navy mt-1 capitalize ${isSenior ? 'text-xl' : 'text-sm'}`}>
                {currentProfile.supportType === 'scholarship'
                  ? 'Student Scholarship & Education'
                  : currentProfile.supportType === 'agriculture'
                  ? 'Agriculture & Farmers Income / Insurance'
                  : currentProfile.supportType === 'pension'
                  ? 'Monthly Pension Support'
                  : currentProfile.supportType === 'healthcare'
                  ? 'Healthcare & Hospitalization Coverage (PM-JAY)'
                  : currentProfile.supportType === 'housing'
                  ? 'Pucca House Construction Grant (PMAY)'
                  : currentProfile.supportType === 'ration'
                  ? 'Free Foodgrains & Ration Security (PMGKAY)'
                  : currentProfile.supportType === 'skill_training'
                  ? 'Industry Skill Training & Apprenticeship (PMKVY)'
                  : currentProfile.supportType === 'micro_business'
                  ? 'Street Vendor Working Capital Loan (PM SVANidhi)'
                  : currentProfile.supportType}
              </p>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="pt-3 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onSpeakAgain}
            className={`flex-1 rounded-2xl border border-slate-200 hover:border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors ${
              isSenior ? 'py-4 text-base' : 'py-3 text-sm'
            }`}
          >
            <Mic className="w-4 h-4 text-slate-500" />
            <span>{t.confirm.speakAgain}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAndConfirm}
            className={`flex-2 rounded-2xl bg-civic-navy text-white font-bold hover:bg-civic-navy-hover flex items-center justify-center gap-2 shadow-xs transition-all ${
              isSenior ? 'py-4 text-lg' : 'py-3 text-sm'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-civic-teal-400" />
            <span>{t.confirm.confirmAction}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
