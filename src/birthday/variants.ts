/**
 * Flower colours a birthday card can have. Every card is the same dome of
 * blooms and greenery; a variant swaps the flowers and the wrapping colours.
 * (Green has its own three shades: see THEMES in draft.ts.)
 */
import { DEFAULT_PALETTE, PRESETS, fullDome, type Green, type Head } from '../bouquet/config';
import type { FlowerSpec, Palette } from '../bouquet/types';

export type Variant = {
  label: string;
  /** The colour shown on the picker. */
  swatch: string;
  palette: Partial<Palette>;
  flowers: FlowerSpec[];
};

/** Silver dollar, ruscus and baby's breath: the same greenery as the default bouquet. */
const GREENS: Green[] = [
  ['silverDollar', -1.06, 0.44], ['silverDollar', 1.06, 0.46, 0.95], ['ruscus', -0.82, 0.78], ['ruscus', 0.84, 0.76, 0.95],
  ['babysBreath', -0.6, 0.98], ['babysBreath', 0.62, 0.96], ['babysBreath', 0.04, 1.1, 0.9], ['ruscus', -0.2, 1.06, 0.9],
  ['silverDollar', 0.34, 1.04, 0.85],
];

const dome = (heads: Head[], greens: Green[] = GREENS) => fullDome(greens, heads);

const own = (name: keyof typeof PRESETS): Pick<Variant, 'palette' | 'flowers'> => ({ palette: PRESETS[name].palette ?? {}, flowers: PRESETS[name].flowers ?? [] });

export const VARIANTS = {
  yellow: {
    label: 'Yellow',
    swatch: '#F2C230',
    palette: { background: '#FBF6E4', kraft: '#E8C45A', tissue: '#FFF3C4', ribbon: '#8FA893', rose: '#F2C230', butter: '#F7DE7A', sage: '#6E9168' },
    flowers: dome([
      ['tulip', 'butter'], ['ranunculus', '#F7DE7A'], ['daisy'], ['gardenRose', '#F6D35A'], ['sunflower'],
      ['spiderMum', '#F2C230'], ['daisy'], ['sunflower'], ['tulip', '#F6D35A'], ['gardenRose', '#FBF1C4'],
      ['sunflower'], ['ranunculus', '#F2C230'], ['daisy'],
    ]),
  },
  pink: { label: 'Pink', swatch: '#E3919E', ...own('blush') },
  peach: {
    label: 'Peach',
    swatch: '#F2A17E',
    palette: { background: '#FBF3EA', kraft: '#F0B79A', tissue: '#FCEBDD', ribbon: '#C2674B', rose: '#F2A17E', butter: '#F6D9A0', sage: '#6E9168' },
    flowers: dome([
      ['gardenRose', '#F6C79B'], ['ranunculus', '#F2A17E'], ['tulip', '#F2A17E'], ['peony', '#F8D7C2'], ['carnation', '#F2A17E'],
      ['gardenRose', '#EF8F6B'], ['daisy'], ['cosmos', '#F6C79B'], ['ranunculus', '#F9D9C0'], ['gardenRose', '#F6C79B'],
      ['tulip', 'butter'], ['gardenRose', '#F2A17E'], ['ranunculus', '#F2A17E'],
    ]),
  },
  red: {
    label: 'Red',
    swatch: '#C23B4A',
    palette: { background: '#FAF3F0', kraft: '#9E2F3C', tissue: '#F7E0E0', ribbon: '#E9D9C0', rose: '#C23B4A', butter: '#F2D9A8', sage: '#5F7F5C' },
    flowers: dome([
      ['gardenRose', '#C23B4A'], ['ranunculus', '#D9606B'], ['carnation', '#B8323F'], ['peony', '#E58A97'], ['gardenRose', '#A82A3A'],
      ['carnation', '#D9606B'], ['gardenRose', '#C23B4A'], ['gardenRose', '#E58A97'], ['ranunculus', '#C23B4A'], ['peony', '#D9606B'],
      ['gardenRose', '#A82A3A'], ['carnation', '#C23B4A'], ['gardenRose', '#D9606B'],
    ]),
  },
  white: {
    label: 'White',
    swatch: '#F6F0E4',
    palette: { background: '#F7F5EF', kraft: '#E4DCC8', tissue: '#F7F4EA', ribbon: '#A9BF9A', rose: '#F3E9E4', butter: '#F4E9C8', sage: '#6F9170' },
    flowers: dome([
      ['gardenRose', '#FBF6EA'], ['anemone', '#F3EEFB'], ['snowball', '#F4F7EE'], ['ranunculus', '#FFFDF7'], ['peony', '#FFF6F2'],
      ['hellebore', '#F6E7EE'], ['gardenRose', '#FFFDF7'], ['daisy'], ['anemone', '#FFFDF7'], ['gardenRose', '#F4E9DC'],
      ['peony', '#FBF6EA'], ['ranunculus', '#F4EBDD'], ['daisy'],
    ]),
  },
  lavender: { label: 'Lavender', swatch: '#B7A0DA', ...own('lavender') },
  blue: { label: 'Blue', swatch: '#8FB3E3', ...own('blueSkies') },
  mixed: { label: 'Mixed', swatch: 'conic-gradient(#E8A0A8, #F4D58D, #8FA893, #E8A0A8)', ...own('classic') },
} satisfies Record<string, Variant>;

