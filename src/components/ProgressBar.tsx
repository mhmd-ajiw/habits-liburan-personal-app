interface ProgressBarProps {
  percentage: number;
  heightClass?: string;
  className?: string;
}

export function ProgressBar({ percentage, heightClass = 'h-2.5', className = '' }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`w-full overflow-hidden rounded-full bg-light-surface-subtle dark:bg-dark-surface-subtle ${heightClass} ${className}`}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ease-out ${
          clamped === 100
            ? 'bg-gradient-to-r from-emerald to-emerald-deep dark:from-emerald dark:to-teal-300'
            : 'bg-emerald'
        }`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
