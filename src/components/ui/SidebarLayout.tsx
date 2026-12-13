import React, { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  School,
  Users,
  X,
} from 'lucide-react';
import { useLMS } from '../../context/LMSContext';
import { Role } from '../../types/lms';
import { ROLE_LABELS } from '../../utils/lmsHelpers';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

export function getNavItemsForRole(role: Role, pendingGradingCount = 0): NavItem[] {
  switch (role) {
    case 'admin':
      return [
        { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
        { id: 'dosen', label: 'Manajemen Dosen', icon: GraduationCap },
        { id: 'mahasiswa', label: 'Manajemen Mahasiswa', icon: Users },
        { id: 'courses', label: 'Mata Kuliah', icon: BookOpen },
        { id: 'classes', label: 'Manajemen Kelas', icon: School },
        { id: 'activity', label: 'Monitoring Aktivitas', icon: Activity },
      ];
    case 'dosen':
      return [
        { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
        { id: 'classes', label: 'Kelas & Materi', icon: School },
        {
          id: 'grading',
          label: 'Penilaian Tugas',
          icon: ClipboardCheck,
          badgeCount: pendingGradingCount,
        },
      ];
    case 'mahasiswa':
      return [
        { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
        { id: 'classes', label: 'Kelas Saya', icon: BookOpen },
        { id: 'grades', label: 'Rekap Nilai', icon: Award },
      ];
    case 'pimpinan':
      return [
        { id: 'dashboard', label: 'Laporan Pembelajaran', icon: BarChart3 },
      ];
  }
}

interface SidebarLayoutProps {
  activeNav: string;
  onSelectNav: (id: string) => void;
  breadcrumb: string;
  pendingGradingCount?: number;
  children: React.ReactNode;
}

export function SidebarLayout({
  activeNav,
  onSelectNav,
  breadcrumb,
  pendingGradingCount = 0,
  children,
}: SidebarLayoutProps) {
  const { currentUser, logout, resetDemoData } = useLMS();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!currentUser) return null;

  const navItems = getNavItemsForRole(currentUser.role, pendingGradingCount);

  const initials = currentUser.name
    .split(' ')
    .filter((p) => !p.includes('.'))
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const handleNavClick = (id: string) => {
    onSelectNav(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="flex items-center justify-between px-6 h-16 border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
        >
          Akademi Nusantara
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Tutup menu navigasi"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-slate-100">
        <div className="flex items-center gap-3 px-2">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
            {initials || 'AN'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">{currentUser.name}</p>
            <p className="text-xs text-slate-500 truncate">
              {ROLE_LABELS[currentUser.role]}
              {currentUser.nim ? ` · ${currentUser.nim}` : ''}
              {currentUser.nidn ? ` · ${currentUser.nidn}` : ''}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navigasi Utama">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span className="font-mono text-xs font-semibold tabular-nums text-amber-700">
                  {item.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 space-y-1 shrink-0">
        <button
          type="button"
          onClick={resetDemoData}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4 shrink-0 text-slate-400" />
          <span>Reset Data Demo</span>
        </button>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-50 lg:hidden bg-slate-900/40 backdrop-blur-[1px]"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-sm">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                {ROLE_LABELS[currentUser.role]}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {breadcrumb}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap">
              Semester Ganjil 2026/2027
            </span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Ganti Akun</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
