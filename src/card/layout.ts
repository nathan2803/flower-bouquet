/**
 * Where everything goes on a printed card, in millimetres, for any size.
 * Portrait: the flower stands in a left column, words and QR code stacked
 * beside it. Landscape: flower, words and QR code in three columns. Very tall
 * and narrow (a bookmark): flower, words and QR code stacked.
 */
export type Box = { x: number; y: number; w: number; h: number };

export type CardLayout = {
  w: number;
  h: number;
  landscape: boolean;
  /** Inset of the thin frame line. */
  frame: number;
  /** The chosen flower, standing on the bottom of the frame. */
  stem: Box;
  /** The words: heading, name, writing lines, sign-off. */
  column: Box;
  /** Which side of the column text hangs from. */
  align: 'start' | 'middle' | 'end';
  heading: { y: number; size: number };
  name: { y: number; size: number };
  lines: number[];
  sign: { y: number; serif: number; hand: number };
  qr: Box;
  scan: { y: number; size: number };
  /** Radius of the corner flower clusters (they reach 1.4 × this). */
  corner: number;
};

export const SIZES = {
  a6: { label: 'A6', w: 105, h: 148 },
  photo: { label: '5 × 7 in', w: 127, h: 177.8 },
  a5: { label: 'A5', w: 148, h: 210 },
  wallet: { label: 'Wallet', w: 54, h: 85.6 },
} as const;
export type SizeName = keyof typeof SIZES | 'custom';

export const CUSTOM_LIMITS = { min: 54, maxW: 297, maxH: 297 };

export const cardLayout = (w: number, h: number): CardLayout => {
  // Square cards go side by side too: stacked, they leave no room to write.
  const landscape = w / h >= 0.9;
  const tall = h / w > 2.2;
  const s = Math.min(w, h) / 105;
  const frame = Math.max(2.5, 5 * s);
  // Clear space between the frame line and anything inside it.
  const pad = Math.max(2.5, 6 * s);
  const margin = frame + pad;
  const size = (base: number, min: number) => Math.max(min, base * s);

  const headingSize = size(4, 2.4);
  const nameSize = size(13, 5.5);
  const sign = { serif: size(3.8, 2.4), hand: size(7, 4.2) };
  const scanSize = size(3.2, 2.2);
  const spacing = size(9, 5);

  // Tall cards put the flower on top instead of beside the words.
  const stem: Box = tall
    ? { x: margin, y: margin + 6 * s, w: w - 2 * margin, h: h * 0.36 }
    : { x: frame + pad / 2, y: frame + 3 * s, w: w * (landscape ? 0.24 : 0.3), h: h - 2 * frame - 3 * s };
  const left = tall ? margin : stem.x + stem.w + Math.max(1, 2 * s);
  const right = w - margin;

  let qr: Box;
  let column: Box;
  let headingY: number;
  let signY: number;
  let scanY: number;

  if (tall) {
    const q = Math.min(right - left, h * 0.24);
    scanY = h - margin;
    const qy = scanY - scanSize * 1.4 - q;
    qr = { x: (w - q) / 2, y: qy, w: q, h: q };
    headingY = stem.y + stem.h + headingSize * 2.5;
    signY = qy - Math.max(1.5, 4 * s);
    column = { x: left, y: headingY - headingSize, w: right - left, h: signY - headingY + headingSize };
  } else if (landscape) {
    const q = Math.min(h * 0.55, Math.max(w * 0.3, Math.min(30, w * 0.36)));
    const qy = (h - q - scanSize * 2) / 2 + 4 * s;
    qr = { x: right - q, y: qy, w: q, h: q };
    scanY = qy + q + scanSize * 1.5;
    headingY = margin + 9 * s;
    signY = h - margin - 3 * s;
    column = { x: left, y: headingY - headingSize, w: qr.x - Math.max(1.5, 4 * s) - left, h: signY - headingY + headingSize };
  } else {
    const colW = right - left;
    scanY = h - margin;
    // The code gives way before the writing space does.
    const free = scanY - scanSize * 1.4 - (margin + 7 * s + nameSize + spacing * 1.5 + sign.hand * 1.9 + Math.max(1.5, 4 * s));
    const q = Math.min(colW, Math.max(h * 0.32, Math.min(24, h * 0.38)), free);
    const qy = scanY - scanSize * 1.4 - q;
    qr = { x: right - q, y: qy, w: q, h: q };
    headingY = margin + 7 * s;
    signY = qy - Math.max(1.5, 4 * s);
    column = { x: left, y: headingY - headingSize, w: colW, h: signY - headingY + headingSize };
  }

  const nameY = headingY + nameSize;
  // Writing space: ruled lines between the name and the sign-off (which may need two rows).
  const top = nameY + spacing * 0.4;
  const bottom = signY - sign.hand * 1.9;
  // As many as the space holds, so a tall card has no bare patch above the sign-off.
  const count = Math.max(0, Math.min(12, Math.floor((bottom - top) / (spacing * 0.85))));
  const step = count ? Math.min(spacing * 1.4, (bottom - top) / count) : 0;
  const lines = Array.from({ length: count }, (_, i) => top + step * (i + 1));

  return {
    w,
    h,
    landscape,
    frame,
    stem,
    column,
    align: tall ? 'middle' : landscape ? 'start' : 'end',
    heading: { y: headingY, size: headingSize },
    name: { y: nameY, size: nameSize },
    lines,
    sign: { y: signY, ...sign },
    qr,
    scan: { y: scanY, size: scanSize },
    // On a tall card the corners are free down to the flower itself.
    corner: (tall ? stem.y + 3 * s : headingY - headingSize) / 1.45,
  };
};

// ---------- printing ----------
export type PaperName = 'a4' | 'letter' | 'card';
export const PAPERS = { a4: { w: 210, h: 297 }, letter: { w: 215.9, h: 279.4 } } as const;

/** Home printers can't print to the very edge. */
const PAGE_MARGIN = 6;
const GAP = 4;

export type Sheet = {
  /** The page. */
  w: number;
  h: number;
  /** Top-left corner of each card on the page. */
  at: { x: number; y: number }[];
  /** False when the page is the card itself, so there is nothing to cut. */
  cut: boolean;
};

/** How cards sit on the paper: one in the middle, or as many as fit. */
export const sheet = (paper: PaperName, w: number, h: number, fill: boolean): Sheet => {
  const own: Sheet = { w, h, at: [{ x: 0, y: 0 }], cut: false };
  if (paper === 'card') return own;
  const p = PAPERS[paper];
  const fit = (pw: number, ph: number) => ({
    pw,
    ph,
    cols: Math.floor((pw - 2 * PAGE_MARGIN + GAP) / (w + GAP)),
    rows: Math.floor((ph - 2 * PAGE_MARGIN + GAP) / (h + GAP)),
  });
  const upright = fit(p.w, p.h);
  const turned = fit(p.h, p.w);
  const best = turned.cols * turned.rows > upright.cols * upright.rows ? turned : upright;
  if (best.cols < 1 || best.rows < 1) return own;
  const cols = fill ? best.cols : 1;
  const rows = fill ? best.rows : 1;
  const x0 = (best.pw - cols * w - (cols - 1) * GAP) / 2;
  const y0 = (best.ph - rows * h - (rows - 1) * GAP) / 2;
  const at = Array.from({ length: cols * rows }, (_, i) => ({
    x: x0 + (i % cols) * (w + GAP),
    y: y0 + Math.floor(i / cols) * (h + GAP),
  }));
  return { w: best.pw, h: best.ph, at, cut: true };
};
