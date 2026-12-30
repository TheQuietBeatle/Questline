import React, { useState } from 'react';
import {
  Award,
  Backpack,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Code2,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Shield,
  Sparkles,
  Tent,
  X,
} from 'lucide-react';
import type { NavSection, QuickCreateKind } from '../types';
import { DesktopInstallButton } from './DesktopPwaUi';

const NAV_GROUPS: Array<{
  label: string;
  items: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    label: 'Workspace',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'calendar', label: '30-Day Calendar', icon: CalendarDays },
      { id: 'advisor', label: 'AI Advisor', icon: Sparkles },
    ],
  },
  {
    label: 'LARP Kit',
    items: [
      { id: 'characters', label: 'Characters', icon: Shield },
      { id: 'inventory', label: 'Inventory', icon: Backpack },
      { id: 'events', label: 'Events', icon: Tent },
    ],
  },
  {
    label: 'Life & Study',
    items: [
      { id: 'assignments', label: 'Assignments', icon: CheckSquare },
      { id: 'projects', label: 'Projects', icon: Code2 },
      { id: 'certificates', label: 'Certificates', icon: Award },
      { id: 'books', label: 'Books', icon: BookOpen },
    ],
  },
];

const SECTION_LABELS: Record<NavSection, { group: string; title: string }> = {
  overview: { group: 'Workspace', title: 'Overview' },
  calendar: { group: 'Workspace', title: '30-Day Calendar' },
  advisor: { group: 'Workspace', title: 'AI Advisor' },
  characters: { group: 'LARP Kit', title: 'Characters' },
  inventory: { group: 'LARP Kit', title: 'Inventory' },
  events: { group: 'LARP Kit', title: 'Events' },
  assignments: { group: 'Life & Study', title: 'Assignments' },
  projects: { group: 'Life & Study', title: 'Projects' },
  certificates: { group: 'Life & Study', title: 'Certificates' },
  books: { group: 'Life & Study', title: 'Books' },
};

const QUICK_CREATE_OPTIONS: Array<{ kind: QuickCreateKind; label: string }> = [
  { kind: 'character', label: 'New character sheet' },
  { kind: 'inventory', label: 'New gear item' },
  { kind: 'event', label: 'New event' },
  { kind: 'assignment', label: 'New assignment / project' },
  { kind: 'project', label: 'New project to build' },
  { kind: 'certificate', label: 'New certificate goal' },
  { kind: 'book', label: 'New book' },
];

export function AppShell({
  active,
  onSelect,
  onQuickCreate,
  userName,
  userPhoto,
  onSignOut,
  counts,
  children,
}: {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  onQuickCreate: (kind: QuickCreateKind) => void;
  userName: string;
  userPhoto: string;
  onSignOut: () => void;
  counts: Partial<Record<NavSection, number>>;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const current = SECTION_LABELS[active];

  const handleNav = (id: NavSection) => {
    onSelect(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white">
      <div className="h-16 px-5 flex items-center justify-between border-b border-dashed border-[#D6DCE5] shrink-0">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="text-[19px] font-bold tracking-[-0.025em] text-[#111827] font-[var(--font-display)] whitespace-nowrap shrink-0"
        >
          Questline
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 text-[#6B7280] hover:text-[#111827] rounded-lg"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto stitch-scroll px-3 py-5 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-2 text-[11px] font-medium text-[#6B7280]">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = active === item.id;
                const count = counts[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-[13px] rounded-lg transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                        : 'text-[#374151] hover:bg-[#F3F4F6] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof count === 'number' && count > 0 && (
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          isActive ? 'text-[#1D4ED8]' : 'text-[#6B7280]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-dashed border-[#D6DCE5] shrink-0 space-y-2">
        <DesktopInstallButton />
        <div className="flex items-center justify-between gap-2 px-2 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {userPhoto ? (
              <img
                src={userPhoto}
                alt={userName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-[#E2E6EC] shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-xs font-semibold flex items-center justify-center shrink-0">
                {userName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#111827] truncate">{userName}</div>
              <div className="text-[11px] text-[#6B7280]">Synced</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="p-2 text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] rounded-lg transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 border-r border-[#E2E6EC] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#111827]/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full border-r border-[#E2E6EC]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white/95 backdrop-blur-sm border-b border-[#E2E6EC] sticky top-0 z-30 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-[#374151] hover:bg-[#F3F4F6] rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#6B7280] hidden sm:inline whitespace-nowrap">
                {current.group}
              </span>
              <span className="text-[#CBD2DC] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#111827] truncate">{current.title}</span>
            </div>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New entry</span>
            </button>
            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E2E6EC] rounded-xl py-1.5 z-30">
                  {QUICK_CREATE_OPTIONS.map((opt) => (
                    <button
                      key={opt.kind}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onQuickCreate(opt.kind);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#1F2937] hover:bg-[#F3F4F6] hover:text-[#1D4ED8] transition-colors"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
