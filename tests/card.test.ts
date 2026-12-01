/** The printable card must stay tidy at every size it can be printed. */
import { describe, expect, it } from 'vitest';
import { withResolution } from '../src/card/download';
import { SIZES, cardLayout, sheet, type Box } from '../src/card/layout';

const inside = (b: Box, w: number, h: number) => b.x >= 0 && b.y >= 0 && b.x + b.w <= w + 0.01 && b.y + b.h <= h + 0.01;
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const sizes: [string, number, number][] = [
  ...Object.values(SIZES).flatMap((s): [string, number, number][] => [
    [`${s.label} portrait`, s.w, s.h],
    [`${s.label} landscape`, s.h, s.w],
  ]),
  ['square', 100, 100],
  ['smallest', 54, 54],
  ['tall strip', 54, 297],
  ['wide strip', 297, 54],
  ['largest', 297, 297],
];

describe.each(sizes)('%s', (_name, w, h) => {
  const L = cardLayout(w, h);

  it('keeps everything on the card', () => {
    for (const box of [L.stem, L.column, L.qr]) {
      expect(box.w).toBeGreaterThan(0);
      expect(box.h).toBeGreaterThan(0);
      expect(inside(box, w, h)).toBe(true);
    }
    expect(L.scan.y).toBeLessThanOrEqual(h - 1);
    expect(L.sign.y).toBeLessThanOrEqual(h - 1);
  });

  it('keeps the flower, words and QR code apart', () => {
    expect(overlap(L.stem, L.column)).toBe(false);
    expect(overlap(L.stem, L.qr)).toBe(false);
    expect(overlap(L.column, L.qr)).toBe(false);
  });

  it('leaves the corner flowers clear of the heading and QR code', () => {
    const r = L.corner * 1.4;
    const topRight = { x: w - r, y: 0, w: r, h: r };
    expect(r).toBeGreaterThan(0);
    expect(overlap(topRight, L.qr)).toBe(false);
    expect(r).toBeLessThanOrEqual(L.heading.y - L.heading.size);
  });

  it('leaves breathing room inside the frame', () => {
    const room = Math.max(2.5, (6 * Math.min(w, h)) / 105) - 0.01;
    const edge = w - L.frame - room;
    expect(L.column.x + L.column.w).toBeLessThanOrEqual(edge);
    expect(L.qr.x + L.qr.w).toBeLessThanOrEqual(edge);
    expect(L.stem.x - L.frame).toBeGreaterThanOrEqual(room / 2 - 0.01);
    expect(h - L.frame - Math.max(L.scan.y, L.sign.y)).toBeGreaterThanOrEqual(room);
  });

  it('keeps a two-row sign-off below the name', () => {
    expect(L.sign.y - L.sign.hand * 1.9).toBeGreaterThan(L.name.y);
  });

  it('writes lines between the name and the sign-off', () => {
    for (const y of L.lines) {
      expect(y).toBeGreaterThan(L.name.y);
      expect(y).toBeLessThan(L.sign.y - L.sign.hand);
    }
  });
});

describe('custom sizes', () => {
  it('stay tidy and leave room to write, whatever is typed', () => {
    for (let w = 54; w <= 297; w += 3) {
      for (let h = 54; h <= 297; h += 3) {
        const L = cardLayout(w, h);
        const at = `${w} × ${h}`;
        expect([L.stem, L.column, L.qr].every((b) => b.w > 0 && b.h > 0 && inside(b, w, h)), at).toBe(true);
        expect(overlap(L.column, L.qr) || overlap(L.stem, L.qr) || overlap(L.stem, L.column), at).toBe(false);
        expect(L.lines.length, at).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe('writing space', () => {
  it('has at least two lines on every preset size', () => {
    for (const s of Object.values(SIZES)) {
      expect(cardLayout(s.w, s.h).lines.length).toBeGreaterThanOrEqual(2);
      expect(cardLayout(s.h, s.w).lines.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('tall cards', () => {
  it('rule lines all the way down to the sign-off', () => {
    const L = cardLayout(100, 194);
    const [a, b] = L.lines;
    const last = L.lines[L.lines.length - 1];
    expect(L.sign.y - L.sign.hand * 1.9 - last).toBeLessThan(b - a);
  });
});

describe('sheet', () => {
  it('centres one card on A4 with cut marks', () => {
    const s = sheet('a4', 105, 148, false);
    expect(s.cut).toBe(true);
    expect(s.at).toHaveLength(1);
    expect(s.at[0].x).toBeCloseTo((s.w - 105) / 2);
  });

  it('fills the sheet without touching the edges or each other', () => {
    for (const paper of ['a4', 'letter'] as const) {
      const s = sheet(paper, 54, 85.6, true);
      expect(s.at.length).toBeGreaterThan(4);
      const boxes = s.at.map((p) => ({ ...p, w: 54, h: 85.6 }));
      for (const [i, a] of boxes.entries()) {
        expect(a.x).toBeGreaterThanOrEqual(6 - 0.01);
        expect(a.x + a.w).toBeLessThanOrEqual(s.w - 6 + 0.01);
        expect(a.y + a.h).toBeLessThanOrEqual(s.h - 6 + 0.01);
        for (const b of boxes.slice(i + 1)) expect(overlap(a, b)).toBe(false);
      }
    }
  });

  it('uses a page of the card’s own size when asked, or when it cannot fit', () => {
    expect(sheet('card', 105, 148, true)).toEqual({ w: 105, h: 148, at: [{ x: 0, y: 0 }], cut: false });
    expect(sheet('a4', 297, 297, false).cut).toBe(false);
  });
});

describe('downloaded picture', () => {
  it('is tagged 300 dpi so it prints at its true size', () => {
    // A PNG signature and header, then the end chunk.
    const png = new Uint8Array(45);
    png.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
    const out = withResolution(png, 300);
    const view = new DataView(out.buffer);
    expect(out.length).toBe(png.length + 21);
    expect(String.fromCharCode(...out.subarray(37, 41))).toBe('pHYs');
    expect(view.getUint32(41)).toBe(11811); // pixels per metre
    expect(view.getUint32(45)).toBe(11811);
    expect(out[49]).toBe(1);
  });
});
