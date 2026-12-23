import { create } from 'zustand';
import type { HabitLog, HabitTemplate, ThemeMode, UserProfile } from '../types';
import {
  db,
  getLastBackupAt,
  getStoredProfile,
  getUnsavedCount,
  saveStoredProfile,
  setLastBackupAt,
  setUnsavedCount,
} from '../services/db';
import { applyTheme, getStoredTheme } from '../utils/theme';
import { formatFullDateId, toLocalDateStr } from '../utils/date';
import { generateDemoData } from '../utils/demoData';

interface HabitStore {
  templates: HabitTemplate[];
  logs: HabitLog[];
  loaded: boolean;
  theme: ThemeMode;
  profile: UserProfile;
  unsavedCount: number;
  lastBackupAt: string | null;

  init: () => Promise<void>;
  setTheme: (mode: ThemeMode) => void;
  updateProfile: (profile: UserProfile) => void;

  toggleLog: (tanggal: string, habit_id: string) => Promise<boolean>;
  updateLogNote: (tanggal: string, habit_id: string, catatan: string) => Promise<void>;

  addTemplate: (input: Omit<HabitTemplate, 'habit_id' | 'urutan' | 'dibuat_pada'>) => Promise<HabitTemplate>;
  updateTemplate: (habit_id: string, patch: Partial<HabitTemplate>) => Promise<void>;
  deleteTemplatePermanently: (habit_id: string) => Promise<void>;
  reorderTemplates: (orderedIds: string[]) => Promise<void>;

  loadDemo: () => Promise<void>;
  replaceAllData: (templates: HabitTemplate[], logs: HabitLog[]) => Promise<void>;
  mergeData: (templates: HabitTemplate[], logs: HabitLog[]) => Promise<void>;
  resetAllData: () => Promise<void>;
  markBackedUp: () => void;
}

