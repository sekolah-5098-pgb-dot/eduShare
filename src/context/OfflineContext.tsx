import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import {
  getOfflineCachedUrls,
  saveFileOffline,
  removeFileOffline,
} from '../services/offlineService';
import { useToast } from './ToastContext';

interface OfflineContextValue {
  isOnline: boolean;
  cachedUrls: string[];
  cachingUrl: string | null;
  toggleOfflineFile: (fileUrl: string) => Promise<void>;
  isFileCached: (url?: string) => boolean;
}

const OfflineContext = createContext<OfflineContextValue | null>(null);

export function OfflineProvider({ children }: { children: ReactNode }) {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [cachedUrls, setCachedUrls] = useState<string[]>([]);
  const [cachingUrl, setCachingUrl] = useState<string | null>(null);
  const { showToast } = useToast();

  const refreshCachedUrls = useCallback(async () => {
    const urls = await getOfflineCachedUrls();
    setCachedUrls(urls);
  }, []);

  useEffect(() => {
    void refreshCachedUrls();

    const handleOnline = () => {
      setIsOnline(true);
      showToast('Sambungan internet dipulihkan.', 'success');
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast('Anda kini dalam mod luar talian (Offline).', 'warning');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshCachedUrls, showToast]);

  const toggleOfflineFile = async (fileUrl: string) => {
    if (!fileUrl) return;
    setCachingUrl(fileUrl);
    try {
      if (cachedUrls.includes(fileUrl)) {
        await removeFileOffline(fileUrl);
        showToast('Fail dibuang daripada simpanan luar talian.', 'info');
      } else {
        await saveFileOffline(fileUrl);
        showToast('Fail berjaya disimpan untuk akses luar talian.', 'success');
      }
      await refreshCachedUrls();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengemas kini cache offline.';
      showToast(msg, 'error');
    } finally {
      setCachingUrl(null);
    }
  };

  return (
    <OfflineContext.Provider
      value={{
        isOnline,
        cachedUrls,
        cachingUrl,
        toggleOfflineFile,
        isFileCached: (url?: string) => Boolean(url && cachedUrls.includes(url)),
      }}
    >
      {children}
    </OfflineContext.Provider>
  );
}

export function useOffline(): OfflineContextValue {
  const ctx = useContext(OfflineContext);
  if (!ctx) {
    throw new Error('useOffline must be used within OfflineProvider');
  }
  return ctx;
}
