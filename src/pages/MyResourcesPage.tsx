import React, { useState, useMemo } from 'react';
import { LogIn, UploadCloud } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ResourceCard from '../components/resources/ResourceCard';
import EmptyState from '../components/common/EmptyState';
import LoadingState from '../components/common/LoadingState';
import ConfirmModal from '../components/common/ConfirmModal';
import EditResourceModal from '../components/resources/EditResourceModal';
import type { PageId, Resource, ResourceFormValues, Subject } from '../types';

interface MyResourcesPageProps {
  myResources: Resource[];
  subjects: Subject[];
  loading: boolean;
  onPreview: (resource: Resource) => void;
  onDownload: (resource: Resource) => void;
  onUpdateResource: (
    resource: Resource,
    updatedFields: ResourceFormValues,
    newFile: File | null,
    onProgress: (progress: number) => void
  ) => Promise<void>;
  onDeleteResource: (resource: Resource) => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export default function MyResourcesPage({
  myResources,
  subjects,
  loading,
  onPreview,
  onDownload,
  onUpdateResource,
  onDeleteResource,
  onNavigate,
}: MyResourcesPageProps) {
  const { user, authActionLoading, login, isFirebaseConfigured } = useAuth();
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [deletingResource, setDeletingResource] = useState<Resource | null>(null);
  const [deleting, setDeleting] = useState(false);

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s.name])),
    [subjects]
  );

  if (!isFirebaseConfigured) {
    return (
      <EmptyState
        title="Mod Pratonton (DEMO)"
        description="Pengurusan 'Bahan Saya' hanya aktif apabila Firebase dikonfigurasi dan anda log masuk menggunakan akaun Google."
      />
    );
  }

  if (!user) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-xl mx-auto">
        <h2 className="text-lg font-bold text-navy-900 mb-2">Log Masuk untuk Melihat Bahan Saya</h2>
        <p className="text-sm text-slate-600 mb-6">
          Anda boleh menyunting atau memadam bahan yang telah anda muat naik di sini.
        </p>
        <button
          type="button"
          onClick={login}
          disabled={authActionLoading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 disabled:opacity-60"
        >
          <LogIn className="w-4 h-4 text-teal-300" />
          <span>{authActionLoading ? 'Membuka Log Masuk...' : 'Log Masuk Google'}</span>
        </button>
      </div>
    );
  }

  const handleConfirmDelete = async () => {
    if (!deletingResource) return;
    setDeleting(true);
    try {
      await onDeleteResource(deletingResource);
      setDeletingResource(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Bahan Sumbangan Saya</h2>
          <p className="text-sm text-slate-600 tabular-nums">
            Jumlah sumbangan anda: <span className="font-bold">{myResources.length}</span> bahan
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 whitespace-nowrap shrink-0"
        >
          <UploadCloud className="w-4 h-4" />
          <span>Muat Naik Baharu</span>
        </button>
      </div>

      {loading ? (
        <LoadingState message="Memuatkan senarai bahan anda..." />
      ) : myResources.length === 0 ? (
        <EmptyState
          title="Anda belum memuat naik sebarang bahan"
          description="Sumbangkan bahan pengajaran pertama anda untuk membantu guru-guru lain."
          actionLabel="Upload Bahan Sekarang"
          onAction={() => onNavigate('upload')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {myResources.map((item) => (
            <ResourceCard
              key={item.id}
              resource={item}
              subjectName={subjectMap.get(item.subjectId)}
              onPreview={onPreview}
              onDownload={onDownload}
              isOwner
              onEdit={setEditingResource}
              onDelete={setDeletingResource}
            />
          ))}
        </div>
      )}

      {editingResource && (
        <EditResourceModal
          resource={editingResource}
          subjects={subjects}
          onSave={onUpdateResource}
          onClose={() => setEditingResource(null)}
        />
      )}

      <ConfirmModal
        isOpen={Boolean(deletingResource)}
        title="Sahkan Pemadaman Bahan"
        message={
          deletingResource?.storagePath?.startsWith('gdrive:')
            ? `Adakah anda pasti mahu memadam bahan "${deletingResource?.title}"? Fail "${deletingResource?.fileName}" juga akan dipadam daripada Google Drive. Tindakan ini tidak boleh dikembalikan.`
            : `Adakah anda pasti mahu memadam bahan "${deletingResource?.title}"? Tindakan ini tidak boleh dikembalikan.`
        }
        confirmLabel="Ya, Padam"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingResource(null)}
      />
    </div>
  );
}
