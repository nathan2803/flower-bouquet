/** Birthday card links: they round-trip, stay apart from gift links, and survive bad input. */
import { describe, expect, it } from 'vitest';
import { packGift, readLink, readPastedLink, unpackGift } from '../src/share';
import { CARD_MARK, LIMITS, cardCode, readPacked, unpackCard } from '../src/birthday/card';
import { THEMES, buildCard, newDraft } from '../src/birthday/draft';

const draft = () => ({ ...newDraft(), to: 'Amelia', from: 'Theo', letter: 'Happy birthday.\n\nYou are loved — “always”. 🌿', closing: 'See you soon.' });

describe('birthday card links', () => {
  it('round-trips every field, including the bouquet', () => {
    const card = buildCard({ ...draft(), salutation: 'My dearest Amelia,', photosTitle: 'Us', signoff: 'yours,', theme: 'sage' });
    const back = unpackCard(cardCode(card))!;
    expect(back.salutation).toBe('My dearest Amelia,');
    expect(back.letter).toBe(card.letter);
    expect(back.closing).toBe('See you soon.');
    expect(back.photosTitle).toBe('Us');
    expect(back.gift.recipientName).toBe('Amelia');
    expect(back.gift.senderName).toBe('Theo');
    expect(back.gift.signoff).toBe('yours,');
    expect(back.gift.palette?.ribbon?.toLowerCase()).toBe(THEMES.sage.palette.ribbon!.toLowerCase());
    expect(back.gift.flowers?.length).toBe(card.gift.flowers?.length);
  });

  it('keeps blank salutation and photo title blank (they take their defaults)', () => {
    const back = unpackCard(cardCode(buildCard(draft())))!;
    expect(back.salutation).toBe('');
    expect(back.photosTitle).toBe('');
  });

  it('opens from ?c= and from a pasted link, and is not mistaken for a gift', () => {
    const code = cardCode(buildCard(draft()));
    expect(readLink(`?c=${code}`)).toEqual({ kind: 'card', code });
    expect(readPastedLink(`https://x.github.io/flowers/?c=${code}`).kind).toBe('card');
    expect(unpackGift(code)).toBeNull();
  });

  it('tells a card from a gift inside a short link', () => {
    const card = buildCard(draft());
    expect(readPacked(cardCode(card))?.kind).toBe('card');
    const gift = Buffer.from(packGift(card.gift)).toString('base64url');
    expect(readPacked(gift)?.kind).toBe('gift');
    expect(readPacked('not-a-real-code')).toBeNull();
  });

  it('refuses garbage and truncated links instead of throwing', () => {
    const code = cardCode(buildCard(draft()));
    expect(unpackCard('')).toBeNull();
    expect(unpackCard('!!!')).toBeNull();
    expect(unpackCard(code.slice(0, 12))).toBeNull();
    expect(unpackCard(Buffer.from([CARD_MARK, 0, 5]).toString('base64url'))).toBeNull();
  });

  it('clamps over-long text', () => {
    const long = 'x'.repeat(2000);
    const back = unpackCard(cardCode(buildCard({ ...draft(), letter: long, closing: long })))!;
    expect(back.letter.length).toBeLessThanOrEqual(LIMITS.letter);
    expect(back.closing.length).toBeLessThanOrEqual(LIMITS.closing);
  });

  it('stays a reasonable size for a full letter', () => {
    const full = buildCard({ ...draft(), letter: 'a'.repeat(LIMITS.letter), closing: 'b'.repeat(LIMITS.closing) });
    // Longer than a bouquet link on purpose: the short link keeps the QR code sparse.
    expect(cardCode(full).length).toBeLessThan(2800);
  });
});

describe('own photos', () => {
  const key = 'AbCdEfGhIjKl:12345678:abcdefgh';
  it('round-trip in the card, in the right order', async () => {
    const { buildCard, newDraft } = await import('../src/birthday/draft');
    const { packCard, unpackCard, cardCode } = await import('../src/birthday/card');
    const card = buildCard({ ...newDraft(), to: 'A', from: 'B', photos: key });
    expect(unpackCard(cardCode(card))?.photos).toBe(key);
    expect(packCard(buildCard({ ...newDraft(), to: 'A', from: 'B' })).length).toBeLessThan(packCard(card).length);
  });

  it('drops anything that is not a photo list', async () => {
    const { cleanPhotoKey } = await import('../src/birthday/card');
    for (const bad of ['', 'x', 'AbCdEfGhIjKl', 'AbCdEfGhIjKl:short', '../../etc:12345678', 'AbCdEfGhIjKl:1234567/', `AbCdEfGhIjKl:${Array(8).fill('12345678').join(':')}`]) {
      expect(cleanPhotoKey(bad)).toBe('');
    }
    expect(cleanPhotoKey(key)).toBe(key);
  });
});

describe('flower colours', () => {
  it('every colour survives the link and comes back as the same choice', async () => {
    const { VARIANTS } = await import('../src/birthday/variants');
    const { draftFromCard } = await import('../src/birthday/draft');
    for (const flowers of Object.keys(VARIANTS) as (keyof typeof VARIANTS)[]) {
      const back = unpackCard(cardCode(buildCard({ ...draft(), flowers })))!;
      expect(draftFromCard(back).flowers).toBe(flowers);
      expect(back.gift.flowers?.length).toBeGreaterThan(15);
    }
  });

  it('keeps the green shades apart from the other colours', async () => {
    const { draftFromCard } = await import('../src/birthday/draft');
    for (const theme of Object.keys(THEMES) as (keyof typeof THEMES)[]) {
      const d = draftFromCard(unpackCard(cardCode(buildCard({ ...draft(), flowers: 'green', theme })))!);
      expect(d.flowers).toBe('green');
      expect(d.theme).toBe(theme);
    }
  });

  it('keeps every colour’s wrapping distinct so a card can be reopened as the right one', async () => {
    const { VARIANTS } = await import('../src/birthday/variants');
    const kraft = [...Object.values(VARIANTS).map((v) => (v.palette.kraft ?? '#D9B99B').toLowerCase()), ...Object.values(THEMES).map((t) => t.palette.kraft ?? '#2f5239')].map((k) => k.toLowerCase());
    expect(new Set(kraft).size).toBe(kraft.length);
  });
});
