'use client';

import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
  increment,
  Timestamp
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { getFirebaseDb } from './config';
import {
  SupportedLanguage,
  UserProfileDoc,
  RecentSchemeRecord,
  SavedSchemeRecord,
  SavedActionPlanRecord,
  SearchHistoryRecord,
  ApplicationProgressStatus,
  ActionPlan,
  RecentActivityType,
  SavedActionPlanDocItem
} from '../types';

export interface FirestoreOpResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface UserDashboardSnapshot {
  profile: UserProfileDoc | null;
  recentSchemes: RecentSchemeRecord[];
  savedSchemes: SavedSchemeRecord[];
  applicationPlans: SavedActionPlanRecord[];
  searchHistory: SearchHistoryRecord[];
}

/**
 * Firestore document IDs cannot contain forward slashes.
 */
export function sanitizeDocId(rawId: string): string {
  return String(rawId || 'unknown')
    .trim()
    .replace(/[/\\#?[\]]+/g, '_')
    .slice(0, 120);
}

/**
 * Scrubs any accidental 12-digit Aadhaar-like numbers or bank/PAN patterns from free text
 * before saving to Firestore.
 */
export function sanitizePublicSummaryText(input: string, maxLen = 280): string {
  if (!input) return '';
  return String(input)
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[redacted-id]')
    .replace(/\b\d{9,18}\b/g, '[redacted-number]')
    .slice(0, maxLen)
    .trim();
}

function toIsoDate(val: any): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val?.toDate === 'function') return val.toDate().toISOString();
  if (typeof val?.seconds === 'number') return new Date(val.seconds * 1000).toISOString();
  return new Date().toISOString();
}

function mapFirestoreError(err: any, fallbackMsg: string): string {
  const code = err?.code || '';
  if (code === 'permission-denied') {
    return 'Permission denied by Firestore security rules. Please ensure you are signed in and rules are deployed.';
  }
  if (code === 'unavailable' || code === 'failed-precondition') {
    return 'Cloud database is temporarily unreachable. Please check your internet connection and retry.';
  }
  return err?.message || fallbackMsg;
}

export async function upsertUserProfile(
  user: User,
  preferredLanguage: SupportedLanguage = 'en'
): Promise<FirestoreOpResult<UserProfileDoc>> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'Firestore is not initialized.' };

  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);

    const displayName = user.displayName || user.email?.split('@')[0] || 'HAQ Citizen';
    const email = user.email || '';
    const photoURL = user.photoURL || null;

    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        photoURL,
        preferredLanguage,
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(
        userRef,
        {
          uid: user.uid,
          displayName,
          email,
          photoURL,
          lastLoginAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    }

    const updatedSnap = await getDoc(userRef);
    const data = updatedSnap.data() || {};
    return {
      ok: true,
      data: {
        uid: user.uid,
        displayName: data.displayName || displayName,
        email: data.email || email,
        photoURL: data.photoURL ?? photoURL,
        preferredLanguage: data.preferredLanguage || preferredLanguage,
        createdAt: toIsoDate(data.createdAt),
        lastLoginAt: toIsoDate(data.lastLoginAt),
        updatedAt: toIsoDate(data.updatedAt)
      }
    };
  } catch (err: any) {
    return { ok: false, error: mapFirestoreError(err, 'Failed to sync user profile.') };
  }
}

export async function updateUserPreferredLanguage(
  uid: string,
  preferredLanguage: SupportedLanguage
): Promise<FirestoreOpResult> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'Firestore is not initialized.' };
  try {
    const userRef = doc(db, 'users', uid);
    await setDoc(
      userRef,
      {
        preferredLanguage,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: mapFirestoreError(err, 'Failed to save preferred language.') };
  }
}

/**
 * Records or updates a recently viewed scheme entry without creating duplicate records.
 * Document ID is `sanitizeDocId(schemeId)`, updating `viewedAt` and incrementing `viewCount`.
 */
