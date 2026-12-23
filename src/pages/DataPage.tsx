import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderArchive,
  LogOut,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useHabitStore } from '../store/useHabitStore';
import { formatTimestampId } from '../utils/date';
import type { HabitLog, HabitTemplate } from '../types';
import { ThemeSegmentedControl } from '../components/ThemeToggle';
import { ExitModal } from '../components/ExitModal';

interface ImportPreview {
  templates?: HabitTemplate[];
  logs?: HabitLog[];
  errors: string[];
  fileNames: string[];
}

export function DataPage() {
  const templates = useHabitStore((s) => s.templates);
  const logs = useHabitStore((s) => s.logs);
  const unsavedCount = useHabitStore((s) => s.unsavedCount);
  const lastBackupAt = useHabitStore((s) => s.lastBackupAt);
  const markBackedUp = useHabitStore((s) => s.markBackedUp);
  const replaceAllData = useHabitStore((s) => s.replaceAllData);
  const mergeData = useHabitStore((s) => s.mergeData);
  const resetAllData = useHabitStore((s) => s.resetAllData);

  const [busyExport, setBusyExport] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [importSuccess, setImportSuccess] = useState('');
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  const templateInputRef = useRef<HTMLInputElement>(null);
  const dataInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const resetDialogRef = useRef<HTMLDialogElement>(null);

  const handleDownloadZip = async () => {
    setBusyExport(true);
    try {
      const { downloadBackupZip } = await import('../services/csv');
      await downloadBackupZip(templates, logs);
      markBackedUp();
    } finally {
      setBusyExport(false);
    }
  };

  const handleDownloadTemplate = async () => {
    const { downloadTemplatesCsv } = await import('../services/csv');
    downloadTemplatesCsv(templates);
    markBackedUp();
  };

  const handleDownloadData = async () => {
    const { downloadLogsCsv } = await import('../services/csv');
    downloadLogsCsv(logs);
    markBackedUp();
  };

  const processFiles = async (files: FileList | File[]) => {
    setImportSuccess('');
    const { extractZipCsvs, parseLogsCsv, parseTemplatesCsv } = await import('../services/csv');

    let nextTemplates: HabitTemplate[] | undefined = preview?.templates;
    let nextLogs: HabitLog[] | undefined = preview?.logs;
    const errors: string[] = [];
    const fileNames: string[] = [...(preview?.fileNames ?? [])];

    for (const file of Array.from(files)) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.zip')) {
        const extracted = await extractZipCsvs(file);
        errors.push(...extracted.errors);
        if (extracted.templateText) {
          const res = parseTemplatesCsv(extracted.templateText);
          if (res.errors.length > 0) errors.push(...res.errors);
          else nextTemplates = res.valid;
        }
        if (extracted.dataText) {
          const res = parseLogsCsv(extracted.dataText);
          if (res.errors.length > 0) errors.push(...res.errors);
          else nextLogs = res.valid;
        }
        fileNames.push(file.name);
      } else if (lower.endsWith('.csv')) {
        const text = await file.text();
        if (lower.includes('template') || text.includes('nama_rutinitas')) {
          const res = parseTemplatesCsv(text);
          if (res.errors.length > 0) errors.push(...res.errors);
          else nextTemplates = res.valid;
        } else {
          const res = parseLogsCsv(text);
          if (res.errors.length > 0) errors.push(...res.errors);
          else nextLogs = res.valid;
        }
        fileNames.push(file.name);
      } else {
        errors.push(`Format file "${file.name}" tidak didukung. Gunakan .csv atau .zip.`);
      }
    }

    setPreview({
      templates: nextTemplates,
      logs: nextLogs,
      errors,
      fileNames: Array.from(new Set(fileNames)),
    });
  };

  const handleApplyImport = async () => {
    if (!preview || preview.errors.length > 0) return;
    const tList = preview.templates ?? (importMode === 'replace' ? templates : []);
    const lList = preview.logs ?? (importMode === 'replace' ? logs : []);

    if (importMode === 'replace') {
      await replaceAllData(tList, lList);
    } else {
      await mergeData(tList, lList);
    }
    setPreview(null);
    setImportSuccess('Data berhasil dimuat ke browser dan disinkronkan.');
  };

  const handleResetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetConfirmText.trim().toUpperCase() !== 'RESET') return;
    await resetAllData();
    setResetConfirmText('');
    resetDialogRef.current?.close();
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Data & Sinkronisasi</h1>
          <p className="text-xs sm:text-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
            Kelola penyimpanan lokal browser serta cadangan berkas template.csv dan data.csv
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExitModalOpen(true)}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-xs font-semibold inline-flex items-center gap-2 hover:border-emerald/50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Selesai & Backup
        </button>
      </header>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-4 flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-light-emerald-tint dark:bg-dark-emerald-tint flex items-center justify-center text-emerald-deep dark:text-emerald shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold">Auto-load aktif di perangkat ini</p>
            <p className="text-xs text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5 tabular-nums">
              Backup CSV terakhir: {formatTimestampId(lastBackupAt)}
            </p>
          </div>
        </div>

        {unsavedCount > 0 ? (
          <div className="rounded-2xl bg-light-amber-tint dark:bg-dark-amber-tint border border-light-amber-border dark:border-dark-amber-border p-4 flex items-center gap-3.5">
            <AlertTriangle className="w-5 h-5 text-amber shrink-0" />
            <div>
              <p className="text-sm font-bold text-light-on-amber-tint dark:text-dark-on-amber-tint tabular-nums">
                {unsavedCount} perubahan belum diunduh
              </p>
              <p className="text-xs text-light-on-amber-tint/80 dark:text-dark-on-amber-tint/80 mt-0.5">
                Unduh CSV sebelum menutup tab agar aman saat pindah perangkat.
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-4 flex items-center gap-3.5">
            <CheckCircle2 className="w-5 h-5 text-emerald shrink-0" />
            <div>
              <p className="text-sm font-bold">Semua perubahan sudah di-backup</p>
              <p className="text-xs text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5 tabular-nums">
                {templates.length} rutinitas • {logs.length} catatan tersimpan
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Export Section */}
      <section className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Ekspor (Unduh CSV)</h2>
            <p className="text-xs text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Unduh kedua berkas sekaligus dalam arsip .zip atau secara terpisah (format UTF-8 BOM siap Excel).
            </p>
          </div>
          <button
            type="button"
            disabled={busyExport}
            onClick={handleDownloadZip}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-deep hover:bg-emerald text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shrink-0"
          >
            <FolderArchive className="w-4 h-4" />
            {busyExport ? 'Menyiapkan...' : 'Unduh Paket Backup (.zip)'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-light-emerald-tint dark:bg-dark-emerald-tint flex items-center justify-center text-emerald-deep dark:text-emerald shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate tabular-nums">
                  template.csv — {templates.length} rutinitas
                </p>
                <p className="text-xs text-light-on-surface-muted">Daftar & jadwal rutinitas</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-xs font-semibold inline-flex items-center gap-1.5 hover:border-emerald/50 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh
            </button>
          </div>

          <div className="rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-light-emerald-tint dark:bg-dark-emerald-tint flex items-center justify-center text-emerald-deep dark:text-emerald shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate tabular-nums">
                  data.csv — {logs.length} catatan
                </p>
                <p className="text-xs text-light-on-surface-muted">Riwayat centang & catatan</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadData}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-xs font-semibold inline-flex items-center gap-1.5 hover:border-emerald/50 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh
            </button>
          </div>
        </div>
      </section>

      {/* Import & Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Import Card */}
        <section className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 shadow-sm flex flex-col gap-4">
          <div>
            <h2 className="text-base font-bold">Impor (Load CSV / ZIP)</h2>
            <p className="text-xs text-light-on-surface-muted mt-0.5">
              Unggah template.csv, data.csv, atau arsip .zip backup untuk pindah perangkat.
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (e.dataTransfer.files.length > 0) {
                void processFiles(e.dataTransfer.files);
              }
            }}
            className={`rounded-2xl border-2 border-dashed p-6 flex flex-col items-center text-center gap-3 transition-colors ${
              dragOver
                ? 'border-emerald bg-light-emerald-tint/40 dark:bg-dark-emerald-tint/20'
                : 'border-light-border dark:border-dark-border'
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-light-emerald-tint dark:bg-dark-emerald-tint flex items-center justify-center text-emerald-deep dark:text-emerald">
              <UploadCloud className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold">Seret & lepas file CSV atau ZIP di sini</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => templateInputRef.current?.click()}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-light-border dark:border-dark-border text-xs font-semibold hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
              >
                Pilih template.csv
              </button>
              <button
                type="button"
                onClick={() => dataInputRef.current?.click()}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-light-border dark:border-dark-border text-xs font-semibold hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
              >
                Pilih data.csv
              </button>
              <button
                type="button"
                onClick={() => zipInputRef.current?.click()}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-light-border dark:border-dark-border text-xs font-semibold hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
              >
                Pilih .zip
              </button>
            </div>

            <input
              ref={templateInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => e.target.files && void processFiles(e.target.files)}
            />
            <input
              ref={dataInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => e.target.files && void processFiles(e.target.files)}
            />
            <input
              ref={zipInputRef}
              type="file"
              accept=".zip"
              className="hidden"
              onChange={(e) => e.target.files && void processFiles(e.target.files)}
            />
          </div>

          {preview && (
            <div className="flex flex-col gap-3 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border p-3.5">
              {preview.errors.length > 0 ? (
                <div className="text-xs text-coral space-y-1">
                  <p className="font-bold">Ditemukan kesalahan validasi:</p>
                  {preview.errors.slice(0, 5).map((err, i) => (
                    <p key={i}>• {err}</p>
                  ))}
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-deep dark:text-emerald">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      Format valid, siap dimuat ({preview.templates ? `${preview.templates.length} rutinitas` : ''}
                      {preview.templates && preview.logs ? ', ' : ''}
                      {preview.logs ? `${preview.logs.length} catatan` : ''})
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setImportMode('replace')}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        importMode === 'replace'
                          ? 'bg-emerald-deep text-white border-emerald-deep'
                          : 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border'
                      }`}
                    >
                      Ganti Semua Data
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportMode('merge')}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        importMode === 'merge'
                          ? 'bg-emerald-deep text-white border-emerald-deep'
                          : 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border'
                      }`}
                    >
                      Gabungkan (Merge)
                    </button>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPreview(null)}
                      className="px-3 py-1.5 text-xs font-semibold text-light-on-surface-muted"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyImport}
                      className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-deep hover:bg-emerald text-white text-xs font-semibold"
                    >
                      Terapkan ke Browser
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {importSuccess && (
            <p className="text-xs font-semibold text-emerald-deep dark:text-emerald">{importSuccess}</p>
          )}
        </section>

        {/* Appearance & Danger Zone */}
        <section className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 shadow-sm flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-3">
            <h2 className="text-base font-bold">Pengaturan Tampilan</h2>
            <ThemeSegmentedControl fullWidth />
          </div>

          <div className="pt-4 border-t border-light-border dark:border-dark-border flex flex-col gap-3">
            <div>
              <h3 className="text-sm font-bold">Zona Bahaya</h3>
              <p className="text-xs text-light-on-surface-muted mt-0.5">
                Menghapus seluruh data rutinitas dan catatan yang tersimpan di browser perangkat ini.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setResetConfirmText('');
                resetDialogRef.current?.showModal();
              }}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-coral/50 text-coral hover:bg-coral/10 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Reset Data Lokal Browser
            </button>
          </div>
        </section>
      </div>

      {/* Reset Confirmation Dialog */}
      <dialog
        ref={resetDialogRef}
        aria-labelledby="reset-dialog-title"
        className="w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border p-6 shadow-xl m-auto"
      >
        <h1 id="reset-dialog-title" className="text-lg font-bold text-coral mb-2">
          Reset Data Lokal?
        </h1>
        <p className="text-sm text-light-on-surface-muted mb-4">
          Tindakan ini akan menghapus seluruh template dan riwayat di browser ini. Ketik <strong>RESET</strong> untuk
          melanjutkan.
        </p>
        <form onSubmit={handleResetConfirm} className="flex flex-col gap-3">
          <input
            type="text"
            value={resetConfirmText}
            onChange={(e) => setResetConfirmText(e.target.value)}
            placeholder="Ketik RESET"
            autoFocus
            className="w-full px-3.5 py-2 min-h-[44px] rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => resetDialogRef.current?.close()}
              className="min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={resetConfirmText.trim().toUpperCase() !== 'RESET'}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-coral text-white text-sm font-semibold disabled:opacity-40"
            >
              Hapus Semua
            </button>
          </div>
        </form>
      </dialog>

      <ExitModal
        open={exitModalOpen}
        onClose={() => setExitModalOpen(false)}
        onConfirmLeave={() => {
          setExitModalOpen(false);
        }}
      />
    </div>
  );
}
