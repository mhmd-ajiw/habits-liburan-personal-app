import Dexie, { type Table } from 'dexie';
import type { HabitLog, HabitTemplate, UserProfile } from '../types';

export class HabitsLiburanDB extends Dexie {
  templates!: Table<HabitTemplate, string>;
  logs!: Table<HabitLog, [string, string]>;

  constructor() {
    super('ritualku_db');
    this.version(1).stores({
      templates: 'habit_id, urutan, status_aktif, kategori',
      logs: '[tanggal+habit_id], tanggal, habit_id',
    });
  }
}

export const db = new HabitsLiburanDB();

const PROFILE_KEY = 'ritualku_profile';
const LAST_BACKUP_KEY = 'ritualku_last_backup_at';
const UNSAVED_COUNT_KEY = 'ritualku_unsaved_count';

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Raka Pratama',
  avatar: 'RP',
  accent: 'emerald',
  motto: 'Konsisten langkah kecil setiap pagi.',
};

export function getStoredProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      return { ...DEFAULT_PROFILE, ...parsed };
    }
  } catch {
    // ignore
  }
  return DEFAULT_PROFILE;
}

export function saveStoredProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function getLastBackupAt(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

export function setLastBackupAt(iso: string | null): void {
  try {
    if (iso) {
      localStorage.setItem(LAST_BACKUP_KEY, iso);
    } else {
      localStorage.removeItem(LAST_BACKUP_KEY);
    }
  } catch {
    // ignore
  }
}

export function getUnsavedCount(): number {
  try {
    const val = Number(localStorage.getItem(UNSAVED_COUNT_KEY) || '0');
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

export function setUnsavedCount(count: number): void {
  try {
    localStorage.setItem(UNSAVED_COUNT_KEY, String(Math.max(0, Math.floor(count))));
  } catch {
    // ignore
  }
}
