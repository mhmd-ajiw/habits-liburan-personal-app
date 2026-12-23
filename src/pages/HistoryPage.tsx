import { useMemo, useState } from 'react';
import { useHabitStore } from '../store/useHabitStore';
import { addDays, formatFullDateId, getMonthDates, toLocalDateStr } from '../utils/date';
import { buildLogsByDateMap, getDailyProgress, getHabitsForDate } from '../engine/schedule';
import { CurveChart } from '../components/CurveChart';
import { ContributionHeatmap } from '../components/ContributionHeatmap';
import { ProgressBar } from '../components/ProgressBar';

type RangeMode = '7d' | '30d' | 'monthly';

export function HistoryPage() {
  const templates = useHabitStore((s) => s.templates);
  const logs = useHabitStore((s) => s.logs);

  const todayStr = toLocalDateStr();
  const [range, setRange] = useState<RangeMode>('30d');
  const [selectedMonth, setSelectedMonth] = useState(todayStr.slice(0, 7));
  const [habitFilter, setHabitFilter] = useState<string>('ALL');

  const logsByDate = useMemo(() => buildLogsByDateMap(logs), [logs]);

  const filteredTemplates = useMemo(() => {
    if (habitFilter === 'ALL') return templates;
    return templates.filter((t) => t.habit_id === habitFilter);
  }, [templates, habitFilter]);

  const dateList = useMemo(() => {
    if (range === 'monthly') {
      return getMonthDates(selectedMonth, false).filter((d) => d <= todayStr);
    }
    const count = range === '7d' ? 7 : 30;
    const arr: string[] = [];
    for (let i = count - 1; i >= 0; i--) {
      arr.push(addDays(todayStr, -i));
    }
    return arr;
  }, [range, selectedMonth, todayStr]);

  const chartPoints = useMemo(() => {
    return dateList.map((d) => getDailyProgress(d, filteredTemplates, logsByDate));
  }, [dateList, filteredTemplates, logsByDate]);

  const avgPercentage = useMemo(() => {
    const active = chartPoints.filter((p) => p.total > 0);
    if (active.length === 0) return 0;
    const sum = active.reduce((s, p) => s + p.percentage, 0);
    return Math.round(sum / active.length);
  }, [chartPoints]);

  const latestPoint = chartPoints[chartPoints.length - 1];

  // Heatmap map for last ~150 days
  const heatmapMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getDailyProgress>>();
    for (let i = 155; i >= 0; i--) {
      const d = addDays(todayStr, -i);
      map.set(d, getDailyProgress(d, filteredTemplates, logsByDate));
    }
    return map;
  }, [filteredTemplates, logsByDate, todayStr]);

  // Per-habit & per-category breakdown over selected range
  const { perHabit, perCategory } = useMemo(() => {
    const hMap = new Map<string, { name: string; category: string; completed: number; total: number }>();
    const cMap = new Map<string, { completed: number; total: number }>();

    for (const d of dateList) {
      const dLogs = logsByDate.get(d);
      const habits = getHabitsForDate(d, filteredTemplates, dLogs);
      for (const h of habits) {
        const done = Boolean(dLogs?.get(h.habit_id)?.selesai);
        const curH = hMap.get(h.habit_id) || {
          name: h.nama_rutinitas,
          category: h.kategori,
          completed: 0,
          total: 0,
        };
        curH.total++;
        if (done) curH.completed++;
        hMap.set(h.habit_id, curH);

        const curC = cMap.get(h.kategori) || { completed: 0, total: 0 };
        curC.total++;
        if (done) curC.completed++;
        cMap.set(h.kategori, curC);
      }
    }

    const perHabitArr = Array.from(hMap.entries())
      .map(([id, v]) => ({
        habit_id: id,
        ...v,
        percentage: v.total > 0 ? Math.round((v.completed / v.total) * 100) : 0,
      }))
      .sort((a, b) => b.percentage - a.percentage);

    const perCategoryArr = Array.from(cMap.entries())
      .map(([category, v]) => ({
        category,
        ...v,
        percentage: v.total > 0 ? Math.round((v.completed / v.total) * 100) : 0,
      }))
      .sort((a, b) => b.percentage - a.percentage);

    return { perHabit: perHabitArr, perCategory: perCategoryArr };
  }, [dateList, filteredTemplates, logsByDate]);

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Top Filters */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Riwayat & Statistik</h1>
          <p className="text-xs sm:text-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
            Pantau konsistensi jangka panjang dari berkas data.csv
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="grid grid-cols-3 p-1 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border">
            {(
              [
                { id: '7d', label: '7 Hari' },
                { id: '30d', label: '30 Hari' },
                { id: 'monthly', label: 'Bulanan' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  range === opt.id
                    ? 'bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'text-light-on-surface-muted'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {range === 'monthly' && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Pilih bulan"
              className="min-h-[42px] px-3 py-1.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-xs font-semibold tabular-nums"
            />
          )}

          <select
            value={habitFilter}
            onChange={(e) => setHabitFilter(e.target.value)}
            aria-label="Filter rutinitas"
            className="min-h-[42px] px-3 py-1.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-xs font-semibold"
          >
            <option value="ALL">Semua Rutinitas</option>
            {templates.map((t) => (
              <option key={t.habit_id} value={t.habit_id}>
                {t.nama_rutinitas}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Chart.js Curve */}
      <section className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold">Tren Penyelesaian</h2>
            <p className="text-xs text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Persentase harian 0%–100% pada rentang terpilih
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {latestPoint && (
              <span className="px-3 py-1 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-xs font-medium tabular-nums">
                {formatFullDateId(latestPoint.dateStr)} — {latestPoint.percentage}% ({latestPoint.completed}/
                {latestPoint.total})
              </span>
            )}
            <span className="px-3 py-1 rounded-full bg-light-emerald-tint dark:bg-dark-emerald-tint text-light-on-emerald-tint dark:text-dark-on-emerald-tint text-xs font-bold tabular-nums">
              Rata-rata {avgPercentage}%
            </span>
          </div>
        </div>
        <CurveChart points={chartPoints} />
      </section>

      {/* GitHub Contribution Heatmap */}
      <section className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 shadow-sm">
        <ContributionHeatmap progressMap={heatmapMap} />
      </section>

      {/* Capaian Per Rutinitas & Kategori */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 shadow-sm">
          <h2 className="text-base font-bold mb-4">Capaian Per Rutinitas</h2>
          {perHabit.length === 0 ? (
            <p className="text-sm text-light-on-surface-muted">Belum ada data pada rentang ini.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {perHabit.map((item) => (
                <div key={item.habit_id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold truncate">{item.name}</span>
                      <span className="font-bold text-emerald-deep dark:text-emerald tabular-nums">
                        {item.percentage}%
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface-muted">
                        {item.category}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-light-on-surface-muted tabular-nums shrink-0">
                      {item.completed}/{item.total} hari tuntas
                    </span>
                  </div>
                  <ProgressBar percentage={item.percentage} heightClass="h-2.5" />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 shadow-sm">
          <h2 className="text-base font-bold mb-4">Capaian Per Kategori</h2>
          {perCategory.length === 0 ? (
            <p className="text-sm text-light-on-surface-muted">Belum ada kategori aktif.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {perCategory.map((cat) => (
                <div key={cat.category} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">{cat.category}</span>
                    <span className="font-bold text-emerald-deep dark:text-emerald tabular-nums">
                      {cat.percentage}%
                    </span>
                  </div>
                  <ProgressBar percentage={cat.percentage} heightClass="h-2" />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
