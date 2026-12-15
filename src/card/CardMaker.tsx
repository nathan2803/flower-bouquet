/**
 * "Printable card" in the maker: pick the flower, colours, sign-off, size and
 * paper, see the card, and download or print it.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_PALETTE } from '../bouquet/config';
import { FONTS } from '../bouquet/fonts';
import { FLOWER_TYPES, FLOWER_TYPE_NAMES } from '../bouquet/flowers';
import type { BouquetProps, HeadType, Palette } from '../bouquet/types';
import { Choice } from '../maker/Choice';
import { ColorPicker, FLOWER_SWATCHES, PAPER_SWATCHES } from '../maker/ColorPicker';
import { FlowerPicker } from '../maker/FlowerPicker';
import { qrMatrix } from '../maker/qr';
import { cardImage } from './download';
import { GiftCard } from './GiftCard';
import { CUSTOM_LIMITS, SIZES, cardLayout, sheet, type PaperName, type SizeName } from './layout';
import { clearPrint, printCard } from './print';
import { bouquetCard, type CardColors } from './theme';

const BLOOMS = FLOWER_TYPE_NAMES.filter((t) => FLOWER_TYPES[t].head) as HeadType[];

/** Below this width per square, phone cameras start to struggle with print. */
const SMALL_MODULE_MM = 0.4;

const SIZE_OPTIONS: { value: SizeName; label: string }[] = [
  ...(Object.keys(SIZES) as (keyof typeof SIZES)[]).map((k) => ({ value: k as SizeName, label: SIZES[k].label })),
  { value: 'custom', label: 'Custom' },
];
const PAPER_OPTIONS: { value: PaperName; label: string }[] = [
  { value: 'a4', label: 'A4' },
  { value: 'letter', label: 'Letter' },
  { value: 'card', label: 'Card-sized' },
];

const clamp = (v: number, max: number) => Math.min(max, Math.max(CUSTOM_LIMITS.min, v || CUSTOM_LIMITS.min));

/** A millimetre box that lets you type freely and settles to a printable size. */
const Millimetres: React.FC<{ label: string; value: number; max: number; onChange: (v: number) => void }> = ({
  label,
  value,
  max,
  onChange,
}) => {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const settle = () => {
    const v = clamp(Number(text), max);
    setText(String(v));
    onChange(v);
  };
  return (
    <label className="field">
      <span>{label} (mm)</span>
      <input
        type="number"
        inputMode="decimal"
        min={CUSTOM_LIMITS.min}
        max={max}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const v = Number(e.target.value);
          if (v >= CUSTOM_LIMITS.min && v <= max) onChange(v);
        }}
        onBlur={settle}
      />
    </label>
  );
};

type Props = { gift: BouquetProps; link: string; onPrint: () => void; scan?: string };

