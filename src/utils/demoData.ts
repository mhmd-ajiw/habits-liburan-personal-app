import type { HabitLog, HabitTemplate } from '../types';
import { addDays, formatFullDateId, toLocalDateStr } from '../utils/date';
import { getHabitsForDate } from '../engine/schedule';

export function generateDemoData(todayStr: string = toLocalDateStr()): {
  templates: HabitTemplate[];
  logs: HabitLog[];
} {
  const startDate = addDays(todayStr, -30);

  const templates: HabitTemplate[] = [
    {
      habit_id: 'H001',
      nama_rutinitas: 'Olahraga 30 menit',
      kategori: 'Kesehatan',
      tipe_jadwal: 'harian',
      hari_aktif: '',
      mulai_tanggal: startDate,
      selesai_tanggal: '',
      status_aktif: true,
      urutan: 1,
      dibuat_pada: startDate,
    },
    {
      habit_id: 'H002',
      nama_rutinitas: 'Membaca 15 halaman',
      kategori: 'Belajar',
      tipe_jadwal: 'hari_tertentu',
      hari_aktif: '1|3|5',
      mulai_tanggal: startDate,
      selesai_tanggal: '',
      status_aktif: true,
      urutan: 2,
      dibuat_pada: startDate,
    },
    {
      habit_id: 'H003',
      nama_rutinitas: 'Meditasi pagi 10 menit',
      kategori: 'Pribadi',
      tipe_jadwal: 'harian',
      hari_aktif: '',
      mulai_tanggal: startDate,
      selesai_tanggal: '',
      status_aktif: true,
      urutan: 3,
      dibuat_pada: startDate,
    },
    {
      habit_id: 'H004',
      nama_rutinitas: 'Review catatan harian',
      kategori: 'Belajar',
      tipe_jadwal: 'harian',
      hari_aktif: '',
      mulai_tanggal: startDate,
      selesai_tanggal: '',
      status_aktif: true,
      urutan: 4,
      dibuat_pada: startDate,
    },
    {
      habit_id: 'H005',
      nama_rutinitas: 'Minum air 2 liter',
      kategori: 'Kesehatan',
      tipe_jadwal: 'harian',
      hari_aktif: '',
      mulai_tanggal: startDate,
      selesai_tanggal: '',
      status_aktif: true,
      urutan: 5,
      dibuat_pada: startDate,
    },
    {
      habit_id: 'H006',
      nama_rutinitas: 'Rapikan meja kerja',
      kategori: 'Pribadi',
      tipe_jadwal: 'khusus_tanggal',
      hari_aktif: '',
      mulai_tanggal: todayStr,
      selesai_tanggal: todayStr,
      status_aktif: true,
      urutan: 6,
      dibuat_pada: todayStr,
    },
  ];

  const logs: HabitLog[] = [];
  const sampleNotes: Record<string, string> = {
    H001: 'Lari santai dan stretching pagi',
    H002: 'Lanjut baca buku Atomic Habits',
    H004: 'Rangkum poin penting hari ini',
  };

  let cursor = startDate;
  let dayIdx = 0;
  while (cursor <= todayStr) {
    const active = getHabitsForDate(cursor, templates);
    const isToday = cursor === todayStr;

    active.forEach((h, i) => {
      let selesai = false;
      if (isToday) {
        selesai = i < 4; // 4 dari 6 selesai di hari ini agar mirip referensi visual
      } else {
        // Pola realistis (~75-85% konsistensi)
        const hash = (dayIdx * 7 + i * 3) % 10;
        selesai = hash < 8;
      }

      if (selesai || isToday) {
        logs.push({
          tanggal: cursor,
          tanggal_teks: formatFullDateId(cursor),
          habit_id: h.habit_id,
          selesai,
          catatan: selesai && dayIdx % 5 === 0 && sampleNotes[h.habit_id] ? sampleNotes[h.habit_id] : '',
        });
      }
    });

    cursor = addDays(cursor, 1);
    dayIdx++;
  }

  return { templates, logs };
}
