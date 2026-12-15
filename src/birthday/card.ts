/**
 * The birthday card: a green bouquet (the same drawing as every gift) plus a
 * letter, a closing note and a few photos. Like a gift, the whole card lives
 * inside its link (`?c=…`, or a short `?s=…`), so there is no account or upload.
 * The photos are the exception: pictures added in the maker are saved online and
 * the link carries only their names (`photos`); without those, the card shows the
 * files in `src/birthday/photos/` (see photos.ts).
 *
 * Packed layout: u8 CARD_MARK · u8 flags (1: custom salutation, 2: custom
 * photo title, 4: own photos) · strings (varint length + UTF-8): [salutation], letter,
 * closing, [photo title], [photos] · then the bouquet exactly as `packGift` writes it.
 * A gift's first byte is its version (2), so the two can't be confused.
 */
import { PRESETS, defaultBouquetProps } from '../bouquet/config';
import type { BouquetProps } from '../bouquet/types';
import { base64UrlToBytes, bytesToBase64Url, packGift, siteBase, unpackGift } from '../share';

export const CARD_MARK = 0xb1;

export const LIMITS = { salutation: 60, note: 140, letter: 1500, closing: 300, photosTitle: 60, photos: 100 } as const;

export const MAX_OWN_PHOTOS = 7;

/**
 * The names of a card's own photos: `folder:name:name…` (a 12-character
 * folder, then 8-character names, up to seven). Anything else is not a photo
 * list, so a link can't point the page at addresses of its choosing.
 */
export const cleanPhotoKey = (raw: unknown): string => {
  if (typeof raw !== 'string') return '';
  const [folder, ...names] = raw.split(':');
  const ok = /^[A-Za-z0-9_-]{12}$/.test(folder ?? '') && names.length >= 1 && names.length <= MAX_OWN_PHOTOS && names.every((n) => /^[A-Za-z0-9_-]{8}$/.test(n));
  return ok ? raw : '';
};

export type BirthdayCard = {
  /** The bouquet: names, the short note on its card, heading, sign-off, colours and flowers. */
  gift: BouquetProps;
  /** How the letter begins. Blank means “Dear <name>,”. */
  salutation: string;
  /** The letter. Blank lines start a new paragraph. */
  letter: string;
  /** The last words, after the photos. */
  closing: string;
  /** The line above the photos. Blank means the default. */
  photosTitle: string;
  /** The card's own photos (see cleanPhotoKey). Blank means the site's photos. */
  photos: string;
};

export const DEFAULT_PHOTOS_TITLE = 'Celebrating you, and the moments we’ve shared';
export const DEFAULT_HEADING = 'happy birthday,';
export const DEFAULT_SIGNOFF = 'with love,';

export const SAMPLE = {
  note: 'Wishing you a day as lovely as you are.',
  letter:
    'I hope today is slow and sweet, with good food and the people who love you most.\n\nThank you for being the kind of person who makes everyone around them feel at home. I am so glad you were born, and even gladder to know you.',
  closing: 'Here’s to another year of you. May it be full of the things that make you glad.',
};

/** The green garden bouquet every birthday card starts from. */
export const GREEN = PRESETS.greenGarden;

export const salutationOf = (c: Pick<BirthdayCard, 'salutation' | 'gift'>) => c.salutation.trim() || `Dear ${c.gift.recipientName},`;
export const photosTitleOf = (c: Pick<BirthdayCard, 'photosTitle'>) => c.photosTitle.trim() || DEFAULT_PHOTOS_TITLE;

/** A starting card: green bouquet, sample words. Names are left for the sender. */
export const starterCard = (): BirthdayCard => ({
  gift: {
    ...defaultBouquetProps,
    recipientName: '',
    senderName: '',
    message: SAMPLE.note,
    heading: DEFAULT_HEADING,
    signoff: DEFAULT_SIGNOFF,
    container: GREEN.container,
    arrangement: GREEN.arrangement,
    palette: { ...defaultBouquetProps.palette, ...GREEN.palette },
    flowers: (GREEN.flowers ?? []).map((f) => ({ ...f })),
  },
  salutation: '',
  letter: SAMPLE.letter,
  closing: SAMPLE.closing,
  photosTitle: '',
  photos: '',
});

export const packCard = (c: BirthdayCard): Uint8Array => {
  const out: number[] = [];
  const text = (s: string) => {
    const b = new TextEncoder().encode(s);
    if (b.length > 127) out.push(0x80 | (b.length & 0x7f), b.length >> 7);
    else out.push(b.length);
    out.push(...b);
  };
  const salutation = c.salutation.trim();
  const photosTitle = c.photosTitle.trim();
  const photos = cleanPhotoKey(c.photos);
  out.push(CARD_MARK, (salutation ? 1 : 0) | (photosTitle ? 2 : 0) | (photos ? 4 : 0));
  if (salutation) text(salutation.slice(0, LIMITS.salutation));
  text(c.letter.trim().slice(0, LIMITS.letter));
  text(c.closing.trim().slice(0, LIMITS.closing));
  if (photosTitle) text(photosTitle.slice(0, LIMITS.photosTitle));
  if (photos) text(photos);
  const gift = packGift({ ...c.gift, message: c.gift.message.slice(0, LIMITS.note) });
  return Uint8Array.from([...out, ...gift]);
};

export const cardCode = (c: BirthdayCard) => bytesToBase64Url(packCard(c));

/** Reads a card's code. Returns null if it isn't a card this version can read. */
export const unpackCard = (code: string): BirthdayCard | null => {
  try {
    const b = base64UrlToBytes(code);
    let i = 0;
    const u8 = () => {
      if (i >= b.length) throw new Error('short');
      return b[i++];
    };
    const text = (max: number) => {
      let len = u8();
      if (len & 0x80) len = (len & 0x7f) | (u8() << 7);
      if (i + len > b.length) throw new Error('short');
      const s = new TextDecoder().decode(b.subarray(i, i + len));
      i += len;
      return s.slice(0, max);
    };
    if (u8() !== CARD_MARK) return null;
    const flags = u8();
    const salutation = flags & 1 ? text(LIMITS.salutation) : '';
    const letter = text(LIMITS.letter);
    const closing = text(LIMITS.closing);
    const photosTitle = flags & 2 ? text(LIMITS.photosTitle) : '';
    const photos = flags & 4 ? cleanPhotoKey(text(LIMITS.photos)) : '';
    const gift = unpackGift(bytesToBase64Url(b.subarray(i)));
    return gift ? { gift, salutation, letter, closing, photosTitle, photos } : null;
  } catch {
    return null;
  }
};

/** What a saved short link holds: a birthday card, a bouquet gift, or nothing readable. */
export const readPacked = (data: string): { kind: 'card'; card: BirthdayCard } | { kind: 'gift'; gift: BouquetProps } | null => {
  try {
    if (base64UrlToBytes(data)[0] === CARD_MARK) {
      const card = unpackCard(data);
      return card ? { kind: 'card', card } : null;
    }
  } catch {
    return null;
  }
  const gift = unpackGift(data);
  return gift ? { kind: 'gift', gift } : null;
};

export const cardLink = (c: BirthdayCard) => `${siteBase()}?c=${cardCode(c)}`;

/** The address of the birthday card maker. */
export const makerLink = () => `${siteBase()}?make=birthday`;
