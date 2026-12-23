import Papa from 'papaparse';
import JSZip from 'jszip';
import { z } from 'zod';
import type { HabitLog, HabitTemplate } from '../types';
import { formatFullDateId, toLocalDateStr } from '../utils/date';

const UTF8_BOM = '\uFEFF';

const templateRowSchema = z.object({
  habit_id: z.string().trim().min(1, 'habit_id wajib diisi'),
  nama_rutinitas: z.string().trim().min(1, 'nama_rutinitas wajib diisi').max(120, 'Maksimal 120 karakter'),
  kategori: z.string().trim().min(1, 'kategori wajib diisi').default('Pribadi'),
  tipe_jadwal: z.enum(['harian', 'hari_tertentu', 'khusus_tanggal']),
  hari_aktif: z.string().optional().default(''),
  mulai_tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format mulai_tanggal harus YYYY-MM-DD'),
  selesai_tanggal: z
    .string()
    .optional()
    .default('')
    .refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Format selesai_tanggal harus YYYY-MM-DD'),
  status_aktif: z
    .union([z.boolean(), z.string()])
    .transform((v) => (typeof v === 'boolean' ? v : v.trim().toLowerCase() !== 'false')),
  urutan: z
    .union([z.number(), z.string()])
    .optional()
    .default(0)
    .transform((v) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.floor(n) : 0;
    }),
  dibuat_pada: z.string().optional().default(''),
});

const logRowSchema = z.object({
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
  tanggal_teks: z.string().optional().default(''),
  habit_id: z.string().trim().min(1, 'habit_id wajib diisi'),
  selesai: z
    .union([z.boolean(), z.string()])
    .transform((v) => (typeof v === 'boolean' ? v : v.trim().toLowerCase() === 'true')),
  catatan: z.string().optional().default(''),
});

export function serializeTemplatesCsv(templates: HabitTemplate[]): string {
  const rows = [...templates]
    .sort((a, b) => a.urutan - b.urutan)
    .map((t) => ({
      habit_id: t.habit_id,
      nama_rutinitas: t.nama_rutinitas,
      kategori: t.kategori,
      tipe_jadwal: t.tipe_jadwal,
      hari_aktif: t.hari_aktif || '',
      mulai_tanggal: t.mulai_tanggal,
      selesai_tanggal: t.selesai_tanggal || '',
      status_aktif: t.status_aktif ? 'true' : 'false',
      urutan: t.urutan,
      dibuat_pada: t.dibuat_pada || t.mulai_tanggal,
    }));

  const csv = Papa.unparse(rows, {
    columns: [
      'habit_id',
      'nama_rutinitas',
      'kategori',
      'tipe_jadwal',
      'hari_aktif',
      'mulai_tanggal',
      'selesai_tanggal',
      'status_aktif',
      'urutan',
      'dibuat_pada',
    ],
    quotes: false,
  });

  return UTF8_BOM + csv;
}

export function serializeLogsCsv(logs: HabitLog[]): string {
  const rows = [...logs]
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.habit_id.localeCompare(b.habit_id))
    .map((l) => ({
      tanggal: l.tanggal,
      tanggal_teks: l.tanggal_teks || formatFullDateId(l.tanggal),
      habit_id: l.habit_id,
      selesai: l.selesai ? 'true' : 'false',
      catatan: l.catatan || '',
    }));

  const csv = Papa.unparse(rows, {
    columns: ['tanggal', 'tanggal_teks', 'habit_id', 'selesai', 'catatan'],
  });

  return UTF8_BOM + csv;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTemplatesCsv(templates: HabitTemplate[]): void {
  const content = serializeTemplatesCsv(templates);
  triggerDownload(new Blob([content], { type: 'text/csv;charset=utf-8;' }), 'template.csv');
}

export function downloadLogsCsv(logs: HabitLog[]): void {
  const content = serializeLogsCsv(logs);
  triggerDownload(new Blob([content], { type: 'text/csv;charset=utf-8;' }), 'data.csv');
}

