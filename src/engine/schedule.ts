import type { DailyProgress, HabitLog, HabitTemplate } from '../types';
import { getIsoWeekday } from '../utils/date';

/**
 * Schedule Resolver: menentukan rutinitas yang aktif pada tanggal `dateStr` (YYYY-MM-DD).
 * Mematuhi aturan PRD Bagian 6:
 * - mulai_tanggal <= D
 * - selesai_tanggal kosong atau D <= selesai_tanggal
 * - khusus_tanggal: D === mulai_tanggal
 * - hari_tertentu: ISO weekday D (1..7) ada pada hari_aktif
 * - status_aktif === false tanpa selesai_tanggal: hanya tampil jika sudah ada log di tanggal tersebut
 */
export function getHabitsForDate(
  dateStr: string,
  templates: HabitTemplate[],
  logsForDate?: Map<string, HabitLog>
): HabitTemplate[] {
  const isoDay = String(getIsoWeekday(dateStr));

  return templates
    .filter((t) => {
      if (t.mulai_tanggal > dateStr) return false;
      if (t.selesai_tanggal && dateStr > t.selesai_tanggal) return false;

      if (!t.status_aktif && !t.selesai_tanggal) {
        if (!logsForDate || !logsForDate.has(t.habit_id)) {
          return false;
        }
      }

      if (t.tipe_jadwal === 'khusus_tanggal') {
        return dateStr === t.mulai_tanggal;
      }

      if (t.tipe_jadwal === 'hari_tertentu') {
        const activeDays = t.hari_aktif
          .split('|')
          .map((d) => d.trim())
          .filter(Boolean);
        return activeDays.includes(isoDay);
      }

      return true;
    })
    .sort((a, b) => a.urutan - b.urutan);
}

export function buildLogsByDateMap(logs: HabitLog[]): Map<string, Map<string, HabitLog>> {
  const byDate = new Map<string, Map<string, HabitLog>>();
  for (const log of logs) {
    let dateMap = byDate.get(log.tanggal);
    if (!dateMap) {
      dateMap = new Map<string, HabitLog>();
      byDate.set(log.tanggal, dateMap);
    }
    dateMap.set(log.habit_id, log);
  }
  return byDate;
}

export function getDailyProgress(
  dateStr: string,
  templates: HabitTemplate[],
  logsByDate: Map<string, Map<string, HabitLog>>
): DailyProgress {
  const dateLogs = logsByDate.get(dateStr);
  const habits = getHabitsForDate(dateStr, templates, dateLogs);
  const total = habits.length;
  if (total === 0) {
    return { dateStr, total: 0, completed: 0, percentage: 0 };
  }
  let completed = 0;
  for (const h of habits) {
    if (dateLogs?.get(h.habit_id)?.selesai) {
      completed++;
    }
  }
  const percentage = Math.round((completed / total) * 100);
  return { dateStr, total, completed, percentage };
}

export function formatScheduleDescription(t: HabitTemplate): string {
  if (t.tipe_jadwal === 'harian') return 'Harian';
  if (t.tipe_jadwal === 'khusus_tanggal') return 'Khusus tanggal';
  const names = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const days = t.hari_aktif
    .split('|')
    .map((d) => Number(d.trim()))
    .filter((n) => n >= 1 && n <= 7)
    .sort((a, b) => a - b)
    .map((n) => names[n - 1]);
  return days.length > 0 ? days.join(', ') : 'Hari tertentu';
}
