import { useEffect, useState } from 'react';

const PARTICLES = [
  { tx: '-70px', ty: '-85px', rot: '-140deg', color: '#10B981' },
  { tx: '-40px', ty: '-110px', rot: '120deg', color: '#34D399' },
  { tx: '0px', ty: '-120px', rot: '90deg', color: '#F59E0B' },
  { tx: '45px', ty: '-105px', rot: '-90deg', color: '#10B981' },
  { tx: '75px', ty: '-80px', rot: '160deg', color: '#38BDF8' },
  { tx: '-85px', ty: '-35px', rot: '-60deg', color: '#FBBF24' },
  { tx: '85px', ty: '-40px', rot: '110deg', color: '#F43F5E' },
  { tx: '-25px', ty: '-75px', rot: '200deg', color: '#6EE7B7' },
  { tx: '30px', ty: '-70px', rot: '-180deg', color: '#F59E0B' },
];

export function ConfettiBurst({ triggerKey }: { triggerKey: number }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (triggerKey <= 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 1150);
    return () => clearTimeout(timer);
  }, [triggerKey]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-1/3 z-50 flex justify-center overflow-visible"
    >
      <div className="relative">
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className="animate-confetti absolute w-2.5 h-2.5 rounded-sm"
            style={
              {
                backgroundColor: p.color,
                '--tx': p.tx,
                '--ty': p.ty,
                '--rot': p.rot,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
