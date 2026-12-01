/**
 * The botanical set: blooms and foliage drawn with more of the real thing in
 * them — shading from base to tip, veins, gloss, and a soft shadow under each
 * head so they sit on one another. Registered in FLOWER_TYPES (flowers.ts).
 *
 * Every colour comes from the one the stem is given, so each can be recoloured.
 * Parts that always move together are joined into one path to keep frames cheap.
 */
import {
  bez, bezAngle, bezLength, bezPath, circ, clamp01, mix, n, rad, rnd, sc, vis,
  type Cubic, type Shape,
} from './geometry';
import type { Bloom, Filler, Head, LaidOutFlower } from './flowers';
import { SPRINGS, T, type Clock } from './timing';

/** Darker and richer, so pinks and blues shade as cleanly as greens. */
const shade = (c: string, t: number) => {
  const hex = mix(c, c, 0).slice(1);
  const deep = [0, 2, 4].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** (1 + 0.9 * t) * (1 - 0.7 * t));
  return '#' + deep.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
};
/** A warm sunlit highlight. */
const sun = (c: string, t: number) => mix(c, '#fffbe6', t);

/** A filled shape shaded from `a` (base) to `b` (tip). */
const lin = (d: string, a: string, b: string, extra: Partial<Shape> = {}): Shape => ({ d, f: mix(a, b, 0.5), g: { a, b }, ...extra });
/** A filled shape lit from the upper left: `a` in the light, `b` at the edge. */
const rdl = (d: string, a: string, b: string, extra: Partial<Shape> = {}): Shape => ({ d, f: mix(a, b, 0.5), g: { a, b, radial: true }, ...extra });

/** The soft shadow a head casts on whatever is behind it. */
const shadow = (r: number, v: number, o = 0.3): Shape => ({
  d: circ(0, 0, r * 0.86),
  g: { a: '#0b1608', b: '#0b1608', ao: 1, bo: 0, radial: true },
  o: n(o * clamp01(v)),
  t: `translate(6 10) scale(${sc(v)})`,
});

/** A petal pointing up from 0,0. `point` 0 is rounded, 1 comes to a tip. */
const petalPath = (len: number, w: number, point = 0, skew = 0) =>
  `M0,0C${n(-w * 0.75)},${n(-len * 0.08)} ${n(-w * 1.12 + skew)},${n(-len * 0.68)} ${n(-w * (0.55 - 0.4 * point) + skew)},${n(-len * (0.94 - 0.1 * point))}` +
  `Q${n(skew)},${n(-len * (1.05 + 0.06 * point))} ${n(w * (0.55 - 0.4 * point) + skew)},${n(-len * (0.94 - 0.1 * point))}` +
  `C${n(w * 1.12 + skew)},${n(-len * 0.68)} ${n(w * 0.75)},${n(-len * 0.08)} 0,0Z`;

/** Fine lines fanning from the base of a petal. */
const veins = (len: number, w: number) =>
  `M0,${n(-len * 0.1)}Q${n(w * 0.06)},${n(-len * 0.5)} 0,${n(-len * 0.88)}` +
  `M0,${n(-len * 0.14)}Q${n(-w * 0.5)},${n(-len * 0.42)} ${n(-w * 0.55)},${n(-len * 0.76)}` +
  `M0,${n(-len * 0.14)}Q${n(w * 0.5)},${n(-len * 0.42)} ${n(w * 0.55)},${n(-len * 0.76)}`;

// ---------- heads ----------

/** A cup petal seen from above: a thick crescent curving round the centre. */
const crescent = (r: number) =>
  `M${n(-r * 0.97)},${n(r * 0.14)}C${n(-r * 1.06)},${n(-r * 0.72)} ${n(-r * 0.5)},${n(-r * 1.1)} 0,${n(-r)}` +
  `C${n(r * 0.5)},${n(-r * 1.1)} ${n(r * 1.06)},${n(-r * 0.72)} ${n(r * 0.97)},${n(r * 0.14)}` +
  `C${n(r * 0.6)},${n(-r * 0.36)} ${n(-r * 0.6)},${n(-r * 0.36)} ${n(-r * 0.97)},${n(r * 0.14)}Z`;
const rim = (r: number) =>
  `M${n(-r * 0.84)},${n(-r * 0.38)}C${n(-r * 0.62)},${n(-r * 0.86)} ${n(-r * 0.3)},${n(-r)} 0,${n(-r * 0.93)}C${n(r * 0.3)},${n(-r)} ${n(r * 0.62)},${n(-r * 0.86)} ${n(r * 0.84)},${n(-r * 0.38)}`;

