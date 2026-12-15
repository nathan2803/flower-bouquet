import type { BouquetProps, FillerType, FlowerSpec, FlowerType, HeadType, Palette } from './types';

export const VIDEO = {
  fps: 30,
  width: 1080,
  height: 1920,
  durationInFrames: 360,
} as const;

export const DEFAULT_PALETTE: Palette = {
  background: '#FAF6F0',
  rose: '#E8A0A8',
  butter: '#F4D58D',
  sage: '#8FA893',
  kraft: '#D9B99B',
  ink: '#2E2A27',
  tissue: '#F5DCDD',
  ribbon: '#D98C96',
  cream: '#FFFBF3',
  wicker: '#C49A6C',
  glass: '#CFE3E0',
  box: '#E7C6C0',
};

export type Head = [type: HeadType, color?: string];
export type Green = [type: FillerType, x: number, y: number, scale?: number];

/** Where the thirteen blooms of a full dome sit: x, y, scale. Back to front. */
const DOME_SLOTS: [number, number, number][] = [
  [-0.34, 0.86, 1.04], [0.32, 0.88, 1.04], [-0.68, 0.62, 1.08], [0.7, 0.62, 1.04], [0, 0.62, 1.2],
  [-0.84, 0.32, 1.02], [-0.4, 0.4, 1.02], [0.38, 0.4, 1.1], [0.8, 0.28, 0.98], [-0.56, 0.12, 1.06],
  [0.02, 0.2, 1.1], [0.52, 0.1, 1.02], [-0.24, -0.04, 0.92],
];

/** A packed bouquet: greenery first (it sits behind), then the blooms in their slots. */
export const fullDome = (greens: Green[], heads: Head[]): FlowerSpec[] => [
  ...greens.map(([type, x, y, scale]): FlowerSpec => ({ type, x, y, ...(scale ? { scale } : {}) })),
  ...heads.map(([type, color], i): FlowerSpec => {
    const [x, y, scale] = DOME_SLOTS[i];
    return { type, ...(color ? { color } : {}), x, y, scale };
  }),
];

/** Garden roses, daisies, ranunculus and tulips with silver dollar, ruscus and baby's breath. */
export const DEFAULT_FLOWERS: FlowerSpec[] = fullDome(
  [
    ['silverDollar', -1.06, 0.44], ['silverDollar', 1.06, 0.46, 0.95], ['ruscus', -0.82, 0.78], ['ruscus', 0.84, 0.76, 0.95],
    ['babysBreath', -0.6, 0.98], ['babysBreath', 0.62, 0.96], ['babysBreath', 0.04, 1.1, 0.9], ['ruscus', -0.2, 1.06, 0.9],
    ['silverDollar', 0.34, 1.04, 0.85],
  ],
  [
    ['tulip', 'butter'], ['gardenRose', 'rose'], ['ranunculus', 'butter'], ['daisy'], ['gardenRose', 'rose'],
    ['gardenRose', '#F2C4C4'], ['daisy'], ['gardenRose', '#F2C4C4'], ['tulip', '#F2C4C4'], ['ranunculus', 'butter'],
    ['daisy'], ['gardenRose', 'rose'], ['daisy'],
  ],
);

export const defaultBouquetProps: BouquetProps = {
  recipientName: 'Amelia',
  message: 'Happy birthday! Thank you for making ordinary days feel like spring.',
  senderName: 'Theo',
  heading: 'a little something for',
  signoff: 'with love,',
  container: 'florist',
  arrangement: 'dome',
  palette: DEFAULT_PALETTE,
  flowers: DEFAULT_FLOWERS,
};

export type PresetName =
  | 'classic'
  | 'blush'
  | 'sunday'
  | 'lavender'
  | 'sunflowerBasket'
  | 'lilyVase'
  | 'peonyBox'
  | 'wildflowerPosy'
  | 'blueSkies'
  | 'greenGarden';

type Preset = Pick<BouquetProps, 'palette' | 'flowers' | 'container' | 'arrangement'> & { title: string };

/**
 * Ready-made compositions. Spread one into your props:
 * `{ ...props, ...PRESETS.lilyVase }`, or pick one in the maker.
 */