export const CardMaker: React.FC<Props> = ({ gift, link, onPrint, scan }) => {
  const own = useMemo(() => bouquetCard(gift), [gift]);
  // Anything left unset follows the bouquet.
  const [flower, setFlower] = useState<HeadType>();
  const [picked, setPicked] = useState<Partial<CardColors>>({});
  const [signoff, setSignoff] = useState<string>();
  const [size, setSize] = useState<SizeName>('a6');
  const [landscape, setLandscape] = useState(false);
  const [custom, setCustom] = useState({ w: 100, h: 150 });
  const [paper, setPaper] = useState<PaperName>('a4');
  const [fill, setFill] = useState(false);
  const [status, setStatus] = useState('');
  const card = useRef<SVGSVGElement>(null);

  useEffect(() => clearPrint, []);

  const type = flower ?? own.type;
  const colors: CardColors = {
    flower: picked.flower ?? own.flower,
    leaf: picked.leaf ?? own.leaf,
    paper: picked.paper ?? own.paper,
  };
  const changed = flower !== undefined || Object.keys(picked).length > 0 || signoff !== undefined;

  // Presets are listed short side first; custom is taken exactly as typed.
  const preset = size === 'custom' ? null : SIZES[size];
  const width = preset ? (landscape ? preset.h : preset.w) : custom.w;
  const height = preset ? (landscape ? preset.w : preset.h) : custom.h;

  const onSheet = sheet(paper, width, height, fill);
  const copies = onSheet.at.length;
  const most = sheet(paper, width, height, true).at.length;
  const modules = useMemo(() => qrMatrix(link).size + 6, [link]);
  const small = cardLayout(width, height).qr.w / modules < SMALL_MODULE_MM;

  const palette = useMemo(
    () => ({ ...gift.palette, sage: colors.leaf, background: colors.paper }) as Palette,
    [gift.palette, colors.leaf, colors.paper],
  );

  // A newly chosen flower arrives in its natural colour; the bouquet's own keeps its colour.
  const chooseFlower = (t: HeadType) => {
    const natural = FLOWER_TYPES[t].color;
    const pal: Record<string, string> = { ...DEFAULT_PALETTE, ...gift.palette };
    setFlower(t === own.type ? undefined : t);
    setPicked(({ flower: _, ...rest }) => (t === own.type ? rest : { ...rest, flower: pal[natural] ?? natural }));
  };

  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!card.current) return;
    setStatus('');
    setSaving(true);
    try {
      const slug = gift.recipientName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'you';
      const name = `card-for-${slug}-${Math.round(width)}x${Math.round(height)}mm.png`;
      const file = new File([await cardImage(card.current, width, height)], name, { type: 'image/png' });
      // Phones: the share sheet has "Save image". Computers: a normal download.
      if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          onPrint();
          return;
        } catch (e) {
          if ((e as Error).name === 'AbortError') return; // closed the share sheet
        }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      onPrint();
      setStatus('Card saved to your downloads.');
    } catch {
      setStatus('Couldn’t save the card. Use Print card and choose “Save as PDF”.');
    } finally {
      setSaving(false);
    }
  };

  const print = async () => {
    if (!card.current) return;
    setStatus('');
    try {
      await printCard(card.current, onSheet, width, height);
      onPrint();
    } catch {
      setStatus('Couldn’t open the print window. Try your browser’s own Print command.');
    }
  };

  return (
    <div className="cardmaker">
      <h3 style={{ fontFamily: FONTS.serif }}>Printable card</h3>
      <p className="hint">One flower, their name, room to write by hand and the QR code. Your message stays a surprise.</p>

      <div className="cardmaker__body">
        <figure className="cardmaker__preview" style={{ aspectRatio: `${width} / ${height}`, maxWidth: width > height ? 460 : 340 }}>
          <GiftCard
            ref={card}
            gift={gift}
            link={link}
            width={width}
            height={height}
            flower={type}
            colors={colors}
            signoff={signoff ?? gift.signoff ?? ''}
            scan={scan}
          />
        </figure>

        <div className="cardmaker__controls">
          <div className="cardmaker__row">
            <FlowerPicker
              label="Flower on the card"
              types={BLOOMS}
              value={type}
              palette={palette}
              color={colors.flower}
              onChange={(t) => chooseFlower(t as HeadType)}
            />
          </div>
          <div className="colors">
            <ColorPicker showLabel label="Flower" value={colors.flower} swatches={FLOWER_SWATCHES} onChange={(v) => setPicked((p) => ({ ...p, flower: v }))} />
            <ColorPicker showLabel label="Leaves" value={colors.leaf} swatches={FLOWER_SWATCHES} onChange={(v) => setPicked((p) => ({ ...p, leaf: v }))} />
            <ColorPicker showLabel label="Card" value={colors.paper} swatches={[...PAPER_SWATCHES, ...FLOWER_SWATCHES]} onChange={(v) => setPicked((p) => ({ ...p, paper: v }))} />
          </div>
          <label className="field">
            <span>Line before your name</span>
            <input value={signoff ?? gift.signoff ?? ''} maxLength={40} onChange={(e) => setSignoff(e.target.value)} />
          </label>
          {changed && (
            <button
              type="button"
              className="btn btn--quiet cardmaker__reset"
              onClick={() => {
                setFlower(undefined);
                setPicked({});
                setSignoff(undefined);
              }}
            >
              Match my bouquet
            </button>
          )}

          <Choice legend="Size" name="card-size" value={size} options={SIZE_OPTIONS} onChange={setSize} />
          {size === 'custom' ? (
            <div className="fields">
              <Millimetres label="Width" value={custom.w} max={CUSTOM_LIMITS.maxW} onChange={(w) => setCustom((c) => ({ ...c, w }))} />
              <Millimetres label="Height" value={custom.h} max={CUSTOM_LIMITS.maxH} onChange={(h) => setCustom((c) => ({ ...c, h }))} />
            </div>
          ) : (
            <Choice
              legend="Layout"
              name="card-layout"
              value={landscape ? 'landscape' : 'portrait'}
              options={[
                { value: 'portrait', label: 'Portrait' },
                { value: 'landscape', label: 'Landscape' },
              ]}
              onChange={(v) => setLandscape(v === 'landscape')}
            />
          )}
          <Choice legend="Paper in your printer" name="card-paper" value={paper} options={PAPER_OPTIONS} onChange={setPaper} />
          {most > 1 && (
            <label className="cardmaker__fill">
              <input type="checkbox" checked={fill} onChange={(e) => setFill(e.target.checked)} />
              <span>Fill the sheet ({most} cards)</span>
            </label>
          )}
        </div>
      </div>

      {small && (
        <p className="cardmaker__warn" role="status">
          At this size the QR code is very fine. Print one and scan it before you give it, or pick a bigger card.
        </p>
      )}
      {paper !== 'card' && !onSheet.cut && (
        <p className="cardmaker__warn" role="status">
          This card is too big for that paper with a margin, so it prints on a page of its own size.
        </p>
      )}
      <div className="send__row">
        <button type="button" className="btn btn--primary" onClick={save} disabled={saving}>
          {saving ? 'Making the card…' : 'Download card'}
        </button>
        <button type="button" className="btn btn--ghost" onClick={print}>
          {copies > 1 ? `Print ${copies} cards` : 'Print card'}
        </button>
      </div>
      <p className="send__status" role="status">
        {status}
      </p>
      <p className="hint">
        Download saves one card as a PNG picture. When printing, keep the scale at 100% and turn headers and footers off.
      </p>
    </div>
  );
};