export const useHabitStore = create<HabitStore>((set, get) => ({
  templates: [],
  logs: [],
  loaded: false,
  theme: getStoredTheme(),
  profile: getStoredProfile(),
  unsavedCount: getUnsavedCount(),
  lastBackupAt: getLastBackupAt(),

  init: async () => {
    if (get().loaded) return;
    const [templates, logs] = await Promise.all([
      db.templates.orderBy('urutan').toArray(),
      db.logs.toArray(),
    ]);
    set({ templates, logs, loaded: true });
  },

  setTheme: (mode) => {
    applyTheme(mode);
    set({ theme: mode });
  },

  updateProfile: (profile) => {
    saveStoredProfile(profile);
    set({ profile });
  },

  toggleLog: async (tanggal, habit_id) => {
    const existing = get().logs.find((l) => l.tanggal === tanggal && l.habit_id === habit_id);
    const nextDone = existing ? !existing.selesai : true;
    const updated: HabitLog = {
      tanggal,
      tanggal_teks: formatFullDateId(tanggal),
      habit_id,
      selesai: nextDone,
      catatan: existing?.catatan ?? '',
    };

    await db.logs.put(updated);
    const nextUnsaved = get().unsavedCount + 1;
    setUnsavedCount(nextUnsaved);

    set((state) => {
      const idx = state.logs.findIndex((l) => l.tanggal === tanggal && l.habit_id === habit_id);
      const nextLogs = [...state.logs];
      if (idx >= 0) nextLogs[idx] = updated;
      else nextLogs.push(updated);
      return { logs: nextLogs, unsavedCount: nextUnsaved };
    });

    return nextDone;
  },

  updateLogNote: async (tanggal, habit_id, catatan) => {
    const existing = get().logs.find((l) => l.tanggal === tanggal && l.habit_id === habit_id);
    const updated: HabitLog = {
      tanggal,
      tanggal_teks: formatFullDateId(tanggal),
      habit_id,
      selesai: existing?.selesai ?? false,
      catatan,
    };

    await db.logs.put(updated);
    const nextUnsaved = get().unsavedCount + 1;
    setUnsavedCount(nextUnsaved);

    set((state) => {
      const idx = state.logs.findIndex((l) => l.tanggal === tanggal && l.habit_id === habit_id);
      const nextLogs = [...state.logs];
      if (idx >= 0) nextLogs[idx] = updated;
      else nextLogs.push(updated);
      return { logs: nextLogs, unsavedCount: nextUnsaved };
    });
  },

  addTemplate: async (input) => {
    const current = get().templates;
    const maxOrder = current.reduce((max, t) => Math.max(max, t.urutan), 0);
    const id = `H${String(Date.now()).slice(-6)}${Math.floor(Math.random() * 10)}`;
    const newItem: HabitTemplate = {
      ...input,
      habit_id: id,
      urutan: maxOrder + 1,
      dibuat_pada: toLocalDateStr(),
    };
    await db.templates.put(newItem);
    const nextUnsaved = get().unsavedCount + 1;
    setUnsavedCount(nextUnsaved);
    set((state) => ({
      templates: [...state.templates, newItem].sort((a, b) => a.urutan - b.urutan),
      unsavedCount: nextUnsaved,
    }));
    return newItem;
  },

  updateTemplate: async (habit_id, patch) => {
    const existing = get().templates.find((t) => t.habit_id === habit_id);
    if (!existing) return;
    const updated: HabitTemplate = { ...existing, ...patch };
    await db.templates.put(updated);
    const nextUnsaved = get().unsavedCount + 1;
    setUnsavedCount(nextUnsaved);
    set((state) => ({
      templates: state.templates
        .map((t) => (t.habit_id === habit_id ? updated : t))
        .sort((a, b) => a.urutan - b.urutan),
      unsavedCount: nextUnsaved,
    }));
  },

  deleteTemplatePermanently: async (habit_id) => {
    await db.transaction('rw', db.templates, db.logs, async () => {
      await db.templates.delete(habit_id);
      await db.logs.where('habit_id').equals(habit_id).delete();
    });
    const nextUnsaved = get().unsavedCount + 1;
    setUnsavedCount(nextUnsaved);
    set((state) => ({
      templates: state.templates.filter((t) => t.habit_id !== habit_id),
      logs: state.logs.filter((l) => l.habit_id !== habit_id),
      unsavedCount: nextUnsaved,
    }));
  },

  reorderTemplates: async (orderedIds) => {
    const map = new Map(get().templates.map((t) => [t.habit_id, t]));
    const updated: HabitTemplate[] = [];
    orderedIds.forEach((id, index) => {
      const item = map.get(id);
      if (item) {
        updated.push({ ...item, urutan: index + 1 });
      }
    });
    await db.templates.bulkPut(updated);
    const nextUnsaved = get().unsavedCount + 1;
    setUnsavedCount(nextUnsaved);
    set({ templates: updated, unsavedCount: nextUnsaved });
  },

  loadDemo: async () => {
    const { templates, logs } = generateDemoData();
    await db.transaction('rw', db.templates, db.logs, async () => {
      await db.templates.clear();
      await db.logs.clear();
      await db.templates.bulkPut(templates);
      await db.logs.bulkPut(logs);
    });
    const nextUnsaved = 1;
    setUnsavedCount(nextUnsaved);
    set({ templates, logs, unsavedCount: nextUnsaved });
  },

  replaceAllData: async (templates, logs) => {
    await db.transaction('rw', db.templates, db.logs, async () => {
      await db.templates.clear();
      await db.logs.clear();
      if (templates.length > 0) await db.templates.bulkPut(templates);
      if (logs.length > 0) await db.logs.bulkPut(logs);
    });
    const nowIso = new Date().toISOString();
    setUnsavedCount(0);
    setLastBackupAt(nowIso);
    set({
      templates: [...templates].sort((a, b) => a.urutan - b.urutan),
      logs,
      unsavedCount: 0,
      lastBackupAt: nowIso,
    });
  },

  mergeData: async (incomingTemplates, incomingLogs) => {
    await db.transaction('rw', db.templates, db.logs, async () => {
      if (incomingTemplates.length > 0) await db.templates.bulkPut(incomingTemplates);
      if (incomingLogs.length > 0) await db.logs.bulkPut(incomingLogs);
    });
    const [templates, logs] = await Promise.all([
      db.templates.orderBy('urutan').toArray(),
      db.logs.toArray(),
    ]);
    const nowIso = new Date().toISOString();
    setUnsavedCount(0);
    setLastBackupAt(nowIso);
    set({ templates, logs, unsavedCount: 0, lastBackupAt: nowIso });
  },

  resetAllData: async () => {
    await db.transaction('rw', db.templates, db.logs, async () => {
      await db.templates.clear();
      await db.logs.clear();
    });
    setUnsavedCount(0);
    setLastBackupAt(null);
    set({ templates: [], logs: [], unsavedCount: 0, lastBackupAt: null });
  },

  markBackedUp: () => {
    const nowIso = new Date().toISOString();
    setUnsavedCount(0);
    setLastBackupAt(nowIso);
    set({ unsavedCount: 0, lastBackupAt: nowIso });
  },
}));
