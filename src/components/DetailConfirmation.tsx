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
  Check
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
    // Re-extract details from the edited transcript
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
    <div className={`w-full max-w-xl mx-auto px-4 ${isSenior ? 'py-4 space-y-7' : 'py-3 space-y-5'}`}>
      {/* Title */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-black text-white text-xs font-bold flex items-center justify-center">
            2
          </span>
          <h2 className={`font-black text-black ${isSenior ? 'text-2xl' : 'text-xl'}`}>
            {language === 'hi' ? 'विवरण की पुष्टि करें' : 'Confirm Extracted Details'}
          </h2>
        </div>
        <p className={`text-neutral-600 ${isSenior ? 'text-base font-medium' : 'text-xs'}`}>
          {language === 'hi'
            ? 'कृपया जांचें कि आपकी बातचीत से समझी गई जानकारी सही है।'
            : 'Review the details extracted from your speech before matching schemes.'}
        </p>

        {/* AI-Generated Guidance Badge */}
        {profile.isAiGenerated && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-neutral-300 bg-neutral-100 text-xs font-bold text-black mt-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-generated guidance</span>
          </div>
        )}
      </div>

      {/* Transcript Box with Edit Transcript capability */}
      <div className="rounded-2xl border border-black p-4 bg-white space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-neutral-600 uppercase tracking-wider">
          <span>{language === 'hi' ? 'आपकी आवाज़ का ट्रांसक्रिप्ट' : 'Voice Transcript'}</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsEditingTranscript(!isEditingTranscript)}
              className="text-black font-bold underline flex items-center gap-1"
            >
              <Edit3 className="w-3 h-3" />
              <span>{isEditingTranscript ? 'Cancel' : 'Edit text'}</span>
            </button>
            <button
              type="button"
              onClick={onSpeakAgain}
              className="text-black font-bold underline flex items-center gap-1"
            >
              <Mic className="w-3 h-3" />
              <span>{language === 'hi' ? 'फिर से बोलें' : 'Speak again'}</span>
            </button>
          </div>
        </div>

        {isEditingTranscript ? (
          <div className="space-y-2">
            <textarea
              value={editableTranscript}
              onChange={(e) => setEditableTranscript(e.target.value)}
              rows={3}
              className="w-full text-sm p-2 rounded-md border border-black bg-white text-black font-medium focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSaveTranscript}
              className="px-3 py-1.5 rounded-md bg-black text-white text-xs font-bold hover:bg-neutral-800 flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Update Details from Text</span>
            </button>
          </div>
        ) : (
          <p className={`font-medium text-black italic ${isSenior ? 'text-lg' : 'text-sm'}`}>
            "{editableTranscript || 'No speech recorded'}"
          </p>
        )}
      </div>

      {/* Single Follow-Up Question Card */}
      {followUpQuestion && (
        <div className="rounded-2xl border-2 border-black bg-neutral-50 p-4 space-y-3">
          <div className="flex items-start gap-2">
            <HelpCircle className="w-5 h-5 text-black shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-sm bg-black text-white">
                One Essential Follow-Up Question
              </span>
              <p className={`font-black text-black mt-1 ${isSenior ? 'text-xl' : 'text-sm'}`}>
                {language === 'hi'
                  ? followUpQuestion.questionHi
                  : language === 'hinglish'
                  ? followUpQuestion.questionHinglish
                  : followUpQuestion.questionEn}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {followUpQuestion.quickOptions.map((opt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleQuickAnswer(followUpQuestion.field, opt.value)}
                className={`rounded-md border border-black bg-white hover:bg-black hover:text-white text-black font-bold transition-colors ${
                  isSenior ? 'text-sm px-4 py-3' : 'text-xs px-3 py-2'
                }`}
              >
                {language === 'hi' ? opt.labelHi : opt.labelEn}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Extracted Details Grid */}
      <div className="rounded-2xl border border-black bg-white p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-black">
            {language === 'hi' ? 'विवरण सूची' : 'Extracted Profile'}
          </span>
          <button
            type="button"
            onClick={() => setIsEditingFields(!isEditingFields)}
            className="text-xs font-bold text-black underline underline-offset-2 flex items-center gap-1"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{isEditingFields ? 'Done Editing' : 'Edit details'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          {/* Age */}
          <div className="p-3 rounded-xl border border-neutral-300 bg-neutral-50">
            <span className="text-xs font-bold text-neutral-600 uppercase">Age (उम्र)</span>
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
                className="mt-1 w-full text-sm p-1.5 rounded-md border border-black bg-white"
              />
            ) : (
              <p className={`font-black text-black mt-0.5 ${isSenior ? 'text-lg' : 'text-sm'}`}>
                {currentProfile.age !== null ? `${currentProfile.age} Years` : 'Not specified'}
              </p>
            )}
          </div>

          {/* State */}
          <div className="p-3 rounded-xl border border-neutral-300 bg-neutral-50">
            <span className="text-xs font-bold text-neutral-600 uppercase">State (राज्य)</span>
            {isEditingFields ? (
              <input
                type="text"
                value={currentProfile.state ?? ''}
                onChange={(e) =>
                  setCurrentProfile({ ...currentProfile, state: e.target.value || null })
                }
                placeholder="e.g. Uttar Pradesh"
                className="mt-1 w-full text-sm p-1.5 rounded-md border border-black bg-white"
              />
            ) : (
              <p className={`font-black text-black mt-0.5 ${isSenior ? 'text-lg' : 'text-sm'}`}>
                {currentProfile.state || 'Not specified'}
              </p>
            )}
          </div>

          {/* Income Level */}
          <div className="p-3 rounded-xl border border-neutral-300 bg-neutral-50">
            <span className="text-xs font-bold text-neutral-600 uppercase">Income (आय स्तर)</span>
            {isEditingFields ? (
              <select
                value={currentProfile.incomeLevel ?? 'low'}
                onChange={(e) =>
                  setCurrentProfile({
                    ...currentProfile,
                    incomeLevel: e.target.value as IncomeLevel
                  })
                }
                className="mt-1 w-full text-sm p-1.5 rounded-md border border-black bg-white"
              >
                <option value="low">Low Income / कम आय</option>
                <option value="bpl">BPL Card / बीपीएल</option>
                <option value="moderate">Moderate / मध्यम</option>
                <option value="high">Above Limit / उच्च</option>
              </select>
            ) : (
              <p className={`font-black text-black mt-0.5 capitalize ${isSenior ? 'text-lg' : 'text-sm'}`}>
                {currentProfile.incomeLevel === 'bpl' ? 'Below Poverty Line (BPL)' : `${currentProfile.incomeLevel || 'Low'} Income`}
              </p>
            )}
          </div>

          {/* Beneficiary */}
          <div className="p-3 rounded-xl border border-neutral-300 bg-neutral-50">
            <span className="text-xs font-bold text-neutral-600 uppercase">Beneficiary (लाभार्थी)</span>
            {isEditingFields ? (
              <select
                value={currentProfile.familySituation ?? 'father'}
                onChange={(e) =>
                  setCurrentProfile({
                    ...currentProfile,
                    familySituation: e.target.value as FamilySituation
                  })
                }
                className="mt-1 w-full text-sm p-1.5 rounded-md border border-black bg-white capitalize"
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
              <p className={`font-black text-black mt-0.5 capitalize ${isSenior ? 'text-lg' : 'text-sm'}`}>
                {currentProfile.familySituation || 'Individual'}
              </p>
            )}
          </div>

          {/* Existing Pension/Benefits */}
          <div className="p-3 rounded-xl border border-neutral-300 bg-neutral-50 sm:col-span-2">
            <span className="text-xs font-bold text-neutral-600 uppercase">Existing Pension / Benefits</span>
            <p className={`font-black text-black mt-0.5 ${isSenior ? 'text-lg' : 'text-sm'}`}>
              {currentProfile.existingBenefits.includes('no-pension')
                ? 'No prior pension received (Eligible for pension schemes)'
                : currentProfile.existingBenefits.join(', ') || 'None reported'}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onSpeakAgain}
            className={`flex-1 rounded-md border border-black bg-white text-black font-bold hover:bg-neutral-100 flex items-center justify-center gap-2 transition-colors ${
              isSenior ? 'py-4 text-base' : 'py-3 text-sm'
            }`}
          >
            <Mic className="w-4 h-4 text-black" />
            <span>{language === 'hi' ? 'फिर से बोलें' : 'Speak again'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAndConfirm}
            className={`flex-2 rounded-md border border-black bg-black text-white font-black hover:bg-neutral-800 flex items-center justify-center gap-2 transition-colors ${
              isSenior ? 'py-4 text-lg' : 'py-3 text-sm'
            }`}
          >
            <span>{language === 'hi' ? 'पुष्टि करें और योजनाएं देखें' : 'Confirm Details & View Schemes'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
