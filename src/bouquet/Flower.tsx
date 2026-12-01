import React, { useMemo } from 'react';
import { useVideoConfig } from 'remotion';
import { headLocal, headSettled, headTransform, stemLocal, stemSettled, swayTransform, type Calm, type LaidOutFlower } from './flowers';
import { Shapes, useClock } from './Shapes';
import { makeClock } from './timing';
import type { Palette } from './types';

/**
 * One stem of the bouquet. It is drawn in two passes so every head sits in
 * front of every stem: render all `layer="stem"` first, then all `layer="head"`.
 *
 * - stem: the stroke draws on with stroke-dashoffset, leaves spring out as it
 *   passes them, fillers (eucalyptus, fern, berries…) grow along it.
 * - head: petals open one by one with an overshooting spring.
 * Both sway around the container's tie point and bend when a breeze blows.
 *
 * Swaying moves the whole group. The shapes inside are rebuilt only while the
 * flower is still growing, which keeps a full bouquet smooth on a phone.
 */
export const Flower: React.FC<{ flower: LaidOutFlower; palette: Palette; layer: 'stem' | 'head'; calm: Calm }> = ({
  flower,
  palette,
  layer,
  calm,
}) => {
  const ck = useClock();
  const { fps } = useVideoConfig();
  const stem = layer === 'stem';
  const frame = Math.min(ck.frame, stem ? stemSettled(flower) : headSettled(flower));
  const shapes = useMemo(
    () => (stem ? stemLocal : headLocal)(flower, makeClock(frame, fps), palette),
    [stem, flower, frame, fps, palette],
  );
  if (!shapes.length) return null;
  return (
    <g transform={stem ? swayTransform(flower, ck, calm) : headTransform(flower, ck, calm)}>
      <Shapes shapes={shapes} />
    </g>
  );
};