/** A full garden rose: broad guard petals round a deep spiral of cupped ones. */
export const gardenRose: Head = (C, bloom) => {
  const out: Shape[] = [shadow(104, bloom(0), 0.3)];
  const guard = (count: number, len: number, w: number, turn: number, delay: number, lift: number) => {
    for (let k = 0; k < count; k++) {
      const v = bloom(delay + k * 1.4);
      const t = `rotate(${n((k * 360) / count + turn - (1 - Math.min(1, v)) * 24)}) scale(${sc(v)})`;
      out.push(lin(petalPath(len, w, 0, rnd(k, count) * 8 - 4), shade(C, 0.38), sun(C, lift * 0.6), { s: shade(C, 0.28), sw: 0.9, o: vis(v), t }));
      out.push({ d: veins(len, w * 0.7), s: sun(C, 0.45), sw: 0.9, o: n(vis(v) * 0.35), t });
    }
  };
  guard(6, 100, 54, 8, 18, 0.28);
  guard(5, 86, 50, 44, 13, 0.4);
  out.push(rdl(circ(0, 0, 62), shade(C, 0.18), shade(C, 0.38), { t: `scale(${sc(bloom(8))})`, o: vis(bloom(8)) }));
  const cups = 17;
  for (let i = 0; i < cups; i++) {
    const u = i / (cups - 1);
    const r = 70 - 58 * u;
    const v = bloom(12 - u * 12);
    const t = `rotate(${n(i * 137.5)}) translate(0 ${n(-r * 0.12)}) scale(${sc(v)})`;
    out.push(lin(crescent(r), shade(C, 0.42 - 0.1 * u), sun(C, 0.26 - 0.2 * u), { s: shade(C, 0.3), sw: 0.7, o: vis(v), t }));
    out.push({ d: rim(r), s: sun(C, 0.55), sw: 1.4, o: n(vis(v) * 0.6), t });
  }
  const t = `scale(${sc(bloom(0))})`;
  out.push({ d: 'M-3,-5C6,-11 13,-2 7,5C0,12 -11,6 -9,-4C-7,-14 9,-17 15,-6', s: shade(C, 0.42), sw: 2.2, t });
  return out;
};

/** One spidery quill: thin, bending, curled at the tip. */
const quill = (len: number, w: number, bend: number) =>
  `M${n(-w * 0.5)},0C${n(-w)},${n(-len * 0.35)} ${n(bend * 0.1 - w * 0.5)},${n(-len * 0.72)} ${n(bend - w * 0.3)},${n(-len)}` +
  `Q${n(bend + w * 0.3 + bend * 0.2)},${n(-len - w * 1.1)} ${n(bend + w * 0.6)},${n(-len + w * 0.5)}` +
  `C${n(bend * 0.1 + w * 0.7)},${n(-len * 0.7)} ${n(w)},${n(-len * 0.35)} ${n(w * 0.5)},0Z`;

/** Spider chrysanthemum: three bursts of long curling petals round a tight eye. */
export const spiderMum: Head = (C, bloom, _pal, o) => {
  const out: Shape[] = [shadow(90, bloom(0), 0.22)];
  const outer = o.petals ?? 24;
  const layers: [number, number, number, string, string, number][] = [
    [outer, 106, 5.2, shade(C, 0.3), C, 12],
    [Math.round(outer * 0.8), 80, 5.4, shade(C, 0.18), sun(C, 0.3), 7],
    [Math.round(outer * 0.62), 52, 5.2, shade(C, 0.1), sun(C, 0.5), 3],
  ];
  layers.forEach(([count, len, w, a, b, delay], l) => {
    for (let k = 0; k < count; k++) {
      const v = bloom(delay + (k % 6));
      const L = len * (0.82 + rnd(k, l + 3) * 0.3);
      const bend = (rnd(l + 11, k) - 0.5) * len * 0.55;
      out.push(lin(quill(L, w, bend), a, b, { s: shade(C, 0.32), sw: 0.6, o: vis(v), t: `rotate(${n((k * 360) / count + l * 9)}) scale(${sc(v)})` }));
    }
  });
  const t = `scale(${sc(bloom(0))})`;
  out.push(rdl(circ(0, 0, 21), o.center ?? sun(C, 0.25), shade(o.center ?? C, 0.35), { t }));
  let tufts = '';
  for (let i = 0; i < 28; i++) {
    const a = i * 2.39996;
    const r = 3.6 * Math.sqrt(i + 0.5);
    tufts += circ(Math.cos(a) * r, Math.sin(a) * r, 2.2);
  }
  out.push({ d: tufts, f: sun(o.center ?? C, 0.45), s: shade(o.center ?? C, 0.25), sw: 0.7, t });
  return out;
};

