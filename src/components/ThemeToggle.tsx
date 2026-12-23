import { Moon, Sun } from 'lucide-react';
import { useHabitStore } from '../store/useHabitStore';
import type { ThemeMode } from '../types';
import { resolveIsDark } from '../utils/theme';

export function QuickThemeButton() {
  const theme = useHabitStore((s) => s.theme);
  const setTheme = useHabitStore((s) => s.setTheme);
  const isDark = resolveIsDark(theme);

  const handleToggle = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
      title={isDark ? 'Mode Terang' : 'Mode Gelap'}
      className="w-11 h-11 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:border-emerald/50 active:scale-95 transition-all"
    >
      {isDark ? <Sun className="w-5 h-5 text-amber" /> : <Moon className="w-5 h-5 text-light-on-surface-muted" />}
    </button>
  );
}

export function ThemeSegmentedControl({ fullWidth = false }: { fullWidth?: boolean }) {
  const theme = useHabitStore((s) => s.theme);
  const setTheme = useHabitStore((s) => s.setTheme);

  const options: Array<{ value: ThemeMode; label: string }> = [
    { value: 'light', label: 'Terang' },
    { value: 'dark', label: 'Gelap' },
    { value: 'system', label: fullWidth ? 'Ikuti Sistem' : 'Sistem' },
  ];

  return (
    <div
      role="group"
      aria-label="Pengaturan tema"
      className={`grid grid-cols-3 p-1 rounded-xl bg-light-surface-subtle dark:bg-dark-surface-subtle border border-light-border dark:border-dark-border ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      {options.map((opt) => {
        const active = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setTheme(opt.value)}
            aria-pressed={active}
            className={`px-2 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              active
                ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm'
                : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
