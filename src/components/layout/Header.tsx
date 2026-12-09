import React from 'react';
import { Menu, LogIn, LogOut, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useOffline } from '../../context/OfflineContext';
import { APP_NAME } from '../../constants/appConfig';
import BrandLogo from '../common/BrandLogo';
import PWAInstallButton from '../common/PWAInstallButton';

interface HeaderProps {
  title: string;
  onOpenMobileMenu: () => void;
}

export default function Header({ title, onOpenMobileMenu }: HeaderProps) {
  const { user, authLoading, authActionLoading, login, logout } = useAuth();
  const { isOnline } = useOffline();

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
          aria-label="Buka menu navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0 text-sm">
          <BrandLogo className="w-9 h-9" />
          <span className="hidden sm:inline font-bold text-navy-900 whitespace-nowrap shrink-0 normal-case">
            {APP_NAME}
          </span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-slate-800 truncate">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span
          className={`hidden md:inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
            isOnline ? 'text-teal-700' : 'text-slate-600'
          }`}
        >
          {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          {isOnline ? 'Dalam Talian' : 'Luar Talian'}
        </span>

        <PWAInstallButton />

        {authLoading ? (
          <div className="h-9 w-28 bg-slate-100 rounded-lg animate-pulse" />
        ) : user ? (
          <div className="flex items-center gap-2.5">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Guru'}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full border border-slate-200 object-cover shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-navy-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {(user.displayName || 'G')[0]}
              </div>
            )}
            <div className="hidden xl:block text-right leading-tight max-w-[160px]">
              <p className="text-xs font-semibold text-slate-900 truncate">{user.displayName}</p>
              <p className="text-[11px] text-slate-500 truncate normal-case">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={login}
            disabled={authActionLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs sm:text-sm font-medium hover:bg-navy-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <LogIn className="w-4 h-4 text-teal-300" />
            <span>{authActionLoading ? 'Membuka...' : 'Log Masuk Google'}</span>
          </button>
        )}
      </div>
    </header>
  );
}
