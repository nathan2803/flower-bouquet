/**
 * The printable card, drawn in millimetres: the chosen flower on a long stem,
 * small garden clusters in two corners, the names, space to write by hand and
 * the QR code. The typed message is left off so it stays a surprise.
 */
import React, { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_PALETTE } from '../bouquet/config';
import { FONTS } from '../bouquet/fonts';
import { headShapes, layoutFlowers, stemShapes } from '../bouquet/flowers';
import { dark } from '../bouquet/geometry';
import { Shapes } from '../bouquet/Shapes';
import { makeClock } from '../bouquet/timing';
import type { BouquetProps, HeadType, Palette } from '../bouquet/types';
import { QrCode } from '../maker/QrCode';
import { stickerFlower } from '../maker/stickers';
import { cardLayout } from './layout';
import { cardInks, type CardColors } from './theme';

/** Fully bloomed and still. */
const STILL = makeClock(400, 30, []);
const CALM = { sway: 0 };

let ruler: CanvasRenderingContext2D | null | undefined;
type Font = (px: number) => string;
/** Width of `text` in mm when set at `size` mm. */
const measure = (text: string, font: Font, size: number) => {
  ruler ??= document.createElement('canvas').getContext('2d');
  if (!ruler) return 0;
  ruler.font = font(100);
  return (ruler.measureText(text).width / 100) * size;
};
/** The size at which `text` fits in `max` mm, never larger than `size`. */
const fit = (text: string, font: Font, size: number, max: number) => {
  const w = measure(text, font, size);
  return w > max ? (size * max) / w : size;
};
const italic = (px: number) => `italic 400 ${px}px ${FONTS.serif}`;
const hand = (px: number) => `600 ${px}px ${FONTS.hand}`;

/** Text is measured, so measure again once the web fonts have arrived. */
const useFontsReady = () => {
  const [, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all([document.fonts.load(italic(40)), document.fonts.load(hand(40))])
      .catch(() => undefined)
      .then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);
};

/** The chosen flower with a sprig of eucalyptus and baby's breath, cropped to fit its box. */
const Stem: React.FC<{ type: HeadType; pal: Palette; color: string; box: { x: number; y: number; w: number; h: number } }> = ({
  type,
  pal,
  color,
  box,
}) => {
  const group = useRef<SVGGElement>(null);
  const [view, setView] = useState('0 0 1080 1920');
  const shapes = useMemo(() => {
    const laid = layoutFlowers(
      [
        { type: 'eucalyptus', x: -0.25, y: 0.55 },
        { type, color, x: 0, y: 1, scale: 1.25 },
        { type: 'babysBreath', x: 0.18, y: 0.6 },
      ],
      pal,
      'none',
      'dome',
    );
    return [...laid.flatMap((f) => stemShapes(f, STILL, pal, CALM)), ...laid.flatMap((f) => headShapes(f, STILL, pal, CALM))];
  }, [type, color, pal]);

  useLayoutEffect(() => {
    const b = group.current?.getBBox();
    if (b && b.width && b.height) setView(`${b.x - 6} ${b.y - 6} ${b.width + 12} ${b.height + 6}`);
  }, [shapes]);

  return (
    <svg x={box.x} y={box.y} width={box.w} height={box.h} viewBox={view} preserveAspectRatio="xMidYMax meet">
      <g ref={group}>
        <Shapes shapes={shapes} />
      </g>
    </svg>
  );
};

/** A flat flower head centred on (x, y). */
const Head: React.FC<{ type: HeadType; color: string; line: string; x: number; y: number; size: number }> = ({
  type,
  color,
  line,
  x,
  y,
  size,
}) => (
  <svg x={x - size / 2} y={y - size / 2} width={size} height={size} viewBox="0 0 100 100" overflow="visible">
    <Shapes shapes={stickerFlower(type, color, line)} />
  </svg>
);

const LEAF = 'M0,0C3,-3 3.5,-8 0,-11C-3.5,-8 -3,-3 0,0Z';

/** Heads whose shape turns to specks at corner size. */
const FUSSY: HeadType[] = ['hydrangea', 'lily', 'cymbidium', 'snowball', 'greenTrick'];

/** A small cluster tucked into a corner: a quiet echo of a garden border. */
const Cluster: React.FC<{ r: number; type: HeadType; colors: CardColors; second: string }> = ({ r, type, colors, second }) => {
  const line = dark(colors.flower, 0.22);
  const leaf = (x: number, y: number, turn: number) => (
    <path d={LEAF} fill={colors.leaf} transform={`translate(${x * r} ${y * r}) rotate(${turn}) scale(${r / 12})`} />
  );
  return (
    <g opacity={0.9}>
      {leaf(0.7, 0.35, 112)}
      {leaf(0.35, 0.7, 158)}
      {leaf(0.6, 0.6, 135)}
      <Head type="daisy" color="#FFFDF7" line={line} x={r} y={0.15 * r} size={0.7 * r} />
      <Head type="ranunculus" color={second} line={line} x={0.15 * r} y={r} size={0.7 * r} />
      <Head type={FUSSY.includes(type) ? 'ranunculus' : type} color={colors.flower} line={line} x={0.32 * r} y={0.32 * r} size={1.1 * r} />
    </g>
  );
};

export type GiftCardProps = {
  gift: BouquetProps;
  link: string;
  /** Card size in millimetres. */
  width: number;
  height: number;
  flower: HeadType;
  colors: CardColors;
  /** The words before the sender's name; blank leaves the name on its own. */
  signoff: string;
  /** The line beside the QR code. */
  scan?: string;
};

