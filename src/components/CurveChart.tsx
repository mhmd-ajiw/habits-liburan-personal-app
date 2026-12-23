import { useMemo } from 'react';
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { DailyProgress } from '../types';
import { formatDayMonthId, formatFullDateId } from '../utils/date';
import { useHabitStore } from '../store/useHabitStore';
import { resolveIsDark } from '../utils/theme';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

export function CurveChart({ points }: { points: DailyProgress[] }) {
  const theme = useHabitStore((s) => s.theme);
  const isDark = resolveIsDark(theme);

  const data = useMemo(() => {
    return {
      labels: points.map((p) => formatDayMonthId(p.dateStr)),
      datasets: [
        {
          label: 'Konsistensi',
          data: points.map((p) => p.percentage),
          borderColor: isDark ? '#34D399' : '#10B981',
          borderWidth: 2.5,
          tension: 0.42,
          fill: true,
          backgroundColor: (ctx: { chart: ChartJS }) => {
            const { chart } = ctx;
            const { ctx: c, chartArea } = chart;
            if (!chartArea) return 'rgba(16, 185, 129, 0.12)';
            const gradient = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            gradient.addColorStop(0, isDark ? 'rgba(52, 211, 153, 0.28)' : 'rgba(16, 185, 129, 0.25)');
            gradient.addColorStop(1, 'rgba(16, 185, 129, 0.0)');
            return gradient;
          },
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: isDark ? '#34D399' : '#10B981',
          pointHoverBorderColor: isDark ? '#111827' : '#FFFFFF',
          pointHoverBorderWidth: 2,
        },
      ],
    };
  }, [points, isDark]);

  const options = useMemo<ChartOptions<'line'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isDark ? '#1E293B' : '#0F172A',
          titleColor: '#F8FAFC',
          bodyColor: '#F8FAFC',
          padding: 10,
          cornerRadius: 10,
          displayColors: false,
          callbacks: {
            title: (items) => {
              const idx = items[0]?.dataIndex ?? 0;
              const p = points[idx];
              return p ? formatFullDateId(p.dateStr) : '';
            },
            label: (item) => {
              const p = points[item.dataIndex];
              if (!p) return '';
              return `${p.percentage}% (${p.completed}/${p.total} selesai)`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: isDark ? '#94A3B8' : '#64748B',
            maxTicksLimit: 6,
            font: { size: 11 },
          },
        },
        y: {
          min: 0,
          max: 100,
          border: { display: false },
          grid: {
            color: isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(100, 116, 139, 0.1)',
          },
          ticks: {
            stepSize: 50,
            color: isDark ? '#94A3B8' : '#64748B',
            font: { size: 11 },
            callback: (val) => `${val}%`,
          },
        },
      },
    }),
    [points, isDark]
  );

  return (
    <div className="relative h-56 sm:h-64 w-full">
      <Line data={data} options={options} />
    </div>
  );
}