const LIP =
  'M-10,0C-30,6 -34,26 -26,38C-30,50 -16,58 -6,52C-2,60 6,60 10,52C20,58 32,48 28,38C36,24 30,6 10,0Z';

/** One orchid face: three sepals, two petals, a column and a freckled lip. */
const orchidFace = (C: string, lip: string, mark: string, bloom: Bloom, delay: number, place: string): Shape[] => {
  const out: Shape[] = [];
  const parts: [number, number, number, number][] = [
    // angle, length, width, delay
    [0, 66, 21, 4],
    [128, 62, 19, 6],
    [-128, 62, 19, 6],
    [68, 56, 17, 2],
    [-68, 56, 17, 2],
  ];
  for (const [a, len, w, d] of parts) {
    const v = bloom(delay + d);
    const t = `${place} rotate(${n(a * (0.7 + 0.3 * Math.min(1, v)))}) scale(${sc(v)})`;
    out.push(lin(petalPath(len, w, 0.7), shade(C, 0.22), sun(C, 0.34), { s: shade(C, 0.3), sw: 1, o: vis(v), t }));
    out.push({ d: veins(len, w * 0.8), s: shade(C, 0.24), sw: 0.9, o: n(vis(v) * 0.5), t });
  }
  const v = bloom(delay);
  const t = `${place} scale(${sc(v)})`;
  out.push(lin(LIP, sun(lip, 0.2), lip, { s: shade(lip, 0.22), sw: 1, o: vis(v), t }));
  out.push({ d: 'M-5,8C-8,20 -6,30 -3,36M5,8C8,20 6,30 3,36', s: '#E9B93C', sw: 3.4, o: vis(v), t });
  let spots = '';
  for (let i = 0; i < 14; i++) {
    const x = (rnd(i, 7) - 0.5) * 44;
    const y = 30 + rnd(7, i) * 22 - Math.abs(x) * 0.25;
    spots += circ(x, y, 1.4 + rnd(i, i) * 1.8);
  }
  out.push({ d: spots, f: mark, o: n(vis(v) * 0.9), t });
  out.push(rdl('M-8,4C-11,-12 -5,-22 0,-22C5,-22 11,-12 8,4C4,9 -4,9 -8,4Z', '#FFFDF2', mix(lip, mark, 0.25), { s: shade(lip, 0.3), sw: 0.9, o: vis(v), t }));
  out.push({ d: circ(0, -17, 4.2), f: '#E9B93C', s: shade('#E9B93C', 0.3), sw: 0.8, o: vis(v), t });
  return out;
};

/** A cymbidium spray: three waxy orchids on one arching stem. */
export const cymbidium: Head = (C, bloom, _pal, o) => {
  const lip = '#F7EFD8';
  const mark = o.center ?? '#8C2F45';
  const out: Shape[] = [shadow(52, bloom(0), 0.2)];
  const stalk = sun(shade(C, 0.3), 0.05);
  out.push({ d: 'M0,66C-6,20 10,-30 44,-72M-2,30C-20,14 -36,8 -48,16', s: stalk, sw: 5, o: vis(bloom(0)) });
  out.push(...orchidFace(C, lip, mark, bloom, 10, 'translate(46 -70) rotate(18) scale(0.8)'));
  out.push(...orchidFace(C, lip, mark, bloom, 6, 'translate(-50 16) rotate(-24) scale(0.9)'));
  out.push(...orchidFace(C, lip, mark, bloom, 1, 'translate(18 20) rotate(6) scale(1.08)'));
  return out;
};

const SPATHE =
  'M0,46C-18,70 -74,66 -84,16C-96,-40 -44,-74 0,-112C44,-74 96,-40 84,16C74,66 18,70 0,46Z';

