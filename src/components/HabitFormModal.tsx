import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { HabitCategory, HabitTemplate, ScheduleType } from '../types';
import { ISO_DAY_SHORT, toLocalDateStr } from '../utils/date';

const CATEGORIES: HabitCategory[] = ['Kesehatan', 'Belajar', 'Kerja', 'Pribadi'];

interface HabitFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultDate?: string;
  editingTemplate?: HabitTemplate | null;
  onSubmit: (data: {
    nama_rutinitas: string;
    kategori: HabitCategory;
    tipe_jadwal: ScheduleType;
    hari_aktif: string;
    mulai_tanggal: string;
    selesai_tanggal: string;
    status_aktif: boolean;
  }) => Promise<void>;
}

export function HabitFormModal({
  open,
  onClose,
  defaultDate = toLocalDateStr(),
  editingTemplate = null,
  onSubmit,
}: HabitFormModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState<HabitCategory>('Kesehatan');
  const [tipeJadwal, setTipeJadwal] = useState<ScheduleType>('harian');
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 3, 5]);
  const [mulaiTanggal, setMulaiTanggal] = useState(defaultDate);
  const [selesaiTanggal, setSelesaiTanggal] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (editingTemplate) {
        setNama(editingTemplate.nama_rutinitas);
        setKategori(editingTemplate.kategori);
        setTipeJadwal(editingTemplate.tipe_jadwal);
        const days = editingTemplate.hari_aktif
          ? editingTemplate.hari_aktif.split('|').map(Number).filter((n) => n >= 1 && n <= 7)
          : [1, 3, 5];
        setSelectedDays(days.length > 0 ? days : [1, 3, 5]);
        setMulaiTanggal(editingTemplate.mulai_tanggal);
        setSelesaiTanggal(editingTemplate.selesai_tanggal || '');
      } else {
        setNama('');
        setKategori('Kesehatan');
        setTipeJadwal('harian');
        setSelectedDays([1, 3, 5]);
        setMulaiTanggal(defaultDate);
        setSelesaiTanggal('');
      }
      setError('');
    }
  }, [open, editingTemplate, defaultDate]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const toggleDay = (iso: number) => {
    setSelectedDays((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso].sort((a, b) => a - b)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nama.trim();
    if (!trimmed) {
      setError('Nama rutinitas wajib diisi.');
      return;
    }
    if (tipeJadwal === 'hari_tertentu' && selectedDays.length === 0) {
      setError('Pilih minimal 1 hari aktif.');
      return;
    }
    if (selesaiTanggal && tipeJadwal !== 'khusus_tanggal' && selesaiTanggal < mulaiTanggal) {
      setError('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        nama_rutinitas: trimmed,
        kategori,
        tipe_jadwal: tipeJadwal,
        hari_aktif: tipeJadwal === 'hari_tertentu' ? selectedDays.join('|') : '',
        mulai_tanggal: mulaiTanggal,
        selesai_tanggal: tipeJadwal === 'khusus_tanggal' ? mulaiTanggal : selesaiTanggal,
        status_aktif: editingTemplate ? editingTemplate.status_aktif : true,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="habit-form-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border p-6 shadow-xl m-auto"
    >
      <div className="flex items-center justify-between mb-5">
        <h1 id="habit-form-title" className="text-lg font-bold">
          {editingTemplate ? 'Edit Rutinitas' : 'Tambah Rutinitas Baru'}
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup modal"
          className="w-10 h-10 rounded-full flex items-center justify-center text-light-on-surface-muted hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="habit-name" className="block text-xs font-semibold uppercase tracking-wide text-light-on-surface-muted dark:text-dark-on-surface-muted mb-1.5">
            Nama Rutinitas
          </label>
          <input
            id="habit-name"
            type="text"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            maxLength={120}
            autoFocus
            placeholder="Contoh: Olahraga 30 menit"
            className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-sm focus:outline-none focus:border-emerald"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold uppercase tracking-wide text-light-on-surface-muted dark:text-dark-on-surface-muted mb-1.5">
            Kategori
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setKategori(cat)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  kategori === cat
                    ? 'bg-emerald-deep text-white border-emerald-deep'
                    : 'bg-light-bg dark:bg-dark-bg border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:border-emerald/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold uppercase tracking-wide text-light-on-surface-muted dark:text-dark-on-surface-muted mb-1.5">
            Tipe Jadwal
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: 'harian', label: 'Harian' },
                { value: 'hari_tertentu', label: 'Hari Tertentu' },
                { value: 'khusus_tanggal', label: 'Hanya Tanggal Ini' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTipeJadwal(opt.value)}
                className={`min-h-[42px] px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  tipeJadwal === opt.value
                    ? 'bg-light-emerald-tint dark:bg-dark-emerald-tint text-light-on-emerald-tint dark:text-dark-on-emerald-tint border-emerald'
                    : 'bg-light-bg dark:bg-dark-bg border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {tipeJadwal === 'hari_tertentu' && (
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wide text-light-on-surface-muted dark:text-dark-on-surface-muted mb-1.5">
              Pilih Hari Aktif
            </span>
            <div className="grid grid-cols-7 gap-1.5">
              {ISO_DAY_SHORT.map((lbl, idx) => {
                const iso = idx + 1;
                const active = selectedDays.includes(iso);
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => toggleDay(iso)}
                    aria-pressed={active}
                    className={`min-h-[42px] rounded-xl text-xs font-bold border transition-all ${
                      active
                        ? 'bg-emerald text-white border-emerald'
                        : 'bg-light-bg dark:bg-dark-bg border-light-border dark:border-dark-border text-light-on-surface-muted'
                    }`}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="start-date" className="block text-xs font-semibold uppercase tracking-wide text-light-on-surface-muted dark:text-dark-on-surface-muted mb-1.5">
              {tipeJadwal === 'khusus_tanggal' ? 'Tanggal Khusus' : 'Mulai Tanggal'}
            </label>
            <input
              id="start-date"
              type="date"
              value={mulaiTanggal}
              onChange={(e) => setMulaiTanggal(e.target.value)}
              className="w-full px-3 py-2 min-h-[44px] rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-sm tabular-nums focus:outline-none focus:border-emerald"
            />
          </div>
          {tipeJadwal !== 'khusus_tanggal' && (
            <div>
              <label htmlFor="end-date" className="block text-xs font-semibold uppercase tracking-wide text-light-on-surface-muted dark:text-dark-on-surface-muted mb-1.5">
                Selesai Tanggal (Opsional)
              </label>
              <input
                id="end-date"
                type="date"
                value={selesaiTanggal}
                onChange={(e) => setSelesaiTanggal(e.target.value)}
                className="w-full px-3 py-2 min-h-[44px] rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-sm tabular-nums focus:outline-none focus:border-emerald"
              />
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-coral">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-light-on-surface-muted hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-deep hover:bg-emerald text-white text-sm font-semibold transition-colors active:scale-[0.99]"
          >
            {saving ? 'Menyimpan...' : 'Simpan ke Template'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
