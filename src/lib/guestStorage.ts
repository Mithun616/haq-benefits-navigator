'use client';

import {
  doc,
  setDoc,
  getDocs,
  collection,
  Timestamp
} from 'firebase/firestore';
import { getFirebaseDb } from './firebase/config';
import {
  RecentSchemeRecord,
  SavedSchemeRecord,
  SavedActionPlanRecord,
  SearchHistoryRecord,
  ActionPlan,
  RecentActivityType,
  ApplicationProgressStatus
} from './types';
import {
  sanitizeDocId,
  sanitizePublicSummaryText
} from './firebase/firestore';

export const GUEST_HISTORY_STORAGE_KEY = 'haq_guest_history_v1';
const MAX_GUEST_RECENT = 50;
const MAX_GUEST_SEARCHES = 30;

export interface GuestHistoryPayload {
  recentSchemes: RecentSchemeRecord[];
  savedSchemes: SavedSchemeRecord[];
  applicationPlans: SavedActionPlanRecord[];
  searchHistory: SearchHistoryRecord[];
}

export interface MigrationSummary {
  ok: boolean;
  importedRecent: number;
  importedSaved: number;
  importedPlans: number;
  importedSearches: number;
  error?: string;
}

const EMPTY_GUEST: GuestHistoryPayload = {
  recentSchemes: [],
  savedSchemes: [],
  applicationPlans: [],
  searchHistory: []
};

export function loadGuestHistory(): GuestHistoryPayload {
  if (typeof window === 'undefined') return { ...EMPTY_GUEST };
  try {
    const raw = localStorage.getItem(GUEST_HISTORY_STORAGE_KEY);
    if (!raw) return { ...EMPTY_GUEST };
    const parsed = JSON.parse(raw);
    return {
      recentSchemes: Array.isArray(parsed.recentSchemes) ? parsed.recentSchemes : [],
      savedSchemes: Array.isArray(parsed.savedSchemes) ? parsed.savedSchemes : [],
      applicationPlans: Array.isArray(parsed.applicationPlans) ? parsed.applicationPlans : [],
      searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory : []
    };
  } catch {
    return { ...EMPTY_GUEST };
  }
}

export function saveGuestHistory(data: GuestHistoryPayload): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(GUEST_HISTORY_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function hasGuestActivity(): boolean {
  const g = loadGuestHistory();
  return (
    g.recentSchemes.length > 0 ||
    g.savedSchemes.length > 0 ||
    g.applicationPlans.length > 0 ||
    g.searchHistory.length > 0
  );
}

export function clearGuestHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(GUEST_HISTORY_STORAGE_KEY);
  } catch {
    // ignore storage restriction
  }
}

export function addGuestRecentView(entry: {
  schemeId: string;
  schemeName: string;
  category: string;
  state: string;
  level?: string;
  officialPortalUrl?: string;
  activityType: RecentActivityType;
  eligibilityStatus: string;
}): GuestHistoryPayload {
  const current = loadGuestHistory();
  const existingIdx = current.recentSchemes.findIndex((r) => r.schemeId === entry.schemeId);
  const nowIso = new Date().toISOString();

  const updatedEntry: RecentSchemeRecord = {
    schemeId: entry.schemeId,
    schemeName: entry.schemeName,
    category: entry.category,
    state: entry.state || 'All India',
    level: entry.level || 'Government Scheme',
    officialPortalUrl: entry.officialPortalUrl || '',
    activityType: entry.activityType,
    eligibilityStatus: entry.eligibilityStatus,
    viewedAt: nowIso,
    viewCount: existingIdx >= 0 ? (current.recentSchemes[existingIdx].viewCount || 1) + 1 : 1
  };

  const filtered = current.recentSchemes.filter((r) => r.schemeId !== entry.schemeId);
  const nextRecent = [updatedEntry, ...filtered].slice(0, MAX_GUEST_RECENT);

  const next = { ...current, recentSchemes: nextRecent };
  saveGuestHistory(next);
  return next;
}

export function toggleGuestBookmark(entry: {
  schemeId: string;
  schemeName: string;
  category: string;
  state: string;
  level?: string;
  benefit?: string;
  officialPortalUrl?: string;
  eligibilityStatus?: string;
}): { saved: boolean; history: GuestHistoryPayload } {
  const current = loadGuestHistory();
  const exists = current.savedSchemes.some((s) => s.schemeId === entry.schemeId);
  let nextSaved: SavedSchemeRecord[];

  if (exists) {
    nextSaved = current.savedSchemes.filter((s) => s.schemeId !== entry.schemeId);
  } else {
    const newBookmark: SavedSchemeRecord = {
      schemeId: entry.schemeId,
      schemeName: entry.schemeName,
      category: entry.category,
      state: entry.state || 'All India',
      level: entry.level || 'Government Scheme',
      benefit: sanitizePublicSummaryText(entry.benefit || '', 300),
      officialPortalUrl: entry.officialPortalUrl || '',
      eligibilityStatus: entry.eligibilityStatus || '',
      savedAt: new Date().toISOString()
    };
    nextSaved = [newBookmark, ...current.savedSchemes];
  }

  const next = { ...current, savedSchemes: nextSaved };
  saveGuestHistory(next);
  return { saved: !exists, history: next };
}

