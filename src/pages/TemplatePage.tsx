import { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useHabitStore } from '../store/useHabitStore';
import type { HabitTemplate } from '../types';
import { formatScheduleDescription } from '../engine/schedule';
import { formatFullDateId, formatShortDateId, toLocalDateStr } from '../utils/date';
import { HabitFormModal } from '../components/HabitFormModal';

const FILTER_CATEGORIES = ['Semua', 'Kesehatan', 'Belajar', 'Kerja', 'Pribadi'] as const;

export function TemplatePage() {
  const templates = useHabitStore((s) => s.templates);
  const addTemplate = useHabitStore((s) => s.addTemplate);
  const updateTemplate = useHabitStore((s) => s.updateTemplate);
  const deleteTemplatePermanently = useHabitStore((s) => s.deleteTemplatePermanently);
  const reorderTemplates = useHabitStore((s) => s.reorderTemplates);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [tab, setTab] = useState<'aktif' | 'arsip'>('aktif');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HabitTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HabitTemplate | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  const filtered = useMemo(() => {
    return templates
      .filter((t) => (tab === 'aktif' ? t.status_aktif : !t.status_aktif))
      .filter((t) => categoryFilter === 'Semua' || t.kategori === categoryFilter)
      .filter((t) => t.nama_rutinitas.toLowerCase().includes(search.trim().toLowerCase()))
      .sort((a, b) => a.urutan - b.urutan);
  }, [templates, tab, categoryFilter, search]);

  const handleToggleActive = async (t: HabitTemplate) => {
    const nextActive = !t.status_aktif;
    await updateTemplate(t.habit_id, {
      status_aktif: nextActive,
      selesai_tanggal: !nextActive && !t.selesai_tanggal ? toLocalDateStr() : nextActive ? '' : t.selesai_tanggal,
    });
  };

  const handleMove = async (habitId: string, direction: -1 | 1) => {
    const sorted = [...templates].sort((a, b) => a.urutan - b.urutan);
    const idx = sorted.findIndex((t) => t.habit_id === habitId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return;
    const ids = sorted.map((t) => t.habit_id);
    [ids[idx], ids[targetIdx]] = [ids[targetIdx], ids[idx]];
    await reorderTemplates(ids);
  };

  const handleDropOn = async (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const sorted = [...templates].sort((a, b) => a.urutan - b.urutan);
    const ids = sorted.map((t) => t.habit_id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, dragId);
    setDragId(null);
    await reorderTemplates(ids);
  };

  const openDeleteConfirm = (t: HabitTemplate) => {
    setDeleteTarget(t);
    deleteDialogRef.current?.showModal();
  };

  const confirmDelete = async () => {
    if (deleteTarget) {
      await deleteTemplatePermanently(deleteTarget.habit_id);
    }
    setDeleteTarget(null);
    deleteDialogRef.current?.close();
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Template Rutinitas</h1>
          <p className="text-xs sm:text-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
            Sumber daftar rutinitas • template.csv
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-deep hover:bg-emerald text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors active:scale-[0.99]"
        >
          <Plus className="w-4 h-4" />
          Tambah Rutinitas
        </button>
      </header>

      {/* Search + Aktif/Diarsipkan */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-light-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari rutinitas..."
            aria-label="Cari rutinitas"
            className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-sm focus:outline-none focus:border-emerald"
          />
        </div>

        <div
          role="tablist"
          className="grid grid-cols-2 p-1 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border sm:w-56"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'aktif'}
            onClick={() => setTab('aktif')}
            className={`min-h-[38px] rounded-lg text-sm font-semibold transition-all ${
              tab === 'aktif'
                ? 'bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface dark:text-dark-on-surface shadow-sm'
                : 'text-light-on-surface-muted'
            }`}
          >
            Aktif
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'arsip'}
            onClick={() => setTab('arsip')}
            className={`min-h-[38px] rounded-lg text-sm font-semibold transition-all ${
              tab === 'arsip'
                ? 'bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface dark:text-dark-on-surface shadow-sm'
                : 'text-light-on-surface-muted'
            }`}
          >
            Diarsipkan
          </button>
        </div>
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap gap-2">
        {FILTER_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                active
                  ? 'bg-emerald-deep text-white border-emerald-deep'
                  : 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:border-emerald/50'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Template List */}
      <div className="flex flex-col gap-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-8 text-center text-sm text-light-on-surface-muted">
            {tab === 'aktif'
              ? 'Tidak ada rutinitas aktif yang sesuai filter.'
              : 'Belum ada rutinitas yang diarsipkan.'}
          </div>
        ) : (
          filtered.map((t) => (
            <div
              key={t.habit_id}
              draggable
              onDragStart={() => setDragId(t.habit_id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropOn(t.habit_id)}
              className={`rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                dragId === t.habit_id ? 'opacity-50 scale-[0.99]' : 'hover:border-emerald/40'
              }`}
            >
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className="flex items-center gap-1 pt-0.5 sm:pt-0">
                  <span
                    title="Seret untuk ubah urutan"
                    className="hidden sm:inline-flex text-light-on-surface-muted/60 cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <div className="flex sm:hidden flex-col">
                    <button
                      type="button"
                      onClick={() => handleMove(t.habit_id, -1)}
                      aria-label="Naikkan urutan"
                      className="p-1 text-light-on-surface-muted"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(t.habit_id, 1)}
                      aria-label="Turunkan urutan"
                      className="p-1 text-light-on-surface-muted"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[15px]">{t.nama_rutinitas}</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface-muted dark:text-dark-on-surface-muted border border-light-border dark:border-dark-border">
                      {t.kategori}
                    </span>
                  </div>
                  <p className="text-xs text-light-on-surface-muted dark:text-dark-on-surface-muted mt-1 tabular-nums">
                    {t.tipe_jadwal === 'khusus_tanggal'
                      ? `Khusus: ${formatFullDateId(t.mulai_tanggal)}`
                      : formatScheduleDescription(t)}{' '}
                    • Mulai {formatShortDateId(t.mulai_tanggal)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  role="switch"
                  aria-checked={t.status_aktif}
                  aria-label={t.status_aktif ? 'Arsipkan rutinitas' : 'Aktifkan rutinitas'}
                  onClick={() => handleToggleActive(t)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                    t.status_aktif ? 'bg-emerald justify-end' : 'bg-light-border dark:bg-dark-surface-subtle justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditing(t);
                    setModalOpen(true);
                  }}
                  aria-label={`Edit ${t.nama_rutinitas}`}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-light-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => openDeleteConfirm(t)}
                  aria-label={`Hapus permanen ${t.nama_rutinitas}`}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-coral hover:bg-coral/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add/Edit Modal */}
      <HabitFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingTemplate={editing}
        onSubmit={async (data) => {
          if (editing) {
            await updateTemplate(editing.habit_id, data);
          } else {
            await addTemplate(data);
          }
        }}
      />

      {/* Delete Confirmation Dialog */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-habit-title"
        className="w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border p-6 shadow-xl m-auto"
      >
        <h1 id="delete-habit-title" className="text-lg font-bold mb-2">
          Hapus rutinitas permanen?
        </h1>
        <p className="text-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mb-5">
          Menghapus <strong>{deleteTarget?.nama_rutinitas}</strong> juga akan menghapus seluruh catatan terkait di{' '}
          <code>data.csv</code>. Jika ingin menjaga riwayat masa lalu, gunakan tombol arsip.
        </p>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => {
              setDeleteTarget(null);
              deleteDialogRef.current?.close();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-coral text-white text-sm font-semibold hover:opacity-90"
          >
            Hapus Permanen
          </button>
        </div>
      </dialog>
    </div>
  );
}
