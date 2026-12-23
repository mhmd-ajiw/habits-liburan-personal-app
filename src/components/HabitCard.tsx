import { useState } from 'react';
import { Check, FileEdit } from 'lucide-react';
import type { HabitTemplate } from '../types';

const CATEGORY_STYLES: Record<string, string> = {
  Kesehatan:
    'bg-light-emerald-tint/80 dark:bg-dark-emerald-tint/60 text-light-on-emerald-tint dark:text-dark-on-emerald-tint border-emerald/20',
  Belajar:
    'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
  Kerja:
    'bg-amber/10 dark:bg-dark-amber-tint text-light-on-amber-tint dark:text-dark-on-amber-tint border-light-amber-border dark:border-dark-amber-border',
  Pribadi:
    'bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface-muted dark:text-dark-on-surface-muted border-light-border dark:border-dark-border',
};

interface HabitCardProps {
  habit: HabitTemplate;
  completed: boolean;
  note: string;
  onToggle: () => void;
  onSaveNote?: (note: string) => void;
  highlightCompleted?: boolean;
  compact?: boolean;
}

export function HabitCard({
  habit,
  completed,
  note,
  onToggle,
  onSaveNote,
  highlightCompleted = false,
  compact = false,
}: HabitCardProps) {
  const [editingNote, setEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState(note);
  const [justChecked, setJustChecked] = useState(false);

  const handleToggle = () => {
    if (!completed) {
      setJustChecked(true);
      setTimeout(() => setJustChecked(false), 300);
    }
    onToggle();
  };

  const handleSave = () => {
    if (onSaveNote && draftNote.trim() !== note) {
      onSaveNote(draftNote.trim());
    }
    setEditingNote(false);
  };

  const catStyle =
    CATEGORY_STYLES[habit.kategori] || CATEGORY_STYLES.Pribadi;

  return (
    <div
      className={`group rounded-2xl border transition-all duration-150 ${
        highlightCompleted && completed
          ? 'bg-light-emerald-tint/60 dark:bg-dark-emerald-tint/30 border-emerald/30'
          : 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border hover:border-emerald/40'
      } ${compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5'}`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleToggle}
          aria-pressed={completed}
          aria-label={`${completed ? 'Batalkan' : 'Selesaikan'} ${habit.nama_rutinitas}`}
          className="w-11 h-11 -ml-1.5 flex items-center justify-center rounded-full shrink-0 focus-visible:outline-2 focus-visible:outline-emerald"
        >
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all duration-150 ${
              completed
                ? 'bg-emerald border-emerald text-white shadow-sm'
                : 'border-light-border dark:border-dark-on-surface-muted/40 group-hover:border-emerald/60'
            } ${justChecked ? 'animate-check-pop' : ''}`}
          >
            {completed && <Check className="w-4 h-4 stroke-[3]" />}
          </span>
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-[15px] font-semibold transition-colors ${
                completed
                  ? 'line-through text-light-on-surface-muted dark:text-dark-on-surface-muted'
                  : 'text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {habit.nama_rutinitas}
            </span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${catStyle}`}>
              {habit.kategori}
            </span>
            {habit.tipe_jadwal === 'khusus_tanggal' && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-light-emerald-tint dark:bg-dark-emerald-tint text-light-on-emerald-tint dark:text-dark-on-emerald-tint">
                Khusus hari ini
              </span>
            )}
          </div>

          {note && !editingNote && (
            <p className="mt-1 text-xs text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
              {note}
            </p>
          )}
        </div>

        {onSaveNote && (
          <button
            type="button"
            onClick={() => {
              setDraftNote(note);
              setEditingNote((v) => !v);
            }}
            aria-label={`Catatan untuk ${habit.nama_rutinitas}`}
            title={note ? 'Edit catatan' : 'Tambah catatan'}
            className={`w-11 h-11 -mr-1.5 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              note || editingNote
                ? 'text-emerald-deep dark:text-emerald bg-light-emerald-tint/60 dark:bg-dark-emerald-tint/40'
                : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle'
            }`}
          >
            <FileEdit className="w-4 h-4" />
          </button>
        )}
      </div>

      {editingNote && onSaveNote && (
        <div className="mt-2.5 pl-10 flex items-center gap-2">
          <input
            type="text"
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
              if (e.key === 'Escape') setEditingNote(false);
            }}
            placeholder="Tulis catatan singkat..."
            maxLength={200}
            autoFocus
            className="flex-1 px-3 py-1.5 text-sm rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border focus:outline-none focus:border-emerald"
          />
          <button
            type="button"
            onClick={handleSave}
            className="px-3 py-1.5 min-h-[36px] rounded-xl bg-emerald-deep text-white text-xs font-semibold hover:bg-emerald transition-colors"
          >
            Simpan
          </button>
        </div>
      )}
    </div>
  );
}
