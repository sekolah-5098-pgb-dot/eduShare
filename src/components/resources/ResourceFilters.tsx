import React from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { CATEGORIES, FORMS, RESOURCE_TYPES } from '../../constants/appConfig';
import type { CatalogFilters, Subject } from '../../types';

interface ResourceFiltersProps {
  filters: CatalogFilters;
  subjects: Subject[];
  onChange: (field: keyof CatalogFilters, value: string) => void;
  onReset: () => void;
}

export default function ResourceFilters({
  filters,
  subjects,
  onChange,
  onReset,
}: ResourceFiltersProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 mb-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="sm:col-span-2">
          <label
            htmlFor="filter-keyword"
            className="block text-xs font-semibold text-slate-600 mb-1.5"
          >
            Kata Kunci
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="filter-keyword"
              type="text"
              value={filters.keyword}
              onChange={(e) => onChange('keyword', e.target.value)}
              placeholder="Cari tajuk, topik, penyumbang..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-subject"
            className="block text-xs font-semibold text-slate-600 mb-1.5"
          >
            Mata Pelajaran
          </label>
          <select
            id="filter-subject"
            value={filters.subjectId}
            onChange={(e) => onChange('subjectId', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Semua Subjek</option>
            {subjects
              .filter((s) => s.active !== false)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-form"
            className="block text-xs font-semibold text-slate-600 mb-1.5"
          >
            Tingkatan
          </label>
          <select
            id="filter-form"
            value={filters.form}
            onChange={(e) => onChange('form', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Semua Tingkatan</option>
            {FORMS.map((f) => (
              <option key={f} value={String(f)}>
                Tingkatan {f}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-category"
            className="block text-xs font-semibold text-slate-600 mb-1.5"
          >
            Kategori
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => onChange('category', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Semua Kategori</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-type"
            className="block text-xs font-semibold text-slate-600 mb-1.5"
          >
            Jenis Bahan
          </label>
          <div className="flex gap-2">
            <select
              id="filter-type"
              value={filters.resourceType}
              onChange={(e) => onChange('resourceType', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="">Semua Jenis</option>
              {RESOURCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onReset}
              title="Set semula tapisan"
              aria-label="Set semula tapisan"
              className="p-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
