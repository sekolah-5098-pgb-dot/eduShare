import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORIES,
  FORMS,
  RESOURCE_TYPES,
  MAX_FILE_SIZE_MB,
  ALLOWED_EXTENSIONS,
} from '../../constants/appConfig';
import { validateResourceForm } from '../../utils/validators';
import type { Resource, ResourceCategory, ResourceFormValues, Subject } from '../../types';

interface EditResourceModalProps {
  resource: Resource;
  subjects: Subject[];
  onSave: (
    resource: Resource,
    updatedFields: ResourceFormValues,
    newFile: File | null,
    onProgress: (progress: number) => void
  ) => Promise<void>;
  onClose: () => void;
}

export default function EditResourceModal({
  resource,
  subjects,
  onSave,
  onClose,
}: EditResourceModalProps) {
  const [formState, setFormState] = useState<ResourceFormValues>({
    title: resource.title || '',
    subjectId: resource.subjectId || '',
    form: resource.form || 1,
    category: resource.category || 'Digital',
    resourceType: resource.resourceType || RESOURCE_TYPES[0],
    description: resource.description || '',
    externalUrl: resource.externalUrl || '',
    ownerName: resource.ownerName || '',
  });
  const [newFile, setNewFile] = useState<File | null>(null);
  const [confirmReplaceDrive, setConfirmReplaceDrive] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(0);

  const isReplacingDriveFile = Boolean(
    newFile && resource.storagePath?.startsWith('gdrive:')
  );

  const handleChange = <K extends keyof ResourceFormValues>(
    field: K,
    value: ResourceFormValues[K]
  ) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    setSubmitError('');
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      delete next.source;
      return next;
    });
  };

  const executeSave = async () => {
    setSaving(true);
    try {
      await onSave(resource, formState, newFile, setProgress);
      onClose();
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Kemas kini bahan gagal. Sila cuba lagi.'
      );
      setConfirmReplaceDrive(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const validationErrors = validateResourceForm(
      formState,
      newFile,
      true,
      Boolean(resource.fileUrl)
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (isReplacingDriveFile && !confirmReplaceDrive) {
      setConfirmReplaceDrive(true);
      return;
    }

    await executeSave();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 className="font-bold text-slate-900">Edit Bahan MMI</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="text-slate-400 hover:text-slate-600 p-1"
            aria-label="Tutup modal edit"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tajuk Bahan *
            </label>
            <input
              type="text"
              value={formState.title}
              onChange={(e) => handleChange('title', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mata Pelajaran *
              </label>
              <select
                value={formState.subjectId}
                onChange={(e) => handleChange('subjectId', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tingkatan *
              </label>
              <select
                value={formState.form}
                onChange={(e) => handleChange('form', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {FORMS.map((f) => (
                  <option key={f} value={f}>
                    Tingkatan {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori *
              </label>
              <select
                value={formState.category}
                onChange={(e) => handleChange('category', e.target.value as ResourceCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Bahan *
              </label>
              <select
                value={formState.resourceType}
                onChange={(e) => handleChange('resourceType', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {RESOURCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Penerangan *
            </label>
            <textarea
              rows={3}
              value={formState.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            {errors.description && (
              <p className="text-xs text-red-600 mt-1">{errors.description}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Penyumbang *
            </label>
            <input
              type="text"
              value={formState.ownerName}
              onChange={(e) => handleChange('ownerName', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            {errors.ownerName && (
              <p className="text-xs text-red-600 mt-1">{errors.ownerName}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pautan URL Luar (Pilihan)
            </label>
            <input
              type="text"
              inputMode="url"
              value={formState.externalUrl}
              onChange={(e) => handleChange('externalUrl', e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            {errors.externalUrl && (
              <p className="text-xs text-red-600 mt-1">{errors.externalUrl}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ganti Fail (Pilihan, Maksimum {MAX_FILE_SIZE_MB} MB)
            </label>
            {resource.fileName && (
              <p className="text-xs text-slate-500 mb-1">Fail semasa: {resource.fileName}</p>
            )}
            <input
              type="file"
              accept={ALLOWED_EXTENSIONS.join(',')}
              onChange={(e) => {
                setNewFile(e.target.files?.[0] || null);
                setConfirmReplaceDrive(false);
              }}
              className="w-full text-sm text-slate-600"
            />
            {errors.file && <p className="text-xs text-red-600 mt-1">{errors.file}</p>}
            {errors.source && <p className="text-xs text-red-600 mt-1">{errors.source}</p>}
          </div>

          {confirmReplaceDrive && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-xs text-amber-900 space-y-2">
              <p className="font-bold">Sahkan Penggantian Fail Google Drive</p>
              <p>
                Fail sedia ada &quot;{resource.fileName}&quot; di Google Drive akan digantikan
                dengan &quot;{newFile?.name}&quot;. Klik &quot;Sahkan Ganti Fail&quot; untuk
                meneruskan.
              </p>
            </div>
          )}

          {submitError && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
              {submitError}
            </p>
          )}

          {saving && newFile && (
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div className="bg-teal-600 h-2 transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                if (confirmReplaceDrive) {
                  setConfirmReplaceDrive(false);
                } else {
                  onClose();
                }
              }}
              disabled={saving}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`px-5 py-2 rounded-lg text-white text-sm font-semibold disabled:opacity-50 ${
                confirmReplaceDrive
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-teal-600 hover:bg-teal-700'
              }`}
            >
              {saving
                ? 'Menyimpan...'
                : confirmReplaceDrive
                ? 'Sahkan Ganti Fail'
                : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
