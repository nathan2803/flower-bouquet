/**
 * Florist's wrap: three pointed sheets fanned behind, tissue, then two folds
 * crossing in front with their pale inner side turned out, tied with a broad
 * satin ribbon. Used by the `florist` container (see containers.ts).
 */
import { lushLeaf } from './botanicals';
import { dark, light, mix, n, rad, rnd, sc, vis, type Shape } from './geometry';
import { SPRINGS, T, type Clock } from './timing';
import type { Palette } from './types';
import { tissueShapes } from './WrappingPaper';

const SHEET_LEFT = 'M540,1600C420,1380 200,1130 78,884C160,912 226,880 262,812C340,842 430,884 482,966L628,1330Z';
const SHEET_RIGHT = 'M540,1600C660,1380 880,1130 1002,884C920,912 854,880 818,812C740,842 650,884 598,966L452,1330Z';
const SHEET_MID = 'M540,1600L238,972C292,880 352,812 428,744C470,796 504,810 540,766C586,812 622,800 668,736C736,812 792,874 842,972Z';

const LEFT = 'M108,926C226,990 412,1066 650,1104L600,1654Q548,1670 492,1652C424,1440 250,1140 108,926Z';
const LEFT_LIP = 'M108,926C226,990 412,1066 650,1104L645,1160C436,1132 262,1054 164,1006Z';
const LEFT_EDGE = 'M108,926C226,990 412,1066 650,1104';
const RIGHT = 'M972,926C854,990 668,1066 430,1118L480,1656Q532,1674 588,1658C656,1440 830,1140 972,926Z';
const RIGHT_LIP = 'M972,926C854,990 668,1066 430,1118L435,1176C644,1144 818,1054 916,1006Z';
const RIGHT_EDGE = 'M972,926C854,990 668,1066 430,1118';

const deep = (c: string, t: number) => mix(c, '#000000', t);

/** A paper sheet: deeper where it gathers, lighter towards its edge. */
const sheet = (d: string, c: string, extra: Partial<Shape>): Shape => ({
  d, f: c, g: { a: deep(c, 0.24), b: light(c, 0.1) }, s: deep(c, 0.32), sw: 1.4, ...extra,
});

/**
 * A bed of leaves behind the stems, so the gaps between blooms show greenery
 * instead of paper. It comes with the wrap, so it costs a gift link nothing.
 */
const leafBed = (ck: Clock, pal: Palette): Shape[] => {
  const out: Shape[] = [];
  const rings: [number, number, number, number][] = [
    // leaves, reach out, leaf length, how dark
    [15, 372, 148, 0.3],
    [13, 310, 140, 0.2],
    [11, 220, 130, 0.1],
    [8, 130, 118, 0],
  ];
  rings.forEach(([count, reach, len, depth], r) => {
    for (let k = 0; k < count; k++) {
      // fanned from upper left to upper right, from where the stems gather
      const deg = -164 + (148 * (k + 0.5)) / count + (rnd(r, k) - 0.5) * 10;
      const d = reach * (0.86 + rnd(k, r) * 0.2) - len * 0.45;
      const x = 540 + Math.cos(rad(deg)) * d;
      // taller through the middle, behind the top blooms
      const y = 1150 + Math.sin(rad(deg)) * d * (1.08 + 0.34 * Math.sin(rad(deg)) ** 4);
      const v = ck.spring(T.stemsFrom + 18 + r * 7 + (k % 5) * 3, SPRINGS.bloom);
      const size = 0.85 + rnd(k + 5, r) * 0.35;
      const turn = deg + (rnd(r + 9, k) - 0.5) * 34;
      out.push(...lushLeaf(deep(k % 3 ? pal.sage : mix(pal.sage, '#9DBF5A', 0.3), depth), len, len * 0.24, v, `translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${sc(v * size)})`));
    }
  });
  return out;
};

