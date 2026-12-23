import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { CalendarDays, Check, Database, Home, ListChecks, Save, User } from 'lucide-react';
import { useHabitStore } from '../store/useHabitStore';
import { ThemeSegmentedControl } from './ThemeToggle';

const NAV_ITEMS = [
  { to: '/', label: 'Beranda', icon: Home },
  { to: '/template', label: 'Template', icon: ListChecks },
  { to: '/riwayat', label: 'Riwayat', icon: CalendarDays },
  { to: '/profil', label: 'Profil', icon: User },
  { to: '/data', label: 'Data', icon: Database },
];

export function Layout({ children }: { children: ReactNode }) {
  const unsavedCount = useHabitStore((s) => s.unsavedCount);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-light-bg dark:bg-dark-bg text-light-on-surface dark:text-dark-on-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-60 md:shrink-0 md:sticky md:top-0 md:h-screen bg-light-surface dark:bg-dark-surface border-r border-light-border dark:border-dark-border p-4 justify-between">
        <div>
          <div className="flex items-center gap-3 px-2 py-2 mb-6">
            <div className="w-9 h-9 rounded-xl bg-emerald-deep flex items-center justify-center text-white shadow-sm">
              <Check className="w-5 h-5 stroke-[2.5]" />
            </div>
            <span className="font-bold text-base tracking-tight">Habits Liburan</span>
          </div>

          <nav aria-label="Navigasi utama" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-light-emerald-tint dark:bg-dark-emerald-tint text-light-on-emerald-tint dark:text-dark-on-emerald-tint'
                        : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3 pt-4 border-t border-light-border dark:border-dark-border">
          {unsavedCount > 0 && (
            <NavLink
              to="/data"
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-light-amber-tint dark:bg-dark-amber-tint border border-light-amber-border dark:border-dark-amber-border text-xs font-semibold text-light-on-amber-tint dark:text-dark-on-amber-tint hover:opacity-90 transition-opacity"
            >
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber animate-pulse" />
                <span className="tabular-nums">{unsavedCount} belum diunduh</span>
              </span>
              <Save className="w-3.5 h-3.5 text-amber shrink-0" />
            </NavLink>
          )}
          <ThemeSegmentedControl />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-28 md:pb-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-5 md:py-8">{children}</div>
      </main>

      {/* Mobile Floating Bottom Navigation */}
      <nav
        aria-label="Navigasi mobile"
        className="md:hidden fixed bottom-4 left-4 right-4 z-40 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md border border-light-border dark:border-dark-border rounded-2xl shadow-lg px-2 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center min-h-[48px] rounded-xl text-[11px] font-semibold transition-colors ${
                    isActive
                      ? 'text-emerald-deep dark:text-emerald'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-5 h-5 mb-0.5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                    <span>{item.label}</span>
                    {item.to === '/data' && unsavedCount > 0 && (
                      <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-amber" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