export const PRESETS: Record<PresetName, Preset> = {
  classic: {
    title: 'Classic wrap',
    container: 'florist',
    arrangement: 'dome',
    palette: { ...DEFAULT_PALETTE, sage: '#6F9170' },
    flowers: DEFAULT_FLOWERS,
  },
  blush: {
    title: 'Blush garden',
    container: 'florist',
    arrangement: 'dome',
    palette: { ...DEFAULT_PALETTE, rose: '#E3919E', kraft: '#E4BFC0', tissue: '#FBEAEC', ribbon: '#C97884', sage: '#6E8F6C' },
    flowers: fullDome(
      [
        ['silverDollar', -1.06, 0.44], ['silverDollar', 1.06, 0.46, 0.95], ['ruscus', -0.82, 0.78], ['ruscus', 0.84, 0.76, 0.95],
        ['babysBreath', -0.58, 0.98], ['babysBreath', 0.62, 0.96], ['babysBreath', 0.04, 1.1, 0.9], ['ruscus', -0.2, 1.06, 0.9],
        ['silverDollar', 0.34, 1.04, 0.85],
      ],
      [
        ['ranunculus', '#F7D9D2'], ['gardenRose', 'rose'], ['peony', '#F8DCD8'], ['gardenRose', '#F2C4C4'], ['peony', '#F4C2C9'],
        ['carnation', '#E8A0A8'], ['gardenRose', '#D97F8E'], ['gardenRose', '#F2C4C4'], ['ranunculus', 'rose'], ['gardenRose', 'rose'],
        ['ranunculus', '#F4C6C9'], ['gardenRose', '#F7D9D2'], ['carnation', '#F2C4C4'],
      ],
    ),
  },
  sunday: {
    title: 'Sunday market',
    container: 'florist',
    arrangement: 'tall',
    palette: { ...DEFAULT_PALETTE, butter: '#F2C96B', tissue: '#FBEFD0', ribbon: '#8FA893', sage: '#6E9168' },
    flowers: fullDome(
      [
        ['silverDollar', -1.15, 0.4], ['silverDollar', 1.15, 0.42, 0.95], ['ruscus', -1.1, 0.68], ['ruscus', 1.12, 0.66, 0.95],
        ['lavender', -0.84, 0.98], ['lavender', 0.86, 0.96], ['babysBreath', 0, 1.1, 0.9], ['lavender', -0.32, 1.08, 0.95],
        ['lavender', 0.4, 1.08, 0.9],
      ],
      [
        ['tulip', 'butter'], ['tulip', '#F2A17E'], ['daisy'], ['daisy'], ['tulip', '#F2A17E'],
        ['tulip', 'butter'], ['daisy'], ['daisy'], ['tulip', 'butter'], ['gardenRose', '#F6C79B'],
        ['daisy'], ['gardenRose', '#F2D27E'], ['ranunculus', '#F2A17E'],
      ],
    ),
  },
  lavender: {
    title: 'Lavender hour',
    container: 'florist',
    arrangement: 'dome',
    palette: { ...DEFAULT_PALETTE, rose: '#C9B3E3', kraft: '#BCAAD6', tissue: '#F0EAF8', ribbon: '#8A74B8', sage: '#748F7C' },
    flowers: fullDome(
      [
        ['silverDollar', -1.06, 0.44], ['silverDollar', 1.06, 0.46, 0.95], ['lavender', -0.94, 0.76], ['lavender', 0.96, 0.74],
        ['lavender', -0.62, 1.02], ['lavender', 0.64, 1.02], ['babysBreath', 0.04, 1.1, 0.9], ['lavender', -0.24, 1.08, 0.9],
        ['ruscus', 0.34, 1.04, 0.9],
      ],
      [
        ['cosmos', '#C9B3E3'], ['gardenRose', '#E8DDF2'], ['ranunculus', 'rose'], ['hellebore', '#E8DDF2'], ['gardenRose', '#F6E2D3'],
        ['snowball', '#C4B4E6'], ['gardenRose', '#C9B3E3'], ['anemone', '#F3EEFB'], ['ranunculus', '#E8DDF2'], ['gardenRose', '#B7A0DA'],
        ['hellebore', '#D8C8EE'], ['gardenRose', '#E8DDF2'], ['ranunculus', '#C9B3E3'],
      ],
    ),
  },
  sunflowerBasket: {
    title: 'Sunflower basket',
    container: 'basket',
    arrangement: 'cascade',
    palette: { ...DEFAULT_PALETTE, ribbon: '#8FA893', tissue: '#FBEFD0', sage: '#5F8550' },
    flowers: [
      { type: 'monstera', x: -0.8, y: 0.62, scale: 0.9 },
      { type: 'monstera', x: 0.82, y: 0.66, scale: 0.85 },
      { type: 'ruscus', x: -1.05, y: 0.4 },
      { type: 'ruscus', x: 1.05, y: 0.44 },
      { type: 'fern', x: -0.5, y: 0.96 },
      { type: 'fern', x: 0.56, y: 0.98 },
      { type: 'berries', x: -0.12, y: 1.06 },
      { type: 'berries', x: 0.86, y: 0.88, scale: 0.9 },
      { type: 'spiderMum', color: '#F2C230', x: -0.62, y: 0.78 },
      { type: 'sunflower', x: 0.14, y: 0.82, scale: 1.05 },
      { type: 'spiderMum', color: '#F6D35A', x: 0.66, y: 0.7, scale: 0.95 },
      { type: 'sunflower', x: -0.36, y: 0.54, scale: 1.15 },
      { type: 'sunflower', x: 0.44, y: 0.46, scale: 1.1 },
      { type: 'gardenRose', color: '#F2A17E', x: -0.82, y: 0.38, scale: 0.95 },
      { type: 'daisy', x: 0.04, y: 0.5 },
      { type: 'sunflower', x: -0.04, y: 0.2, scale: 1.2 },
      { type: 'gardenRose', color: '#F4D58D', x: 0.8, y: 0.26, scale: 0.9 },
      { type: 'daisy', x: -0.66, y: 0.1 },
      { type: 'ranunculus', color: '#F2A17E', x: -0.38, y: 0.22, scale: 0.85 },
      { type: 'daisy', x: 0.46, y: 0.12 },
      { type: 'gardenRose', color: '#F6C79B', x: 0.28, y: -0.04, scale: 0.85 },
      { type: 'daisy', x: 0.72, y: -0.16, scale: 0.85, tilt: 24 },
    ],
  },
  lilyVase: {
    title: 'Lily vase',
    container: 'vase',
    arrangement: 'dome',
    palette: { ...DEFAULT_PALETTE, ribbon: '#B9A3CF', sage: '#67896A' },
    flowers: [
      { type: 'silverDollar', x: -1.08, y: 0.52 },
      { type: 'silverDollar', x: 1.08, y: 0.56 },
      { type: 'ruscus', x: -0.9, y: 0.84 },
      { type: 'ruscus', x: 0.92, y: 0.86 },
      { type: 'babysBreath', x: -0.3, y: 1.1 },
      { type: 'babysBreath', x: 0.46, y: 1.08 },
      { type: 'ruscus', x: 0.04, y: 1.12 },
      { type: 'lily', x: -0.5, y: 0.88 },
      { type: 'lily', centerColor: '#F2B6A0', x: 0.4, y: 0.9 },
      { type: 'gardenRose', color: '#FBF6EA', x: -0.04, y: 0.72, scale: 1.05 },
      { type: 'anemone', x: -0.82, y: 0.58 },
      { type: 'hellebore', color: '#F6E7EE', x: 0.8, y: 0.62 },
      { type: 'lily', centerColor: '#F2B6A0', x: -0.38, y: 0.5, scale: 1.05 },
      { type: 'lily', x: 0.4, y: 0.48 },
      { type: 'gardenRose', color: '#F4DCE6', x: -0.88, y: 0.26, scale: 0.9 },
      { type: 'anemone', x: 0.9, y: 0.28 },
      { type: 'lily', x: -0.02, y: 0.24, scale: 1.1 },
      { type: 'anemone', color: '#F6E7EE', x: -0.54, y: 0.12, scale: 0.9 },
      { type: 'gardenRose', color: '#FBF6EA', x: 0.56, y: 0.12 },
      { type: 'hellebore', color: '#EFE3F0', x: -0.2, y: 0.02, scale: 0.85 },
      { type: 'babysBreath', x: -0.92, y: 0.4, scale: 0.85 },
      { type: 'babysBreath', x: 0.94, y: 0.44, scale: 0.85 },
    ],
  },
  peonyBox: {
    title: 'Peony hatbox',
    container: 'box',
    arrangement: 'dome',
    palette: { ...DEFAULT_PALETTE, ribbon: '#B5717E', box: '#EBD2CC', sage: '#6A8C68' },
    flowers: fullDome(
      [
        ['silverDollar', -1.04, 0.42], ['silverDollar', 1.04, 0.44], ['ruscus', -0.82, 0.8], ['ruscus', 0.84, 0.78],
        ['babysBreath', -0.58, 0.98], ['babysBreath', 0.62, 0.96], ['ruscus', 0.02, 1.08, 0.9], ['silverDollar', -0.24, 1.02, 0.85],
        ['babysBreath', 0.32, 1.06, 0.85],
      ],
      [
        ['ranunculus', '#F7D9D2'], ['carnation', '#E58A97'], ['snowball', '#E6CBDD'], ['gardenRose', '#E8A0A8'], ['peony', '#F4C2C9'],
        ['gardenRose', '#F2C4C4'], ['peony', '#F8DCD8'], ['gardenRose', '#D97F8E'], ['carnation', '#F2C4C4'], ['gardenRose', '#F8DCD8'],
        ['peony', '#EFA9B6'], ['gardenRose', '#E8A0A8'], ['ranunculus', '#F7D9D2'],
      ],
    ),
  },
  wildflowerPosy: {
    title: 'Wildflower posy',
    container: 'none',
    arrangement: 'dome',
    palette: { ...DEFAULT_PALETTE, ribbon: '#C9A66B', sage: '#6C8F62' },
    flowers: [
      { type: 'fern', x: -1.1, y: 0.5 },
      { type: 'fern', x: 1.1, y: 0.46 },
      { type: 'ruscus', x: -0.9, y: 0.76 },
      { type: 'ruscus', x: 0.92, y: 0.74 },
      { type: 'lavender', x: -0.66, y: 1.04 },
      { type: 'lavender', x: 0.7, y: 1.06 },
      { type: 'forgetMeNot', x: -0.24, y: 1.14 },
      { type: 'forgetMeNot', x: 0.34, y: 1.1 },
      { type: 'cosmos', x: -0.46, y: 0.84, scale: 1.14 },
      { type: 'daisy', x: 0.34, y: 0.86, scale: 1.14 },
      { type: 'cosmos', color: '#F7EEF2', x: -0.04, y: 0.7, scale: 1.14 },
      { type: 'anemone', x: -0.84, y: 0.54, scale: 1.03 },
      { type: 'cosmos', color: '#C9B3E3', x: 0.78, y: 0.58, scale: 1.14 },
      { type: 'hellebore', color: '#F3E6EC', x: -0.36, y: 0.46, scale: 1.14 },
      { type: 'cosmos', x: 0.4, y: 0.48, scale: 1.14 },
      { type: 'daisy', x: -0.82, y: 0.22, scale: 1.03 },
      { type: 'spiderMum', color: '#FBF3D8', x: 0.02, y: 0.34, scale: 1.03 },
      { type: 'anemone', x: 0.84, y: 0.24, scale: 0.97 },
      { type: 'daisy', x: -0.4, y: 0.1, scale: 1.14 },
      { type: 'cosmos', color: '#F2C4C4', x: 0.44, y: 0.12, scale: 1.03 },
      { type: 'forgetMeNot', x: -0.96, y: 0.36, scale: 0.85 },
      { type: 'forgetMeNot', x: 0.98, y: 0.4, scale: 0.85 },
    ],
  },
  blueSkies: {
    title: 'Blue skies',
    container: 'florist',
    arrangement: 'dome',
    palette: {
      ...DEFAULT_PALETTE,
      background: '#F3F6FA',
      kraft: '#8AA6D0',
      tissue: '#E9F0FA',
      ribbon: '#4C6CA6',
      rose: '#8FB3E3',
      sage: '#5F8682',
    },
    flowers: fullDome(
      [
        ['silverDollar', -1.06, 0.44], ['silverDollar', 1.06, 0.46, 0.95], ['forgetMeNot', -0.84, 0.82], ['forgetMeNot', 0.86, 0.8],
        ['babysBreath', -0.56, 1], ['babysBreath', 0.6, 0.98], ['forgetMeNot', 0.04, 1.12], ['ruscus', -0.22, 1.04, 0.9],
        ['ruscus', 0.36, 1.04, 0.85],
      ],
      [
        ['gardenRose', '#DCE7F6'], ['cosmos', '#A9B8E0'], ['snowball', '#8FB3E3'], ['snowball', '#A9B8E0'], ['gardenRose', '#BCD3F0'],
        ['ranunculus', '#DCE7F6'], ['gardenRose', '#8FB3E3'], ['anemone', '#6F93D1'], ['cosmos', '#8FB3E3'], ['snowball', '#C9D8EE'],
        ['gardenRose', '#EAF1FB'], ['anemone', '#8FB3E3'], ['ranunculus', '#BCD3F0'],
      ],
    ),
  },
  greenGarden: {
    title: 'Green garden',
    container: 'florist',
    arrangement: 'dome',
    palette: {
      ...DEFAULT_PALETTE,
      background: '#F4F3E9',
      kraft: '#2F5239',
      tissue: '#EEF1DC',
      ribbon: '#D9CBA0',
      rose: '#A9BF7E',
      butter: '#E4E7A4',
      sage: '#527C46',
    },
    flowers: [
      { type: 'monstera', x: -0.84, y: 0.66, scale: 1.05 },
      { type: 'monstera', x: 0.86, y: 0.7 },
      { type: 'silverDollar', x: -1.08, y: 0.4 },
      { type: 'silverDollar', x: 1.08, y: 0.42, scale: 0.95 },
      { type: 'bellsOfIreland', x: -0.56, y: 1.07 },
      { type: 'bellsOfIreland', x: 0.1, y: 1.15, scale: 1.05 },
      { type: 'bellsOfIreland', x: 0.68, y: 1.04, scale: 0.95 },
      { type: 'ruscus', x: -0.24, y: 1.06 },
      { type: 'ruscus', x: 0.44, y: 1.08, scale: 0.95 },
      { type: 'cymbidium', x: -0.34, y: 0.86, scale: 1.06 },
      { type: 'spiderMum', x: 0.32, y: 0.88, scale: 1.08 },
      { type: 'snowball', x: -0.68, y: 0.62, scale: 1.14 },
      { type: 'anthurium', x: 0.7, y: 0.62, scale: 1.08, tilt: 28 },
      { type: 'gardenRose', x: 0, y: 0.62, scale: 1.22 },
      { type: 'greenTrick', x: -0.84, y: 0.32, scale: 1.1 },
      { type: 'spiderMum', color: '#CBE06E', x: -0.4, y: 0.4, scale: 1.02 },
      { type: 'hellebore', x: 0.38, y: 0.4, scale: 1.14 },
      { type: 'cymbidium', color: '#C4D766', x: 0.8, y: 0.28, scale: 0.95, tilt: 18 },
      { type: 'gardenRose', color: '#DCE8B4', x: -0.56, y: 0.12, scale: 1.08 },
      { type: 'succulent', x: 0.02, y: 0.2, scale: 1.14 },
      { type: 'snowball', color: '#A9CB58', x: 0.5, y: 0.1, scale: 1.04 },
      { type: 'hellebore', color: '#B4CD7E', x: -0.24, y: -0.04, scale: 0.95 },
      { type: 'amaranthus', x: -1.12, y: 0.34 },
      { type: 'amaranthus', x: 1.12, y: 0.32, scale: 0.95 },
    ],
  },
};

