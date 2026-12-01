/** The note card's motion and layout, as pure functions of the clock. */
import { circ, dark, ell, lerp, light, n, rad, type Shape } from './geometry';
import { SPRINGS, T, gustBend, type Clock } from './timing';
import type { Palette } from './types';

export type BowPoint = { x: number; y: number };

/**
 * Where the card is: it starts tucked under the bow and springs down with a
 * tilt, and rocks a little when a breeze passes.
 */
export const cardPose = (ck: Clock, bow: BowPoint, restY = 1590) => {
  const v = ck.spring(T.card, SPRINGS.card);
  return {
    v,
    x: lerp(bow.x + 16, 540, v),
    y: lerp(bow.y + 60, restY, v),
    rotate: lerp(10, -3.5, v) + gustBend(ck, 12) * 0.12,
    scale: lerp(0.5, 1, v),
  };
};

const wrapLines = (message: string, max: number) => {
  const lines: string[] = [];
  let cur = '';
  for (const w of message.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > max && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
};

/** Greedy word wrap sized for Caveat on a 600px line; shrinks the type for long notes. */
export const wrapMessage = (message: string) => {
  let size = 50;
  let lines = wrapLines(message, 28);
  if (lines.length > 3) {
    size = 40;
    lines = wrapLines(message, 36);
  }
  return { size, lines: lines.slice(0, 4) };
};

/** Rough width of a word in average Caveat letters: capitals and emoji run wide. */
const units = (w: string) =>
  [...w].reduce((sum, c) => sum + (/\p{Extended_Pictographic}/u.test(c) ? 2.4 : /[A-Z0-9MWmw@—]/.test(c) ? 1.4 : 1), 0);

/** Word wrap by `units`, breaking any word too long for a line. */
const wrapLong = (message: string, max: number) => {
  const lines: string[] = [];
  let cur = '';
  for (let w of message.split(/\s+/).filter(Boolean)) {
    if (cur && units(`${cur} ${w}`) <= max) {
      cur += ` ${w}`;
      continue;
    }
    if (cur) lines.push(cur);
    while (units(w) > max) {
      const chars = [...w];
      let cut = chars.length - 1;
      while (units(chars.slice(0, cut).join('')) > max) cut--;
      lines.push(chars.slice(0, cut).join(''));
      w = chars.slice(cut).join('');
    }
    cur = w;
  }
  if (cur) lines.push(cur);
  return lines;
};

/** The bouquet shrinks towards this point (under the seal) to make room. */
export const SHRINK_FROM = { x: 540, y: 450 };

export type NoteLayout = {
  size: number;
  lines: string[];
  /** Line height and first baseline, from the card's centre. */
  lh: number;
  top: number;
  /** Card size, and where its centre comes to rest. */
  w: number;
  h: number;
  y: number;
  /** How much the bouquet shrinks so the card doesn't hide it. */
  bouquet: number;
};

/**
 * The card for a message. A note of up to four lines gets the original
 * 720 × 380 card, so gifts already sent look as they did. A longer one gets a
 * wider, taller card with type no smaller than before, nothing cut off.
 */
export const noteLayout = (message: string): NoteLayout => {
  if (wrapLines(message, 36).length <= 4) {
    const { size, lines } = wrapMessage(message);
    return { size, lines, lh: Math.round(size * 1.12), top: lines.length > 3 ? -30 : -14, w: 720, h: 380, y: 1590, bouquet: 1 };
  }
  // Only a note made of very awkward words ever drops below 40.
  let size = 40;
  let lines = wrapLong(message, 43);
  while (lines.length > 9 && size > 30) {
    size -= 2;
    lines = wrapLong(message, Math.floor((43 * 40) / size));
  }
  // No lone word on the last line: bring one down to keep it company.
  const [prev, last] = [lines[lines.length - 2]?.split(' '), lines[lines.length - 1]];
  if (prev && prev.length > 2 && !last.includes(' ')) {
    const pair = `${prev[prev.length - 1]} ${last}`;
    if (units(pair) <= Math.floor((43 * 40) / size)) lines.splice(-2, 2, prev.slice(0, -1).join(' '), pair);
  }
  const lh = Math.round(size * 1.12);
  const h = Math.max(420, 245 + (lines.length - 1) * lh);
  return {
    size,
    lines,
    lh,
    top: 160 - h / 2,
    w: 880,
    h,
    y: 1850 - h / 2,
    bouquet: Math.max(0.84, 1 - Math.max(0, h - 450) / 1000),
  };
};

/** Where the bow ends up once the bouquet has shrunk by `k`. */
export const shrunk = (p: BowPoint, k: number): BowPoint => ({
  x: SHRINK_FROM.x + (p.x - SHRINK_FROM.x) * k,
  y: SHRINK_FROM.y + (p.y - SHRINK_FROM.y) * k,
});

/** A loop of twine from the ribbon knot to the hole in the card's corner. */
export const twineShapes = (ck: Clock, pal: Palette, bow: BowPoint, card = { w: 720, h: 380, y: 1590 }): Shape[] => {
  const grow = ck.ramp(T.twine[0], T.twine[1], 'out');
  if (grow <= 0) return [];
  const p = cardPose(ck, bow, card.y);
  const a = rad(p.rotate);
  const [hx, hy] = [42 - card.w / 2, 42 - card.h / 2];
  const wx = p.x + p.scale * (hx * Math.cos(a) - hy * Math.sin(a));
  const wy = p.y + p.scale * (hx * Math.sin(a) + hy * Math.cos(a));
  const L = Math.hypot(wx - bow.x, wy - bow.y) * 1.2;
  return [
    {
      d: `M${bow.x},${bow.y}Q${n((bow.x + wx) / 2 - 30)},${n(Math.max(bow.y, wy) + 50)} ${n(wx)},${n(wy)}`,
      s: dark(pal.kraft, 0.42),
      sw: 3,
      da: n(L),
      dof: n(L * (1 - grow)),
    },
  ];
};

/** A tiny pressed flower printed in the card's corner. */
export const doodle = (pal: Palette, card = { w: 720, h: 380 }): Shape[] => {
  // Drawn for the 720 × 380 card, then moved to this card's corner.
  const move = `translate(${n((card.w - 720) / 2)} ${n((380 - card.h) / 2)})`;
  return [
    ...[0, 1, 2, 3, 4].map((k) => ({
    d: ell(9, 14),
    f: light(pal.rose, 0.1),
    s: dark(pal.rose, 0.2),
    sw: 1,
    t: `${move} translate(282 -128) rotate(${k * 72}) translate(0 -13)`,
  })),
  { d: circ(282, -128, 6), f: pal.butter, s: dark(pal.butter, 0.3), sw: 1, t: move },
  { d: 'M282,-110C284,-96 292,-86 302,-80', s: dark(pal.sage, 0.15), sw: 2, t: move },
  ];
};
