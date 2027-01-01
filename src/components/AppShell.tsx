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
  Monitor,
  Moon,
  Plus,
  Shield,
  Sparkles,
  Sun,
  Tent,
  X,
} from 'lucide-react';
import type { NavSection, QuickCreateKind } from '../types';
import { useTheme, type ThemeChoice } from '../lib/useTheme';
import { BrandLockup, BrandMark } from './Brand';
import { DesktopInstallButton } from './DesktopPwaUi';

const NAV_GROUPS: Array<{
  label: string;
  items: Array<{
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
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

const THEME_OPTIONS: Array<{
  value: ThemeChoice;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: 'light', label: 'Light theme', icon: Sun },
  { value: 'dark', label: 'Dark theme', icon: Moon },
  { value: 'system', label: 'Match system theme', icon: Monitor },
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
  const { choice: theme, setChoice: setTheme } = useTheme();
  const current = SECTION_LABELS[active];

  const handleNav = (id: NavSection) => {
    onSelect(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-shell text-shell-text">
      <div className="h-16 pl-5 pr-3 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          aria-label="Questline, go to overview"
          className="text-white rounded-md focus-visible:outline-thread"
        >
          <BrandLockup className="h-[26px] w-auto" />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-2.5 text-shell-text hover:text-white rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto stitch-scroll-shell py-4 pr-3">
        {/* The thread runs past every section; the needle marks where you are. */}
        <div className="relative space-y-6">
          <span
            className="stitch-y absolute left-[19px] inset-y-0 text-shell-line"
            aria-hidden="true"
          />
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="pl-9">
              <div className="px-3 mb-1.5 text-xs font-medium text-shell-faint">{group.label}</div>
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
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative w-full flex items-center justify-between gap-2.5 px-3 py-2 text-sm rounded-lg transition-colors whitespace-nowrap focus-visible:outline-thread ${
                        isActive
                          ? 'bg-shell-raised text-white font-semibold'
                          : 'hover:bg-shell-raised/60 hover:text-white font-medium'
                      }`}
                    >
                      {isActive && (
                        <span
                          className="absolute -left-[25px] top-1/2 -translate-y-1/2 w-4 h-6 bg-shell flex items-center justify-center"
                          aria-hidden="true"
                        >
                          <span className="needle w-3 h-[22px]" />
                        </span>
                      )}
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof count === 'number' && count > 0 && (
                        <span
                          className={`text-xs tabular-nums ${isActive ? 'text-white' : 'text-shell-faint'}`}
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
        </div>
      </nav>

      <div className="p-3 border-t border-shell-line shrink-0 space-y-2">
        <DesktopInstallButton />
        <div className="flex items-center justify-between gap-2 px-2 pt-1">
          <span className="text-xs text-shell-faint">Theme</span>
          <div className="flex items-center gap-0.5">
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
                aria-pressed={theme === value}
                aria-label={label}
                title={label}
                className={`p-2 rounded-md transition-colors focus-visible:outline-thread ${
                  theme === value
                    ? 'bg-shell-raised text-white'
                    : 'text-shell-faint hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 px-2 pb-1">
          <div className="flex items-center gap-2.5 min-w-0">
            {userPhoto ? (
              <img
                src={userPhoto}
                alt=""
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-thread text-[#14213A] text-sm font-bold flex items-center justify-center shrink-0">
                {userName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="text-sm font-semibold text-white truncate">{userName}</div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="p-2 text-shell-faint hover:text-white hover:bg-shell-raised rounded-lg transition-colors shrink-0 focus-visible:outline-thread"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-scrim" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-canvas border-b border-line sticky top-0 z-30 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-body hover:bg-subtle rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <BrandMark className="lg:hidden w-6 h-6 text-accent shrink-0" />
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-faint hidden sm:inline whitespace-nowrap">{current.group}</span>
              <span className="text-line-strong hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-ink truncate">{current.title}</span>
            </div>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-on-accent bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New entry</span>
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-60 bg-surface border border-line-strong rounded-xl p-1.5 z-30 shadow-[0_12px_32px_-12px_rgb(10_17_32/0.35)]">
                  {QUICK_CREATE_OPTIONS.map((opt) => (
                    <button
                      key={opt.kind}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onQuickCreate(opt.kind);
                      }}
                      className="w-full text-left px-3 py-2 text-sm font-medium text-body rounded-md hover:bg-accent-soft hover:text-accent transition-colors"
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