export async function recordRecentSchemeView(
  uid: string,
  entry: {
    schemeId: string;
    schemeName: string;
    category: string;
    state: string;
    level?: string;
    officialPortalUrl?: string;
    activityType: RecentActivityType;
    eligibilityStatus: string;
  }
): Promise<FirestoreOpResult> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'Firestore is not initialized.' };
  if (!entry.schemeId) return { ok: false, error: 'Invalid schemeId.' };

  try {
    const docId = sanitizeDocId(entry.schemeId);
    const ref = doc(db, 'users', uid, 'recentSchemes', docId);
    await setDoc(
      ref,
      {
        schemeId: entry.schemeId,
        schemeName: entry.schemeName.slice(0, 220),
        category: (entry.category || 'Welfare Scheme').slice(0, 120),
        state: (entry.state || 'All India').slice(0, 100),
        level: (entry.level || 'Government Scheme').slice(0, 80),
        officialPortalUrl: entry.officialPortalUrl || '',
        activityType: entry.activityType,
        eligibilityStatus: entry.eligibilityStatus || 'More information needed',
        viewedAt: serverTimestamp(),
        viewCount: increment(1)
      },
      { merge: true }
    );
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: mapFirestoreError(err, 'Failed to record recent scheme view.') };
  }
}

export async function saveSchemeBookmark(
  uid: string,
  entry: {
    schemeId: string;
    schemeName: string;
    category: string;
    state: string;
    level?: string;
    benefit?: string;
    officialPortalUrl?: string;
    eligibilityStatus?: string;
    notes?: string;
  }
): Promise<FirestoreOpResult> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'Firestore is not initialized.' };
  if (!entry.schemeId) return { ok: false, error: 'Invalid schemeId.' };

  try {
    const docId = sanitizeDocId(entry.schemeId);
    const ref = doc(db, 'users', uid, 'savedSchemes', docId);
    await setDoc(
      ref,
      {
        schemeId: entry.schemeId,
        schemeName: entry.schemeName.slice(0, 220),
        category: (entry.category || 'Welfare Scheme').slice(0, 120),
        state: (entry.state || 'All India').slice(0, 100),
        level: (entry.level || 'Government Scheme').slice(0, 80),
        benefit: sanitizePublicSummaryText(entry.benefit || '', 320),
        officialPortalUrl: entry.officialPortalUrl || '',
        eligibilityStatus: entry.eligibilityStatus || '',
        notes: sanitizePublicSummaryText(entry.notes || '', 300),
        savedAt: serverTimestamp()
      },
      { merge: true }
    );
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: mapFirestoreError(err, 'Failed to save scheme bookmark.') };
  }
}

export async function removeSavedSchemeBookmark(
  uid: string,
  schemeId: string
): Promise<FirestoreOpResult> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'Firestore is not initialized.' };
  try {
    const ref = doc(db, 'users', uid, 'savedSchemes', sanitizeDocId(schemeId));
    await deleteDoc(ref);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: mapFirestoreError(err, 'Failed to remove saved scheme.') };
  }
}

/**
 * Persists a newly generated Action Plan as an independent document (`planId`),
 * preserving previously generated plans rather than silently overwriting them.
 */
