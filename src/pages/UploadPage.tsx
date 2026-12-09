import React, { useState, useEffect, useMemo } from 'react';
import {
  UploadCloud,
  LogIn,
  Link as LinkIcon,
  FileUp,
  AlertCircle,
  HardDrive,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import {
  CATEGORIES,
  DEFAULT_SUBJECTS,
  FORMS,
  RESOURCE_TYPES,
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE_MB,
  GOOGLE_DRIVE_FOLDER_NAME,
  GOOGLE_DRIVE_FOLDER_URL,
} from '../constants/appConfig';
import { useAuth } from '../context/AuthContext';
import { formatFirebaseErrorForUser } from '../services/firebase';
import { isGasUploadEnabled } from '../services/driveService';
import { validateResourceForm } from '../utils/validators';
import { formatFileSize } from '../utils/formatters';
import type { ResourceCategory, ResourceFormValues, Subject } from '../types';

interface UploadPageProps {
  subjects: Subject[];
  onCreateResource: (
    formData: ResourceFormValues,
    file: File | null,
    onProgress: (progress: number) => void
  ) => Promise<void>;
  onSuccessNavigate: () => void;
}

export default function UploadPage({
  subjects,
  onCreateResource,
  onSuccessNavigate,
}: UploadPageProps) {
  const {
    user,
    authActionLoading,
    driveConnected,
    login,
    connectDrive,
    isFirebaseConfigured,
  } = useAuth();
  const gasUploadEnabled = isGasUploadEnabled();

  const selectableSubjects = useMemo(() => {
    const active = subjects.filter((s) => s.active !== false);
    return active.length > 0 ? active : DEFAULT_SUBJECTS;
  }, [subjects]);

  const defaultOwnerName =
    user?.displayName || (user?.email ? user.email.split('@')[0] : '') || '';

  const [formState, setFormState] = useState<ResourceFormValues>({
    title: '',
    subjectId: selectableSubjects[0]?.id || '',
    form: 1,
    category: 'Digital',
    resourceType: RESOURCE_TYPES[0],
    description: '',
    externalUrl: '',
    ownerName: defaultOwnerName,
  });
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (defaultOwnerName && !formState.ownerName) {
      setFormState((prev) => ({ ...prev, ownerName: defaultOwnerName }));
    }
  }, [defaultOwnerName, formState.ownerName]);

  useEffect(() => {
    const existsInSelectable = selectableSubjects.some((s) => s.id === formState.subjectId);
    if ((!formState.subjectId || !existsInSelectable) && selectableSubjects.length > 0) {
      setFormState((prev) => ({ ...prev, subjectId: selectableSubjects[0].id }));
    }
  }, [selectableSubjects, formState.subjectId]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const validationErrors = validateResourceForm(formState, file, false, false);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (file && !gasUploadEnabled && !driveConnected) {
      const token = await connectDrive();
      if (!token) {
        setSubmitError(
          'Sambungan Google Drive diperlukan untuk memuat naik fail terus ke folder Google Drive.'
        );
        return;
      }
    }

    setSubmitting(true);
    setProgress(0);
    try {
      await onCreateResource(formState, file, setProgress);
      setFormState({
        title: '',
        subjectId: selectableSubjects[0]?.id || '',
        form: 1,
        category: 'Digital',
        resourceType: RESOURCE_TYPES[0],
        description: '',
        externalUrl: '',
        ownerName: defaultOwnerName,
      });
      setFile(null);
      onSuccessNavigate();
    } catch (err: unknown) {
      setSubmitError(
        formatFirebaseErrorForUser(err, 'Muat naik bahan gagal. Sila semak maklumat dan cuba lagi.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isFirebaseConfigured) {
    return (
      <div className="bg-white border border-amber-200 rounded-xl p-8 text-center max-w-2xl mx-auto">
        <AlertCircle className="w-10 h-10 text-amber-600 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900 mb-2">
          Mod Pratonton Aktif — Upload Tidak Tersedia
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Untuk melindungi integriti data, fungsi muat naik bahan sebenar hanya boleh dijalankan
          selepas konfigurasi Firebase Authentication dan Firestore ditetapkan dalam fail{' '}
          <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-mono">.env</code> atau{' '}
          <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-mono">
            firebase-applet-config.json
          </code>
          .
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-xl mx-auto">
        <div className="w-14 h-14 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center mx-auto mb-4">
          <UploadCloud className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-navy-900 mb-2">Log Masuk Diperlukan untuk Upload</h2>
        <p className="text-sm text-slate-600 mb-6">
          Semua guru boleh log masuk menggunakan akaun Google untuk menyumbang bahan MMI. Fail
          yang dimuat naik akan disimpan terus ke Google Drive dan diterbitkan ke katalog.
        </p>
        <button
          type="button"
          onClick={login}
          disabled={authActionLoading}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 disabled:opacity-60"
        >
          <LogIn className="w-4 h-4 text-teal-300" />
          <span>{authActionLoading ? 'Membuka Log Masuk...' : 'Log Masuk dengan Google'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Muat Naik Bahan MMI Baharu</h2>
          <p className="text-sm text-slate-600 mt-1">
            Fail yang dimuat naik akan disimpan terus ke folder Google Drive{' '}
            <span className="font-semibold text-navy-900">{GOOGLE_DRIVE_FOLDER_NAME}</span> dan
            diterbitkan ke katalog.
          </p>
        </div>
        <a
          href={GOOGLE_DRIVE_FOLDER_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-navy-900 hover:bg-slate-100 whitespace-nowrap shrink-0"
        >
          <HardDrive className="w-4 h-4 text-teal-600" />
          <span>Folder Drive: {GOOGLE_DRIVE_FOLDER_NAME}</span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
        </a>
      </div>

      <div
        className={`mb-6 rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          gasUploadEnabled || driveConnected
            ? 'bg-teal-50/70 border-teal-200 text-teal-900'
            : 'bg-amber-50/70 border-amber-200 text-amber-900'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {gasUploadEnabled || driveConnected ? (
            <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
          ) : (
            <HardDrive className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          )}
          <div className="text-xs leading-relaxed">
            <p className="font-bold">
              {gasUploadEnabled
                ? `Muat Naik Automatik ke Folder ${GOOGLE_DRIVE_FOLDER_NAME} Aktif`
                : driveConnected
                ? `Google Drive Disambungkan (${GOOGLE_DRIVE_FOLDER_NAME})`
                : `Sambungkan Google Drive untuk Muat Naik ke Folder ${GOOGLE_DRIVE_FOLDER_NAME}`}
            </p>
            <p className="opacity-90 mt-0.5">
              {gasUploadEnabled
                ? `Fail akan dihantar terus ke folder Google Drive sekolah (${GOOGLE_DRIVE_FOLDER_NAME}) melalui Google Apps Script tanpa perlu kebenaran Drive peribadi.`
                : driveConnected
                ? `Fail yang dipilih akan dimuat naik terus ke folder ${GOOGLE_DRIVE_FOLDER_NAME}.`
                : `Klik butang di sebelah kanan untuk memberi kebenaran muat naik fail ke folder ${GOOGLE_DRIVE_FOLDER_NAME}.`}
            </p>
          </div>
        </div>
        {!gasUploadEnabled && !driveConnected && (
          <button
            type="button"
            onClick={() => void connectDrive()}
            disabled={authActionLoading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <HardDrive className="w-3.5 h-3.5 text-teal-300" />
            <span>{authActionLoading ? 'Menyambung...' : 'Sambung Google Drive'}</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Tajuk Bahan *</label>
          <input
            type="text"
            value={formState.title}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder="Contoh: Modul Latihan Topikal Pecahan Algebra Tingkatan 2"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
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
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="">-- Pilih Mata Pelajaran --</option>
              {selectableSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {errors.subjectId && <p className="text-xs text-red-600 mt-1">{errors.subjectId}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkatan *</label>
            <select
              value={formState.form}
              onChange={(e) => handleChange('form', Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {FORMS.map((f) => (
                <option key={f} value={f}>
                  Tingkatan {f}
                </option>
              ))}
            </select>
            {errors.form && <p className="text-xs text-red-600 mt-1">{errors.form}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori *</label>
            <select
              value={formState.category}
              onChange={(e) => handleChange('category', e.target.value as ResourceCategory)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Bahan *</label>
            <select
              value={formState.resourceType}
              onChange={(e) => handleChange('resourceType', e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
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
            Penerangan & Arahan Ringkas untuk Guru Ganti *
          </label>
          <textarea
            rows={4}
            value={formState.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="Nyatakan objektif aktiviti, anggaran masa (cth: 40 minit), dan arahan pelaksanaan kepada murid..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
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
            placeholder="Contoh: Cikgu Ahmad Faizal (SMK Bukit Baru)"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          {errors.ownerName && <p className="text-xs text-red-600 mt-1">{errors.ownerName}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="border border-dashed border-slate-300 rounded-xl p-4 bg-slate-50">
            <div className="flex items-center gap-2 text-sm font-semibold text-navy-900 mb-1">
              <FileUp className="w-4 h-4 text-teal-600" />
              <span>Muat Naik Fail ke Google Drive</span>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Format: {ALLOWED_EXTENSIONS.join(', ')} (Maks {MAX_FILE_SIZE_MB} MB)
            </p>
            <input
              type="file"
              accept={ALLOWED_EXTENSIONS.join(',')}
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setSubmitError('');
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.file;
                  delete next.source;
                  return next;
                });
              }}
              className="w-full text-xs text-slate-600"
            />
            {file && (
              <p className="text-xs text-teal-700 font-medium mt-2 tabular-nums">
                Dipilih: {file.name} ({formatFileSize(file.size)})
              </p>
            )}
            {errors.file && <p className="text-xs text-red-600 mt-1">{errors.file}</p>}
          </div>

          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
            <div className="flex items-center gap-2 text-sm font-semibold text-navy-900 mb-1">
              <LinkIcon className="w-4 h-4 text-teal-600" />
              <span>Atau Pautan URL Luar</span>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Sokong Google Drive, YouTube, Google Forms, Wordwall, Quizizz atau laman interaktif.
            </p>
            <input
              type="text"
              inputMode="url"
              value={formState.externalUrl}
              onChange={(e) => handleChange('externalUrl', e.target.value)}
              placeholder="https://drive.google.com/..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            />
            {errors.externalUrl && (
              <p className="text-xs text-red-600 mt-1">{errors.externalUrl}</p>
            )}
          </div>
        </div>

        {errors.source && (
          <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
            {errors.source}
          </p>
        )}

        {submitError && (
          <div className="flex items-start gap-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 px-3.5 py-3 rounded-lg">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {submitting && file && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-medium text-slate-600 tabular-nums">
              <span>Memuat naik fail ke Google Drive...</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div className="bg-teal-600 h-2 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-50"
          >
            <UploadCloud className="w-4 h-4" />
            <span>{submitting ? 'Menerbitkan Bahan...' : 'Terbitkan Bahan MMI'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
