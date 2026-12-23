const pad = (n: number): string => String(n).padStart(2, '0');

/**
 * Format Date object ke string YYYY-MM-DD menggunakan waktu LOKAL (anti-bug UTC).
 */
export function toLocalDateStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Parse YYYY-MM-DD menjadi Date lokal pada pukul 12:00 siang agar aman dari DST/offset.
 */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateStr: string, delta: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + delta);
  return toLocalDateStr(d);
}

export function addMonths(yearMonth: string, delta: number): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1, 12, 0, 0, 0);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/**
 * ISO Weekday: Senin = 1 ... Minggu = 7
 */
export function getIsoWeekday(dateStr: string): number {
  const day = parseLocalDate(dateStr).getDay();
  return day === 0 ? 7 : day;
}

const fullDateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const dayMonthFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
});

const monthYearFormatter = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  year: 'numeric',
});

const monthShortFormatter = new Intl.DateTimeFormat('id-ID', {
  month: 'short',
});

const weekdayLongFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
});

/** Contoh: "Rabu, 23 Desember 2026" */
export function formatFullDateId(dateStr: string): string {
  return fullDateFormatter.format(parseLocalDate(dateStr));
}

/** Contoh: "1 Des 2026" */
export function formatShortDateId(dateStr: string): string {
  return shortDateFormatter.format(parseLocalDate(dateStr));
}

/** Contoh: "23 Des" */
export function formatDayMonthId(dateStr: string): string {
  return dayMonthFormatter.format(parseLocalDate(dateStr));
}

/** Contoh: "Desember 2026" */
export function formatMonthYearId(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  return monthYearFormatter.format(new Date(y, (m || 1) - 1, 1, 12));
}

export function formatMonthShortId(dateStr: string): string {
  return monthShortFormatter.format(parseLocalDate(dateStr));
}

export function formatWeekdayLongId(dateStr: string): string {
  return weekdayLongFormatter.format(parseLocalDate(dateStr));
}

/** Rentang Senin - Minggu dari suatu tanggal */
export function getWeekRange(anchorDateStr: string): { start: string; end: string; dates: string[] } {
  const isoDay = getIsoWeekday(anchorDateStr);
  const start = addDays(anchorDateStr, -(isoDay - 1));
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    dates.push(addDays(start, i));
  }
  return { start, end: dates[6], dates };
}

/** Format rentang minggu: "21 – 27 Desember 2026" atau "28 Des 2026 – 3 Jan 2027" */
export function formatWeekRangeId(startStr: string, endStr: string): string {
  const s = parseLocalDate(startStr);
  const e = parseLocalDate(endStr);
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) {
    const monthYear = monthYearFormatter.format(e);
    return `${s.getDate()} – ${e.getDate()} ${monthYear}`;
  }
  return `${formatShortDateId(startStr)} – ${formatShortDateId(endStr)}`;
}

/** Semua tanggal dalam 1 bulan (YYYY-MM), diurutkan dari tanggal terbaru ke terlama untuk akordion atau terlama ke terbaru */
export function getMonthDates(yearMonth: string, descending = true): string[] {
  const [y, m] = yearMonth.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const dates: string[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    dates.push(`${y}-${pad(m)}-${pad(day)}`);
  }
  return descending ? dates.reverse() : dates;
}

/** Stempel waktu backup Indonesia: "Rabu, 23 Desember 2026, 09.15 WIB" */
export function formatTimestampId(isoString: string | null): string {
  if (!isoString) return 'Belum pernah';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return 'Belum pernah';
  const datePart = fullDateFormatter.format(d);
  const hh = pad(d.getHours());
  const mm = pad(d.getMinutes());
  return `${datePart}, ${hh}.${mm} WIB`;
}

/** Sapaan adaptif waktu */
export function getGreetingId(now: Date = new Date()): string {
  const h = now.getHours();
  if (h >= 4 && h < 11) return 'Selamat pagi';
  if (h >= 11 && h < 15) return 'Selamat siang';
  if (h >= 15 && h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export const ISO_DAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
export const ISO_DAY_SHORT = ['S', 'S', 'R', 'K', 'J', 'S', 'M'];