export async function downloadBackupZip(templates: HabitTemplate[], logs: HabitLog[]): Promise<void> {
  const zip = new JSZip();
  zip.file('template.csv', serializeTemplatesCsv(templates));
  zip.file('data.csv', serializeLogsCsv(logs));
  const blob = await zip.generateAsync({ type: 'blob' });
  const dateStamp = toLocalDateStr();
  triggerDownload(blob, `habits-liburan-backup-${dateStamp}.zip`);
}

function detectDelimiter(text: string): ',' | ';' {
  const firstLine = text.replace(/^\uFEFF/, '').split(/\r?\n/)[0] || '';
  const commas = (firstLine.match(/,/g) || []).length;
  const semis = (firstLine.match(/;/g) || []).length;
  return semis > commas ? ';' : ',';
}

export interface CsvParseResult<T> {
  valid: T[];
  errors: string[];
}

export function parseTemplatesCsv(rawText: string): CsvParseResult<HabitTemplate> {
  const clean = rawText.replace(/^\uFEFF/, '').trim();
  if (!clean) return { valid: [], errors: ['File template.csv kosong.'] };

  const delimiter = detectDelimiter(clean);
  const parsed = Papa.parse<Record<string, string>>(clean, {
    header: true,
    skipEmptyLines: true,
    delimiter,
  });

  if (parsed.meta.fields && !parsed.meta.fields.includes('habit_id')) {
    return { valid: [], errors: ['Kolom wajib "habit_id" tidak ditemukan pada template.csv.'] };
  }

  const valid: HabitTemplate[] = [];
  const errors: string[] = [];

  parsed.data.forEach((row, idx) => {
    const res = templateRowSchema.safeParse(row);
    if (res.success) {
      valid.push({
        ...res.data,
        dibuat_pada: res.data.dibuat_pada || res.data.mulai_tanggal,
      });
    } else {
      const msg = res.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      errors.push(`Baris ${idx + 2}: ${msg}`);
    }
  });

  return { valid, errors };
}

export function parseLogsCsv(rawText: string): CsvParseResult<HabitLog> {
  const clean = rawText.replace(/^\uFEFF/, '').trim();
  if (!clean) return { valid: [], errors: ['File data.csv kosong.'] };

  const delimiter = detectDelimiter(clean);
  const parsed = Papa.parse<Record<string, string>>(clean, {
    header: true,
    skipEmptyLines: true,
    delimiter,
  });

  if (parsed.meta.fields && !parsed.meta.fields.includes('tanggal')) {
    return { valid: [], errors: ['Kolom wajib "tanggal" tidak ditemukan pada data.csv.'] };
  }

  const valid: HabitLog[] = [];
  const errors: string[] = [];

  parsed.data.forEach((row, idx) => {
    const res = logRowSchema.safeParse(row);
    if (res.success) {
      valid.push(res.data);
    } else {
      const msg = res.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      errors.push(`Baris ${idx + 2}: ${msg}`);
    }
  });

  return { valid, errors };
}

export async function extractZipCsvs(file: File): Promise<{
  templateText?: string;
  dataText?: string;
  errors: string[];
}> {
  try {
    const zip = await JSZip.loadAsync(file);
    let templateText: string | undefined;
    let dataText: string | undefined;

    for (const [name, entry] of Object.entries(zip.files)) {
      if (entry.dir) continue;
      const lower = name.toLowerCase();
      if (lower.endsWith('template.csv')) {
        templateText = await entry.async('string');
      } else if (lower.endsWith('data.csv')) {
        dataText = await entry.async('string');
      }
    }

    if (!templateText && !dataText) {
      return { errors: ['Arsip .zip tidak berisi file template.csv atau data.csv.'] };
    }
    return { templateText, dataText, errors: [] };
  } catch {
    return { errors: ['Gagal membaca arsip .zip. Pastikan file tidak rusak.'] };
  }
}