/** Anthurium: one glossy heart-shaped spathe with its upright spadix. */
export const anthurium: Head = (C, bloom, _pal, o) => {
  const v = bloom(4);
  const t = `scale(${sc(v)})`;
  const op = vis(v);
  const spadix = o.center ?? '#EFE6A8';
  const out: Shape[] = [
    shadow(86, bloom(0), 0.2),
    lin(SPATHE, shade(C, 0.28), sun(C, 0.18), { s: shade(C, 0.38), sw: 1.6, o: op, t }),
    // the half turned away from the light
    { d: 'M0,46C-18,70 -74,66 -84,16C-96,-40 -44,-74 0,-112C-10,-70 -8,0 0,46Z', f: shade(C, 0.5), o: n(op * 0.16), t },
    { d: 'M0,44C2,-4 0,-60 0,-104', s: shade(C, 0.3), sw: 2.6, o: n(op * 0.8), t },
    {
      d: 'M0,38C-26,30 -54,34 -70,12M0,20C-24,4 -56,0 -68,-24M0,0C-18,-20 -38,-30 -48,-52M0,-24C-10,-46 -22,-58 -26,-76' +
        'M0,38C26,30 54,34 70,12M0,20C24,4 56,0 68,-24M0,0C18,-20 38,-30 48,-52M0,-24C10,-46 22,-58 26,-76',
      s: shade(C, 0.24), sw: 1.4, o: n(op * 0.6), t,
    },
    // gloss
    { d: 'M-62,-12C-60,-40 -36,-62 -14,-84C-30,-54 -44,-34 -46,-4C-48,14 -62,8 -62,-12Z', f: '#ffffff', o: n(op * 0.28), t },
    { d: 'M44,18C58,6 66,-14 62,-30', s: '#ffffff', sw: 5, o: n(op * 0.3), t },
  ];
  const vs = bloom(12);
  const st = `rotate(10) scale(${sc(vs)})`;
  out.push({ d: 'M2,30C-2,0 0,-30 8,-62', s: shade(C, 0.45), sw: 17, o: n(vis(vs) * 0.35), t: `translate(6 5) ${st}` });
  out.push({ d: 'M2,30C-2,0 0,-30 8,-62', s: shade(spadix, 0.22), sw: 15, o: vis(vs), t: st });
  out.push({ d: 'M0,28C-4,0 -2,-30 6,-61', s: spadix, sw: 9, o: vis(vs), t: st });
  let bumps = '';
  for (let i = 0; i < 22; i++) {
    const y = 24 - i * 3.9;
    bumps += circ((i % 3) * 4 - 4 + (i > 16 ? 5 : 0), y, 1.7);
  }
  out.push({ d: bumps, f: sun(spadix, 0.55), s: shade(spadix, 0.3), sw: 0.6, o: vis(vs), t: st });
  return out;
};

/** Hellebore: five veined cups of colour round a crowd of stamens. */
export const hellebore: Head = (C, bloom, _pal, o) => {
  const out: Shape[] = [shadow(92, bloom(0), 0.26)];
  const count = o.petals ?? 5;
  const heart = o.center ?? '#7D9A3E';
  for (let k = 0; k < count; k++) {
    const v = bloom(6 + k * 1.8);
    const t = `rotate(${n((k * 360) / count + 14 - (1 - Math.min(1, v)) * 20)}) scale(${sc(v)})`;
    const len = 86 - (k % 2) * 5;
    out.push(lin(petalPath(len, 52, 0.28), mix(C, heart, 0.82), sun(C, 0.1), { s: shade(C, 0.26), sw: 1.1, o: vis(v), t }));
    out.push({ d: veins(len, 40), s: mix(C, heart, 0.65), sw: 1.2, o: n(vis(v) * 0.65), t });
    out.push({ d: `M${n(-len * 0.14)},${n(-len * 0.9)}Q0,${n(-len)} ${n(len * 0.14)},${n(-len * 0.9)}`, s: '#ffffff', sw: 2.4, o: n(vis(v) * 0.5), t });
  }
  const t = `scale(${sc(bloom(2))})`;
  const o2 = vis(bloom(2));
  // little tubular nectaries
  for (let k = 0; k < 9; k++) {
    out.push(lin(petalPath(24, 6, 0), shade(heart, 0.2), sun(heart, 0.4), { o: o2, t: `rotate(${k * 40}) translate(0 -6) ${t}` }));
  }
  let filaments = '';
  let anthers = '';
  for (let i = 0; i < 30; i++) {
    const a = i * 2.39996;
    const r = 10 + 20 * rnd(i, 5);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    filaments += `M0,0Q${n(x * 0.3)},${n(y * 0.8)} ${n(x)},${n(y)}`;
    anthers += circ(x, y, 2.5);
  }
  out.push({ d: filaments, s: '#F4F0C8', sw: 1.4, o: o2, t });
  out.push({ d: anthers, f: '#E8CF62', s: '#9C8326', sw: 0.7, o: o2, t });
  out.push(rdl(circ(0, 0, 8), sun(heart, 0.35), shade(heart, 0.25), { o: o2, t }));
  return out;
};

