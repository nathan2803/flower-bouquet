/**
 * Prints a card at its true size. The card on screen is copied onto a sheet
 * laid out in millimetres; while printing, everything else on the page is
 * hidden. "Save as PDF" in the print window keeps a file.
 */
import type { Sheet } from './layout';

const CLASS = 'printsheet';

const cutMarks = (s: Sheet, w: number, h: number) => {
  if (!s.cut) return '';
  const len = 3;
  const off = 0.8;
  let d = '';
  for (const { x, y } of s.at) {
    for (const [cx, dx] of [[x, -1], [x + w, 1]]) {
      for (const [cy, dy] of [[y, -1], [y + h, 1]]) {
        d += `M${cx + dx * off},${cy}h${dx * len}M${cx},${cy + dy * off}v${dy * len}`;
      }
    }
  }
  return `<path d="${d}" stroke="#555" stroke-width="0.2" fill="none"/>`;
};

/** A copy of the card with its own ids, so gradients still resolve. */
const copy = (card: SVGSVGElement, n: number, x: number, y: number, w: number, h: number) => {
  const el = card.cloneNode(true) as SVGSVGElement;
  el.setAttribute('x', String(x));
  el.setAttribute('y', String(y));
  el.setAttribute('width', String(w));
  el.setAttribute('height', String(h));
  return el.outerHTML.replace(/\bid="([^"]+)"/g, `id="$1-p${n}"`).replace(/url\(#([^)"]+)\)/g, `url(#$1-p${n})`);
};

export const clearPrint = () => {
  document.querySelectorAll(`.${CLASS}`).forEach((e) => e.remove());
  document.documentElement.classList.remove('printing');
};

export const preparePrint = (card: SVGSVGElement, s: Sheet, w: number, h: number) => {
  clearPrint();
  const page = document.createElement('div');
  page.className = CLASS;
  const cards = s.at.map((p, i) => copy(card, i, p.x, p.y, w, h)).join('');
  // A hair short of the page, so rounding never adds a blank second sheet.
  page.innerHTML = `<style>@page { size: ${s.w}mm ${s.h}mm; margin: 0; }</style><svg xmlns="http://www.w3.org/2000/svg" width="${s.w}mm" height="${s.h - 0.3}mm" viewBox="0 0 ${s.w} ${s.h - 0.3}">${cards}${cutMarks(s, w, h)}</svg>`;
  document.body.appendChild(page);
  document.documentElement.classList.add('printing');
};

export const printCard = async (card: SVGSVGElement, s: Sheet, w: number, h: number) => {
  await document.fonts.ready;
  preparePrint(card, s, w, h);
  window.addEventListener('afterprint', clearPrint, { once: true });
  window.print();
};
