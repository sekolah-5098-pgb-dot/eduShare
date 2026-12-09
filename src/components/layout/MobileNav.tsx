import React from 'react';
import { X } from 'lucide-react';
import { NAV_ITEMS } from './Sidebar';
import { APP_NAME } from '../../constants/appConfig';
import BrandLogo from '../common/BrandLogo';
import type { PageId } from '../../types';

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

export default function MobileNav({
  isOpen,
  onClose,
  activePage,
  onNavigate,
}: MobileNavProps) {
  const quickItems = NAV_ITEMS.slice(0, 5);

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60" onClick={onClose} />
          <div className="relative w-72 max-w-[85vw] bg-navy-900 text-white h-full flex flex-col z-10">
            <div className="flex items-center justify-between px-5 h-16 border-b border-navy-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-white p-0.5 flex items-center justify-center shrink-0">
                  <BrandLogo className="w-7 h-7" />
                </div>
                <span className="font-bold text-sm truncate normal-case">{APP_NAME}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-slate-300 hover:text-white"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Menu Mudah Alih">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onClose();
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-teal-600 text-white' : 'text-slate-300 hover:bg-navy-800'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 flex justify-around py-1.5 px-1"
        aria-label="Navigasi Bawah"
      >
        {quickItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center px-2 py-1 rounded-lg text-[11px] font-medium min-h-[44px] ${
                active ? 'text-teal-700' : 'text-slate-500'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${active ? 'text-teal-600' : ''}`} />
              <span className="truncate max-w-[68px]">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
