import type { AchievementBadge, HabitLog, HabitTemplate, StatsSummary } from '../types';
import { addDays, getIsoWeekday, toLocalDateStr } from '../utils/date';
import { buildLogsByDateMap, getDailyProgress, getHabitsForDate } from './schedule';

const WEEKDAY_NAMES_FULL = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function computeStatsSummary(
  templates: HabitTemplate[],
  logs: HabitLog[],
  todayStr: string = toLocalDateStr()
): StatsSummary {
  const logsByDate = buildLogsByDateMap(logs);

  // Earliest date from templates or logs
  let earliestDate = todayStr;
  for (const t of templates) {
    if (t.mulai_tanggal && t.mulai_tanggal < earliestDate) earliestDate = t.mulai_tanggal;
  }
  for (const l of logs) {
    if (l.tanggal && l.tanggal < earliestDate) earliestDate = l.tanggal;
  }

  // Cap scan window to max 365 days for performance if earliestDate is very old
  const minScanDate = addDays(todayStr, -365);
  const startDate = earliestDate < minScanDate ? minScanDate : earliestDate;

  // Build day-by-day progress from startDate to todayStr
  const days: Array<{ dateStr: string; total: number; completed: number; percentage: number }> = [];
  let cursor = startDate;
  while (cursor <= todayStr) {
    days.push(getDailyProgress(cursor, templates, logsByDate));
    cursor = addDays(cursor, 1);
  }

  // Streaks (0 scheduled habits = neutral)
  let bestStreak = 0;
  let running = 0;
  let hasAnyPerfectDay = false;
  let totalCompleted = 0;
  let totalScheduled = 0;
  let totalActiveDays = 0;

  for (const d of days) {
    if (d.total > 0) {
      totalActiveDays++;
      totalScheduled += d.total;
      totalCompleted += d.completed;
      if (d.completed === d.total) {
        hasAnyPerfectDay = true;
        running++;
        if (running > bestStreak) bestStreak = running;
      } else {
        running = 0;
      }
    }
  }

  // Current streak: start from today if 100%, else start from yesterday
  let currentStreak = 0;
  const todayEntry = days[days.length - 1];
  let idx = days.length - 1;
  if (todayEntry && !(todayEntry.total > 0 && todayEntry.completed === todayEntry.total)) {
    idx = days.length - 2;
  }
  while (idx >= 0) {
    const d = days[idx];
    if (d.total === 0) {
      idx--;
      continue;
    }
    if (d.completed === d.total) {
      currentStreak++;
      idx--;
    } else {
      break;
    }
  }

  const totalConsistency = totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0;

  // Per-habit & per-category stats (last 30 days or all available within scan)
  const habitStats = new Map<string, { name: string; scheduled: number; completed: number }>();
  const categoryStats = new Map<string, { completed: number; total: number }>();
  const weekdayStats = new Map<number, { completed: number; total: number }>();

  for (const d of days) {
    const dateLogs = logsByDate.get(d.dateStr);
    const habits = getHabitsForDate(d.dateStr, templates, dateLogs);
    const iso = getIsoWeekday(d.dateStr);
    const wd = weekdayStats.get(iso) || { completed: 0, total: 0 };

    for (const h of habits) {
      const done = Boolean(dateLogs?.get(h.habit_id)?.selesai);
      const hs = habitStats.get(h.habit_id) || { name: h.nama_rutinitas, scheduled: 0, completed: 0 };
      hs.scheduled++;
      if (done) hs.completed++;
      habitStats.set(h.habit_id, hs);

      const cs = categoryStats.get(h.kategori) || { completed: 0, total: 0 };
      cs.total++;
      if (done) cs.completed++;
      categoryStats.set(h.kategori, cs);

      wd.total++;
      if (done) wd.completed++;
    }
    weekdayStats.set(iso, wd);
  }

  const habitPercents = Array.from(habitStats.values()).map((h) => ({
    name: h.name,
    scheduled: h.scheduled,
    percentage: h.scheduled > 0 ? Math.round((h.completed / h.scheduled) * 100) : 0,
  }));

  const eligibleHabits = habitPercents.filter((h) => h.scheduled >= 3);
  const pool = eligibleHabits.length > 0 ? eligibleHabits : habitPercents;
  const sortedPool = [...pool].sort((a, b) => b.percentage - a.percentage);

  const mostConsistent = sortedPool.length > 0 ? { name: sortedPool[0].name, percentage: sortedPool[0].percentage } : null;
  const needsAttention =
    sortedPool.length > 1
      ? { name: sortedPool[sortedPool.length - 1].name, percentage: sortedPool[sortedPool.length - 1].percentage }
      : null;

  // Best & weakest weekday
  const weekdayPercents = Array.from(weekdayStats.entries())
    .filter(([, v]) => v.total > 0)
    .map(([iso, v]) => ({
      day: WEEKDAY_NAMES_FULL[iso - 1],
      percentage: Math.round((v.completed / v.total) * 100),
    }))
    .sort((a, b) => b.percentage - a.percentage);

  const bestWeekday = weekdayPercents.length > 0 ? weekdayPercents[0] : null;
  const weakestWeekday =
    weekdayPercents.length > 1 ? weekdayPercents[weekdayPercents.length - 1] : null;

  // Trend delta: last 14 days vs previous 14 days (or 7 vs 7)
  const windowSize = days.length >= 28 ? 14 : 7;
  let trendDelta = 0;
  if (days.length >= windowSize * 2) {
    const recent = days.slice(-windowSize);
    const prev = days.slice(-windowSize * 2, -windowSize);
    const calcAvg = (arr: typeof days) => {
      const t = arr.reduce((s, x) => s + x.total, 0);
      const c = arr.reduce((s, x) => s + x.completed, 0);
      return t > 0 ? (c / t) * 100 : 0;
    };
    trendDelta = Math.round(calcAvg(recent) - calcAvg(prev));
  }

  const categoryPerformance = Array.from(categoryStats.entries())
    .map(([category, v]) => ({
      category,
      completed: v.completed,
      total: v.total,
      percentage: v.total > 0 ? Math.round((v.completed / v.total) * 100) : 0,
    }))
    .sort((a, b) => b.percentage - a.percentage);

  const badges: AchievementBadge[] = [
    {
      id: 'first-step',
      title: 'Langkah Pertama',
      description: 'Menyelesaikan minimal 1 checklist rutinitas',
      unlocked: totalCompleted >= 1,
      progressText: totalCompleted >= 1 ? 'Terbuka' : '0 / 1 selesai',
      icon: 'footprints',
      accent: 'emerald',
    },
    {
      id: 'streak-7',
      title: 'Streak 7 Hari',
      description: 'Mencapai 100% selama 7 hari berturut-turut',
      unlocked: bestStreak >= 7,
      progressText: bestStreak >= 7 ? 'Terbuka' : `${bestStreak} / 7 hari`,
      icon: 'flame',
      accent: 'amber',
    },
    {
      id: 'perfect-day',
      title: 'Hari Sempurna 100%',
      description: 'Menuntaskan seluruh rutinitas dalam 1 hari',
      unlocked: hasAnyPerfectDay,
      progressText: hasAnyPerfectDay ? 'Terbuka' : 'Belum tercapai',
      icon: 'sparkles',
      accent: 'emerald',
    },
    {
      id: 'streak-30',
      title: 'Streak 30 Hari',
      description: 'Konsistensi penuh selama 30 hari beruntun',
      unlocked: bestStreak >= 30,
      progressText: bestStreak >= 30 ? 'Terbuka' : `${bestStreak} / 30 hari`,
      icon: 'trophy',
      accent: 'amber',
    },
    {
      id: 'check-100',
      title: '100 Checklist',
      description: 'Menuntaskan total 100 checklist rutinitas',
      unlocked: totalCompleted >= 100,
      progressText: totalCompleted >= 100 ? 'Terbuka' : `${totalCompleted} / 100`,
      icon: 'check',
      accent: 'sky',
    },
    {
      id: 'check-500',
      title: '500 Checklist',
      description: 'Menuntaskan total 500 checklist rutinitas',
      unlocked: totalCompleted >= 500,
      progressText: totalCompleted >= 500 ? 'Terbuka' : `${totalCompleted} / 500`,
      icon: 'award',
      accent: 'violet',
    },
  ];

  return {
    currentStreak,
    bestStreak,
    totalConsistency,
    totalCompleted,
    totalActiveDays,
    mostConsistent,
    needsAttention,
    bestWeekday,
    weakestWeekday,
    trendDelta,
    categoryPerformance,
    badges,
  };
}
