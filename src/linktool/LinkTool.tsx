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
  /** The address that was last turned into a link, and the link (short unless saving failed). */
  const [made, setMade] = useState<{ of: string; link: string; short: boolean } | null>(null);
  const qrRef = useRef<SVGSVGElement>(null);

  const gift = useMemo(() => ({ ...starterCard().gift, recipientName: label.trim() || 'Scan me' }), [label]);
  const look = useMemo(() => qrLook(gift), [gift]);
  const url = cleanUrl(raw);
  const typed = raw.trim() !== '';
  const ready = url !== null && made?.of === url;
  const link = ready ? made.link : null;

  useEffect(() => {
    document.title = 'Link and QR code';
  }, []);

  // The address is always shortened first; the QR code is drawn from the short link.
  const make = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || busy) return;
    setBusy(true);
    setStatus('');
    const id = await saveShortCode(packUrl(url));
    setBusy(false);
    if (id) {
      setMade({ of: url, link: shortLink(id), short: true });
    } else {
      setMade({ of: url, link: url, short: false });
      setStatus('Couldn’t make a short link just now, so the QR code uses the full address. Try again in a moment for a sparser code.');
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

  const qrFile = async () =>
    new File([await qrCardPng(qrRef.current!, gift, FONTS, { title: label.trim() || 'Scan me', scan: new URL(url!).hostname })], 'qr-code.png', {
      type: 'image/png',
    });

  const png = async () => {
    try {
      const file = await qrFile();
      save(file, file.name);
      setStatus('QR code saved as a picture.');
    } catch {
      setStatus('Couldn’t save the picture. Try again, or take a screenshot of the code.');
    }
  };

  const shareLink = async () => {
    try {
      await navigator.share({ title: label.trim() || 'A link for you', url: link! });
    } catch {
      /* closed the share sheet */
    }
  };

  const shareQr = async () => {
    try {
      const file = await qrFile();
      if (!navigator.canShare?.({ files: [file] })) return png();
      await navigator.share({ files: [file], title: label.trim() || 'QR code' });
    } catch {
      /* closed the share sheet */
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

        <form className="panel-section" aria-labelledby="sec-addr" onSubmit={make}>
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
          <div className="send__row">
            <button type="submit" className="btn btn--primary" disabled={!url || busy}>
              {busy ? 'Making it…' : 'Make short link and QR code'}
            </button>
          </div>
          {!repliesOn && <p className="hint">Short links need this site’s link service, which isn’t switched on here. The QR code will use the full address.</p>}
        </form>

        {ready && link && (
          <section className="panel-section" aria-labelledby="sec-out">
            <h2 id="sec-out" style={{ fontFamily: FONTS.serif }}>{made.short ? 'Your short link' : 'Your link'}</h2>
            <label className="field field--wide">
              <span>{made.short ? 'Short link' : 'Link'}</span>
              <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
            </label>
            <div className="send__row">
              <button type="button" className="btn btn--primary" onClick={copy}>
                Copy link
              </button>
              {'share' in navigator && (
                <button type="button" className="btn btn--ghost" onClick={shareLink}>
                  Share link…
                </button>
              )}
              <a className="btn btn--quiet" href={link} target="_blank" rel="noreferrer noopener">
                Try it
              </a>
            </div>
            <p className="send__status" role="status">
              {status}
            </p>

            <div className="qr">
              <figure className="qr__card" style={{ background: look.bg, color: look.deep }}>
                <QrCode ref={qrRef} link={link} gift={gift} className="qr__code" title={`QR code for ${link}`} />
                <figcaption>
                  <span className="qr__to" style={{ fontFamily: FONTS.hand }}>
                    {label.trim() || 'Scan me'}
                  </span>
                  <span className="qr__scan">{new URL(url!).hostname}</span>
                </figcaption>
              </figure>
              <div className="qr__side">
                <h3 style={{ fontFamily: FONTS.serif }}>QR code</h3>
                <p className="hint">Point a phone camera at it to open the link. Send the picture, or print it.</p>
                <div className="send__row">
                  <button type="button" className="btn btn--primary" onClick={shareQr}>
                    {'canShare' in navigator ? 'Send QR code…' : 'Download picture'}
                  </button>
                  {'canShare' in navigator && (
                    <button type="button" className="btn btn--ghost" onClick={png}>
                      Download picture
                    </button>
                  )}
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
