'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from './AuthProvider';
import { useTranslation } from '../lib/i18n/useTranslation';
import { getLanguageMeta } from '../lib/i18n/languages';
import { useSeniorMode } from '../lib/useSeniorMode';
import { Header } from './Header';
import { Footer } from './Footer';
import { ActionPlanModal } from './ActionPlanModal';
import { generateActionPlan } from '../lib/matcher';
import {
  ActionPlan,
  ApplicationProgressStatus,
  SavedActionPlanRecord,
  Scheme,
  UserProfile
} from '../lib/types';
import {
  ArrowLeft,
  Bookmark,
  Clock,
  FileCheck2,
  Activity,
  User as UserIcon,
  Mail,
  Globe,
  Calendar,
  ExternalLink,
  Trash2,
  RefreshCw,
  AlertCircle,
  Loader2,
  Search,
  LogIn,
  X,
  CheckCircle2,
  Building2,
  FolderOpen
} from 'lucide-react';

const PROGRESS_BADGE_MAP: Record<ApplicationProgressStatus, { label: string; style: string }> = {
  not_started: {
    label: 'Not Started',
    style: 'bg-slate-100 text-slate-700 border-slate-200'
  },
  gathering_documents: {
    label: 'Gathering Documents',
    style: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  submitted: {
    label: 'Submitted',
    style: 'bg-sky-50 text-sky-800 border-sky-200'
  },
  under_review: {
    label: 'Under Review',
    style: 'bg-indigo-50 text-indigo-800 border-indigo-200'
  },
  approved: {
    label: 'Approved',
    style: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  needs_action: {
    label: 'Follow-up Needed',
    style: 'bg-rose-50 text-rose-800 border-rose-200'
  }
};

function formatDateDisplay(iso: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

export function UserDashboard() {
  const { language, setLanguage } = useTranslation();
  const { isSenior, toggleSenior } = useSeniorMode();
  const [voiceGuideEnabled, setVoiceGuideEnabled] = useState(false);

  const {
    user,
    userProfileDoc,
    authLoading,
    dataLoading,
    dataError,
    recentSchemes,
    savedSchemes,
    applicationPlans,
    searchHistory,
    openAuthModal,
    refreshUserData,
    removeSavedSchemeById,
    trackSchemeView,
    persistGeneratedPlan,
    updateSavedPlanProgress,
    deleteSavedPlan,
    isSchemeSaved,
    toggleSaveScheme,
    showToast
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'schemes' | 'plans' | 'activity'>('schemes');

  // Reopened saved action plan modal state
  const [reopenedPlan, setReopenedPlan] = useState<{
    plan: ActionPlan;
    savedPlanId: string;
    status: ApplicationProgressStatus;
  } | null>(null);

  // Scheme detail drawer modal when user clicks "Open Details" on Saved or Recent schemes
  const [loadingSchemeId, setLoadingSchemeId] = useState<string | null>(null);
  const [inspectedScheme, setInspectedScheme] = useState<{
    scheme: Scheme | null;
    fallbackTitle: string;
    fallbackCategory: string;
    fallbackState: string;
    fallbackPortal?: string;
    missingFromCatalogue: boolean;
  } | null>(null);

  const handleOpenSchemeDetails = async (
    schemeId: string,
    fallbackTitle: string,
    fallbackCategory: string,
    fallbackState: string,
    fallbackPortal?: string
  ) => {
    setLoadingSchemeId(schemeId);
    try {
      const res = await fetch(`/api/schemes/search?id=${encodeURIComponent(schemeId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.scheme) {
          const scheme = data.scheme as Scheme;
          setInspectedScheme({
            scheme,
            fallbackTitle,
            fallbackCategory,
            fallbackState,
            fallbackPortal,
            missingFromCatalogue: false
          });
          await trackSchemeView(scheme, 'viewed_details', 'Viewed from Dashboard');
          setLoadingSchemeId(null);
          return;
        }
      }
    } catch {
      // Handle offline or missing entry gracefully below
    }

    setInspectedScheme({
      scheme: null,
      fallbackTitle,
      fallbackCategory,
      fallbackState,
      fallbackPortal,
      missingFromCatalogue: true
    });
    setLoadingSchemeId(null);
  };

  const handleReopenSavedPlan = async (saved: SavedActionPlanRecord) => {
    let resolvedScheme: Scheme | null = null;
    try {
      const res = await fetch(`/api/schemes/search?id=${encodeURIComponent(saved.schemeId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.scheme) resolvedScheme = data.scheme as Scheme;
      }
    } catch {
      // Use saved snapshot cleanly
    }

    const fallbackScheme: Scheme = resolvedScheme || {
      id: saved.schemeId,
      name: saved.schemeName,
      nameHindi: saved.schemeName,
      category: saved.category,
      categoryHindi: saved.category,
      level: 'Government Scheme',
      applicableStates: [saved.state || 'All India'],
      benefit: 'Refer to saved action plan & official portal.',
      benefitHindi: 'Refer to saved action plan & official portal.',
      eligibilitySummary: 'Refer to official scheme guidelines.',
      eligibilitySummaryHindi: 'Refer to official scheme guidelines.',
      criteria: { applicableStates: [saved.state || 'All India'] },
      requiredDocuments: saved.requiredDocuments.map((d) => ({
        name: d.name,
        nameHindi: d.nameHindi || d.name,
        description: d.description || '',
        mandatory: d.mandatory
      })),
      applicationMethod: saved.offlineOffice || 'Apply via official portal or CSC',
      applicationMethodHindi: saved.offlineOffice || 'Apply via official portal or CSC',
      officialPortalUrl: saved.portalUrl || 'https://www.myscheme.gov.in/',
      sourceLink: saved.portalUrl || 'https://www.myscheme.gov.in/',
      lastUpdated: saved.updatedAt,
      notes: '',
      urgentAction: saved.immediateNextAction || 'Visit nearest CSC / official portal'
    };

    const syntheticProfile: UserProfile = {
      age: null,
      state: saved.state || null,
      district: null,
      incomeLevel: null,
      familySituation: null,
      disabilityStatus: null,
      existingBenefits: [],
      documentsAvailable: saved.requiredDocuments.filter((d) => d.checked).map((d) => d.name),
      supportType: null,
      gender: null,
      isRural: null,
      occupation: null,
      employmentStatus: null,
      studentStatus: null,
      educationLevel: null,
      isFarmer: null,
      isStreetVendor: null,
      isWidow: null,
      rationCardType: null,
      housingType: null,
      landHolding: null,
      casteCategory: null,
      rawTranscript: '',
      language
    };

    const reconstructed: ActionPlan = {
      scheme: fallbackScheme,
      userProfile: syntheticProfile,
      documentsToCollect: saved.requiredDocuments.map((d) => ({
        name: d.name,
        nameHindi: d.nameHindi || d.name,
        mandatory: d.mandatory,
        description: d.description || '',
        status: d.checked ? ('have' as const) : ('need' as const)
      })),
      eligibilityDetailsToConfirm: saved.eligibilityDetailsToConfirm || [],
      officeAndPortal: {
        portalName: saved.portalUrl || 'Official Portal',
        portalUrl: saved.portalUrl || fallbackScheme.officialPortalUrl,
        offlineOffice: saved.offlineOffice || 'Nearest CSC / Gram Panchayat',
        offlineOfficeHindi: saved.offlineOffice || 'Nearest CSC / Gram Panchayat'
      },
      orderedSteps: saved.actionSteps || [],
      warningsAndLimitations: saved.warningsAndLimitations || [],
      immediateNextAction: saved.immediateNextAction || fallbackScheme.urgentAction,
      immediateNextActionHindi: saved.immediateNextAction || fallbackScheme.urgentAction,
      generatedAt: saved.generatedAt
    };

    setReopenedPlan({
      plan: reconstructed,
      savedPlanId: saved.planId,
      status: saved.applicationStatus
    });
  };

  const handleGenerateNewPlanFromScheme = async (scheme: Scheme) => {
    const emptyProfile: UserProfile = {
      age: null,
      state: scheme.applicableStates?.[0] || null,
      district: null,
      incomeLevel: null,
      familySituation: null,
      disabilityStatus: null,
      existingBenefits: [],
      documentsAvailable: [],
      supportType: null,
      gender: null,
      isRural: null,
      occupation: null,
      employmentStatus: null,
      studentStatus: null,
      educationLevel: null,
      isFarmer: null,
      isStreetVendor: null,
      isWidow: null,
      rationCardType: null,
      housingType: null,
      landHolding: null,
      casteCategory: null,
      rawTranscript: '',
      language
    };

    const plan = generateActionPlan(scheme, emptyProfile);
    const savedRecord = await persistGeneratedPlan(plan);
    setInspectedScheme(null);
    if (savedRecord) {
      setReopenedPlan({
        plan,
        savedPlanId: savedRecord.planId,
        status: savedRecord.applicationStatus
      });
    } else {
      showToast('error', 'Could not save new plan.');
    }
  };

  const displayName = userProfileDoc?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Guest User';
  const langMeta = getLanguageMeta(userProfileDoc?.preferredLanguage || language);

  return (
    <div className={`min-h-screen bg-white text-slate-900 flex flex-col font-sans ${isSenior ? 'senior-mode' : ''}`}>
      <Header
        language={language}
        onLanguageChange={setLanguage}
        voiceGuideEnabled={voiceGuideEnabled}
        onToggleVoiceGuide={() => setVoiceGuideEnabled(!voiceGuideEnabled)}
        onClearConversation={() => {}}
        currentStep="dashboard"
        isSenior={isSenior}
        onToggleSenior={toggleSenior}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top Back Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-civic-teal-700 hover:text-civic-teal-800"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Benefits Navigator</span>
          </Link>

          <button
            type="button"
            onClick={refreshUserData}
            disabled={dataLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Profile Overview Card */}
        {authLoading ? (
          <div className="p-6 rounded-3xl border border-slate-200 bg-slate-50 animate-pulse space-y-3">
            <div className="h-6 w-48 bg-slate-200 rounded-lg" />
            <div className="h-4 w-72 bg-slate-200 rounded-lg" />
          </div>
        ) : user ? (
          <section className="bg-slate-50 rounded-3xl border border-slate-200/90 p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-sm"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-civic-navy text-white font-black text-2xl flex items-center justify-center shadow-sm shrink-0">
                  {displayName.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="space-y-1">
                <h1 className={`font-black text-civic-navy ${isSenior ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}>
                  {displayName}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {user.email}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-civic-teal-600" />
                    Preferred: {langMeta.nativeName} ({langMeta.name})
                  </span>
                  {userProfileDoc?.createdAt && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Member since {formatDateDisplay(userProfileDoc.createdAt)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
              <div className="px-3 py-2 rounded-2xl bg-white border border-slate-200">
                <span className="block text-lg font-black text-civic-navy">{savedSchemes.length}</span>
                <span className="text-[10px] font-bold uppercase text-slate-500">Saved</span>
              </div>
              <div className="px-3 py-2 rounded-2xl bg-white border border-slate-200">
                <span className="block text-lg font-black text-civic-teal-700">{applicationPlans.length}</span>
                <span className="text-[10px] font-bold uppercase text-slate-500">Plans</span>
              </div>
              <div className="px-3 py-2 rounded-2xl bg-white border border-slate-200">
                <span className="block text-lg font-black text-slate-700">{recentSchemes.length}</span>
                <span className="text-[10px] font-bold uppercase text-slate-500">Viewed</span>
              </div>
            </div>
          </section>
        ) : (
          <section className="bg-slate-50 rounded-3xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                <UserIcon className="w-3 h-3" />
                <span>Guest Session (Local Browser Storage)</span>
              </div>
              <h1 className={`font-black text-civic-navy ${isSenior ? 'text-2xl' : 'text-xl'}`}>
                Your Local Scheme History
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                Sign in with Google or Email to back up your bookmarks, viewed schemes, and application progress across devices.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="px-5 py-3 rounded-2xl bg-civic-navy hover:bg-civic-navy-hover text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 shadow-xs"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In / Register</span>
            </button>
          </section>
        )}

        {/* Firestore Read Error Banner */}
        {dataError && (
          <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-xs sm:text-sm text-rose-800 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              {dataError}
            </span>
            <button
              type="button"
              onClick={refreshUserData}
              className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 font-bold text-xs hover:bg-rose-100"
            >
              Retry
            </button>
          </div>
        )}

        {/* Dashboard Section Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('schemes')}
            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors ${
              activeTab === 'schemes'
                ? 'bg-civic-navy text-white shadow-xs'
                : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>My Schemes ({savedSchemes.length + recentSchemes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('plans')}
            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors ${
              activeTab === 'plans'
                ? 'bg-civic-navy text-white shadow-xs'
                : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <FileCheck2 className="w-4 h-4" />
            <span>My Application Plans ({applicationPlans.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors ${
              activeTab === 'activity'
                ? 'bg-civic-navy text-white shadow-xs'
                : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>My Activity ({searchHistory.length + recentSchemes.length})</span>
          </button>
        </div>

        {/* Loading Skeleton */}
        {dataLoading ? (
          <div className="grid sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-5 rounded-3xl border border-slate-200 bg-slate-50 animate-pulse space-y-3">
                <div className="h-4 w-24 bg-slate-200 rounded" />
                <div className="h-5 w-3/4 bg-slate-200 rounded" />
                <div className="h-3 w-1/2 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* TAB 1: MY SCHEMES (Saved & Recently Viewed) */}
            {activeTab === 'schemes' && (
              <div className="space-y-8">
                {/* Saved Schemes Section */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className={`font-black text-civic-navy flex items-center gap-2 ${isSenior ? 'text-xl' : 'text-lg'}`}>
                      <Bookmark className="w-5 h-5 text-civic-teal-600" />
                      <span>Saved Schemes ({savedSchemes.length})</span>
                    </h2>
                  </div>

                  {savedSchemes.length === 0 ? (
                    <div className="p-8 rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 text-center space-y-2">
                      <p className="text-sm font-bold text-slate-800">No saved schemes yet</p>
                      <p className="text-xs text-slate-500">
                        Tap the bookmark icon on any matched welfare scheme to keep it here for quick access.
                      </p>
                      <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-xl bg-civic-teal-700 text-white text-xs font-bold hover:bg-civic-teal-800"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Find Eligible Schemes</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {savedSchemes.map((item) => (
                        <div
                          key={item.schemeId}
                          className="p-5 rounded-3xl border border-slate-200 bg-white shadow-card flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">
                                {item.category}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500">{item.state}</span>
                            </div>
                            <h3 className="font-black text-civic-navy text-base leading-snug">
                              {item.schemeName}
                            </h3>
                            {item.eligibilityStatus && (
                              <p className="text-xs font-semibold text-civic-teal-700">
                                Status: {item.eligibilityStatus}
                              </p>
                            )}
                            <p className="text-[11px] text-slate-500">
                              Saved {formatDateDisplay(item.savedAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                            <button
                              type="button"
                              disabled={loadingSchemeId === item.schemeId}
                              onClick={() =>
                                handleOpenSchemeDetails(
                                  item.schemeId,
                                  item.schemeName,
                                  item.category,
                                  item.state,
                                  item.officialPortalUrl
                                )
                              }
                              className="px-3.5 py-2 rounded-xl bg-civic-navy hover:bg-civic-navy-hover text-white text-xs font-bold inline-flex items-center gap-1.5"
                            >
                              {loadingSchemeId === item.schemeId ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <FolderOpen className="w-3.5 h-3.5" />
                              )}
                              <span>Open Details</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => removeSavedSchemeById(item.schemeId)}
                              className="px-3 py-2 rounded-xl border border-slate-200 hover:border-rose-200 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Recently Viewed Schemes Section */}
                <section className="space-y-3">
                  <h2 className={`font-black text-civic-navy flex items-center gap-2 ${isSenior ? 'text-xl' : 'text-lg'}`}>
                    <Clock className="w-5 h-5 text-civic-teal-600" />
                    <span>Recently Viewed Schemes ({recentSchemes.length})</span>
                  </h2>

                  {recentSchemes.length === 0 ? (
                    <div className="p-6 rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 text-center space-y-1">
                      <p className="text-sm font-bold text-slate-800">No recently viewed schemes</p>
                      <p className="text-xs text-slate-500">
                        Schemes you inspect, check eligibility for, or generate action plans for will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white overflow-hidden">
                      {recentSchemes.map((item) => (
                        <div
                          key={item.schemeId}
                          className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                                {item.category}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500">{item.state}</span>
                              {item.viewCount && item.viewCount > 1 && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-civic-teal-50 text-civic-teal-700 border border-civic-teal-200">
                                  Viewed {item.viewCount}×
                                </span>
                              )}
                            </div>
                            <h3 className="font-bold text-civic-navy text-sm sm:text-base">
                              {item.schemeName}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {item.eligibilityStatus} • Last viewed {formatDateDisplay(item.viewedAt)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={loadingSchemeId === item.schemeId}
                              onClick={() =>
                                handleOpenSchemeDetails(
                                  item.schemeId,
                                  item.schemeName,
                                  item.category,
                                  item.state,
                                  item.officialPortalUrl
                                )
                              }
                              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-civic-navy inline-flex items-center gap-1.5"
                            >
                              {loadingSchemeId === item.schemeId && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                              <span>Open Details</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB 2: MY APPLICATION PLANS */}
            {activeTab === 'plans' && (
              <section className="space-y-4">
                <h2 className={`font-black text-civic-navy flex items-center gap-2 ${isSenior ? 'text-xl' : 'text-lg'}`}>
                  <FileCheck2 className="w-5 h-5 text-civic-teal-600" />
                  <span>My Application Plans ({applicationPlans.length})</span>
                </h2>

                {applicationPlans.length === 0 ? (
                  <div className="p-8 rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 text-center space-y-2">
                    <p className="text-sm font-bold text-slate-800">No saved action plans yet</p>
                    <p className="text-xs text-slate-500">
                      Generate an action plan on any scheme result to save your document checklist and application steps.
                    </p>
                    <Link
                      href="/"
                      className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-xl bg-civic-navy text-white text-xs font-bold"
                    >
                      <span>Start Eligibility Check</span>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {applicationPlans.map((plan) => {
                      const docsReady = plan.requiredDocuments.filter((d) => d.checked).length;
                      const badge = PROGRESS_BADGE_MAP[plan.applicationStatus] || PROGRESS_BADGE_MAP.not_started;

                      return (
                        <div
                          key={plan.planId}
                          className="p-5 sm:p-6 rounded-3xl border border-slate-200 bg-white shadow-card space-y-4"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-4">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">
                                  {plan.category}
                                </span>
                                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.style}`}>
                                  {badge.label}
                                </span>
                              </div>
                              <h3 className="font-black text-civic-navy text-base sm:text-lg">
                                {plan.schemeName}
                              </h3>
                              <p className="text-xs text-slate-500">
                                {plan.state} • Generated {formatDateDisplay(plan.generatedAt)} • Updated {formatDateDisplay(plan.updatedAt)}
                              </p>
                            </div>

                            <select
                              value={plan.applicationStatus}
                              onChange={(e) =>
                                updateSavedPlanProgress(plan.planId, {
                                  applicationStatus: e.target.value as ApplicationProgressStatus
                                })
                              }
                              aria-label={`Progress status for ${plan.schemeName}`}
                              className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-civic-navy focus:outline-none focus:border-civic-teal-600"
                            >
                              <option value="not_started">Not Started</option>
                              <option value="gathering_documents">Gathering Documents</option>
                              <option value="submitted">Application Submitted</option>
                              <option value="under_review">Under Review</option>
                              <option value="approved">Approved</option>
                              <option value="needs_action">Follow-up Needed</option>
                            </select>
                          </div>

                          <div className="grid sm:grid-cols-2 gap-4 text-xs">
                            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                              <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                                Document Checklist ({docsReady}/{plan.requiredDocuments.length} ready)
                              </span>
                              <ul className="space-y-1 text-slate-700 mt-1">
                                {plan.requiredDocuments.slice(0, 4).map((d, idx) => (
                                  <li key={idx} className="flex items-center gap-1.5">
                                    <CheckCircle2
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        d.checked ? 'text-civic-emerald-600' : 'text-slate-300'
                                      }`}
                                    />
                                    <span className={d.checked ? 'line-through text-slate-500' : ''}>{d.name}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                              <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                                Next Action &amp; Portal
                              </span>
                              <p className="text-slate-800 font-medium leading-relaxed">
                                {plan.immediateNextAction}
                              </p>
                              {plan.portalUrl && (
                                <a
                                  href={plan.portalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-civic-teal-700 font-bold hover:underline pt-1"
                                >
                                  <span>{plan.portalUrl}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                            <button
                              type="button"
                              onClick={() => handleReopenSavedPlan(plan)}
                              className="px-4 py-2 rounded-xl bg-civic-navy hover:bg-civic-navy-hover text-white text-xs font-bold inline-flex items-center gap-1.5"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              <span>Reopen Checklist &amp; Steps</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteSavedPlan(plan.planId)}
                              className="px-3 py-2 rounded-xl border border-slate-200 hover:border-rose-200 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete Plan</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 3: MY ACTIVITY */}
            {activeTab === 'activity' && (
              <section className="space-y-6">
                <div className="space-y-3">
                  <h2 className={`font-black text-civic-navy flex items-center gap-2 ${isSenior ? 'text-xl' : 'text-lg'}`}>
                    <Search className="w-5 h-5 text-civic-teal-600" />
                    <span>Recent Scheme Searches ({searchHistory.length})</span>
                  </h2>

                  {searchHistory.length === 0 ? (
                    <div className="p-6 rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 text-center space-y-1">
                      <p className="text-sm font-bold text-slate-800">No saved searches yet</p>
                      <p className="text-xs text-slate-500">
                        Your eligibility searches and top matched scheme summaries will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {searchHistory.map((item) => (
                        <div
                          key={item.searchId}
                          className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="space-y-1">
                            <p className="font-bold text-slate-900 text-xs sm:text-sm">
                              {item.searchSummary}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.state ? `${item.state} • ` : ''}
                              Matched {item.totalMatched} schemes
                              {item.matchedSchemeNames && item.matchedSchemeNames.length > 0
                                ? ` (Top: ${item.matchedSchemeNames.slice(0, 2).join(', ')})`
                                : ''}
                            </p>
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {formatDateDisplay(item.searchedAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Scheme Detail Preview Modal (when opening Saved/Recent entry) */}
      {inspectedScheme && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden text-slate-900">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-civic-teal-700">
                  {inspectedScheme.scheme?.category || inspectedScheme.fallbackCategory}
                </span>
                <h3 className="font-black text-civic-navy text-lg">
                  {inspectedScheme.scheme?.name || inspectedScheme.fallbackTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectedScheme(null)}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-500"
                aria-label="Close scheme details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs sm:text-sm">
              {inspectedScheme.missingFromCatalogue || !inspectedScheme.scheme ? (
                <div className="p-4 rounded-2xl border border-civic-amber-200 bg-civic-amber-50 text-civic-amber-900 space-y-2">
                  <p className="font-bold">Catalogue Entry Unavailable or Updated</p>
                  <p className="text-xs">
                    This saved record ({inspectedScheme.fallbackTitle}) could not be matched to a current catalogue entry. You can still check the official portal directly:
                  </p>
                  {inspectedScheme.fallbackPortal && (
                    <a
                      href={inspectedScheme.fallbackPortal}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-civic-teal-700 underline"
                    >
                      <span>{inspectedScheme.fallbackPortal}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ) : (
                <>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-civic-teal-700">
                      Key Benefit
                    </span>
                    <p className="font-semibold text-slate-900">{inspectedScheme.scheme.benefit}</p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Eligibility Criteria
                    </span>
                    <p className="text-slate-700 leading-relaxed">{inspectedScheme.scheme.eligibilitySummary}</p>
                  </div>

                  <div className="flex items-center gap-1.5 text-slate-600 text-xs">
                    <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{inspectedScheme.scheme.applicationMethod}</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSaveScheme(inspectedScheme.scheme!)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
                      >
                        <Bookmark
                          className={`w-3.5 h-3.5 ${
                            isSchemeSaved(inspectedScheme.scheme.id)
                              ? 'fill-civic-teal-600 text-civic-teal-600'
                              : ''
                          }`}
                        />
                        <span>{isSchemeSaved(inspectedScheme.scheme.id) ? 'Saved' : 'Save Scheme'}</span>
                      </button>

                      <a
                        href={inspectedScheme.scheme.officialPortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-civic-teal-700 inline-flex items-center gap-1"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleGenerateNewPlanFromScheme(inspectedScheme.scheme!)}
                      className="px-4 py-2 rounded-xl bg-civic-navy hover:bg-civic-navy-hover text-white text-xs font-bold"
                    >
                      Generate Action Plan
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reopened Saved Action Plan Modal */}
      {reopenedPlan && (
        <ActionPlanModal
          plan={reopenedPlan.plan}
          language={language}
          onClose={() => setReopenedPlan(null)}
          isSenior={isSenior}
          savedPlanId={reopenedPlan.savedPlanId}
          initialApplicationStatus={reopenedPlan.status}
          onUpdateSavedPlanProgress={updateSavedPlanProgress}
        />
      )}

      <Footer onClear={() => {}} />
    </div>
  );
}
