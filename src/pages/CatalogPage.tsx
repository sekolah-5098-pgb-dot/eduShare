import React, { useMemo, useState } from 'react';
import ResourceFilters from '../components/resources/ResourceFilters';
import ResourceCard from '../components/resources/ResourceCard';
import EmptyState from '../components/common/EmptyState';
import LoadingState from '../components/common/LoadingState';
import type { CatalogFilters, Resource, Subject } from '../types';

const PAGE_SIZE = 9;

interface CatalogPageProps {
  resources: Resource[];
  subjects: Subject[];
  loading: boolean;
  filters: CatalogFilters;
  onFilterChange: (field: keyof CatalogFilters, value: string) => void;
  onResetFilters: () => void;
  onPreview: (resource: Resource) => void;
  onDownload: (resource: Resource) => void;
  hasMoreServer: boolean;
  onLoadMoreServer: () => void;
}

export default function CatalogPage({
  resources,
  subjects,
  loading,
  filters,
  onFilterChange,
  onResetFilters,
  onPreview,
  onDownload,
  hasMoreServer,
  onLoadMoreServer,
}: CatalogPageProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s.name])),
    [subjects]
  );

  const filtered = useMemo(() => {
    const kw = filters.keyword.trim().toLowerCase();
    return resources.filter((item) => {
      if (filters.subjectId && item.subjectId !== filters.subjectId) return false;
      if (filters.form && String(item.form) !== String(filters.form)) return false;
      if (filters.category && item.category !== filters.category) return false;
      if (filters.resourceType && item.resourceType !== filters.resourceType) return false;
      if (kw) {
        const subjectName = (subjectMap.get(item.subjectId) || '').toLowerCase();
        const hay =
          `${item.title} ${item.description} ${item.ownerName} ${subjectName}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [resources, filters, subjectMap]);

  const paginatedItems = filtered.slice(0, visibleCount);
  const canShowMoreLocal = visibleCount < filtered.length;

  return (
    <div>
      <ResourceFilters
        filters={filters}
        subjects={subjects}
        onChange={(field, val) => {
          setVisibleCount(PAGE_SIZE);
          onFilterChange(field, val);
        }}
        onReset={() => {
          setVisibleCount(PAGE_SIZE);
          onResetFilters();
        }}
      />

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-600 tabular-nums">
          Menunjukkan <span className="font-bold text-navy-900">{paginatedItems.length}</span>{' '}
          daripada <span className="font-bold text-navy-900">{filtered.length}</span> bahan
        </p>
      </div>

      {loading ? (
        <LoadingState message="Memuatkan katalog bahan MMI..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Tiada bahan sepadan dengan tapisan"
          description="Sila tukar kata kunci atau set semula tapisan untuk melihat bahan yang tersedia."
          actionLabel="Set Semula Tapisan"
          onAction={onResetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {paginatedItems.map((item) => (
              <ResourceCard
                key={item.id}
                resource={item}
                subjectName={subjectMap.get(item.subjectId)}
                onPreview={onPreview}
                onDownload={onDownload}
              />
            ))}
          </div>

          {(canShowMoreLocal || hasMoreServer) && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  if (canShowMoreLocal) {
                    setVisibleCount((prev) => prev + PAGE_SIZE);
                  } else if (hasMoreServer) {
                    onLoadMoreServer();
                  }
                }}
                className="px-6 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors"
              >
                Muat Lebih Banyak Bahan
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