/** Green Trick dianthus: a mossy ball of fine hair. */
export const greenTrick: Head = (C, bloom) => {
  const out: Shape[] = [shadow(86, bloom(0), 0.26)];
  const base = bloom(0);
  out.push(rdl(circ(0, 0, 60), C, shade(C, 0.45), { o: vis(base), t: `scale(${sc(base)})` }));
  const tones = [shade(C, 0.34), shade(C, 0.14), C, sun(C, 0.28), sun(C, 0.52)];
  const hairs = tones.map(() => '');
  const N = 300;
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996;
    const u = Math.sqrt((i + 0.5) / N);
    const x = Math.cos(a) * u * 68;
    const y = Math.sin(a) * u * 66;
    const dir = Math.atan2(y, x) + (rnd(i, 2) - 0.5) * 1.5;
    const len = 12 + rnd(2, i) * 14;
    const ex = x + Math.cos(dir) * len;
    const ey = y + Math.sin(dir) * len;
    // lighter towards the upper left, darker underneath
    const lit = clamp01(0.5 - (x * 0.4 + y) / 130 + (rnd(i, 9) - 0.5) * 0.45);
    const tone = Math.min(tones.length - 1, Math.floor(lit * tones.length));
    hairs[tone] += `M${n(x)},${n(y)}Q${n((x + ex) / 2 + (rnd(i, 4) - 0.5) * 7)},${n((y + ey) / 2)} ${n(ex)},${n(ey)}`;
  }
  hairs.forEach((d, j) => {
    const v = bloom(3 + j * 2.5);
    out.push({ d, s: tones[j], sw: 2.1, o: vis(v), t: `scale(${sc(v)})` });
  });
  return out;
};

/** An echeveria rosette: plump leaves spiralling in, blushed at the tips. */
export const succulent: Head = (C, bloom, _pal, o) => {
  const out: Shape[] = [shadow(100, bloom(0), 0.3)];
  const blush = o.center ?? '#B0605C';
  const N = 28;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const len = 98 - 78 * u;
    const w = 31 - 21 * u;
    const v = bloom(16 - u * 16);
    const t = `rotate(${n(i * 137.5)}) scale(${sc(v)})`;
    out.push({ d: petalPath(len, w, 0.75), f: shade(C, 0.5), o: n(vis(v) * 0.28), t: `translate(3 5) ${t}` });
    out.push(lin(petalPath(len, w, 0.75), shade(C, 0.34 - 0.16 * u), sun(C, 0.22 + 0.2 * u), { s: shade(C, 0.3), sw: 0.9, o: vis(v), t }));
    out.push({ d: `M${n(-w * 0.16)},${n(-len * 0.9)}Q0,${n(-len * 1.06)} ${n(w * 0.16)},${n(-len * 0.9)}`, s: blush, sw: 3.4, o: n(vis(v) * 0.85), t });
    out.push({ d: `M${n(-w * 0.42)},${n(-len * 0.34)}Q${n(-w * 0.5)},${n(-len * 0.66)} ${n(-w * 0.14)},${n(-len * 0.84)}`, s: '#ffffff', sw: 2.4, o: n(vis(v) * 0.32), t });
  }
  return out;
};

const floret = (r: number, petals: number) => {
  let d = '';
  for (let p = 0; p < petals; p++) {
    const a = rad((p * 360) / petals);
    const b = rad(((p + 1) * 360) / petals);
    const m = (a + b) / 2;
    d += `${p ? '' : 'M0,0'}Q${n(Math.cos(a) * r * 1.25)},${n(Math.sin(a) * r * 1.25)} ${n(Math.cos(m) * r)},${n(Math.sin(m) * r)}` +
      `Q${n(Math.cos(b) * r * 1.25)},${n(Math.sin(b) * r * 1.25)} 0,0`;
  }
  return `${d}Z`;
};

