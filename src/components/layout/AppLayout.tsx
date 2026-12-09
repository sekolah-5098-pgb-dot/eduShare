import React, { useState, type ReactNode } from 'react';
import Sidebar, { NAV_ITEMS } from './Sidebar';
import Header from './Header';
import MobileNav from './MobileNav';
import StatusBanner from '../common/StatusBanner';
import type { PageId } from '../../types';

interface AppLayoutProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: ReactNode;
}

export default function AppLayout({ activePage, onNavigate, children }: AppLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage);
  const pageTitle = currentNav ? currentNav.label : 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <Sidebar activePage={activePage} onNavigate={onNavigate} />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <Header title={pageTitle} onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          <StatusBanner />
          {children}
        </main>
      </div>

      <MobileNav
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        activePage={activePage}
        onNavigate={onNavigate}
      />
    </div>
  );
}
