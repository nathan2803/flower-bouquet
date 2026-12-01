/** The note card in the gift: short notes keep their old card, long ones lose nothing. */
import { describe, expect, it } from 'vitest';
import { noteLayout, wrapMessage } from '../src/bouquet/card';
import { defaultBouquetProps } from '../src/bouquet/config';
import { MAX_MESSAGE, packGift, unpackGift } from '../src/share';

const LONG =
  "Hi! Sorry kung medyo out of nowhere, pero matagal na kitang napapansin—nahihiya lang talaga akong mag-approach haha. Hope hindi kita na-uncomfy! If ever okay lang sa'yo, would love to get to know you more. Pero kung hindi ka comfortable, super okay lang din";

const everyLetter = (s: string) => s.replace(/\s+/g, '');
const wordy = 'so many little words to say '.repeat(20).slice(0, MAX_MESSAGE);
const CASES = [LONG, wordy, 'W'.repeat(MAX_MESSAGE), 'ha'.repeat(MAX_MESSAGE / 2), '💐 '.repeat(MAX_MESSAGE / 3)];

describe('note card', () => {
  it('keeps the original card for a short note', () => {
    const m = defaultBouquetProps.message;
    expect(noteLayout(m)).toMatchObject({ ...wrapMessage(m), w: 720, h: 380, y: 1590, bouquet: 1 });
  });

  it.each(CASES)('shows every letter and stays on the canvas: %.30s', (message) => {
    const card = noteLayout(message);
    expect(everyLetter(card.lines.join(''))).toBe(everyLetter(message));
    expect(card.size).toBeGreaterThanOrEqual(30);
    // The last line clears the sign-off, and the card ends above the bottom edge.
    expect(card.top + (card.lines.length - 1) * card.lh).toBeLessThanOrEqual(card.h / 2 - 80);
    expect(card.y + card.h / 2).toBeLessThanOrEqual(1860);
    expect(card.y - card.h / 2).toBeGreaterThan(1000);
  });

  it('keeps ordinary writing at 40 or larger', () => {
    expect(noteLayout(LONG).size).toBe(40);
    expect(noteLayout(wordy).size).toBe(40);
  });

  it('does not leave one word alone on the last line', () => {
    expect(noteLayout(LONG).lines.at(-1)).toBe('lang din');
  });

  it('survives its link whole', () => {
    const gift = { ...defaultBouquetProps, message: LONG };
    expect(unpackGift(Buffer.from(packGift(gift)).toString('base64url'))!.message).toBe(LONG);
  });
});
