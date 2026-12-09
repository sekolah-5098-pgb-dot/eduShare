import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  isFirebaseConfigured,
  handleFirestoreError,
  OperationType,
} from './firebase';

export const SCOPES = ['https://www.googleapis.com/auth/drive'] as const;

if (googleProvider) {
  for (const scope of SCOPES) {
    googleProvider.addScope(scope);
  }
}

let activeLoginPromise: Promise<User | null> | null = null;
// Simpan token akses OAuth dalam memori sahaja (tidak dalam localStorage/sessionStorage)
let cachedDriveAccessToken: string | null = null;
const tokenListeners = new Set<(hasToken: boolean) => void>();

function setDriveAccessToken(token: string | null) {
  cachedDriveAccessToken = token;
  const connected = Boolean(token);
  tokenListeners.forEach((cb) => cb(connected));
}

export function getDriveAccessToken(): string | null {
  return cachedDriveAccessToken;
}

export function subscribeDriveTokenState(cb: (hasToken: boolean) => void): () => void {
  tokenListeners.add(cb);
  cb(Boolean(cachedDriveAccessToken));
  return () => {
    tokenListeners.delete(cb);
  };
}

function getFirebaseAuthErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    return String((error as { code?: unknown }).code || '');
  }
  return '';
}

export function formatAuthErrorMessage(error: unknown): {
  message: string;
  severity: 'info' | 'warning' | 'error';
} {
  const code = getFirebaseAuthErrorCode(error);

  switch (code) {
    case 'auth/cancelled-popup-request':
      return {
        message:
          'Permintaan log masuk sebelumnya dibatalkan. Sila klik "Log Masuk Google" sekali sahaja dan tunggu tetingkap log masuk dibuka.',
        severity: 'warning',
      };
    case 'auth/popup-closed-by-user':
      return {
        message: 'Tetingkap log masuk Google ditutup sebelum proses selesai.',
        severity: 'info',
      };
    case 'auth/popup-blocked':
      return {
        message:
          'Tetingkap pop-up disekat oleh pelayar anda. Sila benarkan pop-up untuk laman ini dan cuba lagi.',
        severity: 'warning',
      };
    case 'auth/unauthorized-domain':
      return {
        message:
          'Domain laman ini belum didaftarkan dalam Authorized Domains di Firebase Console.',
        severity: 'error',
      };
    case 'auth/network-request-failed':
      return {
        message: 'Sambungan internet terganggu. Sila semak rangkaian anda dan cuba lagi.',
        severity: 'error',
      };
    default:
      return {
        message:
          error instanceof Error ? error.message : 'Log masuk Google gagal. Sila cuba lagi.',
        severity: 'error',
      };
  }
}

export async function syncUserProfile(firebaseUser: User): Promise<void> {
  if (!isFirebaseConfigured || !db || !firebaseUser) return;

  const path = `users/${firebaseUser.uid}`;
  const userRef = doc(db, 'users', firebaseUser.uid);

  let existingExists = false;
  try {
    const existing = await getDoc(userRef);
    existingExists = existing.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const profileFields = {
    name: firebaseUser.displayName || 'Guru',
    email: firebaseUser.email || '',
    photoURL: firebaseUser.photoURL || '',
  };

  try {
    if (!existingExists) {
      await setDoc(userRef, {
        uid: firebaseUser.uid,
        ...profileFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, profileFields);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function completeRedirectSignIn(): Promise<User | null> {
  if (!isFirebaseConfigured || !auth) return null;
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setDriveAccessToken(credential.accessToken);
      }
      await syncUserProfile(result.user);
      return result.user;
    }
    return null;
  } catch {
    return null;
  }
}

export async function loginWithGoogle(): Promise<User | null> {
  if (!isFirebaseConfigured || !auth || !googleProvider) {
    throw new Error(
      'Firebase belum dikonfigurasi. Sila tetapkan pemboleh ubah Firebase dalam .env atau firebase-applet-config.json untuk log masuk sebenar.'
    );
  }

  if (activeLoginPromise) {
    return activeLoginPromise;
  }

  const firebaseAuth = auth;
  const provider = googleProvider;

  activeLoginPromise = (async () => {
    try {
      const result = await signInWithPopup(firebaseAuth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setDriveAccessToken(credential.accessToken);
      }
      await syncUserProfile(result.user);
      return result.user;
    } catch (error: unknown) {
      const code = getFirebaseAuthErrorCode(error);
      const isTopLevelWindow =
        typeof window !== 'undefined' && window.self === window.top;

      if (
        isTopLevelWindow &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment')
      ) {
        await signInWithRedirect(firebaseAuth, provider);
        return null;
      }
      throw error;
    } finally {
      activeLoginPromise = null;
    }
  })();

  return activeLoginPromise;
}

export async function connectGoogleDriveSession(): Promise<string> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase belum dikonfigurasi.');
  }

  const provider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({
    prompt: 'consent',
    ...(auth.currentUser?.email ? { login_hint: auth.currentUser.email } : {}),
  });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error(
      'Token akses Google Drive tidak diterima. Sila benarkan akses Google Drive pada tetingkap log masuk Google.'
    );
  }

  setDriveAccessToken(credential.accessToken);
  await syncUserProfile(result.user);
  return credential.accessToken;
}

export async function logoutUser(): Promise<void> {
  setDriveAccessToken(null);
  if (!isFirebaseConfigured || !auth) return;
  await signOut(auth);
}

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  if (!isFirebaseConfigured || !auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (firebaseUser) => {
    if (!firebaseUser) {
      setDriveAccessToken(null);
    }
    callback(firebaseUser);
  });
}
