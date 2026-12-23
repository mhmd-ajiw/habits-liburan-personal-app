import { CloudOff, Download } from 'lucide-react';
import { useState } from 'react';
import { useHabitStore } from '../store/useHabitStore';

export function BackupBanner() {
  const unsavedCount = useHabitStore((s) => s.unsavedCount);
  const templates = useHabitStore((s) => s.templates);
  const logs = useHabitStore((s) => s.logs);
  const markBackedUp = useHabitStore((s) => s.markBackedUp);
  const [downloading, setDownloading] = useState(false);

  if (unsavedCount <= 0) return null;

  const handleQuickBackup = async () => {
    setDownloading(true);
    try {
      const { downloadBackupZip } = await import('../services/csv');
      await downloadBackupZip(templates, logs);
      markBackedUp();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-light-amber-tint dark:bg-dark-amber-tint border border-light-amber-border dark:border-dark-amber-border text-light-on-amber-tint dark:text-dark-on-amber-tint animate-card-enter"
    >
      <div className="flex items-center gap-2.5 text-sm font-medium">
        <CloudOff className="w-4 h-4 shrink-0 text-amber" />
        <span className="tabular-nums">{unsavedCount} perubahan belum diunduh</span>
      </div>
      <button
        type="button"
        onClick={handleQuickBackup}
        disabled={downloading}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-light-surface dark:bg-dark-surface border border-light-amber-border dark:border-dark-amber-border text-xs font-semibold text-light-on-amber-tint dark:text-dark-on-amber-tint hover:bg-amber/10 active:scale-95 transition-all"
      >
        <Download className="w-3.5 h-3.5" />
        {downloading ? 'Menyiapkan...' : 'Simpan & Unduh CSV'}
      </button>
    </div>
  );
}
