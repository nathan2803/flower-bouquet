/**
 * "Download card": the card on screen as a PNG at print resolution (300 dpi),
 * tagged with that resolution so it prints at its true size.
 */
import { fontCss } from '../maker/snapshot';

const DPI = 300;

const crc32 = (bytes: Uint8Array) => {
  let c = ~0;
  for (const b of bytes) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
};

/** Adds the PNG "pHYs" chunk (pixels per metre) straight after the header. */
export const withResolution = (png: Uint8Array, dpi: number) => {
  const AFTER_HEADER = 33; // 8-byte signature + 25-byte IHDR chunk
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  const perMetre = Math.round(dpi / 0.0254);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  view.setUint32(8, perMetre);
  view.setUint32(12, perMetre);
  view.setUint8(16, 1); // unit: metre
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  const out = new Uint8Array(png.length + chunk.length);
  out.set(png.subarray(0, AFTER_HEADER));
  out.set(chunk, AFTER_HEADER);
  out.set(png.subarray(AFTER_HEADER), AFTER_HEADER + chunk.length);
  return out;
};

/** Draws the card, `width` × `height` millimetres, into a PNG. */
export const cardImage = async (card: SVGSVGElement, width: number, height: number): Promise<Blob> => {
  const px = (mm: number) => Math.round((mm / 25.4) * DPI);
  const copy = card.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('width', String(px(width)));
  copy.setAttribute('height', String(px(height)));
  // An SVG drawn as an image can't use the page's fonts, so they go inside it.
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = await fontCss();
  copy.insertBefore(style, copy.firstChild);

  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // Safari can report the picture ready before its inlined fonts are.
    await new Promise((r) => setTimeout(r, 200));
    const canvas = document.createElement('canvas');
    canvas.width = px(width);
    canvas.height = px(height);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the card'))), 'image/png'),
    );
    return new Blob([withResolution(new Uint8Array(await blob.arrayBuffer()), DPI)], { type: 'image/png' });
  } finally {
    URL.revokeObjectURL(url);
  }
};
