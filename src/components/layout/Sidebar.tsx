import React from 'react';
import {
  LayoutDashboard,
  Library,
  BookOpen,
  GraduationCap,
  UploadCloud,
  FolderHeart,
  BarChart3,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { APP_NAME } from '../../constants/appConfig';
import BrandLogo from '../common/BrandLogo';
import type { PageId } from '../../types';

export interface NavItem {
  id: PageId;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'catalog', label: 'Katalog Bahan', icon: Library },
  { id: 'subjects', label: 'Mata Pelajaran', icon: BookOpen },
  { id: 'forms', label: 'Tingkatan 1 - 5', icon: GraduationCap },
  { id: 'upload', label: 'Upload Bahan', icon: UploadCloud },
  { id: 'my-resources', label: 'Bahan Saya', icon: FolderHeart },
  { id: 'analytics', label: 'Analitik', icon: BarChart3 },
];

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

export default function Sidebar({ activePage, onNavigate }: SidebarProps) {
  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-navy-900 text-white border-r border-navy-800">
      <div className="flex items-center gap-3 px-5 h-16 border-b border-navy-800">
        <div className="w-10 h-10 rounded-lg bg-white p-0.5 flex items-center justify-center shrink-0">
          <BrandLogo className="w-9 h-9" />
        </div>
        <div className="min-w-0">
          <span className="block font-bold text-sm tracking-tight text-white whitespace-nowrap truncate normal-case">
            {APP_NAME}
          </span>
          <span className="block text-[11px] text-teal-300 whitespace-nowrap truncate">
            SMK Bukit Baru
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Navigasi Utama">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-300 hover:bg-navy-800 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 m-3 rounded-lg bg-navy-800/80 border border-navy-700 text-xs text-slate-300">
        <div className="flex items-center gap-2 text-teal-300 font-semibold mb-1">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Standard MMI KPM</span>
        </div>
        <p className="leading-relaxed text-slate-300">
          Bahan pengajaran kendiri untuk guru ganti apabila guru subjek tidak hadir.
        </p>
      </div>
    </aside>
  );
}
