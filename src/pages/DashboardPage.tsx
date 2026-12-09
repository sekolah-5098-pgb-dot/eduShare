import React, { useState } from 'react';
import {
  Search,
  BookOpen,
  Download,
  Layers,
  Laptop,
  ArrowRight,
  UploadCloud,
} from 'lucide-react';
import { FORMS } from '../constants/appConfig';
import ResourceCard from '../components/resources/ResourceCard';
import EmptyState from '../components/common/EmptyState';
import type {
  AnalyticsSummaryData,
  CatalogFilters,
  PageId,
  Resource,
  Subject,
} from '../types';

interface DashboardPageProps {
  resources: Resource[];
  subjects: Subject[];
  analytics: AnalyticsSummaryData;
  onNavigate: (page: PageId) => void;
  onQuickFilter: (partial: Partial<CatalogFilters>) => void;
  onPreview: (resource: Resource) => void;
  onDownload: (resource: Resource) => void;
}

export default function DashboardPage({
  resources,
  subjects,
  analytics,
  onNavigate,
  onQuickFilter,
  onPreview,
  onDownload,
}: DashboardPageProps) {
  const [heroSearch, setHeroSearch] = useState('');

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const latestResources = resources.slice(0, 6);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickFilter({ keyword: heroSearch });
  };

  return (
    <div className="space-y-8">
      {/* Hero Carian Utama */}
      <section className="rounded-2xl bg-gradient-to-br from-[#061121] via-[#0B1E38] to-[#083A3E] text-white p-6 sm:p-9 border border-navy-800">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-teal-300 tracking-wide mb-3">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Pusat Sumber Instruksional Guru SMK Bukit Baru</span>
          </p>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-3">
            Pusat Perkongsian Bahan <span className="text-teal-400">MMI</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-6">
            Sistem pengurusan bahan pengajaran tersusun untuk guru mencari, menyumbang, dan memuat
            turun latihan kendiri bagi kelas relief Tingkatan 1 hingga 5.
          </p>

          <form onSubmit={handleHeroSearch} className="space-y-3">
            <div className="relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Cari topik, tingkatan, atau kata kunci (cth: Tatabahasa)..."
                className="w-full pl-12 pr-4 py-3.5 rounded-xl text-slate-900 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm tracking-wide transition-colors"
            >
              <span>Cari Bahan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <UploadCloud className="w-4 h-4 text-teal-300" />
              <span>Sumbang Bahan Baharu</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-transparent hover:bg-white/10 border border-white/15 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <span>Teroka Semua Katalog</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Baris KPI Statistik */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Statistik Ringkas">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Jumlah Bahan</span>
            <Layers className="w-4 h-4 text-navy-700" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-navy-900 tabular-nums">
            {analytics.totalResources}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Jumlah Muat Turun</span>
            <Download className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-navy-900 tabular-nums">
            {analytics.totalDownloads}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Bahan Digital</span>
            <Laptop className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-navy-900 tabular-nums">
            {analytics.digitalCount}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Subjek Aktif</span>
            <BookOpen className="w-4 h-4 text-navy-700" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-navy-900 tabular-nums">
            {subjects.filter((s) => s.active !== false).length}
          </p>
        </div>
      </section>

      {/* Kategori Pantas Tingkatan & Mata Pelajaran */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-navy-900">Pilih Mengikut Tingkatan</h3>
            <button
              type="button"
              onClick={() => onNavigate('forms')}
              className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
            >
              Lihat semua
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {FORMS.map((formNum) => {
              const count = resources.filter((r) => Number(r.form) === formNum).length;
              return (
                <button
                  key={formNum}
                  type="button"
                  onClick={() => onQuickFilter({ form: String(formNum) })}
                  className="p-3 rounded-lg border border-slate-200 hover:border-teal-600 hover:bg-teal-50 text-center transition-colors"
                >
                  <span className="block text-sm font-bold text-navy-900">T{formNum}</span>
                  <span className="block text-xs text-slate-500 tabular-nums">{count} bahan</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-navy-900">Mata Pelajaran Utama</h3>
            <button
              type="button"
              onClick={() => onNavigate('subjects')}
              className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
            >
              Urus subjek
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {subjects
              .filter((s) => s.active !== false)
              .slice(0, 10)
              .map((subj) => (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => onQuickFilter({ subjectId: subj.id })}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-teal-600 hover:border-teal-600 hover:text-white text-navy-900 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {subj.name}
                </button>
              ))}
          </div>
        </div>
      </section>

      {/* Bahan MMI Terkini */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-navy-900">Bahan MMI Terkini</h3>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline whitespace-nowrap"
          >
            <span>Semua bahan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {latestResources.length === 0 ? (
          <EmptyState
            title="Belum ada bahan diterbitkan"
            description="Jadilah guru pertama yang menyumbang bahan MMI ke pusat sumber ini."
            actionLabel="Upload Bahan Pertama"
            onAction={() => onNavigate('upload')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {latestResources.map((item) => (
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
      </section>
    </div>
  );
}
