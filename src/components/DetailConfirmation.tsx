'use client';

import React, { useState } from 'react';
import { UserProfile, SupportedLanguage, IncomeLevel, FamilySituation } from '../lib/types';
import { getEssentialFollowUpQuestion, FollowUpQuestion } from '../lib/extractor';
import {
  CheckCircle2,
  Edit3,
  Mic,
  AlertTriangle,
  HelpCircle,
  ArrowRight,
  User,
  MapPin,
  IndianRupee,
  ShieldAlert,
  Award,
  Users
} from 'lucide-react';

interface DetailConfirmationProps {
  profile: UserProfile;
  transcript: string;
  onConfirm: (finalProfile: UserProfile) => void;
  onSpeakAgain: () => void;
  language: SupportedLanguage;
}

export function DetailConfirmation({
  profile,
  transcript,
  onConfirm,
  onSpeakAgain,
  language
}: DetailConfirmationProps) {
  const [currentProfile, setCurrentProfile] = useState<UserProfile>(profile);
  const [isEditing, setIsEditing] = useState<boolean>(false);

  // Check for one essential follow-up question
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

  const handleSaveAndConfirm = () => {
    onConfirm(currentProfile);
  };

  return (
    <div className="w-full max-w-xl mx-auto px-4 py-4 space-y-5">
      {/* Title & Progress */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
            2
          </span>
          <h2 className="text-xl font-extrabold text-civic-blue-950">
            {language === 'hi' ? 'विवरण की पुष्टि करें' : 'Confirm Extracted Details'}
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          {language === 'hi'
            ? 'कृपया जांचें कि आपकी बातचीत से निकाली गई जानकारी सही है।'
            : 'Review the details extracted from your voice before matching schemes.'}
        </p>
      </div>

      {/* Transcript Box */}
      <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center justify-between">
          <span>{language === 'hi' ? 'आपकी आवाज़ का ट्रांसक्रिप्ट' : 'Your Voice Transcript'}</span>
          <button
            type="button"
            onClick={onSpeakAgain}
            className="text-civic-blue-700 hover:text-civic-blue-900 font-semibold flex items-center gap-1 text-[11px]"
          >
            <Mic className="w-3 h-3" />
            <span>{language === 'hi' ? 'फिर से बोलें' : 'Speak again'}</span>
          </button>
        </div>
        <p className="text-sm font-medium text-slate-800 italic">
          "{transcript || currentProfile.rawTranscript || 'No speech recorded'}"
        </p>
      </div>

      {/* Single Follow-Up Question Card (If critical info is missing) */}
      {followUpQuestion && (
        <div className="bg-amber-50/90 rounded-2xl p-4 border-2 border-amber-300 shadow-xs space-y-3">
          <div className="flex items-start gap-2.5">
            <HelpCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-200 text-amber-900">
                Quick Clarification Needed
              </span>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {language === 'hi'
                  ? followUpQuestion.questionHi
                  : language === 'hinglish'
                  ? followUpQuestion.questionHinglish
                  : followUpQuestion.questionEn}
              </p>
            </div>
          </div>

          {/* One-tap answer chips */}
          <div className="flex flex-wrap gap-2 pt-1">
            {followUpQuestion.quickOptions.map((opt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleQuickAnswer(followUpQuestion.field, opt.value)}
                className="text-xs px-3 py-2 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 hover:border-amber-400 text-slate-800 font-semibold shadow-2xs transition-all active:scale-95"
              >
                {language === 'hi' ? opt.labelHi : opt.labelEn}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Extracted Details Grid */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {language === 'hi' ? 'निकाले गए प्रमुख बिंदु' : 'Extracted Profile Fields'}
          </span>
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className="text-xs font-semibold text-civic-blue-700 hover:text-civic-blue-900 flex items-center gap-1"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{isEditing ? 'Done Editing' : 'Edit details'}</span>
          </button>
        </div>

        {/* Fields List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          {/* Age */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
              <User className="w-3.5 h-3.5 text-civic-blue-600" />
              <span>Age (उम्र)</span>
            </div>
            {isEditing ? (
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
                className="mt-1 w-full text-sm p-1.5 rounded-lg border border-slate-300 bg-white"
              />
            ) : (
              <p className="font-bold text-slate-900 mt-0.5">
                {currentProfile.age !== null ? (
                  `${currentProfile.age} Years (${currentProfile.age >= 60 ? 'Senior Citizen' : 'Adult'})`
                ) : (
                  <span className="text-amber-600 font-semibold text-xs flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Unclear / Missing
                  </span>
                )}
              </p>
            )}
          </div>

          {/* State / Location */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
              <MapPin className="w-3.5 h-3.5 text-civic-blue-600" />
              <span>State (राज्य)</span>
            </div>
            {isEditing ? (
              <input
                type="text"
                value={currentProfile.state ?? ''}
                onChange={(e) =>
                  setCurrentProfile({ ...currentProfile, state: e.target.value || null })
                }
                placeholder="e.g. Uttar Pradesh"
                className="mt-1 w-full text-sm p-1.5 rounded-lg border border-slate-300 bg-white"
              />
            ) : (
              <p className="font-bold text-slate-900 mt-0.5">
                {currentProfile.state ? (
                  currentProfile.state
                ) : (
                  <span className="text-amber-600 font-semibold text-xs flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Unclear / Missing
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Income Level */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
              <IndianRupee className="w-3.5 h-3.5 text-civic-blue-600" />
              <span>Income Level (आय)</span>
            </div>
            {isEditing ? (
              <select
                value={currentProfile.incomeLevel ?? 'low'}
                onChange={(e) =>
                  setCurrentProfile({
                    ...currentProfile,
                    incomeLevel: e.target.value as IncomeLevel
                  })
                }
                className="mt-1 w-full text-sm p-1.5 rounded-lg border border-slate-300 bg-white"
              >
                <option value="low">Low Income / कम आय</option>
                <option value="bpl">BPL Card Holder / बीपीएल</option>
                <option value="moderate">Moderate / मध्यम</option>
                <option value="high">Above Limit / उच्च आय</option>
              </select>
            ) : (
              <p className="font-bold text-slate-900 mt-0.5 capitalize">
                {currentProfile.incomeLevel ? (
                  currentProfile.incomeLevel === 'bpl' ? 'Below Poverty Line (BPL)' : `${currentProfile.incomeLevel} Income`
                ) : (
                  <span className="text-amber-600 font-semibold text-xs flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Not specified
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Family Situation / Role */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
              <Users className="w-3.5 h-3.5 text-civic-blue-600" />
              <span>Beneficiary (लाभार्थी)</span>
            </div>
            {isEditing ? (
              <select
                value={currentProfile.familySituation ?? 'father'}
                onChange={(e) =>
                  setCurrentProfile({
                    ...currentProfile,
                    familySituation: e.target.value as FamilySituation
                  })
                }
                className="mt-1 w-full text-sm p-1.5 rounded-lg border border-slate-300 bg-white capitalize"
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
              <p className="font-bold text-slate-900 mt-0.5 capitalize">
                {currentProfile.familySituation || 'Individual'}
              </p>
            )}
          </div>

          {/* Existing Benefits / Pension Status */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 sm:col-span-2">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
              <Award className="w-3.5 h-3.5 text-civic-blue-600" />
              <span>Existing Government Benefits (वर्तमान पेंशन/लाभ)</span>
            </div>
            <p className="font-bold text-slate-900 mt-0.5">
              {currentProfile.existingBenefits.includes('no-pension') ? (
                <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 text-xs font-semibold">
                  Does NOT receive any government pension
                </span>
              ) : currentProfile.existingBenefits.length > 0 ? (
                currentProfile.existingBenefits.join(', ')
              ) : (
                <span className="text-slate-600 text-xs font-medium">
                  None reported (Eligible for fresh pension application)
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onSpeakAgain}
            className="flex-1 py-3 px-4 rounded-xl border-2 border-slate-300 hover:border-slate-400 bg-white text-slate-700 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Mic className="w-4 h-4 text-slate-500" />
            <span>{language === 'hi' ? 'फिर से बोलें' : 'Speak again'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAndConfirm}
            className="flex-2 py-3 px-6 rounded-xl bg-civic-blue-900 hover:bg-civic-blue-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-civic-blue-900/20 transition-all active:scale-95"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span>{language === 'hi' ? 'विवरण की पुष्टि करें और योजनाएं देखें' : 'Confirm Details & Find Schemes'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