export function addGuestActionPlan(
  plan: ActionPlan,
  status: ApplicationProgressStatus = 'not_started'
): { savedPlan: SavedActionPlanRecord; history: GuestHistoryPayload } {
  const current = loadGuestHistory();
  const nowIso = new Date().toISOString();
  const planId = `${sanitizeDocId(plan.scheme.id)}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const schemeState =
    plan.userProfile?.state ||
    (plan.scheme.applicableStates && plan.scheme.applicableStates[0]) ||
    'All India';

  const savedPlan: SavedActionPlanRecord = {
    planId,
    schemeId: plan.scheme.id,
    schemeName: plan.scheme.name,
    category: plan.scheme.category,
    state: schemeState,
    portalUrl: plan.officeAndPortal?.portalUrl || plan.scheme.officialPortalUrl,
    offlineOffice: sanitizePublicSummaryText(plan.officeAndPortal?.offlineOffice || '', 220),
    immediateNextAction: sanitizePublicSummaryText(plan.immediateNextAction || plan.scheme.urgentAction, 280),
    requiredDocuments: (plan.documentsToCollect || []).map((d) => ({
      name: d.name,
      nameHindi: d.nameHindi,
      mandatory: d.mandatory,
      description: d.description,
      checked: d.status === 'have'
    })),
    actionSteps: plan.orderedSteps || [],
    eligibilityDetailsToConfirm: plan.eligibilityDetailsToConfirm || [],
    warningsAndLimitations: plan.warningsAndLimitations || [],
    applicationStatus: status,
    generatedAt: nowIso,
    updatedAt: nowIso
  };

  const next = {
    ...current,
    applicationPlans: [savedPlan, ...current.applicationPlans].slice(0, 30)
  };
  saveGuestHistory(next);
  return { savedPlan, history: next };
}

export function updateGuestActionPlanProgress(
  planId: string,
  updates: {
    applicationStatus?: ApplicationProgressStatus;
    requiredDocuments?: SavedActionPlanRecord['requiredDocuments'];
  }
): GuestHistoryPayload {
  const current = loadGuestHistory();
  const nextPlans = current.applicationPlans.map((p) =>
    p.planId === planId
      ? {
          ...p,
          ...(updates.applicationStatus ? { applicationStatus: updates.applicationStatus } : {}),
          ...(updates.requiredDocuments ? { requiredDocuments: updates.requiredDocuments } : {}),
          updatedAt: new Date().toISOString()
        }
      : p
  );
  const next = { ...current, applicationPlans: nextPlans };
  saveGuestHistory(next);
  return next;
}

export function addGuestSearchHistory(entry: {
  searchSummary: string;
  state?: string | null;
  supportNeeds?: string[];
  matchedSchemeIds: string[];
  matchedSchemeNames?: string[];
  totalMatched: number;
}): GuestHistoryPayload {
  const current = loadGuestHistory();
  const rec: SearchHistoryRecord = {
    searchId: `guest_search_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    searchSummary: sanitizePublicSummaryText(entry.searchSummary, 240) || 'Welfare search',
    state: entry.state || null,
    supportNeeds: entry.supportNeeds || [],
    matchedSchemeIds: (entry.matchedSchemeIds || []).slice(0, 15),
    matchedSchemeNames: (entry.matchedSchemeNames || []).slice(0, 10),
    totalMatched: entry.totalMatched,
    searchedAt: new Date().toISOString()
  };

  const next = {
    ...current,
    searchHistory: [rec, ...current.searchHistory].slice(0, MAX_GUEST_SEARCHES)
  };
  saveGuestHistory(next);
  return next;
}

/**
 * Safely merges local guest activity into Firestore upon sign-in:
 * - Preserves existing account records.
 * - Never creates duplicate bookmarks or recent entries.
 * - Never overwrites newer account timestamps with older guest timestamps.
 * - Clears local guest storage ONLY after all writes succeed.
 */
