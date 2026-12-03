'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  ReactNode
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { getFirebaseAuth, isFirebaseConfigured } from '../lib/firebase/config';
import { logoutFirebaseUser } from '../lib/firebase/auth';
import {
  upsertUserProfile,
  updateUserPreferredLanguage,
  recordRecentSchemeView,
  saveSchemeBookmark,
  removeSavedSchemeBookmark,
  saveActionPlanToFirestore,
  updateActionPlanProgress,
  deleteActionPlanFromFirestore,
  recordSearchHistory,
  fetchUserDashboardSnapshot
} from '../lib/firebase/firestore';
import {
  loadGuestHistory,
  hasGuestActivity,
  clearGuestHistory,
  addGuestRecentView,
  toggleGuestBookmark,
  addGuestActionPlan,
  updateGuestActionPlanProgress,
  addGuestSearchHistory,
  migrateGuestHistoryToFirestore
} from '../lib/guestStorage';
import {
  ActionPlan,
  ApplicationProgressStatus,
  RecentActivityType,
  RecentSchemeRecord,
  SavedActionPlanDocItem,
  SavedActionPlanRecord,
  SavedSchemeRecord,
  Scheme,
  SearchHistoryRecord,
  SupportedLanguage,
  UserProfileDoc
} from '../lib/types';
import { useTranslation } from '../lib/i18n/useTranslation';

export interface ToastNotice {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AuthContextType {
  firebaseReady: boolean;
  user: User | null;
  userProfileDoc: UserProfileDoc | null;
  authLoading: boolean;
  dataLoading: boolean;
  dataError: string | null;
  recentSchemes: RecentSchemeRecord[];
  savedSchemes: SavedSchemeRecord[];
  applicationPlans: SavedActionPlanRecord[];
  searchHistory: SearchHistoryRecord[];
  authModalOpen: boolean;
  authModalTab: 'login' | 'register' | 'reset';
  openAuthModal: (tab?: 'login' | 'register' | 'reset') => void;
  closeAuthModal: () => void;
  hasPendingGuestMigration: boolean;
  migrationBusy: boolean;
  importGuestHistoryNow: () => Promise<void>;
  dismissGuestMigration: () => void;
  refreshUserData: () => Promise<void>;
  logout: () => Promise<void>;
  isSchemeSaved: (schemeId: string) => boolean;
  toggleSaveScheme: (scheme: Scheme, eligibilityStatus?: string) => Promise<boolean>;
  removeSavedSchemeById: (schemeId: string) => Promise<boolean>;
  trackSchemeView: (
    scheme: Scheme,
    activityType: RecentActivityType,
    eligibilityStatus?: string
  ) => Promise<void>;
  persistGeneratedPlan: (plan: ActionPlan) => Promise<SavedActionPlanRecord | null>;
  updateSavedPlanProgress: (
    planId: string,
    updates: {
      applicationStatus?: ApplicationProgressStatus;
      requiredDocuments?: SavedActionPlanDocItem[];
    }
  ) => Promise<boolean>;
  deleteSavedPlan: (planId: string) => Promise<boolean>;
  trackSearch: (entry: {
    searchSummary: string;
    state?: string | null;
    supportNeeds?: string[];
    matchedSchemeIds: string[];
    matchedSchemeNames?: string[];
    totalMatched: number;
  }) => Promise<void>;
  toast: ToastNotice | null;
  showToast: (type: 'success' | 'error' | 'info', message: string) => void;
  clearToast: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { language, setLanguage } = useTranslation();