/** Snowball viburnum: a round head packed with small five-petalled florets. */
export const snowball: Head = (C, bloom) => {
  const out: Shape[] = [shadow(94, bloom(0), 0.3)];
  out.push(rdl(circ(0, 0, 72), shade(C, 0.14), shade(C, 0.42), { o: vis(bloom(0)), t: `scale(${sc(bloom(0))})` }));
  const N = 52;
  let eyes = '';
  // Outermost first, so the crown of the ball sits on top.
  for (let i = N - 1; i >= 0; i--) {
    const a = i * 2.39996;
    const u = Math.sqrt((i + 0.5) / N);
    const x = Math.cos(a) * u * 74;
    const y = Math.sin(a) * u * 70;
    const lit = clamp01(0.55 - (x * 0.5 + y) / 150);
    const col = lit > 0.5 ? sun(C, (lit - 0.5) * 0.9) : shade(C, (0.5 - lit) * 0.42);
    const v = bloom(2 + i * 0.3);
    const size = (19 - u * 4) * (0.9 + rnd(i, 6) * 0.25);
    out.push(rdl(floret(size, i % 7 ? 5 : 4), shade(col, 0.1), sun(col, 0.22), { s: shade(col, 0.24), sw: 0.8, o: vis(v), t: `translate(${n(x)} ${n(y)}) rotate(${i * 49}) scale(${sc(v)})` }));
    if (i % 2 === 0) eyes += circ(x, y, 2.2);
  }
  out.push({ d: eyes, f: shade(C, 0.3), o: vis(bloom(14)), t: `scale(${sc(bloom(14))})` });
  return out;
};

// ---------- leaves ----------

/** A pointed leaf lying along +x from 0,0, `len` long and `w` to each side. */
const blade = (len: number, w: number) =>
  `M0,0C${n(len * 0.18)},${n(-w * 1.15)} ${n(len * 0.62)},${n(-w * 1.05)} ${n(len)},0C${n(len * 0.62)},${n(w * 1.05)} ${n(len * 0.18)},${n(w * 1.15)} 0,0Z`;
const bladeHalf = (len: number, w: number) => `M0,0C${n(len * 0.18)},${n(w * 1.15)} ${n(len * 0.62)},${n(w * 1.05)} ${n(len)},0Z`;
const bladeVeins = (len: number, w: number) => {
  let d = `M${n(len * 0.04)},0L${n(len * 0.94)},0`;
  for (let i = 1; i <= 4; i++) {
    const x = (len * i) / 6;
    d += `M${n(x)},0Q${n(x + len * 0.1)},${n(-w * 0.28)} ${n(x + len * 0.17)},${n(-w * 0.56)}` +
      `M${n(x)},0Q${n(x + len * 0.1)},${n(w * 0.28)} ${n(x + len * 0.17)},${n(w * 0.56)}`;
  }
  return d;
};

/** A shaded leaf with a darker half and veins. */
export const lushLeaf = (color: string, len: number, w: number, v: number, t: string): Shape[] => [
  lin(blade(len, w), shade(color, 0.2), sun(color, 0.14), { s: shade(color, 0.32), sw: 0.9, o: vis(v), t }),
  { d: bladeHalf(len, w), f: shade(color, 0.45), o: n(vis(v) * 0.24), t },
  { d: bladeVeins(len, w), s: sun(color, 0.36), sw: 1.1, o: n(vis(v) * 0.75), t },
];

// ---------- foliage (drawn in world space along the stem) ----------

/** The spring that grows whatever sits at `t` along a stem. */
const grown = (e: LaidOutFlower, ck: Clock, t: number) => ck.spring(e.start + Math.min(1, t) * T.stemGrow * 0.9, SPRINGS.bloom);

/** One side of a split monstera leaf, from the notch at the base to the tip. */
const MONSTERA_SIDE: [number, number][] = [
  // x (out from the midrib), y (up from the stalk): lobe tips and the deep splits between
  [34, 18], [80, 4], [104, -30], [38, -42], [112, -66], [110, -100], [36, -94], [100, -132], [82, -166], [30, -146], [58, -192], [26, -214], [0, -230],
];

const monsteraPath = () => {
  const side = (s: 1 | -1) => (s === 1 ? MONSTERA_SIDE : [...MONSTERA_SIDE].reverse()).map(([x, y]) => [x * s, y]);
  let d = 'M0,0';
  const right = side(1);
  right.forEach(([x, y], i) => {
    const [px, py] = i ? right[i - 1] : [0, 0];
    const split = Math.abs(x) < 45 || Math.abs(px) < 45;
    const bulge = split ? 4 : 18;
    d += `Q${n((x + px) / 2 + bulge)},${n((y + py) / 2 - (split ? 0 : 6))} ${n(x)},${n(y)}`;
  });
  const left = side(-1).slice(1);
  let [px, py] = [0, -230];
  for (const [x, y] of left) {
    const split = Math.abs(x) < 45 || Math.abs(px) < 45;
    const bulge = split ? 4 : 18;
    d += `Q${n((x + px) / 2 - bulge)},${n((y + py) / 2 - (split ? 0 : 6))} ${n(x)},${n(y)}`;
    [px, py] = [x, y];
  }
  return `${d}Q-14,10 0,0Z`;
};
const MONSTERA = monsteraPath();
const MONSTERA_VEINS =
  'M0,-2Q4,-110 0,-214M0,-22Q40,-30 90,-30M2,-56Q42,-74 96,-88M2,-96Q34,-118 80,-148M1,-140Q18,-166 44,-196' +
  'M0,-22Q-40,-30 -90,-30M-2,-56Q-42,-74 -96,-88M-2,-96Q-34,-118 -80,-148M-1,-140Q-18,-166 -44,-196';

