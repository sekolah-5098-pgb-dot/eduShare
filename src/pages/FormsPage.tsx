import React, { useState, useMemo } from 'react';
import { GraduationCap } from 'lucide-react';
import { FORMS } from '../constants/appConfig';
import ResourceCard from '../components/resources/ResourceCard';
import EmptyState from '../components/common/EmptyState';
import type { PageId, Resource, Subject } from '../types';

interface FormsPageProps {
  resources: Resource[];
  subjects: Subject[];
  onPreview: (resource: Resource) => void;
  onDownload: (resource: Resource) => void;
  onNavigate: (page: PageId) => void;
}

export default function FormsPage({
  resources,
  subjects,
  onPreview,
  onDownload,
  onNavigate,
}: FormsPageProps) {
  const [selectedForm, setSelectedForm] = useState<number>(1);
  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s.name])),
    [subjects]
  );

  const formResources = useMemo(
    () => resources.filter((r) => Number(r.form) === selectedForm),
    [resources, selectedForm]
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
        <div className="flex items-center gap-2.5 mb-4">
          <GraduationCap className="w-5 h-5 text-teal-600" />
          <h2 className="font-bold text-navy-900">Koleksi Mengikut Tingkatan</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {FORMS.map((f) => {
            const count = resources.filter((r) => Number(r.form) === f).length;
            const active = selectedForm === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedForm(f)}
                className={`p-3.5 rounded-lg border text-left transition-colors ${
                  active
                    ? 'bg-navy-900 border-navy-900 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-teal-600'
                }`}
              >
                <span className="block text-sm font-bold">Tingkatan {f}</span>
                <span
                  className={`block text-xs mt-0.5 tabular-nums ${
                    active ? 'text-teal-300' : 'text-slate-500'
                  }`}
                >
                  {count} bahan tersedia
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {formResources.length === 0 ? (
        <EmptyState
          title={`Tiada bahan untuk Tingkatan ${selectedForm}`}
          description="Sumbangkan lembaran kerja, nota, atau pautan aktiviti MMI bagi tingkatan ini."
          actionLabel="Upload Bahan"
          onAction={() => onNavigate('upload')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {formResources.map((item) => (
            <ResourceCard
              key={item.id}
              resource={item}
              subjectName={subjectMap.get(item.subjectId)}
              onPreview={onPreview}
              onDownload={onDownload}
            />
          ))}
        </div>
      )}
    </div>
  );
}
