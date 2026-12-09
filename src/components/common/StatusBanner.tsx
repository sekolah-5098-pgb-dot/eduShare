import React from 'react';
import { WifiOff, FlaskConical } from 'lucide-react';
import { useOffline } from '../../context/OfflineContext';
import { isFirebaseConfigured } from '../../services/firebase';

export default function StatusBanner() {
  const { isOnline } = useOffline();

  if (isFirebaseConfigured && isOnline) return null;

  return (
    <div className="space-y-2.5 mb-6">
      {!isFirebaseConfigured && (
        <div className="flex items-start sm:items-center gap-3 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-sm">
          <FlaskConical className="w-5 h-5 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
          <div className="leading-relaxed">
            <span className="font-bold">MOD PRATONTON (DEMO):</span> Konfigurasi Firebase belum
            ditetapkan dalam <code className="px-1.5 py-0.5 bg-amber-100 rounded text-xs font-mono">.env</code> atau{' '}
            <code className="px-1.5 py-0.5 bg-amber-100 rounded text-xs font-mono">firebase-applet-config.json</code>.
            Paparan menggunakan data contoh berlabel DEMO dan operasi muat naik/suntingan sebenar
            dinyahaktifkan.
          </div>
        </div>
      )}

      {!isOnline && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-navy-900 text-white text-sm border border-navy-800">
          <WifiOff className="w-5 h-5 text-teal-300 shrink-0" />
          <div>
            <span className="font-bold">Mod Luar Talian (Offline):</span> Anda hanya boleh
            melihat katalog yang pernah dibuka serta membuka fail yang telah disimpan offline.
          </div>
        </div>
      )}
    </div>
  );
}
