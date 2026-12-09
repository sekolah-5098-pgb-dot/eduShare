import React from 'react';
import {
  Eye,
  Download,
  ExternalLink,
  CloudDownload,
  CheckCircle2,
  WifiOff,
  Edit3,
  Trash2,
} from 'lucide-react';
import { formatDate, getFileExtension } from '../../utils/formatters';
import { useOffline } from '../../context/OfflineContext';
import type { Resource } from '../../types';

interface ResourceCardProps {
  resource: Resource;
  subjectName?: string;
  onPreview: (resource: Resource) => void;
  onDownload: (resource: Resource) => void;
  isOwner?: boolean;
  onEdit?: (resource: Resource) => void;
  onDelete?: (resource: Resource) => void;
}

export default function ResourceCard({
  resource,
  subjectName,
  onPreview,
  onDownload,
  isOwner = false,
  onEdit,
  onDelete,
}: ResourceCardProps) {
  const { isOnline, isFileCached, toggleOfflineFile, cachingUrl } = useOffline();

  const fileExt =
    getFileExtension(resource.fileName || resource.fileUrl || resource.externalUrl) ||
    (resource.externalUrl ? 'PAUTAN' : 'FAIL');

  const hasDirectFile = Boolean(resource.fileUrl);
  const supportsOfflineCache =
    hasDirectFile && !resource.fileUrl.includes('drive.google.com');
  const cachedOffline = supportsOfflineCache && isFileCached(resource.fileUrl);
  const unavailableOffline = !isOnline && !cachedOffline;

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors flex flex-col justify-between">
      <div>
        {/* Kicker metadata bersih tanpa pil */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {resource.isDemo && (
              <>
                <span className="font-mono font-semibold text-amber-700">DEMO</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="font-semibold text-navy-900 truncate">
              {subjectName || resource.subjectId}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-teal-700 font-medium whitespace-nowrap">
              Tingkatan {resource.form}
            </span>
          </div>
          <span className="font-mono text-[11px] font-medium text-slate-500 shrink-0">
            {fileExt}
          </span>
        </div>

        <h3 className="font-bold text-slate-900 text-base leading-snug mb-2 line-clamp-2">
          {resource.title}
        </h3>

        <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 mb-4">
          {resource.description}
        </p>

        <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
          <span>{resource.category}</span>
          <span aria-hidden="true">·</span>
          <span>{resource.resourceType}</span>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate max-w-[60%] text-slate-700 font-medium">
            {resource.ownerName}
          </span>
          <span className="tabular-nums shrink-0">{formatDate(resource.createdAt)}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPreview(resource)}
            disabled={unavailableOffline}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={() => onDownload(resource)}
            disabled={unavailableOffline}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:bg-slate-300 whitespace-nowrap"
          >
            {resource.fileUrl ? (
              <Download className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{resource.fileUrl ? 'Muat Turun' : 'Buka'}</span>
            <span className="tabular-nums opacity-90">({resource.downloadCount || 0})</span>
          </button>
        </div>

        {supportsOfflineCache && (
          <button
            type="button"
            onClick={() => toggleOfflineFile(resource.fileUrl)}
            disabled={!isOnline && !cachedOffline}
            className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              cachedOffline
                ? 'bg-teal-50 text-teal-700 border border-teal-200'
                : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {cachingUrl === resource.fileUrl ? (
              <span>Menyimpan fail...</span>
            ) : cachedOffline ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Tersimpan Offline (Klik untuk buang)</span>
              </>
            ) : (
              <>
                <CloudDownload className="w-3.5 h-3.5 shrink-0" />
                <span>Simpan untuk Akses Offline</span>
              </>
            )}
          </button>
        )}

        {unavailableOffline && (
          <p className="flex items-center gap-1.5 text-[11px] text-amber-700 font-medium">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>Belum dicache; perlukan sambungan internet.</span>
          </p>
        )}

        {isOwner && onEdit && onDelete && (
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onEdit(resource)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-50 text-navy-900 text-xs font-semibold hover:bg-navy-100"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(resource)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Padam</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