/** A single big split leaf, the backdrop of a green bouquet. */
export const monstera: Filler = (e, ck) => {
  const C = e.color;
  const [x, y] = bez(e.curve, 0.86);
  const lean = bezAngle(e.curve, 0.86) + 90;
  const v = grown(e, ck, 0.86);
  const t = `translate(${n(x)} ${n(y)}) rotate(${n(lean * 1.15)}) scale(${sc(v * e.scale)})`;
  const o = vis(v);
  return [
    { d: MONSTERA, f: '#0b1608', o: n(o * 0.18), t: `translate(8 12) ${t}` },
    lin(MONSTERA, shade(C, 0.3), sun(C, 0.1), { s: shade(C, 0.45), sw: 1.8, o, t }),
    { d: MONSTERA, g: { a: sun(C, 0.45), b: C, ao: 0.5, bo: 0, radial: true }, o, t },
    { d: MONSTERA_VEINS, s: sun(C, 0.34), sw: 2.4, o: n(o * 0.8), t },
    { d: 'M10,-34Q40,-46 66,-48M12,-76Q40,-96 70,-108M-10,-34Q-40,-46 -66,-48M-12,-76Q-40,-96 -70,-108', s: sun(C, 0.25), sw: 1.2, o: n(o * 0.45), t },
  ];
};

/** Bells of Ireland: a tall spike hung with whorls of green cups. */
export const bellsOfIreland: Filler = (e, ck) => {
  const out: Shape[] = [];
  const C = e.color;
  const bell = 'M0,2C-7,1 -15,-10 -17,-22Q-9,-30 0,-27Q9,-30 17,-22C15,-10 7,1 0,2Z';
  for (let j = 0; j < 10; j++) {
    const t = 0.52 + j * 0.052;
    const [px, py] = bez(e.curve, t);
    const a = bezAngle(e.curve, t) + 90;
    const v = grown(e, ck, t);
    const size = (1.4 - j * 0.072) * e.scale;
    for (const [turn, depth] of [[-72, 0], [72, 0], [j % 2 ? -14 : 14, 1]] as const) {
      const bt = `translate(${n(px)} ${n(py)}) rotate(${n(a + turn)}) scale(${sc(v * size * (depth ? 0.92 : 1))})`;
      out.push(lin(bell, shade(C, 0.28), sun(C, 0.25), { s: shade(C, 0.32), sw: 1, o: vis(v), t: bt }));
      out.push({ d: 'M0,0L0,-22M0,-2Q-7,-10 -11,-21M0,-2Q7,-10 11,-21', s: sun(C, 0.5), sw: 0.9, o: n(vis(v) * 0.7), t: bt });
      out.push(rdl('M-10,-22a10,4.5 0 1,0 20,0a10,4.5 0 1,0 -20,0Z', sun(C, 0.55), shade(C, 0.12), { o: vis(v), t: bt }));
      if (depth) out.push({ d: circ(0, -23, 2.6), f: '#FBFBEF', o: vis(v), t: bt });
    }
  }
  return out;
};

/** Italian ruscus: long sprigs of narrow glossy leaves. */
export const ruscus: Filler = (e, ck) => {
  const out: Shape[] = [];
  const C = e.color;
  for (let j = 0; j < 13; j++) {
    const t = 0.34 + j * 0.052;
    const [px, py] = bez(e.curve, t);
    const a = bezAngle(e.curve, t);
    const side = j % 2 ? 1 : -1;
    const v = grown(e, ck, t);
    const size = (1 - Math.max(0, t - 0.62) * 0.95) * e.scale;
    out.push(...lushLeaf(j % 3 ? C : sun(C, 0.1), 68, 15, v, `translate(${n(px)} ${n(py)}) rotate(${n(a + side * 44)}) scale(${sc(v * size)})`));
  }
  const [tx, ty] = bez(e.curve, 1);
  const vt = grown(e, ck, 1);
  out.push(...lushLeaf(sun(C, 0.14), 52, 11, vt, `translate(${n(tx)} ${n(ty)}) rotate(${n(bezAngle(e.curve, 1))}) scale(${sc(vt * e.scale)})`));
  return out;
};

