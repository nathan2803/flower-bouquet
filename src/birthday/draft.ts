/**
 * The birthday card being made, and keeping it on this device between visits
 * (localStorage only; nothing is uploaded). The maker edits a flat `Draft`;
 * `buildCard` turns it into the card that gets packed into the link.
 */
import { DEFAULT_PALETTE } from '../bouquet/config';
import type { Palette } from '../bouquet/types';
import { VARIANTS, variantOfPalette, type VariantName } from './variants';
import { DEFAULT_HEADING, DEFAULT_SIGNOFF, GREEN, LIMITS, SAMPLE, cleanPhotoKey, starterCard, type BirthdayCard } from './card';

/** Colour themes: the green bouquet, in the greens the sender prefers. */
export const THEMES = {
  garden: {
    label: 'Green garden',
    palette: {} as Partial<Palette>,
  },
  sage: {
    label: 'Sage & blush',
    palette: {
      background: '#F4F3E9',
      kraft: '#8FA893',
      tissue: '#EEF1E6',
      ribbon: '#D9A5A0',
      rose: '#8FA893',
      butter: '#E4E7A4',
      sage: '#5E7F5E',
    } as Partial<Palette>,
  },
  forest: {
    label: 'Cool forest',
    palette: {
      background: '#EFF3EE',
      kraft: '#2C5A4F',
      tissue: '#E3EEE8',
      ribbon: '#BFD3C8',
      rose: '#5F8F7E',
      butter: '#DDE8C8',
      sage: '#2F7A62',
    } as Partial<Palette>,
  },
} as const;

export type ThemeName = keyof typeof THEMES;

export type Draft = {
  to: string;
  from: string;
  heading: string;
  note: string;
  salutation: string;
  letter: string;
  closing: string;
  signoff: string;
  photosTitle: string;
  /** The card's own photos, as card.ts's cleanPhotoKey reads them ('' for none). */
  photos: string;
  /** The flower colour. Green has its own shades (`theme`); the others are as they come. */
  flowers: 'green' | VariantName;
  theme: ThemeName;
};

export const newDraft = (): Draft => ({
  to: '',
  from: '',
  heading: DEFAULT_HEADING,
  note: SAMPLE.note,
  salutation: '',
  letter: SAMPLE.letter,
  closing: SAMPLE.closing,
  signoff: '',
  photosTitle: '',
  photos: '',
  flowers: 'green',
  theme: 'garden',
});

/** The card a draft makes. Blank names stand in so the preview always has something to show. */
export const buildCard = (d: Draft, replyBox?: string): BirthdayCard => {
  const base = starterCard();
  const variant = d.flowers === 'green' ? null : VARIANTS[d.flowers];
  return {
    ...base,
    gift: {
      ...base.gift,
      ...(variant ? { flowers: variant.flowers.map((f) => ({ ...f })) } : {}),
      recipientName: d.to.trim() || 'Someone special',
      senderName: d.from.trim() || 'Me',
      message: d.note.trim() || SAMPLE.note,
      heading: d.heading.trim() || DEFAULT_HEADING,
      signoff: d.signoff.trim() || DEFAULT_SIGNOFF,
      palette: variant ? { ...DEFAULT_PALETTE, ...variant.palette } : { ...DEFAULT_PALETTE, ...GREEN.palette, ...THEMES[d.theme].palette },
      ...(replyBox ? { replyBox } : {}),
    },
    salutation: d.salutation.trim(),
    letter: d.letter.trim(),
    closing: d.closing.trim(),
    photosTitle: d.photosTitle.trim(),
    photos: cleanPhotoKey(d.photos),
  };
};

/** A card someone already made, back as an editable draft. */
export const draftFromCard = (c: BirthdayCard): Draft => {
  const palette = c.gift.palette ?? {};
  const flowers = variantOfPalette(palette) ?? 'green';
  const theme =
    flowers !== 'green'
      ? 'garden'
      : ((Object.keys(THEMES) as ThemeName[]).find((k) => k !== 'garden' && palette.kraft?.toLowerCase() === THEMES[k].palette.kraft?.toLowerCase()) ?? 'garden');
  return {
    to: c.gift.recipientName,
    from: c.gift.senderName,
    heading: c.gift.heading ?? DEFAULT_HEADING,
    note: c.gift.message,
    salutation: c.salutation,
    letter: c.letter,
    closing: c.closing,
    signoff: c.gift.signoff && c.gift.signoff !== DEFAULT_SIGNOFF ? c.gift.signoff : '',
    photosTitle: c.photosTitle,
    photos: c.photos,
    flowers,
    theme,
  };
};

const KEY = 'birthday:draft:v1';

export const saveDraft = (d: Draft) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* storage full or blocked (private browsing): just don't save */
  }
};

export const clearDraft = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
};

const text = (v: unknown, max: number, fallback = '') => (typeof v === 'string' ? v.slice(0, max) : fallback);

/** The saved draft, checked field by field; null if there isn't one. */
export const loadDraft = (): Draft | null => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') return null;
    const base = newDraft();
    return {
      to: text(raw.to, 40),
      from: text(raw.from, 40),
      heading: text(raw.heading, 60, base.heading),
      note: text(raw.note, LIMITS.note, base.note),
      salutation: text(raw.salutation, LIMITS.salutation),
      letter: text(raw.letter, LIMITS.letter, base.letter),
      closing: text(raw.closing, LIMITS.closing, base.closing),
      signoff: text(raw.signoff, 30),
      photosTitle: text(raw.photosTitle, LIMITS.photosTitle),
      photos: cleanPhotoKey(raw.photos),
      flowers: typeof raw.flowers === 'string' && raw.flowers in VARIANTS ? (raw.flowers as VariantName) : 'green',
      theme: typeof raw.theme === 'string' && raw.theme in THEMES ? (raw.theme as ThemeName) : 'garden',
    };
  } catch {
    return null;
  }
};
