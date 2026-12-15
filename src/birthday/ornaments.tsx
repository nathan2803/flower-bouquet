import React, { useId } from 'react';

/** A leaf pointing up from (0,0): length `l`, half-width `w`. */
export const leaf = (l: number, w: number) => `M0 0C${w} ${-l * 0.35} ${w} ${-l * 0.8} 0 ${-l}C${-w} ${-l * 0.8} ${-w} ${-l * 0.35} 0 0Z`;

/** Satin shading for the blush ribbon: light in the middle of a fold, deeper at the edges. */
const Satin: React.FC<{ id: string; vertical?: boolean }> = ({ id, vertical }) => (
  <linearGradient id={id} x1="0" y1="0" x2={vertical ? '0' : '1'} y2={vertical ? '1' : '1'}>
    <stop offset="0" stopColor="var(--bd-blush-dk)" />
    <stop offset="0.35" stopColor="var(--bd-blush-lt)" />
    <stop offset="0.62" stopColor="var(--bd-blush)" />
    <stop offset="1" stopColor="var(--bd-blush-dk)" />
  </linearGradient>
);

/** A satin bow with two loops and two tails, in the card's one blush colour. */
export const Bow: React.FC<{ className?: string }> = ({ className }) => {
  const g = `bow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg className={className} viewBox="0 0 120 96" aria-hidden="true">
      <defs>
        <Satin id={g} />
      </defs>
      {/* tails */}
      <path d="M55 47C49 63 41 76 28 91l14-4 5 8c8-15 14-30 16-46Z" fill={`url(#${g})`} />
      <path d="M65 47c6 16 14 29 27 44l-14-4-5 8c-8-15-14-30-16-46Z" fill={`url(#${g})`} />
      {/* loops */}
      <path d="M60 41C42 6 4 4 4 30c0 25 38 25 56 15Z" fill={`url(#${g})`} />
      <path d="M60 41C78 6 116 4 116 30c0 25-38 25-56 15Z" fill={`url(#${g})`} />
      {/* the fold inside each loop, and a little sheen */}
      <path d="M58 41C44 20 20 17 17 31c-2 13 24 17 41 12Z" fill="rgb(120 60 66 / 0.18)" />
      <path d="M62 41C76 20 100 17 103 31c2 13-24 17-41 12Z" fill="rgb(120 60 66 / 0.18)" />
      <path d="M52 34C40 22 24 18 15 23M68 34c12-12 28-16 37-11" fill="none" stroke="rgb(255 255 255 / 0.55)" strokeWidth="1.6" strokeLinecap="round" />
      {/* knot */}
      <rect x="49" y="33" width="22" height="20" rx="6" fill={`url(#${g})`} />
      <path d="M53 38c4-2 10-2 14 0" fill="none" stroke="rgb(255 255 255 / 0.5)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};

/** A length of satin ribbon wrapped round a sheet, with a row of tiny stitches along each edge. */
export const RibbonBand: React.FC<{ className?: string }> = ({ className }) => {
  const g = `band${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg className={className} viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <Satin id={g} vertical />
      </defs>
      <rect width="400" height="30" fill={`url(#${g})`} />
      <rect width="9" height="30" fill="rgb(120 60 66 / 0.2)" />
      <rect x="391" width="9" height="30" fill="rgb(120 60 66 / 0.2)" />
      <path d="M14 5H386M14 25H386" stroke="rgb(255 255 255 / 0.7)" strokeWidth="1" strokeDasharray="3 4" fill="none" />
    </svg>
  );
};

/** A small cluster of leaves, for the corner of a sheet. */
export const LeafCluster: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 110 90" fill="none" aria-hidden="true">
    <path d="M104 86C84 70 56 56 22 52" stroke="var(--bd-leaf)" strokeWidth="1.5" strokeLinecap="round" />
    {[
      [92, 76, 34, 12, -62],
      [78, 68, 38, 13, -118],
      [64, 62, 34, 12, -52],
      [50, 57, 36, 12, -112],
      [36, 53, 30, 10, -50],
      [24, 51, 26, 9, -100],
    ].map(([x, y, l, w, r], i) => (
      <path key={i} d={leaf(l, w)} transform={`translate(${x} ${y}) rotate(${r})`} fill={i % 2 ? 'var(--bd-leaf)' : 'var(--bd-sage)'} fillOpacity={i % 2 ? 0.55 : 0.7} />
    ))}
  </svg>
);

const DRIFT = [
  { left: '8%', top: '10%', size: 30, delay: -2, dur: 19, rot: 20 },
  { left: '84%', top: '18%', size: 24, delay: -9, dur: 23, rot: -40 },
  { left: '16%', top: '44%', size: 20, delay: -5, dur: 21, rot: 70 },
  { left: '90%', top: '52%', size: 32, delay: -13, dur: 25, rot: 5 },
  { left: '6%', top: '76%', size: 26, delay: -7, dur: 22, rot: -20 },
  { left: '78%', top: '86%', size: 22, delay: -16, dur: 20, rot: 50 },
];

/** A few leaves drifting slowly behind a section. They sit still for reduced motion. */
export const DriftingLeaves: React.FC = () => (
  <div className="drift" aria-hidden="true">
    {DRIFT.map((d, i) => (
      <svg
        key={i}
        className="drift__leaf"
        viewBox="-14 -34 28 38"
        style={{ left: d.left, top: d.top, width: d.size, animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s`, '--r': `${d.rot}deg` } as React.CSSProperties}
      >
        <path d={leaf(32, 11)} fill={i % 2 ? 'var(--bd-leaf)' : 'var(--bd-sage)'} fillOpacity="0.5" />
        <path d="M0 0V-26" stroke="var(--bd-cream)" strokeOpacity="0.5" strokeWidth="1.2" />
      </svg>
    ))}
  </div>
);
