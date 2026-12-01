import React, { useMemo } from 'react';
import { useVideoConfig } from 'remotion';
import { CONTAINERS, bowShapes } from './containers';
import { Shapes, useClock } from './Shapes';
import { makeClock } from './timing';
import type { ContainerType, Palette } from './types';

type Props = { container: ContainerType; palette: Palette; fiberId: string };

/** By this frame every container has finished arriving and holds still. */
const SETTLED = 340;

const Part: React.FC<Props & { side: 'back' | 'front' }> = ({ container, palette, fiberId, side }) => {
  const ck = useClock();
  const { fps } = useVideoConfig();
  // The water in a vase keeps answering the breeze; nothing else moves again.
  const live = container === 'vase' && ck.gusts.length > 0;
  const frame = live ? ck.frame : Math.min(ck.frame, SETTLED);
  const gusts = live ? ck.gusts : undefined;
  const shapes = useMemo(
    () => CONTAINERS[container][side](makeClock(frame, fps, gusts), palette, fiberId),
    [container, side, frame, fps, gusts, palette, fiberId],
  );
  return <Shapes shapes={shapes} />;
};

/** Drawn behind the stems: tissue, basket handle and mouth, vase shadow… */
export const ContainerBack: React.FC<Props> = (props) => <Part {...props} side="back" />;

/** Drawn in front of the stems: kraft folds, woven basket, glass vase, hatbox, ribbon band. */
export const ContainerFront: React.FC<Props> = (props) => <Part {...props} side="front" />;

export const RibbonBow: React.FC<{ container: ContainerType; palette: Palette }> = ({ container, palette }) => (
  <Shapes shapes={bowShapes(useClock(), palette, CONTAINERS[container].bow)} />
);
