import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FONTS } from '../bouquet/fonts';
import { starterCard } from '../birthday/card';
import { QrCode, qrCardPng } from '../maker/QrCode';
import { qrLook } from '../maker/qr';
import { repliesOn } from '../replies/config';
import { saveShortCode } from '../short';
import { cleanUrl, packUrl, shortLink } from './link';
import './linktool.css';

const LABEL_MAX = 40;

const save = (blob: Blob, name: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/**
 * Link and QR code tool: paste any web address, get a short link on this site
 * and a QR code in the garden greens with the bouquet's flower in the middle.
 */
export const LinkTool: React.FC = () => {
  const [raw, setRaw] = useState('');
  const [label, setLabel] = useState('Scan me');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [short, setShort] = useState<{ of: string; link: string } | null>(null);
  const qrRef = useRef<SVGSVGElement>(null);

  const gift = useMemo(() => ({ ...starterCard().gift, recipientName: label.trim() || 'Scan me' }), [label]);
  const look = useMemo(() => qrLook(gift), [gift]);
  const url = cleanUrl(raw);
  const typed = raw.trim() !== '';
  const shortOfThis = url && short?.of === url ? short.link : null;
  const link = shortOfThis ?? url;

  useEffect(() => {
    document.title = 'Link and QR code';
  }, []);

  const shorten = async () => {
    if (!url) return;
    setBusy(true);
    setStatus('');
    const id = await saveShortCode(packUrl(url));
    setBusy(false);
    if (id) {
      setShort({ of: url, link: shortLink(id) });
      setStatus('Short link ready. The QR code now uses it.');
    } else {
      setStatus('Couldn’t make a short link just now. The QR code still works with the full address.');
    }
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Copied.');
    } catch {
      setStatus('Couldn’t copy automatically. Select the link and copy it.');
    }
  };

  const png = async () => {
    try {
      save(await qrCardPng(qrRef.current!, gift, FONTS, { title: label.trim() || 'Scan me', scan: new URL(url!).hostname }), 'qr-code.png');
      setStatus('QR code saved as a picture.');
    } catch {
      setStatus('Couldn’t save the picture. Try again, or take a screenshot of the code.');
    }
  };

  const svg = () => {
    const xml = new XMLSerializer().serializeToString(qrRef.current!);
    save(new Blob([xml], { type: 'image/svg+xml' }), 'qr-code.svg');
    setStatus('QR code saved as an SVG, for printing at any size.');
  };

  return (
    <main className="maker linktool">
      <div className="maker__panel">
        <header className="maker__intro">
          <h1 style={{ fontFamily: FONTS.serif }}>Link and QR code</h1>
          <p>Paste any web address. Get a short link and a QR code in the green garden colours, with the bouquet’s flower in the middle.</p>
          <div className="intro__tools">
            <a className="btn btn--quiet" href="?make=birthday">
              Make a birthday card
            </a>
            <a className="btn btn--quiet" href="./">
              Make a bouquet
            </a>
          </div>
        </header>

        <section className="panel-section" aria-labelledby="sec-addr">
          <h2 id="sec-addr" style={{ fontFamily: FONTS.serif }}>The address</h2>
          <label className="field field--wide">
            <span>Web address</span>
            <input
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://yourname.github.io/flower-bouquet/"
              value={raw}
              onChange={(e) => {
                setRaw(e.target.value);
                setStatus('');
              }}
              aria-invalid={typed && !url}
              aria-describedby="addr-hint"
            />
          </label>
          <p id="addr-hint" className={`hint ${typed && !url ? 'linktool__bad' : ''}`}>
            {typed && !url ? 'That doesn’t look like a web address. Try something like example.com/page.' : 'Starts with https:// (we add it if you leave it off).'}
          </p>
          <label className="field field--wide">
            <span>Words above the code (when you download it)</span>
            <input value={label} maxLength={LABEL_MAX} onChange={(e) => setLabel(e.target.value)} />
          </label>
        </section>

        {url && (
          <section className="panel-section" aria-labelledby="sec-out">
            <h2 id="sec-out" style={{ fontFamily: FONTS.serif }}>Your link</h2>
            <label className="field field--wide">
              <span>{shortOfThis ? 'Short link' : 'Link'}</span>
              <input readOnly value={link ?? ''} onFocus={(e) => e.currentTarget.select()} />
            </label>
            <div className="send__row">
              {repliesOn && !shortOfThis && (
                <button type="button" className="btn btn--primary" onClick={shorten} disabled={busy}>
                  {busy ? 'Making it…' : 'Make a short link'}
                </button>
              )}
              <button type="button" className={`btn ${shortOfThis || !repliesOn ? 'btn--primary' : 'btn--ghost'}`} onClick={copy}>
                Copy link
              </button>
              <a className="btn btn--quiet" href={link ?? undefined} target="_blank" rel="noreferrer noopener">
                Try it
              </a>
            </div>
            <p className="send__status" role="status">
              {status}
            </p>
            {!repliesOn && <p className="hint">Short links need this site’s link service, which isn’t switched on here. The QR code uses the full address.</p>}
            {repliesOn && !shortOfThis && link && link.length > 120 && (
              <p className="hint">This address is long, so the QR code will be dense. A short link makes it much easier to scan.</p>
            )}

            <div className="qr">
              <figure className="qr__card" style={{ background: look.bg, color: look.deep }}>
                <QrCode ref={qrRef} link={link!} gift={gift} className="qr__code" title={`QR code for ${link}`} />
                <figcaption>
                  <span className="qr__to" style={{ fontFamily: FONTS.hand }}>
                    {label.trim() || 'Scan me'}
                  </span>
                  <span className="qr__scan">{new URL(url).hostname}</span>
                </figcaption>
              </figure>
              <div className="qr__side">
                <h3 style={{ fontFamily: FONTS.serif }}>QR code</h3>
                <p className="hint">Point a phone camera at it to open the link. Print it, or send the picture.</p>
                <div className="send__row">
                  <button type="button" className="btn btn--ghost" onClick={png}>
                    Download picture
                  </button>
                  <button type="button" className="btn btn--quiet" onClick={svg}>
                    Download SVG
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
