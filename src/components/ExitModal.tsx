import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { useHabitStore } from '../store/useHabitStore';

interface ExitModalProps {
  open: boolean;
  onClose: () => void;
  onConfirmLeave: () => void;
}

export function ExitModal({ open, onClose, onConfirmLeave }: ExitModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const templates = useHabitStore((s) => s.templates);
  const logs = useHabitStore((s) => s.logs);
  const markBackedUp = useHabitStore((s) => s.markBackedUp);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleDownloadZip = async () => {
    setBusy(true);
    try {
      const { downloadBackupZip } = await import('../services/csv');
      await downloadBackupZip(templates, logs);
      markBackedUp();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadSeparate = async () => {
    setBusy(true);
    try {
      const { downloadTemplatesCsv, downloadLogsCsv } = await import('../services/csv');
      downloadTemplatesCsv(templates);
      setTimeout(() => downloadLogsCsv(logs), 250);
      markBackedUp();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="exit-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="w-[calc(100%-2rem)] max-w-md rounded-2xl bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border p-6 shadow-xl m-auto"
    >
      <div className="flex flex-col items-center text-center">
        <div className="w-14 h-14 rounded-full bg-light-amber-tint dark:bg-dark-amber-tint flex items-center justify-center mb-4">
          <Download className="w-6 h-6 text-amber" />
        </div>
        <h1 id="exit-modal-title" className="text-xl font-bold mb-2">
          Simpan perubahan sebelum keluar?
        </h1>
        <p className="text-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mb-6">
          Ada perubahan terbaru sejak backup terakhir. Unduh file CSV agar data tetap aman saat pindah perangkat.
        </p>

        <div className="w-full flex flex-col gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={handleDownloadZip}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-deep hover:bg-emerald text-white font-semibold text-sm transition-colors active:scale-[0.99]"
          >
            {busy ? 'Menyiapkan arsip...' : 'Unduh Paket Backup (.zip)'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleDownloadSeparate}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-light-surface-subtle dark:bg-dark-surface-subtle hover:bg-light-border/60 dark:hover:bg-dark-border text-sm font-semibold transition-colors"
          >
            Unduh CSV Terpisah
          </button>
          <button
            type="button"
            onClick={onConfirmLeave}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-light-border dark:border-dark-border hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle text-sm font-semibold transition-colors"
          >
            Keluar Tanpa Unduh
          </button>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="w-full min-h-[44px] px-4 py-2 text-sm font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
          >
            Batal
          </button>
        </div>
      </div>
    </dialog>
  );
}
