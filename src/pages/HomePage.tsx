import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  LayoutGrid,
  List,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useHabitStore } from '../store/useHabitStore';
import {
  addDays,
  addMonths,
  formatFullDateId,
  formatMonthYearId,
  formatWeekRangeId,
  getGreetingId,
  getMonthDates,
  getWeekRange,
  ISO_DAY_LABELS,
  toLocalDateStr,
} from '../utils/date';
import { buildLogsByDateMap, getDailyProgress, getHabitsForDate } from '../engine/schedule';
import { QuickThemeButton } from '../components/ThemeToggle';
import { BackupBanner } from '../components/BackupBanner';
import { ProgressBar } from '../components/ProgressBar';
import { HabitCard } from '../components/HabitCard';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { HabitFormModal } from '../components/HabitFormModal';

type ViewMode = 'harian' | 'mingguan' | 'bulanan';

export function HomePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const templates = useHabitStore((s) => s.templates);
  const logs = useHabitStore((s) => s.logs);
  const loaded = useHabitStore((s) => s.loaded);
  const toggleLog = useHabitStore((s) => s.toggleLog);
  const updateLogNote = useHabitStore((s) => s.updateLogNote);
  const addTemplate = useHabitStore((s) => s.addTemplate);
  const loadDemo = useHabitStore((s) => s.loadDemo);

  const todayStr = toLocalDateStr();
  const paramDate = searchParams.get('date');
  const [mode, setMode] = useState<ViewMode>('harian');
  const [selectedDate, setSelectedDate] = useState<string>(
    paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate) ? paramDate : todayStr
  );
  const [selectedMonth, setSelectedMonth] = useState<string>(todayStr.slice(0, 7));
  const [weeklyMatrix, setWeeklyMatrix] = useState(false);
  const [expandedDates, setExpandedDates] = useState<Set<string>>(() => new Set([todayStr]));
  const [modalOpen, setModalOpen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const prevPercentRef = useRef<number | null>(null);

  useEffect(() => {
    if (paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate)) {
      setSelectedDate(paramDate);
      setMode('harian');
    }
  }, [paramDate]);

  const logsByDate = useMemo(() => buildLogsByDateMap(logs), [logs]);

  // Daily data
  const dailyDateLogs = logsByDate.get(selectedDate);
  const dailyHabits = useMemo(
    () => getHabitsForDate(selectedDate, templates, dailyDateLogs),
    [selectedDate, templates, dailyDateLogs]
  );
  const dailyProgress = useMemo(
    () => getDailyProgress(selectedDate, templates, logsByDate),
    [selectedDate, templates, logsByDate]
  );

  // Trigger confetti when daily progress transitions to 100%
  useEffect(() => {
    if (
      prevPercentRef.current !== null &&
      prevPercentRef.current < 100 &&
      dailyProgress.percentage === 100 &&
      dailyProgress.total > 0
    ) {
      setConfettiKey((k) => k + 1);
    }
    prevPercentRef.current = dailyProgress.percentage;
  }, [dailyProgress.percentage, dailyProgress.total]);

  // Weekly data
  const weekRange = useMemo(() => getWeekRange(selectedDate), [selectedDate]);
  const weeklyDays = useMemo(() => {
    return weekRange.dates.map((d) => {
      const dLogs = logsByDate.get(d);
      const habits = getHabitsForDate(d, templates, dLogs);
      const prog = getDailyProgress(d, templates, logsByDate);
      return { dateStr: d, habits, logs: dLogs, progress: prog };
    });
  }, [weekRange, templates, logsByDate]);

  const weeklySummary = useMemo(() => {
    const total = weeklyDays.reduce((s, d) => s + d.progress.total, 0);
    const completed = weeklyDays.reduce((s, d) => s + d.progress.completed, 0);
    return {
      total,
      completed,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }, [weeklyDays]);

  // Monthly data
  const monthDates = useMemo(() => getMonthDates(selectedMonth, true), [selectedMonth]);
  const monthlyItems = useMemo(() => {
    return monthDates
      .map((d) => ({
        dateStr: d,
        progress: getDailyProgress(d, templates, logsByDate),
      }))
      .filter((item) => item.progress.total > 0);
  }, [monthDates, templates, logsByDate]);

  const handleNavigateDate = (delta: number) => {
    if (mode === 'harian') {
      const next = addDays(selectedDate, delta);
      setSelectedDate(next);
      if (paramDate) setSearchParams({});
    } else if (mode === 'mingguan') {
      setSelectedDate((d) => addDays(d, delta * 7));
    } else {
      setSelectedMonth((m) => addMonths(m, delta));
    }
  };

  const handleJumpToday = () => {
    setSelectedDate(todayStr);
    setSelectedMonth(todayStr.slice(0, 7));
    if (paramDate) setSearchParams({});
  };

  const toggleAccordionDate = (dateStr: string) => {
    setExpandedDates((prev) => {
      const next = new Set(prev);
      if (next.has(dateStr)) next.delete(dateStr);
      else next.add(dateStr);
      return next;
    });
  };

  // Unique habits across week for Matrix mode
  const weeklyUniqueHabits = useMemo(() => {
    const seen = new Map<string, (typeof templates)[number]>();
    for (const day of weeklyDays) {
      for (const h of day.habits) {
        if (!seen.has(h.habit_id)) seen.set(h.habit_id, h);
      }
    }
    return Array.from(seen.values()).sort((a, b) => a.urutan - b.urutan);
  }, [weeklyDays]);

  return (
    <div className="flex flex-col gap-5">
      <ConfettiBurst triggerKey={confettiKey} />

      {/* Header */}
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="md:hidden text-xs font-semibold text-light-on-surface-muted dark:text-dark-on-surface-muted mb-0.5">
            Habits Liburan
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {getGreetingId()}
          </h1>
          <p className="hidden md:block text-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
            Jaga ritme liburan tetap tenang dan konsisten.
          </p>
        </div>
        <QuickThemeButton />
      </header>

      <BackupBanner />

      {/* Empty State Pertama Kali */}
      {loaded && templates.length === 0 ? (
        <section className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 sm:p-8 text-center shadow-sm animate-card-enter">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-light-emerald-tint dark:bg-dark-emerald-tint flex items-center justify-center text-emerald-deep dark:text-emerald">
            <Sparkles className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold mb-2">Mulai Catat Rutinitas Pertamamu</h2>
          <p className="text-sm text-light-on-surface-muted dark:text-dark-on-surface-muted max-w-md mx-auto mb-6">
            Semua data tersimpan otomatis di browser perangkat ini dan dapat dipindahkan kapan saja lewat file CSV.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="w-full sm:w-auto whitespace-nowrap min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-deep hover:bg-emerald text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4 shrink-0" />
              Tambah Rutinitas Pertama
            </button>
            <button
              type="button"
              onClick={loadDemo}
              className="w-full sm:w-auto whitespace-nowrap min-h-[44px] px-5 py-2.5 rounded-xl bg-light-emerald-tint dark:bg-dark-emerald-tint text-light-on-emerald-tint dark:text-dark-on-emerald-tint text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              Muat Data Contoh (Demo)
            </button>
            <button
              type="button"
              onClick={() => navigate('/data')}
              className="w-full sm:w-auto whitespace-nowrap min-h-[44px] px-5 py-2.5 rounded-xl border border-light-border dark:border-dark-border text-sm font-semibold hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors inline-flex items-center justify-center gap-2"
            >
              <Database className="w-4 h-4 shrink-0" />
              Import CSV
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Mode Switcher + Date Nav */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div
              role="tablist"
              aria-label="Mode tampilan beranda"
              className="grid grid-cols-3 md:w-auto md:inline-grid p-1 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border"
            >
              {(
                [
                  { id: 'harian', label: 'Harian' },
                  { id: 'mingguan', label: 'Mingguan' },
                  { id: 'bulanan', label: 'Bulanan' },
                ] as const
              ).map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(tab.id)}
                    className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                      active
                        ? 'bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface dark:text-dark-on-surface shadow-sm'
                        : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2">
              <button
                type="button"
                onClick={() => handleNavigateDate(-1)}
                aria-label="Periode sebelumnya"
                className="w-10 h-10 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-center hover:border-emerald/50 active:scale-95 transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="text-center px-2">
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {mode === 'harian' && formatFullDateId(selectedDate)}
                  {mode === 'mingguan' && formatWeekRangeId(weekRange.start, weekRange.end)}
                  {mode === 'bulanan' && formatMonthYearId(selectedMonth)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleNavigateDate(1)}
                aria-label="Periode berikutnya"
                className="w-10 h-10 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-center hover:border-emerald/50 active:scale-95 transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {((mode === 'harian' && selectedDate !== todayStr) ||
                (mode === 'bulanan' && selectedMonth !== todayStr.slice(0, 7))) && (
                <button
                  type="button"
                  onClick={handleJumpToday}
                  className="ml-1 px-3 py-1.5 min-h-[36px] rounded-xl bg-light-emerald-tint dark:bg-dark-emerald-tint text-light-on-emerald-tint dark:text-dark-on-emerald-tint text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  Hari Ini
                </button>
              )}
            </div>
          </div>

          {/* MODE HARIAN */}
          {mode === 'harian' && (
            <div className="flex flex-col gap-5 animate-card-enter">
              <section className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 shadow-sm">
                <div className="flex items-end justify-between gap-4 mb-3">
                  <div>
                    <p className="text-xs font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted mb-1">
                      Progres Hari Ini
                    </p>
                    <p className="text-lg sm:text-xl font-bold tabular-nums">
                      {dailyProgress.completed} dari {dailyProgress.total} rutinitas selesai
                    </p>
                  </div>
                  <span className="text-2xl sm:text-3xl font-bold text-emerald-deep dark:text-emerald tabular-nums">
                    {dailyProgress.percentage}%
                  </span>
                </div>
                <ProgressBar percentage={dailyProgress.percentage} />
              </section>

              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-sm font-bold text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Rutinitas Aktif
                  </h2>
                  <span className="text-xs font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                    {dailyHabits.length} rutinitas
                  </span>
                </div>

                {dailyHabits.length === 0 ? (
                  <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 text-center text-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Tidak ada rutinitas terjadwal pada tanggal ini.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {dailyHabits.map((h) => {
                      const log = dailyDateLogs?.get(h.habit_id);
                      return (
                        <HabitCard
                          key={h.habit_id}
                          habit={h}
                          completed={Boolean(log?.selesai)}
                          note={log?.catatan ?? ''}
                          onToggle={() => toggleLog(selectedDate, h.habit_id)}
                          onSaveNote={(catatan) => updateLogNote(selectedDate, h.habit_id, catatan)}
                        />
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* MODE MINGGUAN */}
          {mode === 'mingguan' && (
            <div className="flex flex-col gap-5 animate-card-enter">
              <section className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 shadow-sm">
                <div className="flex items-end justify-between gap-4 mb-3">
                  <div>
                    <p className="text-xs font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted mb-1">
                      Progres Minggu Ini
                    </p>
                    <p className="text-lg sm:text-xl font-bold tabular-nums">
                      {weeklySummary.percentage}% konsistensi minggu ini
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setWeeklyMatrix((v) => !v)}
                      className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-light-border dark:border-dark-border text-xs font-semibold hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
                    >
                      {weeklyMatrix ? <List className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
                      {weeklyMatrix ? 'Tampilan Daftar' : 'Matrix Ringkas'}
                    </button>
                    <span className="text-2xl sm:text-3xl font-bold text-emerald-deep dark:text-emerald tabular-nums">
                      {weeklySummary.percentage}%
                    </span>
                  </div>
                </div>
                <ProgressBar percentage={weeklySummary.percentage} />
              </section>

              {weeklyMatrix ? (
                <section className="hidden lg:block rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border overflow-x-auto p-4">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-light-border dark:border-dark-border">
                        <th className="text-left py-2.5 px-3 font-semibold text-light-on-surface-muted">Rutinitas</th>
                        {weekRange.dates.map((d, idx) => (
                          <th key={d} className="text-center py-2.5 px-2 font-semibold text-xs text-light-on-surface-muted tabular-nums">
                            <div>{ISO_DAY_LABELS[idx]}</div>
                            <div className="text-[11px] font-normal">{d.slice(8)}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {weeklyUniqueHabits.map((h) => (
                        <tr key={h.habit_id} className="border-b last:border-0 border-light-border/60 dark:border-dark-border/60">
                          <td className="py-2.5 px-3 font-medium">{h.nama_rutinitas}</td>
                          {weeklyDays.map((day) => {
                            const scheduled = day.habits.some((x) => x.habit_id === h.habit_id);
                            const done = Boolean(day.logs?.get(h.habit_id)?.selesai);
                            return (
                              <td key={day.dateStr} className="text-center py-2 px-2">
                                {scheduled ? (
                                  <button
                                    type="button"
                                    onClick={() => toggleLog(day.dateStr, h.habit_id)}
                                    aria-label={`${h.nama_rutinitas} ${day.dateStr}`}
                                    className={`w-7 h-7 rounded-full inline-flex items-center justify-center border transition-all ${
                                      done
                                        ? 'bg-emerald border-emerald text-white'
                                        : 'border-light-border dark:border-dark-on-surface-muted/40 hover:border-emerald'
                                    }`}
                                  >
                                    {done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                  </button>
                                ) : (
                                  <span className="text-xs text-light-on-surface-muted/40">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              ) : (
                <div className="flex flex-col gap-5">
                  {weeklyDays
                    .filter((day) => day.habits.length > 0 && day.dateStr <= todayStr)
                    .reverse()
                    .map((day) => {
                      const isPerfect = day.progress.percentage === 100;
                      return (
                        <section key={day.dateStr} className="flex flex-col gap-2.5">
                          <div className="sticky top-0 z-10 flex items-center justify-between py-1.5 px-1 bg-light-bg/90 dark:bg-dark-bg/90 backdrop-blur-sm">
                            <h3 className="text-sm font-bold">{formatFullDateId(day.dateStr)}</h3>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums border ${
                                isPerfect
                                  ? 'bg-light-emerald-tint dark:bg-dark-emerald-tint text-light-on-emerald-tint dark:text-dark-on-emerald-tint border-emerald/30'
                                  : 'bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted border-light-border dark:border-dark-border'
                              }`}
                            >
                              {day.progress.completed}/{day.progress.total} • {day.progress.percentage}%
                            </span>
                          </div>
                          <div className="flex flex-col gap-2">
                            {day.habits.map((h) => {
                              const log = day.logs?.get(h.habit_id);
                              return (
                                <HabitCard
                                  key={`${day.dateStr}-${h.habit_id}`}
                                  habit={h}
                                  completed={Boolean(log?.selesai)}
                                  note={log?.catatan ?? ''}
                                  highlightCompleted={isPerfect}
                                  onToggle={() => toggleLog(day.dateStr, h.habit_id)}
                                />
                              );
                            })}
                          </div>
                        </section>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {/* MODE BULANAN */}
          {mode === 'bulanan' && (
            <div className="flex flex-col gap-3 animate-card-enter">
              {monthlyItems.length === 0 ? (
                <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 text-center text-sm text-light-on-surface-muted">
                  Belum ada rutinitas terjadwal di bulan ini.
                </div>
              ) : (
                monthlyItems.map(({ dateStr, progress }) => {
                  const isOpen = expandedDates.has(dateStr);
                  const dateLogs = isOpen ? logsByDate.get(dateStr) : undefined;
                  const habits = isOpen ? getHabitsForDate(dateStr, templates, dateLogs) : [];

                  return (
                    <div
                      key={dateStr}
                      className={`rounded-2xl bg-light-surface dark:bg-dark-surface border transition-colors ${
                        isOpen
                          ? 'border-emerald/60 shadow-sm'
                          : 'border-light-border dark:border-dark-border'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleAccordionDate(dateStr)}
                        aria-expanded={isOpen}
                        className="w-full px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-left"
                      >
                        <div className="flex items-center justify-between sm:justify-start gap-3">
                          <span className="font-bold text-sm sm:text-[15px]">
                            {formatFullDateId(dateStr)}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 w-full sm:w-auto sm:min-w-[240px]">
                          <div className="flex-1">
                            <ProgressBar percentage={progress.percentage} heightClass="h-2" />
                          </div>
                          <span className="text-xs font-semibold tabular-nums text-emerald-deep dark:text-emerald whitespace-nowrap">
                            {progress.completed}/{progress.total} ({progress.percentage}%)
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-light-on-surface-muted transition-transform duration-200 shrink-0 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </button>

                      {/* Lazy render checklist only when expanded */}
                      {isOpen && (
                        <div className="px-4 pb-4 pt-1 border-t border-light-border/60 dark:border-dark-border/60 flex flex-col gap-2">
                          {habits.map((h) => {
                            const log = dateLogs?.get(h.habit_id);
                            return (
                              <HabitCard
                                key={`${dateStr}-${h.habit_id}`}
                                habit={h}
                                compact
                                completed={Boolean(log?.selesai)}
                                note={log?.catatan ?? ''}
                                onToggle={() => toggleLog(dateStr, h.habit_id)}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      {/* FAB + */}
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        aria-label="Tambah rutinitas baru"
        className="fixed bottom-24 right-5 md:bottom-8 md:right-8 z-30 w-14 h-14 rounded-full bg-emerald-deep hover:bg-emerald text-white shadow-lg flex items-center justify-center active:scale-95 transition-all"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      <HabitFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultDate={selectedDate}
        onSubmit={async (data) => {
          await addTemplate(data);
        }}
      />
    </div>
  );
}