/** Names shown in the maker. */
export const FLOWER_LABELS: Record<FlowerType, string> = {
  rose: 'Rose',
  tulip: 'Tulip',
  daisy: 'Daisy',
  ranunculus: 'Ranunculus',
  lily: 'Lily',
  peony: 'Peony',
  sunflower: 'Sunflower',
  carnation: 'Carnation',
  cosmos: 'Cosmos',
  hydrangea: 'Hydrangea',
  anemone: 'Anemone',
  eucalyptus: 'Eucalyptus',
  babysBreath: 'Baby’s breath',
  lavender: 'Lavender',
  fern: 'Fern',
  forgetMeNot: 'Forget-me-not',
  berries: 'Berries',
  gardenRose: 'Garden rose',
  spiderMum: 'Spider mum',
  cymbidium: 'Cymbidium orchid',
  anthurium: 'Anthurium',
  hellebore: 'Hellebore',
  greenTrick: 'Green trick',
  succulent: 'Succulent',
  snowball: 'Snowball',
  monstera: 'Monstera leaf',
  bellsOfIreland: 'Bells of Ireland',
  ruscus: 'Ruscus',
  silverDollar: 'Silver dollar',
  amaranthus: 'Amaranthus',
};

/** Types whose centre colour and petal count can be changed (with the default count). */
export const CENTER_TYPES: FlowerType[] = [
  'daisy', 'sunflower', 'cosmos', 'anemone', 'lily', 'ranunculus', 'spiderMum', 'cymbidium', 'anthurium', 'hellebore', 'succulent',
];
export const PETAL_DEFAULTS: Partial<Record<FlowerType, number>> = { daisy: 12, sunflower: 18, cosmos: 8, anemone: 6, lily: 6, spiderMum: 24, hellebore: 5 };
