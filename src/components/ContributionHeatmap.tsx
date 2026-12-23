import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DailyProgress } from '../types';
import { addDays, formatFullDateId, formatMonthShortId, getIsoWeekday, toLocalDateStr } from '../utils/date';

interface ContributionHeatmapProps {
  progressMap: Map<string, DailyProgress>;
  monthsCount?: number;
}

function getLevel(p?: DailyProgress): 0 | 1 | 2 | 3 | 4 {
  if (!p || p.total === 0 || p.percentage === 0) return 0;
  if (p.percentage < 40) return 1;
  if (p.percentage < 80) return 2;
  if (p.percentage < 100) return 3;
  return 4;
}

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-[#E2E8F0] dark:bg-[#1E293B]',
  1: 'bg-[#D1FAE5] dark:bg-[#064E3B]',
  2: 'bg-[#6EE7B7] dark:bg-[#047857]',
  3: 'bg-[#10B981] dark:bg-[#10B981]',
  4: 'bg-[#047857] dark:bg-[#34D399]',
};

export function ContributionHeatmap({ progressMap, monthsCount = 5 }: ContributionHeatmapProps) {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const todayStr = toLocalDateStr();
  const [hovered, setHovered] = useState<DailyProgress | null>(() => progressMap.get(todayStr) ?? null);

  // Build grid of weeks (columns of 7 days, Monday..Sunday)
  const { weeks, monthLabels } = useMemo(() => {
    const totalDays = monthsCount * 30;
    const rawStart = addDays(todayStr, -totalDays);
    // Align start to Monday
    const startIso = getIsoWeekday(rawStart);
    const alignedStart = addDays(rawStart, -(startIso - 1));

    const cols: Array<Array<{ dateStr: string; progress?: DailyProgress; isFuture: boolean }>> = [];
    const labels: Array<{ colIndex: number; label: string }> = [];
    let cursor = alignedStart;
    let lastMonth = '';

    while (cursor <= todayStr) {
      const col: Array<{ dateStr: string; progress?: DailyProgress; isFuture: boolean }> = [];
      const colIdx = cols.length;
      const mLabel = formatMonthShortId(cursor);
      if (mLabel !== lastMonth) {
        labels.push({ colIndex: colIdx, label: mLabel });
        lastMonth = mLabel;
      }

      for (let r = 0; r < 7; r++) {
        const isFuture = cursor > todayStr;
        col.push({
          dateStr: cursor,
          progress: isFuture ? undefined : progressMap.get(cursor),
          isFuture,
        });
        cursor = addDays(cursor, 1);
      }
      cols.push(col);
    }

    return { weeks: cols, monthLabels: labels };
  }, [progressMap, monthsCount, todayStr]);

  // Auto scroll horizontally to newest right edge on mobile
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [weeks.length]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold">Peta Kontribusi</h2>
          <p className="text-xs text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Intensitas penyelesaian harian gaya GitHub (klik titik untuk buka hari)
          </p>
        </div>

        {hovered && (
          <div className="px-3 py-1.5 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-xs font-medium tabular-nums">
            {formatFullDateId(hovered.dateStr)} • {hovered.completed}/{hovered.total} rutinitas selesai
          </div>
        )}
      </div>

      <div ref={scrollRef} className="overflow-x-auto pb-2 custom-scrollbar">
        <div className="inline-flex gap-2 min-w-max">
          {/* Weekday labels */}
          <div className="grid grid-rows-7 gap-1.5 pt-5 pr-1 text-[10px] font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted">
            <span>Sen</span>
            <span />
            <span>Rab</span>
            <span />
            <span>Jum</span>
            <span />
            <span />
          </div>

          <div className="flex flex-col gap-1.5">
            {/* Month labels row */}
            <div className="relative h-4 text-[11px] font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {monthLabels.map((m) => (
                <span
                  key={`${m.colIndex}-${m.label}`}
                  style={{ left: `${m.colIndex * 20}px` }}
                  className="absolute top-0"
                >
                  {m.label}
                </span>
              ))}
            </div>

            {/* Dot grid */}
            <div className="flex gap-1.5">
              {weeks.map((col, cIdx) => (
                <div key={cIdx} className="grid grid-rows-7 gap-1.5">
                  {col.map((cell) => {
                    if (cell.isFuture) {
                      return <span key={cell.dateStr} className="w-3.5 h-3.5 rounded-full opacity-0" />;
                    }
                    const level = getLevel(cell.progress);
                    const isSelected = hovered?.dateStr === cell.dateStr;
                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        onMouseEnter={() =>
                          setHovered(
                            cell.progress ?? { dateStr: cell.dateStr, total: 0, completed: 0, percentage: 0 }
                          )
                        }
                        onFocus={() =>
                          setHovered(
                            cell.progress ?? { dateStr: cell.dateStr, total: 0, completed: 0, percentage: 0 }
                          )
                        }
                        onClick={() => navigate(`/?date=${cell.dateStr}`)}
                        aria-label={`${formatFullDateId(cell.dateStr)}: ${cell.progress?.completed ?? 0} dari ${
                          cell.progress?.total ?? 0
                        } selesai`}
                        className={`w-3.5 h-3.5 rounded-full transition-transform hover:scale-125 focus-visible:outline-2 focus-visible:outline-emerald ${
                          LEVEL_CLASSES[level]
                        } ${isSelected ? 'ring-2 ring-light-on-surface dark:ring-white' : ''}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end gap-1.5 text-[11px] font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
        <span>0%</span>
        {([0, 1, 2, 3, 4] as const).map((lvl) => (
          <span key={lvl} className={`w-3 h-3 rounded-full ${LEVEL_CLASSES[lvl]}`} />
        ))}
        <span>100%</span>
      </div>
    </div>
  );
}