export type VariantName = keyof typeof VARIANTS;

/** The variant whose wrapping colour this palette has, or null (green, or anything else). */
export const variantOfPalette = (palette: Partial<Palette> | undefined): VariantName | null => {
  const kraft = (palette?.kraft ?? '').toLowerCase();
  if (!kraft) return null;
  const found = (Object.keys(VARIANTS) as VariantName[]).find((k) => (VARIANTS[k].palette.kraft ?? DEFAULT_PALETTE.kraft).toLowerCase() === kraft);
  return found ?? null;
};

/**
 * The page around a bouquet (envelope, letter, ink, ribbon) in the bouquet's own colour.
 * `h`/`s`: the stationery's hue and strength; `leaf`: the hue of the leaf sprigs;
 * `accent`: the hue of the ribbon and tape (the other side of the colour wheel).
 */
const STATIONERY: Record<VariantName, { h: number; s: number; leaf: number; accent: number }> = {
  yellow: { h: 44, s: 56, leaf: 70, accent: 135 },
  pink: { h: 346, s: 36, leaf: 140, accent: 135 },
  peach: { h: 18, s: 58, leaf: 110, accent: 150 },
  red: { h: 352, s: 40, leaf: 140, accent: 42 },
  white: { h: 40, s: 22, leaf: 140, accent: 135 },
  lavender: { h: 266, s: 32, leaf: 150, accent: 22 },
  blue: { h: 214, s: 40, leaf: 170, accent: 32 },
  mixed: { h: 30, s: 36, leaf: 140, accent: 352 },
};

/** CSS variables that re-colour the card's page, and the wax for its seal. */
export const stationeryFor = (name: VariantName | null, background: string): { vars: Record<string, string>; wax: string } | null => {
  if (!name) return null;
  const { h, s, leaf, accent } = STATIONERY[name];
  const hsl = (hh: number, ss: number, l: number) => `hsl(${hh} ${Math.round(ss)}% ${l}%)`;
  return {
    wax: hsl(h, s + 6, 28),
    vars: {
      '--paper': background,
      '--paper-deep': hsl(h, s * 0.3, 85),
      '--ink': hsl(h, 22, 15),
      '--ink-soft': hsl(h, 10, 34),
      '--bd-deep': hsl(h, s, 24),
      '--bd-leaf': hsl(leaf, 30, 36),
      '--bd-sage': hsl(h, s * 0.8, 69),
      '--bd-mist': hsl(h, s * 0.4, 90),
      '--bd-tint': hsl(h, s * 0.4, 83),
      '--bd-blush': hsl(accent, 36, 70),
      '--bd-blush-lt': hsl(accent, 45, 86),
      '--bd-blush-dk': hsl(accent, 28, 52),
    },
  };
};