export const GiftCard = forwardRef<SVGSVGElement, GiftCardProps>(
  ({ gift, link, width, height, flower, colors, signoff, scan }, ref) => {
    useFontsReady();
    const L = cardLayout(width, height);
    const { ink, name: nameColor, line } = cardInks(colors);
    const pal = useMemo<Palette>(
      () => ({ ...DEFAULT_PALETTE, ...gift.palette, sage: colors.leaf, rose: colors.flower, background: colors.paper }),
      [gift.palette, colors.leaf, colors.flower, colors.paper],
    );
    // The code takes its colours and middle flower from the one on the card. The link is unchanged.
    const qrGift = useMemo<BouquetProps>(
      () => ({ ...gift, palette: { ...pal, ribbon: colors.flower }, flowers: [{ type: flower, color: colors.flower }] }),
      [gift, pal, flower, colors.flower],
    );

    const room = L.column.w;
    const x = L.column.x + (L.align === 'end' ? room : L.align === 'middle' ? room / 2 : 0);
    const heading = gift.heading?.trim() ?? '';
    const words = signoff.trim();
    const sender = gift.senderName;

    // One row if the sign-off and name fit side by side, otherwise the sign-off goes above.
    const gap = L.sign.serif * 0.4;
    const oneRow = !words || measure(words, italic, L.sign.serif) + gap + measure(sender, hand, L.sign.hand) <= room;
    const signSize = words ? fit(words, italic, L.sign.serif, room) : L.sign.serif;
    const senderSize = fit(sender, hand, L.sign.hand, room);

    // A long name takes a second row when that keeps it large, if there is room.
    const parts = gift.recipientName.trim().split(/\s+/);
    const second = L.name.y + L.name.size * 0.95;
    let names = [gift.recipientName];
    if (
      parts.length > 1 &&
      fit(gift.recipientName, italic, L.name.size, room) < L.name.size * 0.7 &&
      second < L.sign.y - L.sign.hand * 1.9
    ) {
      const splits = parts.slice(1).map((_, i) => [parts.slice(0, i + 1).join(' '), parts.slice(i + 1).join(' ')]);
      const widest = (rows: string[]) => Math.max(...rows.map((t) => measure(t, italic, 10)));
      names = splits.sort((a, b) => widest(a) - widest(b))[0];
    }
    const nameSize = Math.min(...names.map((t) => fit(t, italic, L.name.size, room)));
    const nameEnd = names.length > 1 ? second : L.name.y;
    const lines = L.lines.filter((y) => y > nameEnd + L.name.size * 0.4);

    const r = L.corner;
    const cluster = { r, type: flower, colors, second: pal.butter };
    const scanText = scan ?? 'Scan me to open your bouquet';

    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        role="img"
        aria-label={`Printable card for ${gift.recipientName} from ${sender}, with a QR code that opens the bouquet`}
        style={{ display: 'block', overflow: 'hidden' }}
      >
        <rect width={width} height={height} fill={colors.paper} />
        <rect
          x={L.frame}
          y={L.frame}
          width={width - 2 * L.frame}
          height={height - 2 * L.frame}
          fill="none"
          stroke={line}
          strokeWidth={0.25}
        />
        <Stem type={flower} pal={pal} color={colors.flower} box={L.stem} />
        <g transform={`translate(${width} 0) scale(-1 1)`}>
          <Cluster {...cluster} />
        </g>
        <g transform={`translate(0 ${height}) scale(1 -1)`}>
          <Cluster {...cluster} />
        </g>

        <g textAnchor={L.align} fill={ink} fontFamily={FONTS.serif} fontStyle="italic">
          {heading && (
            <text x={x} y={L.heading.y} fontSize={fit(heading, italic, L.heading.size, room)}>
              {heading}
            </text>
          )}
          {names.map((row, i) => (
            <text key={i} x={x} y={i ? second : L.name.y} fill={nameColor} fontSize={nameSize}>
              {row}
            </text>
          ))}
        </g>

        {lines.map((y) => (
          <path key={y} d={`M${L.column.x},${y}h${room}`} stroke={line} strokeWidth={0.25} />
        ))}

        <g fill={ink} textAnchor={L.align}>
          {words && !oneRow && (
            <text x={x} y={L.sign.y - senderSize} fontFamily={FONTS.serif} fontStyle="italic" fontSize={signSize}>
              {words}
            </text>
          )}
          <text x={x} y={L.sign.y}>
            {words && oneRow && (
              <tspan fontFamily={FONTS.serif} fontStyle="italic" fontSize={L.sign.serif}>
                {words}
              </tspan>
            )}
            <tspan dx={words && oneRow ? gap : 0} fontFamily={FONTS.hand} fontWeight={600} fontSize={senderSize}>
              {sender}
            </tspan>
          </text>
        </g>

        <svg x={L.qr.x} y={L.qr.y} width={L.qr.w} height={L.qr.h}>
          <QrCode link={link} gift={qrGift} title={`QR code that opens the bouquet for ${gift.recipientName}`} />
        </svg>
        <text
          x={L.qr.x + L.qr.w / 2}
          y={L.scan.y}
          textAnchor="middle"
          fill={ink}
          fontFamily={FONTS.serif}
          fontStyle="italic"
          // Centred under the code, so it must also stop short of the card's edge.
          fontSize={fit(scanText, italic, L.scan.size, Math.min(Math.max(L.qr.w, room * 0.9), 2 * (width - L.qr.x - L.qr.w / 2 - 2)))}
        >
          {scanText}
        </text>
      </svg>
    );
  },
);
GiftCard.displayName = 'GiftCard';
