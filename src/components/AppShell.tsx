import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarDays,
  CalendarClock,
  CheckSquare,
  Code2,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Plus,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { NavSection, QuickCreateKind } from '../types';
import { useTheme, type ThemeChoice } from '../lib/useTheme';
import { BrandLockup, BrandMark, BrandPaths } from './Brand';
import { Glass, SlidingHighlight } from './Glass';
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
    label: 'Study',
    items: [
      { id: 'assignments', label: 'Assignments', icon: CheckSquare },
      { id: 'certificates', label: 'Certificates', icon: Award },
      { id: 'books', label: 'Books', icon: BookOpen },
    ],
  },
  {
    label: 'Career',
    items: [
      { id: 'projects', label: 'Projects', icon: Code2 },
      { id: 'events', label: 'Events', icon: CalendarClock },
    ],
  },
];

const SECTION_LABELS: Record<NavSection, { group: string; title: string }> = {
  overview: { group: 'Workspace', title: 'Overview' },
  calendar: { group: 'Workspace', title: '30-Day Calendar' },
  advisor: { group: 'Workspace', title: 'AI Advisor' },
  events: { group: 'Career', title: 'Events' },
  assignments: { group: 'Study', title: 'Assignments' },
  projects: { group: 'Career', title: 'Projects' },
  certificates: { group: 'Study', title: 'Certificates' },
  books: { group: 'Study', title: 'Books' },
};

const QUICK_CREATE_OPTIONS: Array<{ kind: QuickCreateKind; label: string }> = [
  { kind: 'event', label: 'New event' },
  { kind: 'assignment', label: 'New assignment' },
  { kind: 'project', label: 'New project' },
  { kind: 'certificate', label: 'New certificate' },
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
    <div className="flex flex-col h-full text-body">
      <div className="h-16 pl-5 pr-3 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          aria-label="Questline, go to overview"
          className="text-ink rounded-md"
        >
          <BrandLockup className="h-[26px] w-auto" />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-2.5 text-body hover:text-ink rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto stitch-scroll py-4 pr-3">
        {/* The thread runs past every section; the needle marks where you are. */}
        <div className="relative space-y-6">
          <span
            className="stitch-y absolute left-[19px] inset-y-0 text-ink/25"
            aria-hidden="true"
          />
          <SlidingHighlight
            watch={active}
            className="rounded-xl bg-ink/[0.09] before:absolute before:-left-[23px] before:top-1/2 before:-translate-y-1/2 before:w-3 before:h-[22px] before:bg-thread before:[clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]"
          />
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="pl-9">
              <div className="px-3 mb-1.5 text-xs font-medium text-muted">{group.label}</div>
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
                      data-active={isActive}
                      className={`relative w-full flex items-center justify-between gap-2.5 px-3 py-2 text-sm rounded-xl transition-colors whitespace-nowrap ${
                        isActive
                          ? 'text-ink font-semibold'
                          : 'hover:bg-ink/5 hover:text-ink font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof count === 'number' && count > 0 && (
                        <span
                          className={`text-xs tabular-nums ${isActive ? 'text-ink' : 'text-muted'}`}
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

      <div className="p-3 border-t border-ink/10 shrink-0 space-y-2">
        <DesktopInstallButton />
        <div className="flex items-center justify-between gap-2 px-2 pt-1">
          <span className="text-xs text-muted">Theme</span>
          <div className="flex items-center gap-0.5">
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
                aria-pressed={theme === value}
                aria-label={label}
                title={label}
                className={`p-2 rounded-md transition-colors ${
                  theme === value ? 'bg-ink/10 text-ink' : 'text-muted hover:text-ink'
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
            <div className="text-sm font-semibold text-ink truncate">{userName}</div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="p-2 text-muted hover:text-ink hover:bg-ink/5 rounded-lg transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <Backdrop />

      {/* Desktop sidebar */}
      <Glass
        as="aside"
        className="hidden lg:block fixed z-40 left-3 inset-y-3 w-[236px] rounded-[26px] overflow-hidden"
      >
        {sidebarContent}
      </Glass>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-scrim" onClick={() => setMobileOpen(false)} />
          <Glass
            as="aside"
            thick
            className="absolute left-2 inset-y-2 w-[280px] max-w-[85vw] rounded-[28px] overflow-hidden"
          >
            {sidebarContent}
          </Glass>
        </div>
      )}

      {/* Main area */}
      <div className="lg:pl-[248px] min-w-0 flex flex-col">
        {/* The header itself is empty space: only its controls are glass, and the page scrolls under them. */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 pointer-events-none">
          <Glass className="pointer-events-auto h-11 rounded-full flex items-center gap-2 min-w-0 pl-1.5 pr-4 lg:pl-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden w-9 h-9 flex items-center justify-center text-ink rounded-full press"
            >
              <Menu className="w-5 h-5" />
            </button>
            <BrandMark className="lg:hidden w-5 h-5 text-accent shrink-0" />
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-muted hidden sm:inline whitespace-nowrap">{current.group}</span>
              <span className="text-faint hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-ink truncate">{current.title}</span>
            </div>
          </Glass>

          <div className="relative shrink-0 pointer-events-auto">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="glass-accent h-11 inline-flex items-center gap-1.5 pl-4 pr-5 text-sm font-semibold text-on-accent rounded-full press whitespace-nowrap"
            >
              <Plus
                className={`w-4 h-4 transition-transform duration-300 ease-glass ${menuOpen ? 'rotate-45' : ''}`}
              />
              <span>New entry</span>
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
                <Glass
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-[22px] p-2 z-30 origin-top-right animate-menu"
                >
                  {QUICK_CREATE_OPTIONS.map((opt) => (
                    <button
                      key={opt.kind}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onQuickCreate(opt.kind);
                      }}
                      className="w-full text-left px-3.5 py-2.5 text-sm font-medium text-ink rounded-[14px] hover:bg-ink/[0.08] transition-colors"
                    >
                      {opt.label}
                    </button>
                  ))}
                </Glass>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}

/** A huge, flat Questline mark behind everything. It gives the sidebar glass something to bend. Hidden where there is no sidebar, because text would sit straight on it. */
function Backdrop() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-canvas" aria-hidden="true">
      <svg
        viewBox="90 90 328 328"
        className="hidden lg:block absolute -left-[250px] bottom-[-90px] w-[620px] h-[620px]"
      >
        <BrandPaths ring="var(--color-backdrop-ring)" needle="var(--color-backdrop-needle)" />
      </svg>
    </div>
  );
}
