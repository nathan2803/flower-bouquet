/**
 * The card's colours. The sender picks a flower, leaf and card colour; text
 * and line colours are worked out so they stay readable on any of them.
 */
import { DEFAULT_PALETTE } from '../bouquet/config';
import { mix } from '../bouquet/geometry';
import type { BouquetProps, HeadType } from '../bouquet/types';
import { contrast, qrLook } from '../maker/qr';

export type CardColors = { flower: string; leaf: string; paper: string };

const DARK = '#2E2A27';
const LIGHT = '#FBF5EA';

/** Moves `color` towards the text colour until it stands out from `paper`. */
const readable = (color: string, ink: string, paper: string, min: number) => {
  for (let t = 0; t < 1; t += 0.05) {
    const c = t === 0 ? color : mix(color, ink, t);
    if (contrast(c, paper) >= min) return c;
  }
  return ink;
};

export const cardInks = ({ flower, leaf, paper }: CardColors) => {
  const ink = contrast(DARK, paper) >= contrast(LIGHT, paper) ? DARK : LIGHT;
  // A white flower on pale paper would only give greys: borrow the leaf colour instead.
  const tint = contrast(flower, paper) < 1.25 ? leaf : flower;
  return {
    ink,
    name: readable(tint, ink, paper, 4.5),
    line: readable(tint, ink, paper, 1.5),
  };
};

/** The card starts from the bouquet: its leading flower, leaf and background colours. */
export const bouquetCard = (gift: BouquetProps): { type: HeadType } & CardColors => {
  const pal = { ...DEFAULT_PALETTE, ...gift.palette };
  const { hero } = qrLook(gift);
  const flower = hero.color.startsWith('#') ? hero.color : (pal[hero.color as keyof typeof pal] ?? pal.rose);
  return { type: hero.type, flower, leaf: pal.sage, paper: pal.background };
};
