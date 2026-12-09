import React from 'react';
import { BarChart3, Download, Layers, Laptop, BookMarked, Award } from 'lucide-react';
import type { AnalyticsSummaryData } from '../types';

interface AnalyticsPageProps {
  analytics: AnalyticsSummaryData;
}

export default function AnalyticsPage({ analytics }: AnalyticsPageProps) {
  const maxSubjectCount = Math.max(...analytics.bySubject.map((s) => s.count), 1);
  const maxFormCount = Math.max(...analytics.byForm.map((f) => f.count), 1);
  const totalDigitalSplit = analytics.digitalCount + analytics.nonDigitalCount || 1;
  const digitalPercent = Math.round((analytics.digitalCount / totalDigitalSplit) * 100);
  const nonDigitalPercent = 100 - digitalPercent;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Jumlah Bahan Diterbitkan</span>
            <Layers className="w-5 h-5 text-navy-700" />
          </div>
          <p className="text-3xl font-extrabold text-navy-900 tabular-nums">
            {analytics.totalResources}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">
              Jumlah Keseluruhan Muat Turun
            </span>
            <Download className="w-5 h-5 text-teal-600" />
          </div>
          <p className="text-3xl font-extrabold text-navy-900 tabular-nums">
            {analytics.totalDownloads}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Guru Penyumbang Aktif</span>
            <Award className="w-5 h-5 text-teal-600" />
          </div>
          <p className="text-3xl font-extrabold text-navy-900 tabular-nums">
            {analytics.topContributors.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <Laptop className="w-5 h-5 text-teal-600" />
            <h3 className="font-bold text-navy-900">Digital berbanding Bukan Digital</h3>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm font-medium mb-1.5 tabular-nums">
                <span className="text-slate-700">Digital ({analytics.digitalCount})</span>
                <span className="text-teal-700 font-bold">{digitalPercent}%</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-3 bg-teal-600 rounded-full"
                  style={{ width: `${digitalPercent}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm font-medium mb-1.5 tabular-nums">
                <span className="text-slate-700">Bukan Digital ({analytics.nonDigitalCount})</span>
                <span className="text-navy-900 font-bold">{nonDigitalPercent}%</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-3 bg-navy-800 rounded-full"
                  style={{ width: `${nonDigitalPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <BarChart3 className="w-5 h-5 text-navy-800" />
            <h3 className="font-bold text-navy-900">Taburan Mengikut Tingkatan</h3>
          </div>

          <div className="space-y-3">
            {analytics.byForm.map((item) => {
              const pct = Math.round((item.count / maxFormCount) * 100);
              return (
                <div key={item.form} className="flex items-center gap-3">
                  <span className="w-24 text-xs font-semibold text-slate-700 shrink-0">
                    {item.label}
                  </span>
                  <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-3 bg-teal-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-8 text-right text-xs font-bold text-navy-900 tabular-nums">
                    {item.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <BookMarked className="w-5 h-5 text-teal-600" />
            <h3 className="font-bold text-navy-900">Bahan Mengikut Mata Pelajaran</h3>
          </div>
          {analytics.bySubject.length === 0 ? (
            <p className="text-sm text-slate-500">Tiada data direkodkan lagi.</p>
          ) : (
            <div className="space-y-3">
              {analytics.bySubject.map((subj) => {
                const pct = Math.round((subj.count / maxSubjectCount) * 100);
                return (
                  <div key={subj.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold tabular-nums">
                      <span className="text-slate-700">{subj.name}</span>
                      <span className="text-navy-900">{subj.count} bahan</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-2.5 bg-navy-800 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <Award className="w-5 h-5 text-navy-800" />
            <h3 className="font-bold text-navy-900">Sumbangan Guru</h3>
          </div>
          {analytics.topContributors.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada sumbangan guru direkodkan.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 font-semibold">Nama Guru</th>
                    <th className="py-2 font-semibold text-right">Bahan</th>
                    <th className="py-2 font-semibold text-right">Muat Turun</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.topContributors.map((c, idx) => (
                    <tr key={`${c.name}-${idx}`} className="hover:bg-slate-50">
                      <td className="py-2.5 font-medium text-slate-800">{c.name}</td>
                      <td className="py-2.5 text-right font-bold text-navy-900 tabular-nums">
                        {c.count}
                      </td>
                      <td className="py-2.5 text-right text-teal-700 font-semibold tabular-nums">
                        {c.downloads}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
