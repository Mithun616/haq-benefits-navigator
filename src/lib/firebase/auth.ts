'use client';

import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  User,
  UserCredential
} from 'firebase/auth';
import { getFirebaseAuth, createGoogleProvider, isFirebaseConfigured } from './config';

export interface AuthActionResult<T = User> {
  ok: boolean;
  data?: T;
  error?: string;
  code?: string;
}

/**
 * Translates Firebase Auth SDK error codes into clear, accessible user messages.
 */
export function mapFirebaseAuthError(err: any): string {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your details and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead or reset your password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a few minutes or reset your password.';
    case 'auth/network-request-failed':
      return 'Network connection failed. Please check your internet connection and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing. Please try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using another sign-in method.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Console yet. Please enable it in Authentication settings.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

function requireAuth() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured in environment variables.');
  }
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Authentication is unavailable on the server.');
  }
  return auth;
}

export async function signInWithGoogle(): Promise<AuthActionResult<UserCredential>> {
  try {
    const auth = requireAuth();
    const provider = createGoogleProvider();
    const cred = await signInWithPopup(auth, provider);
    return { ok: true, data: cred };
  } catch (err: any) {
    return {
      ok: false,
      code: err?.code,
      error: mapFirebaseAuthError(err)
    };
  }
}

export async function registerWithEmailPassword(
  name: string,
  email: string,
  password: string
): Promise<AuthActionResult<UserCredential>> {
  try {
    const auth = requireAuth();
    const cleanEmail = email.trim();
    const cleanName = name.trim();
    if (!cleanName) {
      return { ok: false, error: 'Please enter your name.' };
    }
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    if (cred.user && cleanName) {
      await updateProfile(cred.user, { displayName: cleanName });
    }
    return { ok: true, data: cred };
  } catch (err: any) {
    return {
      ok: false,
      code: err?.code,
      error: mapFirebaseAuthError(err)
    };
  }
}

export async function loginWithEmailPassword(
  email: string,
  password: string
): Promise<AuthActionResult<UserCredential>> {
  try {
    const auth = requireAuth();
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return { ok: true, data: cred };
  } catch (err: any) {
    return {
      ok: false,
      code: err?.code,
      error: mapFirebaseAuthError(err)
    };
  }
}

export async function sendPasswordReset(email: string): Promise<AuthActionResult<void>> {
  try {
    const auth = requireAuth();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      return { ok: false, error: 'Please enter your email address first.' };
    }
    await sendPasswordResetEmail(auth, cleanEmail);
    return { ok: true };
  } catch (err: any) {
    return {
      ok: false,
      code: err?.code,
      error: mapFirebaseAuthError(err)
    };
  }
}

export async function logoutFirebaseUser(): Promise<AuthActionResult<void>> {
  try {
    const auth = requireAuth();
    await signOut(auth);
    return { ok: true };
  } catch (err: any) {
    return {
      ok: false,
      code: err?.code,
      error: mapFirebaseAuthError(err)
    };
  }
}
