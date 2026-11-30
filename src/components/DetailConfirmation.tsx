'use client';

import React, { useState } from 'react';
import { UserProfile, SupportedLanguage, IncomeLevel, FamilySituation } from '../lib/types';
import { getEssentialFollowUpQuestion, FollowUpQuestion, extractProfileFromText } from '../lib/extractor';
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
  FileCheck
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
  const [currentProfile, setCurrentProfile] = useState<UserProfile>(profile);
  const [isEditingFields, setIsEditingFields] = useState<boolean>(false);
  const [isEditingTranscript, setIsEditingTranscript] = useState<boolean>(false);
  const [editableTranscript, setEditableTranscript] = useState<string>(
    transcript || profile.rawTranscript || ''
  );

  const followUpQuestion: FollowUpQuestion | null = getEssentialFollowUpQuestion(currentProfile);

  const handleQuickAnswer = (field: string, value: any) => {
    const updated = { ...currentProfile };
    if (field === 'age') updated.age = value;
    if (field === 'state') updated.state = value;
    if (field === 'incomeLevel') updated.incomeLevel = value;
    if (field === 'existingBenefits') updated.existingBenefits = value;
    if (field === 'disabilityStatus') updated.disabilityStatus = value;
    setCurrentProfile(updated);
  };

  const handleSaveTranscript = () => {
    setIsEditingTranscript(false);
    const reExtracted = extractProfileFromText(editableTranscript, language);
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
          <span>Step 2: Confirm Information</span>
        </div>

        <h2 className={`font-black text-civic-navy ${isSenior ? 'text-3xl' : 'text-2xl'}`}>
          {language === 'hi' ? 'विवरण की पुष्टि करें' : 'Confirm Your Details'}
        </h2>
        <p className={`text-slate-600 ${isSenior ? 'text-lg' : 'text-sm'}`}>
          {language === 'hi'
            ? 'कृपया जांचें कि आपकी बातचीत से समझी गई जानकारी सही है। आवश्यक होने पर सुधार करें।'
            : 'Please review the information captured from your voice before matching schemes. You can edit any field.'}
        </p>

        {profile.isAiGenerated && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700 mt-1">
            <Sparkles className="w-3.5 h-3.5 text-civic-teal-600" />
            <span>AI-interpreted from natural speech</span>
          </div>
        )}
      </div>

      {/* Transcript Box */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-card space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100 pb-2">
          <span>{language === 'hi' ? 'आपकी आवाज़ का ट्रांसक्रिप्ट' : 'Captured Voice Transcript'}</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsEditingTranscript(!isEditingTranscript)}
              className="text-civic-teal-700 hover:text-civic-teal-800 font-semibold flex items-center gap-1 text-xs"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditingTranscript ? 'Cancel editing' : 'Edit text'}</span>
            </button>
            <button
              type="button"
              onClick={onSpeakAgain}
              className="text-slate-600 hover:text-civic-navy font-semibold flex items-center gap-1 text-xs"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{language === 'hi' ? 'फिर से बोलें' : 'Speak again'}</span>
            </button>
          </div>
        </div>

        {isEditingTranscript ? (
          <div className="space-y-3">
            <textarea
              value={editableTranscript}
              onChange={(e) => setEditableTranscript(e.target.value)}
              rows={3}
              className="w-full text-sm p-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-civic-teal-500"
            />
            <button
              type="button"
              onClick={handleSaveTranscript}
              className="px-4 py-2 rounded-xl bg-civic-navy text-white text-xs font-bold hover:bg-civic-navy-hover flex items-center gap-1.5 shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save & Re-Extract Details</span>
            </button>
          </div>
        ) : (
          <p className={`font-medium text-slate-800 italic ${isSenior ? 'text-xl' : 'text-sm sm:text-base'}`}>
            "{editableTranscript || 'No speech recorded'}"
          </p>
        )}
      </div>

      {/* Single Essential Follow-Up Question Card */}
      {followUpQuestion && (
        <div className="rounded-3xl border border-civic-amber-200 bg-civic-amber-50/70 p-5 sm:p-6 shadow-card space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-civic-amber-100 flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5 text-civic-amber-700" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-civic-amber-200 text-civic-amber-900">
                Essential Clarification
              </span>
              <p className={`font-bold text-slate-900 mt-1 ${isSenior ? 'text-xl' : 'text-base'}`}>
                {language === 'hi'
                  ? followUpQuestion.questionHi
                  : language === 'hinglish'
                  ? followUpQuestion.questionHinglish
                  : followUpQuestion.questionEn}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1 pl-12">
            {followUpQuestion.quickOptions.map((opt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleQuickAnswer(followUpQuestion.field, opt.value)}
                className={`rounded-xl border border-civic-amber-300 bg-white hover:bg-civic-amber-100 text-slate-900 font-semibold shadow-xs transition-all ${
                  isSenior ? 'text-base px-5 py-3' : 'text-xs px-3.5 py-2'
                }`}
              >
                {language === 'hi' ? opt.labelHi : opt.labelEn}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Extracted Details Grid */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-card space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {language === 'hi' ? 'निकाले गए प्रमुख बिंदु' : 'Extracted Information'}
            </h3>
            <p className="text-xs text-slate-500">
              Click "Edit details" to make manual corrections
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingFields(!isEditingFields)}
            className="text-xs font-semibold text-civic-teal-700 hover:text-civic-teal-800 flex items-center gap-1"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{isEditingFields ? 'Done Editing' : 'Edit details'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
          {/* Age */}
          <div className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <User className="w-3.5 h-3.5 text-civic-teal-600" />
              <span>Age (उम्र)</span>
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
                placeholder="e.g. 68"
                className="mt-1 w-full text-sm p-2 rounded-lg border border-slate-300 bg-white"
              />
            ) : (
              <p className={`font-bold text-slate-900 mt-1 ${isSenior ? 'text-xl' : 'text-sm'}`}>
                {currentProfile.age !== null ? `${currentProfile.age} Years` : 'Not specified'}
              </p>
            )}
          </div>

          {/* State */}
          <div className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <MapPin className="w-3.5 h-3.5 text-civic-teal-600" />
              <span>State (राज्य)</span>
            </div>
            {isEditingFields ? (
              <input
                type="text"
                value={currentProfile.state ?? ''}
                onChange={(e) =>
                  setCurrentProfile({ ...currentProfile, state: e.target.value || null })
                }
                placeholder="e.g. Uttar Pradesh"
                className="mt-1 w-full text-sm p-2 rounded-lg border border-slate-300 bg-white"
              />
            ) : (
              <p className={`font-bold text-slate-900 mt-1 ${isSenior ? 'text-xl' : 'text-sm'}`}>
                {currentProfile.state || 'All India / Unspecified'}
              </p>
            )}
          </div>

          {/* Income Level */}
          <div className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <IndianRupee className="w-3.5 h-3.5 text-civic-teal-600" />
              <span>Income Tier (आय)</span>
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
                <option value="low">Low Income / कम आय</option>
                <option value="bpl">BPL Card Holder / बीपीएल</option>
                <option value="moderate">Moderate / मध्यम</option>
                <option value="high">Above Limit / उच्च</option>
              </select>
            ) : (
              <p className={`font-bold text-slate-900 mt-1 capitalize ${isSenior ? 'text-xl' : 'text-sm'}`}>
                {currentProfile.incomeLevel === 'bpl' ? 'Below Poverty Line (BPL)' : `${currentProfile.incomeLevel || 'Low'} Income`}
              </p>
            )}
          </div>

          {/* Beneficiary */}
          <div className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Users className="w-3.5 h-3.5 text-civic-teal-600" />
              <span>Beneficiary Type</span>
            </div>
            {isEditingFields ? (
              <select
                value={currentProfile.familySituation ?? 'father'}
                onChange={(e) =>
                  setCurrentProfile({
                    ...currentProfile,
                    familySituation: e.target.value as FamilySituation
                  })
                }
                className="mt-1 w-full text-sm p-2 rounded-lg border border-slate-300 bg-white capitalize"
              >
                <option value="father">Father / पिता</option>
                <option value="mother">Mother / माता</option>
                <option value="widow">Widow / विधवा</option>
                <option value="elderly">Elderly / वरिष्ठ नागरिक</option>
                <option value="student">Student / छात्र</option>
                <option value="farmer">Farmer / किसान</option>
                <option value="family">Family / परिवार</option>
              </select>
            ) : (
              <p className={`font-bold text-slate-900 mt-1 capitalize ${isSenior ? 'text-xl' : 'text-sm'}`}>
                {currentProfile.familySituation || 'Individual'}
              </p>
            )}
          </div>

          {/* Existing Pension/Benefits */}
          <div className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 sm:col-span-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Award className="w-3.5 h-3.5 text-civic-teal-600" />
              <span>Existing Pension / Benefit Status</span>
            </div>
            <p className={`font-bold text-slate-900 mt-1 ${isSenior ? 'text-xl' : 'text-sm'}`}>
              {currentProfile.existingBenefits.includes('no-pension') ? (
                <span className="text-civic-emerald-700 font-semibold">
                  No prior pension received (Eligible for fresh pension application)
                </span>
              ) : currentProfile.existingBenefits.length > 0 ? (
                currentProfile.existingBenefits.join(', ')
              ) : (
                'None reported'
              )}
            </p>
          </div>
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
            <span>{language === 'hi' ? 'फिर से बोलें' : 'Speak again'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAndConfirm}
            className={`flex-2 rounded-2xl bg-civic-navy text-white font-bold hover:bg-civic-navy-hover flex items-center justify-center gap-2 shadow-xs transition-all ${
              isSenior ? 'py-4 text-lg' : 'py-3 text-sm'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-civic-teal-400" />
            <span>{language === 'hi' ? 'पुष्टि करें और योजनाएं खोजें' : 'Confirm & Discover Eligible Schemes'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
