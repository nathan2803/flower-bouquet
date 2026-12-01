import React, { createContext, useContext, useId } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { Grad, Shape } from './geometry';
import { makeClock } from './timing';

/** Frames at which a breeze was blown; provided by BouquetComposition. */
export const GustContext = createContext<number[]>([]);

/** The current frame as a Clock for the geometry functions. */
export const useClock = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const gusts = useContext(GustContext);
  return makeClock(frame, fps, gusts);
};

const gradKey = (g: Grad) => `${g.radial ? 'r' : 'l'}${g.a}${g.b}${g.ao ?? 1}-${g.bo ?? 1}`.replace(/[^a-zA-Z0-9-]/g, '');

const Gradient: React.FC<{ id: string; g: Grad }> = ({ id, g }) => {
  const stops = (
    <>
      <stop offset={g.radial ? 0.1 : 0} stopColor={g.a} stopOpacity={g.ao ?? 1} />
      <stop offset={1} stopColor={g.b} stopOpacity={g.bo ?? 1} />
    </>
  );
  return g.radial ? (
    <radialGradient id={id} cx="0.45" cy="0.42" r="0.62">
      {stops}
    </radialGradient>
  ) : (
    <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
      {stops}
    </linearGradient>
  );
};

/** Renders a list of path shapes in order (first = furthest back). */
export const Shapes: React.FC<{ shapes: Shape[] }> = React.memo(({ shapes }) => {
  // Unique per list, so one picture never borrows a gradient from another
  // that may be hidden or gone.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const grads = new Map<string, Grad>();
  for (const s of shapes) if (s.g) grads.set(gradKey(s.g), s.g);
  return (
    <>
      {grads.size > 0 && (
        <defs>
          {[...grads].map(([k, g]) => (
            <Gradient key={k} id={`g${uid}-${k}`} g={g} />
          ))}
        </defs>
      )}
      {shapes.map((s, i) => (
        <path
          key={i}
          d={s.d}
          fill={s.g ? `url(#g${uid}-${gradKey(s.g)})` : s.f ?? 'none'}
          stroke={s.s ?? 'none'}
          strokeWidth={s.sw}
          strokeDasharray={s.da}
          strokeDashoffset={s.dof}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={s.o}
          transform={s.t}
        />
      ))}
    </>
  );
});
