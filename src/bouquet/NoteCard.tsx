import React from 'react';
import { cardPose, doodle, noteLayout, twineShapes, type BowPoint } from './card';
import { circ, clamp01, dark, n, roundRect, sc } from './geometry';
import { FONTS } from './fonts';
import { Shapes, useClock } from './Shapes';
import { T } from './timing';
import type { Palette } from './types';

export type { BowPoint } from './card';

export const CardTwine: React.FC<{ palette: Palette; bow: BowPoint; message: string }> = ({ palette, bow, message }) => (
  <Shapes shapes={twineShapes(useClock(), palette, bow, noteLayout(message))} />
);

type NoteCardProps = {
  palette: Palette;
  bow: BowPoint;
  softId: string;
  recipientName: string;
  message: string;
  senderName: string;
  signoff: string;
};

export const NoteCard: React.FC<NoteCardProps> = ({ palette: pal, bow, softId, recipientName, message, senderName, signoff }) => {
  const ck = useClock();
  const card = noteLayout(message);
  const { size, lines, lh, top, w, h } = card;
  const p = cardPose(ck, bow, card.y);
  const [left, right] = [-w / 2, w / 2];
  // The sign-off waits for the extra lines of a long note.
  const wait = Math.max(0, lines.length - 4) * 7;
  const rows = Math.max(3, lines.length);
  const toO = ck.ramp(T.cardTo[0], T.cardTo[1], 'out');
  const fromO = ck.ramp(T.cardFrom[0] + wait, T.cardFrom[1] + wait, 'out');

  return (
    <g
      transform={`translate(${n(p.x)} ${n(p.y)}) rotate(${n(p.rotate)}) scale(${sc(p.scale)})`}
      opacity={n(clamp01(p.v * 3))}
    >
      <path d={roundRect(left - 10, 14 - h / 2, w + 20, h, 18)} fill={pal.ink} opacity={0.18} filter={`url(#${softId})`} />
      <path d={roundRect(left, -h / 2, w, h, 18)} fill={pal.cream} stroke={dark(pal.cream, 0.12)} strokeWidth={2} />
      <path d={roundRect(left + 22, 22 - h / 2, w - 44, h - 44, 10)} fill="none" stroke={pal.rose} strokeWidth={1.6} opacity={0.55} />
      {Array.from({ length: rows }, (_, i) => (
        <path key={i} d={`M${left + 60},${top + i * lh + 14}H${right - 60}`} stroke={pal.sage} strokeWidth={1.4} opacity={0.4} />
      ))}
      <Shapes shapes={doodle(pal, card)} />
      <path d={circ(left + 42, 42 - h / 2, 9)} fill={pal.background} stroke={dark(pal.kraft, 0.3)} strokeWidth={2} />

      <text x={left + 60} y={98 - h / 2} fill={pal.ink} opacity={toO}>
        <tspan fontFamily={FONTS.serif} fontStyle="italic" fontSize={32} fillOpacity={0.68}>
          To
        </tspan>
        <tspan dx={16} fontFamily={FONTS.hand} fontSize={68} fontWeight={600}>
          {recipientName}
        </tspan>
      </text>

      {lines.map((line, i) => {
        const o = ck.ramp(T.cardLines + i * 7, T.cardLines + 18 + i * 7, 'out');
        return (
          <text
            key={i}
            x={left + 60}
            y={n(top + i * lh + (1 - o) * 10)}
            fontFamily={FONTS.hand}
            fontSize={size}
            fontWeight={500}
            fill={pal.ink}
            opacity={o}
          >
            {line}
          </text>
        );
      })}

      {/* A long sign-off shrinks the whole line so it stays on the card. */}
      <text
        textAnchor="end"
        fill={pal.ink}
        opacity={fromO}
        transform={`translate(${right - 56} ${h / 2 - 30}) scale(${sc(Math.min(1, 600 / (signoff.length * 14.5 + 14 + senderName.length * 26)))})`}
      >
        <tspan fontFamily={FONTS.serif} fontStyle="italic" fontSize={30} fillOpacity={0.68}>
          {signoff}
        </tspan>
        <tspan dx={14} fontFamily={FONTS.hand} fontSize={60} fontWeight={600}>
          {senderName}
        </tspan>
      </text>
    </g>
  );
};