export const floristBackShapes = (ck: Clock, pal: Palette, fiberId: string): Shape[] => {
  const K = pal.kraft;
  const v = ck.spring(T.tissue[0], SPRINGS.soft);
  const vm = ck.spring(T.backKraft, SPRINGS.soft);
  const open = (deg: number) => `rotate(${n(deg * (1 - v))} 540 1600) translate(540 1600) scale(${sc(0.6 + 0.4 * v)}) translate(-540 -1600)`;
  const rise = `translate(0 ${n((1 - vm) * 90)})`;
  return [
    sheet(SHEET_LEFT, deep(K, 0.08), { o: vis(v), t: open(16) }),
    sheet(SHEET_RIGHT, deep(K, 0.08), { o: vis(v), t: open(-16) }),
    { d: 'M262,812C300,950 420,1150 528,1420M818,812C780,950 660,1150 552,1420', s: light(K, 0.28), sw: 2, o: n(vis(v) * 0.4), t: open(0) },
    sheet(SHEET_MID, K, { o: vis(vm), t: rise }),
    { d: SHEET_MID, f: `url(#${fiberId})`, o: n(vis(vm) * 0.35), t: rise },
    { d: 'M238,972C292,880 352,812 428,744C470,796 504,810 540,766C586,812 622,800 668,736C736,812 792,874 842,972', s: pal.tissue, sw: 3, o: n(vis(vm) * 0.8), t: rise },
    ...tissueShapes(ck, pal, 540, 1330, 0.92),
    ...leafBed(ck, pal),
  ];
};

export const floristFrontShapes = (ck: Clock, pal: Palette, fiberId: string): Shape[] => {
  const K = pal.kraft;
  const R = pal.ribbon;
  const inner = pal.tissue;
  const vl = ck.spring(T.leftPanel, SPRINGS.soft);
  const vr = ck.spring(T.rightPanel, SPRINGS.soft);
  const vb = ck.spring(T.band, SPRINGS.soft);
  const fold = (v: number, dir: -1 | 1) =>
    `translate(${n(dir * (1 - v) * 250)} ${n((1 - v) * 40)}) rotate(${n(dir * (1 - v) * 16)} 540 1650)`;
  const panel = (d: string, lip: string, edge: string, creases: string, col: string, v: number, dir: -1 | 1): Shape[] => {
    const t = fold(v, dir);
    const o = vis(v);
    return [
      // the shadow it throws on what is beneath
      { d, f: '#0b1608', o: n(o * 0.18), t: `${t} translate(${-dir * 10} 12)` },
      sheet(d, col, { o, t }),
      { d, f: `url(#${fiberId})`, o: n(o * 0.4), t },
      { d: creases, s: deep(col, 0.35), sw: 2.2, o: n(o * 0.5), t },
      { d: creases, s: light(col, 0.3), sw: 1.4, o: n(o * 0.45), t: `${t} translate(4 0)` },
      { d: lip, f: '#0b1608', o: n(o * 0.2), t: `${t} translate(0 11)` },
      { d: lip, f: inner, g: { a: dark(inner, 0.12), b: light(inner, 0.35) }, o, t },
      { d: edge, s: R, sw: 4, o, t },
      { d: edge, s: light(R, 0.55), sw: 1.4, o: n(o * 0.9), t: `${t} translate(0 -1.2)` },
    ];
  };
  const bandT = `translate(540 0) scale(${sc(vb)} 1) translate(-540 0)`;
  return [
    ...panel(LEFT, LEFT_LIP, LEFT_EDGE, 'M232,1056C330,1230 440,1420 516,1630M380,1108Q470,1330 548,1590M160,1000L292,1176', K, vl, -1),
    ...panel(RIGHT, RIGHT_LIP, RIGHT_EDGE, 'M848,1056C750,1230 640,1420 564,1632M700,1112Q610,1330 532,1590M920,1000L788,1176', light(K, 0.07), vr, 1),
    { d: 'M304,1232Q540,1276 776,1232L756,1294Q540,1340 324,1294Z', f: '#0b1608', o: n(vis(vb) * 0.22), t: `translate(0 10) ${bandT}` },
    { d: 'M304,1232Q540,1276 776,1232L756,1294Q540,1340 324,1294Z', f: R, g: { a: dark(R, 0.22), b: light(R, 0.3) }, s: dark(R, 0.28), sw: 1.4, o: vis(vb), t: bandT },
    { d: 'M310,1246Q540,1290 770,1246', s: light(R, 0.6), sw: 5, o: n(vis(vb) * 0.7), t: bandT },
    { d: 'M322,1281Q540,1324 758,1281', s: dark(R, 0.2), sw: 1.6, da: '9 7', o: n(vis(vb) * 0.7), t: bandT },
  ];
};