/** Silver dollar eucalyptus: round powdery leaves, paired up a woody stem. */
export const silverDollar: Filler = (e, ck) => {
  const out: Shape[] = [];
  const C = e.color;
  const leaf = 'M0,0C-26,-6 -34,-34 -16,-48C-8,-54 -3,-52 0,-48C3,-52 8,-54 16,-48C34,-34 26,-6 0,0Z';
  for (let j = 0; j < 9; j++) {
    const t = 0.36 + j * 0.076;
    const [px, py] = bez(e.curve, t);
    const a = bezAngle(e.curve, t) + 90;
    const v = grown(e, ck, t);
    const size = (1.12 - j * 0.07) * e.scale;
    for (const side of [-1, 1]) {
      const lt = `translate(${n(px)} ${n(py)}) rotate(${n(a + side * (58 + rnd(j, side + e.index) * 26))}) scale(${sc(v * size)})`;
      const col = (j + side) % 3 ? C : sun(C, 0.14);
      out.push(lin(leaf, shade(col, 0.2), sun(col, 0.3), { s: shade(col, 0.28), sw: 1, o: vis(v), t: lt }));
      out.push({ d: 'M0,-2L0,-44M0,-14Q-8,-20 -16,-28M0,-14Q8,-20 16,-28M0,-27Q-6,-33 -11,-40M0,-27Q6,-33 11,-40', s: sun(col, 0.55), sw: 1, o: n(vis(v) * 0.7), t: lt });
    }
  }
  return out;
};

/** Trailing amaranthus: tassels of tiny beads that spill from the stem. */
export const amaranthus: Filler = (e, ck) => {
  const out: Shape[] = [];
  const C = e.color;
  const s = e.scale;
  const outward = e.hx >= 540 ? 1 : -1;
  const ropes: [number, number, number][] = [
    // how far out, how far down, delay
    [70, 230, 0],
    [118, 170, 4],
    [26, 190, 8],
  ];
  ropes.forEach(([reach, drop, delay], r) => {
    const curve: Cubic = [
      [e.hx, e.hy],
      [e.hx + outward * reach * 0.7 * s, e.hy - 50 * s],
      [e.hx + outward * reach * 1.1 * s, e.hy + drop * 0.25 * s],
      [e.hx + outward * reach * s, e.hy + drop * s],
    ];
    const from = e.start + T.stemGrow * 0.8 + delay;
    const grow = ck.ramp(from, from + 20, 'out');
    const L = bezLength(curve);
    out.push({ d: bezPath(curve), s: shade(C, 0.3), sw: 3, da: n(L), dof: n(L * (1 - grow)) });
    const steps = 22;
    const group = 4;
    for (let g = 0; g * group < steps; g++) {
      const beads = ['', '', ''];
      let cx = 0;
      let cy = 0;
      let count = 0;
      for (let i = g * group; i < Math.min(steps, (g + 1) * group); i++) {
        const t = 0.12 + (i / (steps - 1)) * 0.88;
        const [px, py] = bez(curve, t);
        const thick = (13 - 8 * t) * s;
        for (let k = 0; k < 5; k++) {
          const x = px + (rnd(i * 5 + k, r + e.index) - 0.5) * thick * 2.1;
          const y = py + (rnd(r + e.index, i * 5 + k) - 0.5) * 13 * s;
          const tone = k < 2 ? 0 : k < 4 ? 1 : 2;
          beads[tone] += circ(x, y, (3.2 + rnd(k, i) * 2.6) * s * (1 - 0.3 * t));
        }
        cx += px;
        cy += py;
        count++;
      }
      const v = ck.spring(from + 6 + g * 3, SPRINGS.bloom);
      // each cluster swells from its own middle
      const at = `translate(${n(cx / count)} ${n(cy / count)}) scale(${sc(v)}) translate(${n(-cx / count)} ${n(-cy / count)})`;
      [shade(C, 0.24), C, sun(C, 0.34)].forEach((col, j) => out.push({ d: beads[j], f: col, s: shade(col, 0.2), sw: 0.6, o: vis(v), t: at }));
    }
  });
  return out;
};

