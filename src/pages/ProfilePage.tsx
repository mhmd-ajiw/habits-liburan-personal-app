import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CalendarCheck,
  CheckCircle2,
  Flame,
  Footprints,
  Lock,
  Pencil,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  AlertCircle,
} from 'lucide-react';
import { useHabitStore } from '../store/useHabitStore';
import { computeStatsSummary } from '../engine/analytics';
import { ProgressBar } from '../components/ProgressBar';

function useCountUp(target: number, duration = 550): number {
  const [val, setVal] = useState(target);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVal(target);
      return;
    }
    let start: number | null = null;
    let rafId = 0;
    const step = (ts: number) => {
      if (start === null) start = ts;
      const elapsed = ts - start;
      const ratio = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - ratio, 3);
      setVal(Math.round(target * eased));
      if (ratio < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return val;
}

const ACCENT_MAP: Record<string, string> = {
  emerald: 'bg-light-emerald-tint dark:bg-dark-emerald-tint text-light-on-emerald-tint dark:text-dark-on-emerald-tint',
  sky: 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300',
  amber: 'bg-light-amber-tint dark:bg-dark-amber-tint text-light-on-amber-tint dark:text-dark-on-amber-tint',
  violet: 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300',
  rose: 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300',
};

export function ProfilePage() {
  const templates = useHabitStore((s) => s.templates);
  const logs = useHabitStore((s) => s.logs);
  const profile = useHabitStore((s) => s.profile);
  const updateProfile = useHabitStore((s) => s.updateProfile);

  const stats = useMemo(() => computeStatsSummary(templates, logs), [templates, logs]);

  const animCurrentStreak = useCountUp(stats.currentStreak);
  const animBestStreak = useCountUp(stats.bestStreak);
  const animConsistency = useCountUp(stats.totalConsistency);
  const animCompleted = useCountUp(stats.totalCompleted);

  const [editOpen, setEditOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [avatarDraft, setAvatarDraft] = useState(profile.avatar);
  const [accentDraft, setAccentDraft] = useState(profile.accent);
  const [mottoDraft, setMottoDraft] = useState(profile.motto);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const openEdit = () => {
    setNameDraft(profile.name);
    setAvatarDraft(profile.avatar);
    setAccentDraft(profile.accent);
    setMottoDraft(profile.motto);
    setEditOpen(true);
    dialogRef.current?.showModal();
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: nameDraft.trim() || 'Pengguna',
      avatar: avatarDraft.trim().slice(0, 2) || 'HL',
      accent: accentDraft,
      motto: mottoDraft.trim() || 'Konsisten langkah kecil setiap hari.',
    });
    setEditOpen(false);
    dialogRef.current?.close();
  };

  const unlockedCount = stats.badges.filter((b) => b.unlocked).length;

  const renderBadgeIcon = (icon: (typeof stats.badges)[number]['icon']) => {
    switch (icon) {
      case 'footprints':
        return <Footprints className="w-5 h-5" />;
      case 'flame':
        return <Flame className="w-5 h-5" />;
      case 'trophy':
        return <Trophy className="w-5 h-5" />;
      case 'sparkles':
        return <Sparkles className="w-5 h-5" />;
      case 'check':
        return <CheckCircle2 className="w-5 h-5" />;
      default:
        return <Award className="w-5 h-5" />;
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Profile Header Card */}
      <section className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold shrink-0 ${
              ACCENT_MAP[profile.accent] || ACCENT_MAP.emerald
            }`}
          >
            {profile.avatar}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">{profile.name}</h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-light-emerald-tint dark:bg-dark-emerald-tint text-light-on-emerald-tint dark:text-dark-on-emerald-tint">
                <ShieldCheck className="w-3.5 h-3.5" />
                Penyimpanan Lokal Aktif
              </span>
            </div>
            <p className="text-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-1">
              {profile.motto}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openEdit}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-light-border dark:border-dark-border text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors shrink-0"
        >
          <Pencil className="w-4 h-4" />
          Edit Profil
        </button>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-light-on-surface-muted">Current Streak</span>
            <span className="w-8 h-8 rounded-full bg-light-amber-tint dark:bg-dark-amber-tint flex items-center justify-center text-amber">
              <Flame className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold tabular-nums">
            {animCurrentStreak} <span className="text-sm font-medium text-light-on-surface-muted">Hari</span>
          </p>
        </div>

        <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-light-on-surface-muted">Best Streak</span>
            <span className="w-8 h-8 rounded-full bg-light-emerald-tint dark:bg-dark-emerald-tint flex items-center justify-center text-emerald-deep dark:text-emerald">
              <Trophy className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold tabular-nums">
            {animBestStreak} <span className="text-sm font-medium text-light-on-surface-muted">Hari</span>
          </p>
        </div>

        <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-light-on-surface-muted">Konsistensi Total</span>
            <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                className="text-light-surface-subtle dark:text-dark-surface-subtle"
              />
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeDasharray={`${(stats.totalConsistency / 100) * 88} 88`}
                strokeLinecap="round"
                className="text-emerald transition-all duration-500"
              />
            </svg>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-deep dark:text-emerald tabular-nums">
            {animConsistency}%
          </p>
        </div>

        <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-light-on-surface-muted">Total Tuntas</span>
            <span className="w-8 h-8 rounded-full bg-light-emerald-tint dark:bg-dark-emerald-tint flex items-center justify-center text-emerald-deep dark:text-emerald">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold tabular-nums">
            {animCompleted}{' '}
            <span className="text-xs font-medium text-light-on-surface-muted">Checklist</span>
          </p>
          <p className="text-[11px] text-light-on-surface-muted mt-0.5 tabular-nums">
            dari {stats.totalActiveDays} hari aktif
          </p>
        </div>
      </section>

      {/* Insight Otomatis */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Hasil Analisis Otomatis</h2>
          <span className="text-xs text-light-on-surface-muted">Dihitung lokal dari template & data</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-light-emerald-tint dark:bg-dark-emerald-tint flex items-center justify-center text-emerald-deep dark:text-emerald shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-light-on-surface-muted">Rutinitas Paling Konsisten</p>
              <p className="text-sm font-bold tabular-nums">
                {stats.mostConsistent
                  ? `${stats.mostConsistent.name} (${stats.mostConsistent.percentage}%)`
                  : 'Belum cukup data'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-light-amber-tint dark:bg-dark-amber-tint flex items-center justify-center text-amber shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-light-on-surface-muted">Perlu Perhatian / Sering Terlewat</p>
              <p className="text-sm font-bold tabular-nums">
                {stats.needsAttention
                  ? `${stats.needsAttention.name} (${stats.needsAttention.percentage}%)`
                  : 'Belum cukup data'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-light-surface-subtle dark:bg-dark-surface-subtle flex items-center justify-center text-light-on-surface-muted shrink-0">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-light-on-surface-muted">Hari Paling Produktif vs Rawan Bolong</p>
              <p className="text-sm font-bold tabular-nums">
                {stats.bestWeekday && stats.weakestWeekday
                  ? `${stats.bestWeekday.day} (${stats.bestWeekday.percentage}%) vs ${stats.weakestWeekday.day} (${stats.weakestWeekday.percentage}%)`
                  : 'Belum cukup data'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-light-emerald-tint/60 dark:bg-dark-emerald-tint/40 border border-emerald/25 p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface flex items-center justify-center text-emerald-deep dark:text-emerald shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-light-on-emerald-tint dark:text-dark-on-emerald-tint">Tren Periode</p>
              <p className="text-sm font-bold text-light-on-emerald-tint dark:text-dark-on-emerald-tint tabular-nums">
                {stats.trendDelta > 0
                  ? `+${stats.trendDelta}% lebih baik dibanding periode sebelumnya`
                  : stats.trendDelta < 0
                    ? `${stats.trendDelta}% dibanding periode sebelumnya`
                    : 'Stabil dibanding periode sebelumnya'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Performa per Kategori */}
      {stats.categoryPerformance.length > 0 && (
        <section className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 shadow-sm">
          <h2 className="text-base font-bold mb-4">Performa per Kategori</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {stats.categoryPerformance.map((cat) => (
              <div
                key={cat.category}
                className="rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border p-3.5 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">{cat.category}</span>
                  <span className="font-bold text-emerald-deep dark:text-emerald tabular-nums">
                    {cat.percentage}%
                  </span>
                </div>
                <ProgressBar percentage={cat.percentage} heightClass="h-2" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Pencapaian & Badge */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Pencapaian & Badge</h2>
          <span className="text-xs font-medium text-light-on-surface-muted tabular-nums">
            {unlockedCount} dari {stats.badges.length} lencana terbuka
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {stats.badges.map((b) => (
            <div
              key={b.id}
              title={b.description}
              className={`rounded-2xl border p-4 flex flex-col items-center text-center gap-2 transition-all ${
                b.unlocked
                  ? 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border shadow-sm hover:-translate-y-0.5'
                  : 'bg-light-surface/50 dark:bg-dark-surface/40 border-dashed border-light-border dark:border-dark-border opacity-60'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center ${
                  b.unlocked
                    ? b.accent === 'amber'
                      ? 'bg-light-amber-tint dark:bg-dark-amber-tint text-amber'
                      : 'bg-light-emerald-tint dark:bg-dark-emerald-tint text-emerald-deep dark:text-emerald'
                    : 'bg-light-surface-subtle dark:bg-dark-surface-subtle text-light-on-surface-muted'
                }`}
              >
                {b.unlocked ? renderBadgeIcon(b.icon) : <Lock className="w-4 h-4" />}
              </div>
              <p className="text-xs font-bold leading-snug">{b.title}</p>
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  b.unlocked
                    ? b.accent === 'amber'
                      ? 'text-amber'
                      : 'text-emerald-deep dark:text-emerald'
                    : 'text-light-on-surface-muted'
                }`}
              >
                {b.progressText}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Edit Profile Dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby="edit-profile-title"
        onCancel={(e) => {
          e.preventDefault();
          setEditOpen(false);
          dialogRef.current?.close();
        }}
        className="w-[calc(100%-2rem)] max-w-md rounded-2xl bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border p-6 shadow-xl m-auto"
      >
        <h1 id="edit-profile-title" className="text-lg font-bold mb-4">
          Edit Profil Lokal
        </h1>
        {editOpen && (
          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-light-on-surface-muted mb-1">
                  Nama Panggilan
                </label>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  maxLength={40}
                  autoFocus
                  className="w-full px-3 py-2 min-h-[44px] rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-light-on-surface-muted mb-1">
                  Inisial / Emoji
                </label>
                <input
                  type="text"
                  value={avatarDraft}
                  onChange={(e) => setAvatarDraft(e.target.value)}
                  maxLength={2}
                  className="w-full px-3 py-2 min-h-[44px] rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-sm text-center font-bold"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-light-on-surface-muted mb-1.5">
                Warna Aksen Avatar
              </span>
              <div className="flex gap-2">
                {(['emerald', 'sky', 'amber', 'violet', 'rose'] as const).map((acc) => (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => setAccentDraft(acc)}
                    className={`w-9 h-9 rounded-full capitalize text-xs font-bold border-2 transition-transform ${
                      ACCENT_MAP[acc]
                    } ${accentDraft === acc ? 'scale-110 border-light-on-surface dark:border-white' : 'border-transparent'}`}
                  >
                    {acc[0].toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-light-on-surface-muted mb-1">
                Motto Pribadi
              </label>
              <input
                type="text"
                value={mottoDraft}
                onChange={(e) => setMottoDraft(e.target.value)}
                maxLength={100}
                className="w-full px-3 py-2 min-h-[44px] rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setEditOpen(false);
                  dialogRef.current?.close();
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-deep text-white text-sm font-semibold hover:bg-emerald"
              >
                Simpan Profil
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
