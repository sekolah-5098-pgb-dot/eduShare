import React, { useEffect, useState } from 'react';
import { X, Download, ExternalLink, FileText, Loader2 } from 'lucide-react';
import { getPreviewInfo, formatDate } from '../../utils/formatters';
import {
  isFirestoreFileUrl,
  resolveResourcePreviewUrl,
} from '../../services/resourceService';
import type { Resource } from '../../types';

interface PreviewModalProps {
  resource: Resource | null;
  subjectName?: string;
  onClose: () => void;
  onDownload: (resource: Resource) => void;
}

export default function PreviewModal({
  resource,
  subjectName,
  onClose,
  onDownload,
}: PreviewModalProps) {
  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const [resolving, setResolving] = useState(false);

  const preview = resource ? getPreviewInfo(resource) : null;
  const rawUrl = preview?.url || '';

  useEffect(() => {
    let active = true;
    if (!rawUrl) {
      setResolvedUrl('');
      setResolving(false);
      return;
    }

    if (!isFirestoreFileUrl(rawUrl)) {
      setResolvedUrl(rawUrl);
      setResolving(false);
      return;
    }

    setResolving(true);
    setResolvedUrl('');
    void resolveResourcePreviewUrl(rawUrl)
      .then((blobUrl) => {
        if (active) setResolvedUrl(blobUrl);
      })
      .catch(() => {
        if (active) setResolvedUrl('');
      })
      .finally(() => {
        if (active) setResolving(false);
      });

    return () => {
      active = false;
    };
  }, [rawUrl]);

  if (!resource || !preview) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 sm:p-6 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-navy-800 bg-navy-900 text-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-teal-300 mb-1">
              <span>{subjectName || resource.subjectId}</span>
              <span aria-hidden="true">·</span>
              <span>Tingkatan {resource.form}</span>
              <span aria-hidden="true">·</span>
              <span>{preview.label}</span>
            </div>
            <h3 className="font-bold text-base sm:text-lg leading-snug">{resource.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-navy-800 shrink-0"
            aria-label="Tutup pratonton"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50 space-y-5">
          {resolving ? (
            <div className="bg-white rounded-lg border border-slate-200 p-12 text-center">
              <Loader2 className="w-8 h-8 text-teal-600 animate-spin mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-600">
                Memuatkan pratonton fail...
              </p>
            </div>
          ) : preview.mode === 'iframe' && resolvedUrl ? (
            <div className="w-full h-[55vh] bg-white rounded-lg border border-slate-200 overflow-hidden">
              <iframe
                src={resolvedUrl}
                title={resource.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : preview.mode === 'image' && resolvedUrl ? (
            <div className="flex justify-center bg-white rounded-lg border border-slate-200 p-4">
              <img
                src={resolvedUrl}
                alt={resource.title}
                referrerPolicy="no-referrer"
                className="max-h-[55vh] object-contain rounded"
              />
            </div>
          ) : preview.mode === 'video' && resolvedUrl ? (
            <div className="bg-black rounded-lg overflow-hidden">
              <video src={resolvedUrl} controls className="w-full max-h-[55vh]" />
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-slate-200 p-8 text-center">
              <div className="w-12 h-12 rounded-lg bg-navy-50 text-navy-800 flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <h4 className="font-semibold text-slate-900 mb-1">
                Pratonton Terus Tidak Tersedia untuk Format Ini
              </h4>
              <p className="text-sm text-slate-600 max-w-md mx-auto mb-4">
                Fail dokumen seperti DOCX, PPTX, XLSX atau pautan interaktif perlu dimuat turun atau
                dibuka dalam tab baharu.
              </p>
              <button
                type="button"
                onClick={() => onDownload(resource)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Buka / Muat Turun Bahan</span>
              </button>
            </div>
          )}

          <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2 text-sm">
            <p className="font-semibold text-slate-900">Penerangan Bahan</p>
            <p className="text-slate-600 leading-relaxed">{resource.description}</p>
            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Penyumbang: {resource.ownerName}</span>
              <span aria-hidden="true">·</span>
              <span>{resource.category}</span>
              <span aria-hidden="true">·</span>
              <span>{resource.resourceType}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatDate(resource.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => onDownload(resource)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Muat Turun / Buka</span>
          </button>
        </div>
      </div>
    </div>
  );
}