export async function saveActionPlanToFirestore(
  uid: string,
  plan: ActionPlan,
  initialStatus: ApplicationProgressStatus = 'not_started'
): Promise<FirestoreOpResult<SavedActionPlanRecord>> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'Firestore is not initialized.' };

  try {
    const safeSchemeId = sanitizeDocId(plan.scheme.id);
    const planId = `${safeSchemeId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const ref = doc(db, 'users', uid, 'applicationPlans', planId);

    const requiredDocuments: SavedActionPlanDocItem[] = (plan.documentsToCollect || []).map((d) => ({
      name: d.name,
      nameHindi: d.nameHindi || d.name,
      mandatory: Boolean(d.mandatory),
      description: d.description || '',
      checked: d.status === 'have'
    }));

    const schemeState =
      plan.userProfile?.state ||
      (plan.scheme.applicableStates && plan.scheme.applicableStates[0]) ||
      'All India';

    const payload = {
      planId,
      schemeId: plan.scheme.id,
      schemeName: plan.scheme.name.slice(0, 220),
      category: (plan.scheme.category || 'Welfare Scheme').slice(0, 120),
      state: schemeState.slice(0, 100),
      portalUrl: plan.officeAndPortal?.portalUrl || plan.scheme.officialPortalUrl || '',
      offlineOffice: sanitizePublicSummaryText(plan.officeAndPortal?.offlineOffice || '', 220),
      immediateNextAction: sanitizePublicSummaryText(plan.immediateNextAction || plan.scheme.urgentAction || '', 300),
      requiredDocuments,
      actionSteps: plan.orderedSteps || [],
      eligibilityDetailsToConfirm: (plan.eligibilityDetailsToConfirm || []).slice(0, 10),
      warningsAndLimitations: (plan.warningsAndLimitations || []).slice(0, 6),
      applicationStatus: initialStatus,
      generatedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(ref, payload);

    const nowIso = new Date().toISOString();
    return {
      ok: true,
      data: {
        ...payload,
        generatedAt: nowIso,
        updatedAt: nowIso
      }
    };
  } catch (err: any) {
    return { ok: false, error: mapFirestoreError(err, 'Failed to save action plan.') };
  }
}

export async function updateActionPlanProgress(
  uid: string,
  planId: string,
  updates: {
    applicationStatus?: ApplicationProgressStatus;
    requiredDocuments?: SavedActionPlanDocItem[];
  }
): Promise<FirestoreOpResult> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'Firestore is not initialized.' };

  try {
    const ref = doc(db, 'users', uid, 'applicationPlans', sanitizeDocId(planId));
    const patch: Record<string, any> = {
      updatedAt: serverTimestamp()
    };
    if (updates.applicationStatus) {
      patch.applicationStatus = updates.applicationStatus;
    }
    if (Array.isArray(updates.requiredDocuments)) {
      patch.requiredDocuments = updates.requiredDocuments;
    }
    await updateDoc(ref, patch);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: mapFirestoreError(err, 'Failed to update application progress.') };
  }
}

export async function deleteActionPlanFromFirestore(
  uid: string,
  planId: string
): Promise<FirestoreOpResult> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'Firestore is not initialized.' };
  try {
    const ref = doc(db, 'users', uid, 'applicationPlans', sanitizeDocId(planId));
    await deleteDoc(ref);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: mapFirestoreError(err, 'Failed to delete action plan.') };
  }
}

export async function recordSearchHistory(
  uid: string,
  entry: {
    searchSummary: string;
    state?: string | null;
    supportNeeds?: string[];
    matchedSchemeIds: string[];
    matchedSchemeNames?: string[];
    totalMatched: number;
  }
): Promise<FirestoreOpResult<SearchHistoryRecord>> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'Firestore is not initialized.' };

  try {
    const searchId = `search_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const ref = doc(db, 'users', uid, 'searchHistory', searchId);
    const cleanSummary = sanitizePublicSummaryText(entry.searchSummary, 240);
    const payload = {
      searchId,
      searchSummary: cleanSummary || 'Welfare eligibility search',
      state: entry.state || null,
      supportNeeds: (entry.supportNeeds || []).slice(0, 6),
      matchedSchemeIds: (entry.matchedSchemeIds || []).slice(0, 15),
      matchedSchemeNames: (entry.matchedSchemeNames || []).slice(0, 10),
      totalMatched: Number(entry.totalMatched || 0),
      searchedAt: serverTimestamp()
    };

    await setDoc(ref, payload);
    return {
      ok: true,
      data: {
        ...payload,
        searchedAt: new Date().toISOString()
      }
    };
  } catch (err: any) {
    return { ok: false, error: mapFirestoreError(err, 'Failed to record search history.') };
  }
}

