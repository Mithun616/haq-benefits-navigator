'use client';

import React from 'react';
import { useAuth } from './AuthProvider';
import { AuthModal } from './AuthModal';
import {
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  ArrowUpRight,
  Loader2
} from 'lucide-react';

export function GlobalAccountOverlays() {
  const {
    toast,
    clearToast,
    user,
    hasPendingGuestMigration,
    migrationBusy,
    importGuestHistoryNow,
    dismissGuestMigration
  } = useAuth();

  return (
    <>
      <AuthModal />

      {/* Guest-to-Account Migration Prompt */}
      {user && hasPendingGuestMigration && (
        <div
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-40 bg-white rounded-3xl border-2 border-civic-teal-300 shadow-2xl p-4 sm:p-5 space-y-3"
          role="region"
          aria-label="Import guest activity"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-civic-teal-50 text-civic-teal-700 border border-civic-teal-200">
                Guest History Found
              </span>
              <h3 className="text-sm font-black text-civic-navy mt-1">
                Import your browser activity?
              </h3>
            </div>
            <button
              type="button"
              onClick={dismissGuestMigration}
              className="p-1 text-slate-400 hover:text-slate-700"
              aria-label="Dismiss import prompt"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            You explored or saved schemes before signing in. Import them into your Firebase account safely without overwriting newer records or duplicating bookmarks.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={migrationBusy}
              onClick={importGuestHistoryNow}
              className="flex-1 py-2 px-3 rounded-xl bg-civic-teal-700 hover:bg-civic-teal-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
            >
              {migrationBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ArrowUpRight className="w-3.5 h-3.5" />
              )}
              <span>{migrationBusy ? 'Importing...' : 'Import to My Account'}</span>
            </button>
            <button
              type="button"
              disabled={migrationBusy}
              onClick={dismissGuestMigration}
              className="py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
            >
              Skip
            </button>
          </div>
        </div>
      )}

      {/* Global Toast Notification */}
      {toast && (
        <div
          className={`fixed top-20 right-4 sm:right-6 z-50 max-w-sm rounded-2xl border shadow-lg px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm font-semibold animate-in fade-in ${
            toast.type === 'success'
              ? 'bg-civic-emerald-50 border-civic-emerald-300 text-civic-emerald-900'
              : toast.type === 'error'
              ? 'bg-rose-50 border-rose-300 text-rose-900'
              : 'bg-white border-slate-300 text-slate-800'
          }`}
          role="status"
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-civic-emerald-600 shrink-0 mt-0.5" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-civic-teal-600 shrink-0 mt-0.5" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={clearToast}
            className="text-slate-400 hover:text-slate-700"
            aria-label="Close notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