export async function migrateGuestHistoryToFirestore(uid: string): Promise<MigrationSummary> {
  const guest = loadGuestHistory();
  const db = getFirebaseDb();

  if (!db) {
    return {
      ok: false,
      importedRecent: 0,
      importedSaved: 0,
      importedPlans: 0,
      importedSearches: 0,
      error: 'Firestore is unavailable for migration.'
    };
  }

  try {
    // 1. Read existing Firestore records so we never overwrite newer/existing account entries
    const [existingRecentSnap, existingSavedSnap, existingPlansSnap] = await Promise.all([
      getDocs(collection(db, 'users', uid, 'recentSchemes')),
      getDocs(collection(db, 'users', uid, 'savedSchemes')),
      getDocs(collection(db, 'users', uid, 'applicationPlans'))
    ]);

    const existingRecentMap = new Map<string, number>();
    existingRecentSnap.docs.forEach((d) => {
      const ts = d.data().viewedAt;
      const ms = ts instanceof Timestamp ? ts.toMillis() : new Date(ts || 0).getTime();
      existingRecentMap.set(d.id, Number.isFinite(ms) ? ms : 0);
    });

    const existingSavedIds = new Set(existingSavedSnap.docs.map((d) => d.id));
    const existingPlanIds = new Set(existingPlansSnap.docs.map((d) => d.id));

    const writeOps: Promise<void>[] = [];
    let importedRecent = 0;
    let importedSaved = 0;
    let importedPlans = 0;
    let importedSearches = 0;

    // 2. Migrate Saved Schemes (skip if already saved in account)
    for (const s of guest.savedSchemes) {
      const docId = sanitizeDocId(s.schemeId);
      if (existingSavedIds.has(docId)) continue;
      const ref = doc(db, 'users', uid, 'savedSchemes', docId);
      writeOps.push(
        setDoc(ref, {
          schemeId: s.schemeId,
          schemeName: s.schemeName.slice(0, 220),
          category: (s.category || 'Welfare Scheme').slice(0, 120),
          state: (s.state || 'All India').slice(0, 100),
          level: (s.level || 'Government Scheme').slice(0, 80),
          benefit: sanitizePublicSummaryText(s.benefit || '', 320),
          officialPortalUrl: s.officialPortalUrl || '',
          eligibilityStatus: s.eligibilityStatus || '',
          notes: sanitizePublicSummaryText(s.notes || '', 300),
          savedAt: Timestamp.fromDate(new Date(s.savedAt || Date.now()))
        })
      );
      importedSaved++;
    }

    // 3. Migrate Recent Schemes (only if missing in account OR guest view is strictly newer)
    for (const r of guest.recentSchemes) {
      const docId = sanitizeDocId(r.schemeId);
      const guestMs = new Date(r.viewedAt || 0).getTime();
      const accountMs = existingRecentMap.get(docId);

      if (accountMs !== undefined && accountMs >= guestMs) {
        continue; // Preserve newer or equal account timestamp
      }

      const ref = doc(db, 'users', uid, 'recentSchemes', docId);
      writeOps.push(
        setDoc(
          ref,
          {
            schemeId: r.schemeId,
            schemeName: r.schemeName.slice(0, 220),
            category: (r.category || 'Welfare Scheme').slice(0, 120),
            state: (r.state || 'All India').slice(0, 100),
            level: (r.level || 'Government Scheme').slice(0, 80),
            officialPortalUrl: r.officialPortalUrl || '',
            activityType: r.activityType || 'viewed_details',
            eligibilityStatus: r.eligibilityStatus || 'More information needed',
            viewedAt: Timestamp.fromDate(new Date(guestMs || Date.now())),
            viewCount: r.viewCount || 1
          },
          { merge: true }
        )
      );
      importedRecent++;
    }

    // 4. Migrate Action Plans (preserve all existing account plans + guest plans)
    for (const p of guest.applicationPlans) {
      const docId = sanitizeDocId(p.planId);
      if (existingPlanIds.has(docId)) continue;
      const ref = doc(db, 'users', uid, 'applicationPlans', docId);
      writeOps.push(
        setDoc(ref, {
          ...p,
          planId: docId,
          generatedAt: Timestamp.fromDate(new Date(p.generatedAt || Date.now())),
          updatedAt: Timestamp.fromDate(new Date(p.updatedAt || Date.now()))
        })
      );
      importedPlans++;
    }

    // 5. Migrate Search History
    for (const sh of guest.searchHistory.slice(0, 15)) {
      const docId = sanitizeDocId(sh.searchId);
      const ref = doc(db, 'users', uid, 'searchHistory', docId);
      writeOps.push(
        setDoc(ref, {
          ...sh,
          searchId: docId,
          searchSummary: sanitizePublicSummaryText(sh.searchSummary, 240),
          searchedAt: Timestamp.fromDate(new Date(sh.searchedAt || Date.now()))
        })
      );
      importedSearches++;
    }

    await Promise.all(writeOps);

    // ONLY clear local guest records after Firestore confirms all writes succeeded
    clearGuestHistory();

    return {
      ok: true,
      importedRecent,
      importedSaved,
      importedPlans,
      importedSearches
    };
  } catch (err: any) {
    return {
      ok: false,
      importedRecent: 0,
      importedSaved: 0,
      importedPlans: 0,
      importedSearches: 0,
      error: err?.message || 'Failed to migrate local guest history.'
    };
  }
}
