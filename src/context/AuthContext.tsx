import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { isFirebaseConfigured } from '../services/firebase';
import {
  subscribeAuthState,
  subscribeDriveTokenState,
  loginWithGoogle,
  connectGoogleDriveSession,
  logoutUser,
  completeRedirectSignIn,
  formatAuthErrorMessage,
} from '../services/authService';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  authActionLoading: boolean;
  driveConnected: boolean;
  isFirebaseConfigured: boolean;
  login: () => Promise<void>;
  connectDrive: () => Promise<string | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authActionLoading, setAuthActionLoading] = useState(false);
  const [driveConnected, setDriveConnected] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    void completeRedirectSignIn();
    const unsubAuth = subscribeAuthState((firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
    });
    const unsubDrive = subscribeDriveTokenState((hasToken) => {
      setDriveConnected(hasToken);
    });
    return () => {
      unsubAuth();
      unsubDrive();
    };
  }, []);

  const login = async () => {
    if (authActionLoading) return;
    setAuthActionLoading(true);
    try {
      const loggedUser = await loginWithGoogle();
      if (loggedUser) {
        showToast(`Selamat datang, ${loggedUser.displayName || 'Cikgu'}!`, 'success');
      }
    } catch (err: unknown) {
      const formatted = formatAuthErrorMessage(err);
      showToast(formatted.message, formatted.severity);
    } finally {
      setAuthActionLoading(false);
    }
  };

  const connectDrive = async (): Promise<string | null> => {
    if (authActionLoading) return null;
    setAuthActionLoading(true);
    try {
      const token = await connectGoogleDriveSession();
      showToast('Google Drive berjaya disambungkan!', 'success');
      return token;
    } catch (err: unknown) {
      const formatted = formatAuthErrorMessage(err);
      showToast(formatted.message, formatted.severity);
      return null;
    } finally {
      setAuthActionLoading(false);
    }
  };

  const logout = async () => {
    try {
      await logoutUser();
      showToast('Anda telah berjaya log keluar.', 'info');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Log keluar gagal.';
      showToast(msg, 'error');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        authActionLoading,
        driveConnected,
        isFirebaseConfigured,
        login,
        connectDrive,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