export async function fetchUserDashboardSnapshot(
  uid: string
): Promise<FirestoreOpResult<UserDashboardSnapshot>> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'Firestore is not initialized.' };

  try {
    const userRef = doc(db, 'users', uid);
    const recentQ = query(
      collection(db, 'users', uid, 'recentSchemes'),
      orderBy('viewedAt', 'desc'),
      limit(50)
    );
    const savedQ = query(
      collection(db, 'users', uid, 'savedSchemes'),
      orderBy('savedAt', 'desc'),
      limit(100)
    );
    const plansQ = query(
      collection(db, 'users', uid, 'applicationPlans'),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const searchQ = query(
      collection(db, 'users', uid, 'searchHistory'),
      orderBy('searchedAt', 'desc'),
      limit(30)
    );

    const [userSnap, recentSnap, savedSnap, plansSnap, searchSnap] = await Promise.all([
      getDoc(userRef),
      getDocs(recentQ),
      getDocs(savedQ),
      getDocs(plansQ),
      getDocs(searchQ)
    ]);

    let profile: UserProfileDoc | null = null;
    if (userSnap.exists()) {
      const d = userSnap.data();
      profile = {
        uid,
        displayName: d.displayName || 'HAQ Citizen',
        email: d.email || '',
        photoURL: d.photoURL ?? null,
        preferredLanguage: d.preferredLanguage || 'en',
        createdAt: toIsoDate(d.createdAt),
        lastLoginAt: toIsoDate(d.lastLoginAt),
        updatedAt: toIsoDate(d.updatedAt)
      };
    }

    const recentSchemes: RecentSchemeRecord[] = recentSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        schemeId: d.schemeId || docSnap.id,
        schemeName: d.schemeName || 'Government Scheme',
        category: d.category || 'Social Welfare',
        state: d.state || 'All India',
        level: d.level || 'Government Scheme',
        officialPortalUrl: d.officialPortalUrl || '',
        activityType: d.activityType || 'viewed_details',
        eligibilityStatus: d.eligibilityStatus || 'More information needed',
        viewedAt: toIsoDate(d.viewedAt),
        viewCount: typeof d.viewCount === 'number' ? d.viewCount : 1
      };
    });

    const savedSchemes: SavedSchemeRecord[] = savedSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        schemeId: d.schemeId || docSnap.id,
        schemeName: d.schemeName || 'Government Scheme',
        category: d.category || 'Social Welfare',
        state: d.state || 'All India',
        level: d.level || 'Government Scheme',
        benefit: d.benefit || '',
        officialPortalUrl: d.officialPortalUrl || '',
        eligibilityStatus: d.eligibilityStatus || '',
        savedAt: toIsoDate(d.savedAt),
        notes: d.notes || ''
      };
    });

    const applicationPlans: SavedActionPlanRecord[] = plansSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        planId: d.planId || docSnap.id,
        schemeId: d.schemeId || '',
        schemeName: d.schemeName || 'Government Scheme',
        category: d.category || 'Social Welfare',
        state: d.state || 'All India',
        portalUrl: d.portalUrl || '',
        offlineOffice: d.offlineOffice || '',
        immediateNextAction: d.immediateNextAction || '',
        requiredDocuments: Array.isArray(d.requiredDocuments) ? d.requiredDocuments : [],
        actionSteps: Array.isArray(d.actionSteps) ? d.actionSteps : [],
        eligibilityDetailsToConfirm: Array.isArray(d.eligibilityDetailsToConfirm)
          ? d.eligibilityDetailsToConfirm
          : [],
        warningsAndLimitations: Array.isArray(d.warningsAndLimitations)
          ? d.warningsAndLimitations
          : [],
        applicationStatus: d.applicationStatus || 'not_started',
        generatedAt: toIsoDate(d.generatedAt),
        updatedAt: toIsoDate(d.updatedAt)
      };
    });

    const searchHistory: SearchHistoryRecord[] = searchSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        searchId: d.searchId || docSnap.id,
        searchSummary: d.searchSummary || '',
        state: d.state || null,
        supportNeeds: Array.isArray(d.supportNeeds) ? d.supportNeeds : [],
        matchedSchemeIds: Array.isArray(d.matchedSchemeIds) ? d.matchedSchemeIds : [],
        matchedSchemeNames: Array.isArray(d.matchedSchemeNames) ? d.matchedSchemeNames : [],
        totalMatched: typeof d.totalMatched === 'number' ? d.totalMatched : 0,
        searchedAt: toIsoDate(d.searchedAt)
      };
    });

    return {
      ok: true,
      data: {
        profile,
        recentSchemes,
        savedSchemes,
        applicationPlans,
        searchHistory
      }
    };
  } catch (err: any) {
    return { ok: false, error: mapFirestoreError(err, 'Failed to fetch account history.') };
  }
}
