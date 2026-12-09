import React, { useState } from 'react';
import { BookOpen, Plus, CheckCircle2, XCircle, ListPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Resource, Subject } from '../types';

interface SubjectsPageProps {
  subjects: Subject[];
  resources: Resource[];
  onAddSubject: (name: string) => Promise<void>;
  onToggleSubject: (subjectId: string, active: boolean) => Promise<void>;
  onSeedSubjects: () => Promise<void>;
  onSelectSubject: (subjectId: string) => void;
}

export default function SubjectsPage({
  subjects,
  resources,
  onAddSubject,
  onToggleSubject,
  onSeedSubjects,
  onSelectSubject,
}: SubjectsPageProps) {
  const { user, isFirebaseConfigured } = useAuth();
  const { showToast } = useToast();
  const [newSubjectName, setNewSubjectName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const countBySubject = (id: string) => resources.filter((r) => r.subjectId === id).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Sila log masuk menggunakan Google untuk menambah mata pelajaran.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      await onAddSubject(newSubjectName);
      setNewSubjectName('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-bold text-navy-900">Pengurusan Mata Pelajaran</h2>
            <p className="text-sm text-slate-600">
              Pilih mata pelajaran untuk meneroka bahan atau tambah mata pelajaran baharu.
            </p>
          </div>
          {isFirebaseConfigured && user && subjects.length === 0 && (
            <button
              type="button"
              onClick={onSeedSubjects}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 whitespace-nowrap shrink-0"
            >
              <ListPlus className="w-4 h-4 text-teal-300" />
              <span>Muat Senarai Subjek Asas KSSM</span>
            </button>
          )}
        </div>

        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newSubjectName}
            onChange={(e) => setNewSubjectName(e.target.value)}
            placeholder="Contoh: Kesusasteraan Melayu Komunikatif"
            className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="submit"
            disabled={submitting || !newSubjectName.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'Menambah...' : 'Tambah Subjek'}</span>
          </button>
        </form>
        {!user && (
          <p className="text-xs text-slate-500 mt-2">
            Nota: Hanya guru yang telah log masuk Google boleh menambah atau mengurus status subjek.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {subjects.map((subject) => {
          const total = countBySubject(subject.id);
          const active = subject.active !== false;
          return (
            <div
              key={subject.id}
              className={`bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between ${
                active ? '' : 'opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-navy-50 text-navy-900 flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 text-sm truncate">{subject.name}</h3>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {total} bahan diterbitkan
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                    active ? 'text-teal-700' : 'text-slate-500'
                  }`}
                >
                  {active ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Aktif</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Nyahaktif</span>
                    </>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectSubject(subject.id)}
                  className="flex-1 px-3 py-2 rounded-lg bg-navy-50 text-navy-900 text-xs font-semibold hover:bg-navy-100 whitespace-nowrap"
                >
                  Lihat Bahan
                </button>
                {user && isFirebaseConfigured && (
                  <button
                    type="button"
                    onClick={() => onToggleSubject(subject.id, !active)}
                    className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                  >
                    {active ? 'Nyahaktif' : 'Aktifkan'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