  const [firebaseReady] = useState<boolean>(() => isFirebaseConfigured());
  const [user, setUser] = useState<User | null>(null);
  const [userProfileDoc, setUserProfileDoc] = useState<UserProfileDoc | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [recentSchemes, setRecentSchemes] = useState<RecentSchemeRecord[]>([]);
  const [savedSchemes, setSavedSchemes] = useState<SavedSchemeRecord[]>([]);
  const [applicationPlans, setApplicationPlans] = useState<SavedActionPlanRecord[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryRecord[]>([]);

  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register' | 'reset'>('login');

  const [hasPendingGuestMigration, setHasPendingGuestMigration] = useState<boolean>(false);
  const [migrationBusy, setMigrationBusy] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  // Guard against duplicate views fired in the same render burst
  const recentViewThrottleRef = useRef<Map<string, number>>(new Map());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), type, message });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const clearToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const hydrateGuestState = useCallback(() => {
    const guest = loadGuestHistory();
    setRecentSchemes(guest.recentSchemes);
    setSavedSchemes(guest.savedSchemes);
    setApplicationPlans(guest.applicationPlans);
    setSearchHistory(guest.searchHistory);
    setUserProfileDoc(null);
    setHasPendingGuestMigration(false);
  }, []);

  const loadAccountData = useCallback(
    async (firebaseUser: User) => {
      setDataLoading(true);
      setDataError(null);

      // Ensure user doc exists and timestamps update
      const profileRes = await upsertUserProfile(firebaseUser, language);
      if (profileRes.ok && profileRes.data) {
        setUserProfileDoc(profileRes.data);
      }

      const snapRes = await fetchUserDashboardSnapshot(firebaseUser.uid);
      if (snapRes.ok && snapRes.data) {
        if (snapRes.data.profile) {
          setUserProfileDoc(snapRes.data.profile);
        }
        setRecentSchemes(snapRes.data.recentSchemes);
        setSavedSchemes(snapRes.data.savedSchemes);
        setApplicationPlans(snapRes.data.applicationPlans);
        setSearchHistory(snapRes.data.searchHistory);
      } else {
        setDataError(snapRes.error || 'Could not load cloud account history.');
      }

      setHasPendingGuestMigration(hasGuestActivity());
      setDataLoading(false);
    },
    [language]
  );

  // Subscribe to Firebase Authentication state once
  useEffect(() => {
    if (!isFirebaseConfigured()) {
      hydrateGuestState();
      setAuthLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      hydrateGuestState();
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);

      if (nextUser) {
        await loadAccountData(nextUser);
      } else {
        hydrateGuestState();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [hydrateGuestState, loadAccountData]);

  // Sync preferred language updates to Firestore when signed in
  const prevLangRef = useRef<SupportedLanguage>(language);
  useEffect(() => {
    if (prevLangRef.current !== language) {
      prevLangRef.current = language;
      if (user) {
        updateUserPreferredLanguage(user.uid, language).then((res) => {
          if (res.ok) {
            setUserProfileDoc((prev) => (prev ? { ...prev, preferredLanguage: language } : prev));
          }
        });
      }
    }
  }, [language, user]);

  const refreshUserData = useCallback(async () => {
    if (user) {
      await loadAccountData(user);
    } else {
      hydrateGuestState();
    }
  }, [user, loadAccountData, hydrateGuestState]);

  const openAuthModal = useCallback((tab: 'login' | 'register' | 'reset' = 'login') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const importGuestHistoryNow = useCallback(async () => {
    if (!user) return;
    setMigrationBusy(true);
    const result = await migrateGuestHistoryToFirestore(user.uid);
    setMigrationBusy(false);

    if (result.ok) {
      setHasPendingGuestMigration(false);
      await loadAccountData(user);
      const totalImported =
        result.importedSaved +
        result.importedRecent +
        result.importedPlans +
        result.importedSearches;
      showToast(
        'success',
        totalImported > 0
          ? `Imported ${totalImported} saved/recent items from this browser into your account.`
          : 'Your account already has the latest activity.'
      );
    } else {
      showToast('error', result.error || 'Failed to import guest activity. Your local history was preserved.');
    }
  }, [user, loadAccountData, showToast]);

  const dismissGuestMigration = useCallback(() => {
    setHasPendingGuestMigration(false);
  }, []);

  const logout = useCallback(async () => {
    const res = await logoutFirebaseUser();
    if (res.ok) {
      showToast('info', 'Signed out successfully. You can continue using HAQ as a guest.');
    } else {
      showToast('error', res.error || 'Failed to sign out.');
    }
  }, [showToast]);

  const isSchemeSaved = useCallback(
    (schemeId: string) => savedSchemes.some((s) => s.schemeId === schemeId),
    [savedSchemes]
  );

  const toggleSaveScheme = useCallback(
    async (scheme: Scheme, eligibilityStatus?: string): Promise<boolean> => {
      const stateLabel =
        scheme.applicableStates && scheme.applicableStates.length > 0
          ? scheme.applicableStates[0]
          : 'All India';

      if (!user) {
        const res = toggleGuestBookmark({
          schemeId: scheme.id,
          schemeName: scheme.name,
          category: scheme.category,
          state: stateLabel,
          level: scheme.level,
          benefit: scheme.benefit,
          officialPortalUrl: scheme.officialPortalUrl,
          eligibilityStatus
        });
        setSavedSchemes(res.history.savedSchemes);
        showToast(
          'info',
          res.saved
            ? 'Saved locally as guest. Sign in anytime to sync across devices.'
            : 'Removed from saved schemes.'
        );
        return res.saved;
      }

      const alreadySaved = savedSchemes.some((s) => s.schemeId === scheme.id);
      if (alreadySaved) {
        const res = await removeSavedSchemeBookmark(user.uid, scheme.id);
        if (!res.ok) {
          showToast('error', res.error || 'Could not remove saved scheme.');
          return true;
        }
        setSavedSchemes((prev) => prev.filter((s) => s.schemeId !== scheme.id));
        showToast('info', 'Removed from your Saved Schemes.');
        return false;
      } else {
        const res = await saveSchemeBookmark(user.uid, {
          schemeId: scheme.id,
          schemeName: scheme.name,
          category: scheme.category,
          state: stateLabel,
          level: scheme.level,
          benefit: scheme.benefit,
          officialPortalUrl: scheme.officialPortalUrl,
          eligibilityStatus
        });
        if (!res.ok) {
          showToast('error', res.error || 'Could not save scheme to Firestore.');
          return false;
        }
        const newRec: SavedSchemeRecord = {
          schemeId: scheme.id,
          schemeName: scheme.name,
          category: scheme.category,
          state: stateLabel,
          level: scheme.level,
          benefit: scheme.benefit,
          officialPortalUrl: scheme.officialPortalUrl,
          eligibilityStatus,
          savedAt: new Date().toISOString()
        };
        setSavedSchemes((prev) => [newRec, ...prev.filter((s) => s.schemeId !== scheme.id)]);
        showToast('success', 'Scheme saved to your account.');
        return true;
      }
    },
    [user, savedSchemes, showToast]
  );

  const removeSavedSchemeById = useCallback(
    async (schemeId: string): Promise<boolean> => {
      if (!user) {
        const current = loadGuestHistory();
        const nextSaved = current.savedSchemes.filter((s) => s.schemeId !== schemeId);
        const next = { ...current, savedSchemes: nextSaved };
        if (typeof window !== 'undefined') {
          localStorage.setItem('haq_guest_history_v1', JSON.stringify(next));
        }
        setSavedSchemes(nextSaved);
        showToast('info', 'Removed from saved schemes.');
        return true;
      }

      const res = await removeSavedSchemeBookmark(user.uid, schemeId);
      if (!res.ok) {
        showToast('error', res.error || 'Failed to remove saved scheme.');
        return false;
      }
      setSavedSchemes((prev) => prev.filter((s) => s.schemeId !== schemeId));
      showToast('info', 'Removed from your Saved Schemes.');
      return true;
    },
    [user, showToast]
  );

  const trackSchemeView = useCallback(
    async (
      scheme: Scheme,
      activityType: RecentActivityType,
      eligibilityStatus = 'More information needed'
    ) => {
      const key = `${scheme.id}_${activityType}`;
      const now = Date.now();
      const last = recentViewThrottleRef.current.get(key) || 0;
      if (now - last < 4000) return; // Avoid duplicate writes on consecutive re-renders
      recentViewThrottleRef.current.set(key, now);

      const stateLabel =
        scheme.applicableStates && scheme.applicableStates.length > 0
          ? scheme.applicableStates[0]
          : 'All India';

      if (!user) {
        const next = addGuestRecentView({
          schemeId: scheme.id,
          schemeName: scheme.name,
          category: scheme.category,
          state: stateLabel,
          level: scheme.level,
          officialPortalUrl: scheme.officialPortalUrl,
          activityType,
          eligibilityStatus
        });
        setRecentSchemes(next.recentSchemes);
        return;
      }

      const res = await recordRecentSchemeView(user.uid, {
        schemeId: scheme.id,
        schemeName: scheme.name,
        category: scheme.category,
        state: stateLabel,
        level: scheme.level,
        officialPortalUrl: scheme.officialPortalUrl,
        activityType,
        eligibilityStatus
      });

      if (res.ok) {
        setRecentSchemes((prev) => {
          const existing = prev.find((r) => r.schemeId === scheme.id);
          const updated: RecentSchemeRecord = {
            schemeId: scheme.id,
            schemeName: scheme.name,
            category: scheme.category,
            state: stateLabel,
            level: scheme.level,
            officialPortalUrl: scheme.officialPortalUrl,
            activityType,
            eligibilityStatus,
            viewedAt: new Date().toISOString(),
            viewCount: (existing?.viewCount || 0) + 1
          };
          return [updated, ...prev.filter((r) => r.schemeId !== scheme.id)].slice(0, 50);
        });
      }
    },
    [user]
  );

  const persistGeneratedPlan = useCallback(
    async (plan: ActionPlan): Promise<SavedActionPlanRecord | null> => {
      if (!user) {
        const { savedPlan, history } = addGuestActionPlan(plan, 'not_started');
        setApplicationPlans(history.applicationPlans);
        return savedPlan;
      }

      const res = await saveActionPlanToFirestore(user.uid, plan, 'not_started');
      if (!res.ok || !res.data) {
        showToast('error', res.error || 'Could not save action plan to your account.');
        return null;
      }

      setApplicationPlans((prev) => [res.data!, ...prev].slice(0, 50));
      showToast('success', 'Action plan saved to My Application Plans.');
      return res.data;
    },
    [user, showToast]
  );

  const updateSavedPlanProgress = useCallback(
    async (
      planId: string,
      updates: {
        applicationStatus?: ApplicationProgressStatus;
        requiredDocuments?: SavedActionPlanDocItem[];
      }
    ): Promise<boolean> => {
      if (!user) {
        const next = updateGuestActionPlanProgress(planId, updates);
        setApplicationPlans(next.applicationPlans);
        showToast('success', 'Application progress updated locally.');
        return true;
      }

      const res = await updateActionPlanProgress(user.uid, planId, updates);
      if (!res.ok) {
        showToast('error', res.error || 'Failed to update progress in Firestore.');
        return false;
      }

      setApplicationPlans((prev) =>
        prev.map((p) =>
          p.planId === planId
            ? {
                ...p,
                ...(updates.applicationStatus ? { applicationStatus: updates.applicationStatus } : {}),
                ...(updates.requiredDocuments ? { requiredDocuments: updates.requiredDocuments } : {}),
                updatedAt: new Date().toISOString()
              }
            : p
        )
      );
      showToast('success', 'Application progress saved.');
      return true;
    },
    [user, showToast]
  );

  const deleteSavedPlan = useCallback(
    async (planId: string): Promise<boolean> => {
      if (!user) {
        const current = loadGuestHistory();
        const nextPlans = current.applicationPlans.filter((p) => p.planId !== planId);
        if (typeof window !== 'undefined') {
          localStorage.setItem(
            'haq_guest_history_v1',
            JSON.stringify({ ...current, applicationPlans: nextPlans })
          );
        }
        setApplicationPlans(nextPlans);
        showToast('info', 'Action plan deleted.');
        return true;
      }

      const res = await deleteActionPlanFromFirestore(user.uid, planId);
      if (!res.ok) {
        showToast('error', res.error || 'Failed to delete action plan.');
        return false;
      }
      setApplicationPlans((prev) => prev.filter((p) => p.planId !== planId));
      showToast('info', 'Action plan removed from your account.');
      return true;
    },
    [user, showToast]
  );

  const trackSearch = useCallback(
    async (entry: {
      searchSummary: string;
      state?: string | null;
      supportNeeds?: string[];
      matchedSchemeIds: string[];
      matchedSchemeNames?: string[];
      totalMatched: number;
    }) => {
      if (!user) {
        const next = addGuestSearchHistory(entry);
        setSearchHistory(next.searchHistory);
        return;
      }

      const res = await recordSearchHistory(user.uid, entry);
      if (res.ok && res.data) {
        setSearchHistory((prev) => [res.data!, ...prev].slice(0, 30));
      }
    },
    [user]
  );

  // Clear local helper unused warnings cleanly
  void setLanguage;
  void clearGuestHistory;

  return (
    <AuthContext.Provider
      value={{
        firebaseReady,
        user,
        userProfileDoc,
        authLoading,
        dataLoading,
        dataError,
        recentSchemes,
        savedSchemes,
        applicationPlans,
        searchHistory,
        authModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        hasPendingGuestMigration,
        migrationBusy,
        importGuestHistoryNow,
        dismissGuestMigration,
        refreshUserData,
        logout,
        isSchemeSaved,
        toggleSaveScheme,
        removeSavedSchemeById,
        trackSchemeView,
        persistGeneratedPlan,
        updateSavedPlanProgress,
        deleteSavedPlan,
        trackSearch,
        toast,
        showToast,
        clearToast
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
