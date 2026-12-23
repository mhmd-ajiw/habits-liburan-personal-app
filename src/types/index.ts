export type ScheduleType = 'harian' | 'hari_tertentu' | 'khusus_tanggal';

export type HabitCategory = 'Kesehatan' | 'Belajar' | 'Kerja' | 'Pribadi' | (string & {});

export interface HabitTemplate {
  habit_id: string;
  nama_rutinitas: string;
  kategori: HabitCategory;
  tipe_jadwal: ScheduleType;
  hari_aktif: string; // e.g., "1|3|5" (ISO 1=Senin..7=Minggu) or ""
  mulai_tanggal: string; // YYYY-MM-DD local
  selesai_tanggal: string; // YYYY-MM-DD local or ""
  status_aktif: boolean;
  urutan: number;
  dibuat_pada: string; // YYYY-MM-DD local
}

export interface HabitLog {
  id?: string; // composite key helper `[tanggal+habit_id]` in Dexie
  tanggal: string; // YYYY-MM-DD local
  tanggal_teks?: string;
  habit_id: string;
  selesai: boolean;
  catatan: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface UserProfile {
  name: string;
  avatar: string; // initials or emoji
  accent: string; // emerald, sky, violet, amber, rose
  motto: string;
}

export interface DailyProgress {
  dateStr: string;
  total: number;
  completed: number;
  percentage: number; // 0..100 integer
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
  icon: 'footprints' | 'flame' | 'trophy' | 'award' | 'check' | 'sparkles';
  accent: 'emerald' | 'amber' | 'violet' | 'sky';
}

export interface StatsSummary {
  currentStreak: number;
  bestStreak: number;
  totalConsistency: number;
  totalCompleted: number;
  totalActiveDays: number;
  mostConsistent: { name: string; percentage: number } | null;
  needsAttention: { name: string; percentage: number } | null;
  bestWeekday: { day: string; percentage: number } | null;
  weakestWeekday: { day: string; percentage: number } | null;
  trendDelta: number; // +/- percentage compared to previous period
  categoryPerformance: Array<{ category: string; percentage: number; completed: number; total: number }>;
  badges: AchievementBadge[];
}
