import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FONTS } from '../bouquet/fonts';
import { CardMaker } from '../card/CardMaker';
import { Choice } from '../maker/Choice';
import { QrCode, qrCardPng } from '../maker/QrCode';
import { qrLook } from '../maker/qr';
import { boxOf, myReplyKey } from '../replies/api';
import { repliesOn } from '../replies/config';
import { Replies, useReplies } from '../replies/Replies';
import { shortGiftLink } from '../share';
import { saveShortCode } from '../short';
import { BirthdayView } from './BirthdayView';
import { DEFAULT_HEADING, DEFAULT_PHOTOS_TITLE, DEFAULT_SIGNOFF, LIMITS, MAX_OWN_PHOTOS, cardCode, cardLink, salutationOf } from './card';
import { VARIANTS, type VariantName } from './variants';
import { THEMES, buildCard, clearDraft, loadDraft, newDraft, saveDraft, type Draft, type ThemeName } from './draft';
import { REAL_PHOTOS } from './photos';
import { parsePhotoKey, photoKey, photoUrl, photosOnline, randomName, uploadPhoto, type UploadError } from './upload';
import './birthday.css';

const FLOWER_OPTIONS: { value: Draft['flowers']; label: string; swatch: string }[] = [
  { value: 'green', label: 'Green', swatch: '#8FA893' },
  ...(Object.keys(VARIANTS) as VariantName[]).map((value) => ({ value, label: VARIANTS[value].label, swatch: VARIANTS[value].swatch })),
];
const THEME_OPTIONS = (Object.keys(THEMES) as ThemeName[]).map((value) => ({ value, label: THEMES[value].label }));

const words = (v: string) => v.trim().split(/\s+/).filter(Boolean).length;

const Count: React.FC<{ value: string; max: number; showWords?: boolean }> = ({ value, max, showWords }) => (
  <small className="count">
    {showWords ? `${words(value)} words · ` : ''}
    {value.length} / {max}
  </small>
);

/**
 * "Make a birthday card": write the letter and the closing words, see the card
 * exactly as it will open, then send the link or print its QR code.
 */
export const BirthdayMaker: React.FC = () => {
  const [restored] = useState(() => loadDraft());
  const [draft, setDraft] = useState<Draft>(() => restored ?? newDraft());
  const [status, setStatus] = useState('');
  const [replay, setReplay] = useState(0);
  const qrRef = useRef<SVGSVGElement>(null);
  const replies = useReplies();

  // Replies find their way back to this browser, as with a bouquet.
  const [replyBox, setReplyBox] = useState<string>();
  useEffect(() => {
    const key = repliesOn ? myReplyKey() : null;
    if (key) boxOf(key).then(setReplyBox, () => undefined);
  }, []);

  const card = useMemo(() => buildCard(draft, replyBox), [draft, replyBox]);
  const gift = card.gift;
  const ready = draft.to.trim() !== '' && draft.from.trim() !== '';
  const code = useMemo(() => cardCode(card), [card]);
  const longLink = useMemo(() => cardLink(card), [card]);

  // Once the card has rested for a moment, save it and use the short link
  // (a sparser QR code). Until then, or if saving fails, the long link works.
  const [short, setShort] = useState<{ of: string; link: string } | null>(null);
  /** The card that couldn't be saved: its QR code falls back to the long link. */
  const [unsaved, setUnsaved] = useState<string | null>(null);
  useEffect(() => {
    if (!ready) return;
    let stale = false;
    const t = setTimeout(async () => {
      const id = await saveShortCode(code);
      if (stale) return;
      if (id) setShort({ of: code, link: shortGiftLink(id) });
      else setUnsaved(code);
    }, 600);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [code, ready]);
  const link = short?.of === code ? short.link : longLink;
  /** The QR code waits for the short link (a sparse, easy-to-scan code); if saving fails the long link is used. */
  const qrReady = ready && (short?.of === code || unsaved === code);
  const look = useMemo(() => qrLook(gift), [gift]);

  useEffect(() => {
    document.title = 'Make a birthday card';
  }, []);

  // Keep the card on this device as it's made.
  const untouched = useRef<Draft | null>(restored ? null : draft);
  useEffect(() => {
    if (draft === untouched.current) return;
    const t = setTimeout(() => saveDraft(draft), 250);
    return () => clearTimeout(t);
  }, [draft]);

  const set = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setStatus('');
  };

  const [undo, setUndo] = useState<Draft | null>(null);
  const startOver = () => {
    const fresh = newDraft();
    untouched.current = fresh;
    clearDraft();
    setUndo(draft);
    setDraft(fresh);
    setReplay((n) => n + 1);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Link copied. Paste it into a message to send your card.');
    } catch {
      setStatus('Couldn’t copy automatically. Select the link below and copy it.');
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: `A birthday card for ${gift.recipientName}`, text: 'I made you a birthday card.', url: link });
    } catch {
      /* closed the share sheet */
    }
  };

  const slug = gift.recipientName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'you';
  const qrFile = async () =>
    new File([await qrCardPng(qrRef.current!, gift, FONTS, { scan: 'Scan to open your birthday card' })], `birthday-card-for-${slug}-qr.png`, {
      type: 'image/png',
    });

  const download = (file: File) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const downloadQr = async () => {
    try {
      download(await qrFile());
      setStatus('QR code saved. Print it, or send the picture.');
    } catch {
      setStatus('Couldn’t save the QR code. Try again, or take a screenshot of it.');
    }
  };

  const shareQr = async () => {
    try {
      const file = await qrFile();
      if (!navigator.canShare?.({ files: [file] })) return downloadQr();
      await navigator.share({ files: [file], title: `A birthday card for ${gift.recipientName}` });
    } catch {
      /* closed the share sheet */
    }
  };

  // The card's own photos: shrunk here, saved online, and named in the link.
  const [uploading, setUploading] = useState(0);
  const [photoNote, setPhotoNote] = useState('');
  const own = parsePhotoKey(draft.photos);
  const folderRef = useRef('');
  const addPhotos = async (list: FileList | null) => {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    const room = MAX_OWN_PHOTOS - own.names.length;
    if (room <= 0) return setPhotoNote(`A card holds up to ${MAX_OWN_PHOTOS} photos. Remove one to add another.`);
    folderRef.current = own.folder || folderRef.current || randomName(12);
    const folder = folderRef.current;
    setPhotoNote(files.length > room ? `Only the first ${room} fit; a card holds up to ${MAX_OWN_PHOTOS}.` : '');
    setUploading(Math.min(files.length, room));
    for (const file of files.slice(0, room)) {
      try {
        const name = await uploadPhoto(folder, file);
        setDraft((d) => ({ ...d, photos: photoKey(folder, [...parsePhotoKey(d.photos).names, name]) }));
      } catch (e) {
        const why = e as UploadError;
        setPhotoNote(
          why === 'not-set-up'
            ? 'Photo storage isn’t set up on this site yet (the card-photos bucket is missing).'
            : why === 'unreadable'
              ? `Couldn’t read “${file.name}”. Try a JPEG or PNG.`
              : 'Couldn’t upload a photo. Check your connection and try again.',
        );
        break;
      }
    }
    setUploading(0);
  };
  const removePhoto = (i: number) => {
    const names = own.names.filter((_, j) => j !== i);
    set({ photos: photoKey(own.folder, names) });
    setPhotoNote('');
  };

  const real = REAL_PHOTOS;

  return (
    <main className="maker bday-maker">
      <div className="maker__preview">
        <div className="maker__stage" aria-label="Preview of the card">
          <BirthdayView key={replay} card={card} preview />
        </div>
        <p className="hint">This is exactly what opens for them. Tap the envelope to see it.</p>
        <button type="button" className="btn btn--ghost" onClick={() => setReplay((n) => n + 1)}>
          Start the preview again
        </button>
      </div>

      <div className="maker__panel">
        <header className="maker__intro">
          <h1 style={{ fontFamily: FONTS.serif }}>Make a birthday card</h1>
          <p>A green bouquet, your letter and a few photos. Write it, check the preview, then send the link or print its QR code.</p>
          {replies.list.length > 0 && (
            <a className="replies__jump" href="#replies">
              {replies.list.length === 1 ? 'You have a reply' : `You have ${replies.list.length} replies`}
            </a>
          )}
          <div className="intro__tools">
            <p className="hint">{restored ? 'Picked up where you left off. ' : ''}Your card is saved on this device as you go.</p>
            <button type="button" className="btn btn--quiet" onClick={startOver}>
              Start a new card
            </button>
            <a className="btn btn--quiet" href="./">
              Make a bouquet instead
            </a>
            <a className="btn btn--quiet" href="?make=link">
              Link and QR code
            </a>
          </div>
          {undo && (
            <p className="intro__undo" role="status">
              Started a new card.
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => {
                  setDraft(undo);
                  setUndo(null);
                  setReplay((n) => n + 1);
                }}
              >
                Undo
              </button>
            </p>
          )}
        </header>

        <section className="panel-section" aria-labelledby="sec-who">
          <h2 id="sec-who" style={{ fontFamily: FONTS.serif }}>Who it’s for</h2>
          <div className="fields">
            <label className="field">
              <span>To</span>
              <input value={draft.to} maxLength={40} placeholder="Their name" onChange={(e) => set({ to: e.target.value })} />
            </label>
            <label className="field">
              <span>From</span>
              <input value={draft.from} maxLength={40} placeholder="Your name" onChange={(e) => set({ from: e.target.value })} />
            </label>
            <label className="field field--wide">
              <span>Line above their name on the envelope</span>
              <input value={draft.heading} maxLength={60} placeholder={DEFAULT_HEADING} onChange={(e) => set({ heading: e.target.value })} />
            </label>
          </div>
        </section>

        <section className="panel-section" aria-labelledby="sec-letter">
          <h2 id="sec-letter" style={{ fontFamily: FONTS.serif }}>The letter</h2>
          <div className="fields">
            <label className="field field--wide">
              <span>How it begins</span>
              <input
                value={draft.salutation}
                maxLength={LIMITS.salutation}
                placeholder={salutationOf({ salutation: '', gift })}
                onChange={(e) => set({ salutation: e.target.value })}
              />
              <small className="count">Leave blank for “{salutationOf({ salutation: '', gift })}”</small>
            </label>
            <label className="field field--wide">
              <span>Your letter</span>
              <textarea
                rows={12}
                value={draft.letter}
                maxLength={LIMITS.letter}
                placeholder="Write to them here. Leave a blank line to start a new paragraph."
                onChange={(e) => set({ letter: e.target.value })}
              />
              <Count value={draft.letter} max={LIMITS.letter} showWords />
            </label>
            <label className="field field--wide">
              <span>Closing words</span>
              <textarea
                rows={3}
                value={draft.closing}
                maxLength={LIMITS.closing}
                placeholder="The last thing they read, after the photos."
                onChange={(e) => set({ closing: e.target.value })}
              />
              <Count value={draft.closing} max={LIMITS.closing} />
            </label>
            <label className="field field--wide">
              <span>Sign-off before your name</span>
              <input value={draft.signoff} maxLength={30} placeholder={DEFAULT_SIGNOFF} onChange={(e) => set({ signoff: e.target.value })} />
              <small className="count">Leave blank for “{DEFAULT_SIGNOFF}”</small>
            </label>
            <label className="field field--wide">
              <span>Short note on the bouquet’s card</span>
              <textarea rows={2} value={draft.note} maxLength={LIMITS.note} onChange={(e) => set({ note: e.target.value })} />
              <Count value={draft.note} max={LIMITS.note} />
            </label>
          </div>
        </section>

        <section className="panel-section" aria-labelledby="sec-photos">
          <h2 id="sec-photos" style={{ fontFamily: FONTS.serif }}>Photos</h2>
          <label className="field field--wide">
            <span>Line above the photos</span>
            <input
              value={draft.photosTitle}
              maxLength={LIMITS.photosTitle}
              placeholder={DEFAULT_PHOTOS_TITLE}
              onChange={(e) => set({ photosTitle: e.target.value })}
            />
          </label>
          {photosOnline ? (
            <>
              {own.names.length > 0 && (
                <ul className="pics" aria-label="Your photos, in the order they appear">
                  {own.names.map((name, i) => (
                    <li key={name} className="pics__item">
                      <img src={photoUrl(own.folder, name)} alt={`Photo ${i + 1}`} />
                      <button type="button" className="pics__remove" onClick={() => removePhoto(i)} aria-label={`Remove photo ${i + 1}`}>
                        ×
                      </button>
                    </li>
                  ))}
                  {Array.from({ length: uploading }, (_, i) => (
                    <li key={`up${i}`} className="pics__item pics__item--wait" aria-hidden="true" />
                  ))}
                </ul>
              )}
              <div className="send__row">
                <label className={`btn btn--ghost pics__add ${uploading || own.names.length >= MAX_OWN_PHOTOS ? 'is-disabled' : ''}`}>
                  {uploading ? 'Adding…' : own.names.length ? 'Add more photos' : 'Add photos'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    disabled={uploading > 0 || own.names.length >= MAX_OWN_PHOTOS}
                    onChange={(e) => {
                      void addPhotos(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <p className="hint" role="status">
                {photoNote ||
                  (own.names.length
                    ? `${own.names.length} of ${MAX_OWN_PHOTOS}. They appear in this order, and only people with the card link can find them.`
                    : real > 0
                      ? `Pick 5 to ${MAX_OWN_PHOTOS} pictures from your phone or computer. Until you do, the card shows the ${real} photos in the site’s folder.`
                      : `Pick 5 to ${MAX_OWN_PHOTOS} pictures from your phone or computer. Until you do, the card shows six placeholders.`)}
              </p>
            </>
          ) : (
            <p className="hint">Photos need this site’s storage, which isn’t switched on here.</p>
          )}
        </section>

        <section className="panel-section" aria-labelledby="sec-look">
          <h2 id="sec-look" style={{ fontFamily: FONTS.serif }}>Colours</h2>
          <Choice legend="The flowers" name="flowers" value={draft.flowers} options={FLOWER_OPTIONS} onChange={(flowers) => set({ flowers })} />
          {draft.flowers === 'green' && (
            <Choice legend="Which greens" name="theme" value={draft.theme} options={THEME_OPTIONS} onChange={(theme) => set({ theme })} />
          )}
          <p className="hint">The bouquet, its wrapping and the QR code follow the flowers you pick. The envelope and letter stay sage.</p>
        </section>

        <section className="panel-section send" aria-labelledby="sec-send">
          <h2 id="sec-send" style={{ fontFamily: FONTS.serif }}>Send it</h2>
          {!ready && <p className="hint">Fill in who it’s to and from. Your link and QR code then appear here.</p>}
          <div className="send__row">
            <button type="button" className="btn btn--primary" onClick={copy} disabled={!ready}>
              Copy card link
            </button>
            {'share' in navigator && (
              <button type="button" className="btn btn--ghost" onClick={share} disabled={!ready}>
                Share…
              </button>
            )}
            <a
              className={`btn btn--quiet ${ready ? '' : 'is-disabled'}`}
              href={ready ? link : undefined}
              target="_blank"
              rel="noreferrer"
              aria-disabled={!ready}
            >
              Open the card
            </a>
          </div>
          <p className="send__status" role="status">
            {status}
          </p>
          <label className="field field--wide">
            <span>Card link</span>
            <input readOnly value={ready ? link : ''} onFocus={(e) => e.currentTarget.select()} />
          </label>
          <p className="hint">
            The letter and colours are saved inside the link itself, so anyone with the link can read them. The photos are the ones in your
            site’s <code>photos</code> folder.
          </p>

          {ready && !qrReady && <p className="hint" role="status">Making your short link and QR code…</p>}
          {qrReady && (
            <div className="qr">
              <figure className="qr__card" style={{ background: look.bg, color: look.deep }}>
                <QrCode ref={qrRef} link={link} gift={gift} className="qr__code" title={`QR code that opens the birthday card for ${gift.recipientName}`} />
                <figcaption>
                  <span className="qr__to" style={{ fontFamily: FONTS.hand }}>For {gift.recipientName}</span>
                  <span className="qr__scan">Scan to open your birthday card</span>
                </figcaption>
              </figure>
              <div className="qr__side">
                <h3 style={{ fontFamily: FONTS.serif }}>QR code</h3>
                <p className="hint">The flower in the middle and the greens come from your bouquet. Print it on a card, or send the picture.</p>
                <div className="send__row">
                  <button type="button" className="btn btn--ghost" onClick={downloadQr}>
                    Download QR code
                  </button>
                  {'canShare' in navigator && (
                    <button type="button" className="btn btn--quiet" onClick={shareQr}>
                      Share QR code…
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {qrReady && <CardMaker gift={gift} link={link} onPrint={() => undefined} scan="Scan me to open your birthday card" />}
        </section>

        {repliesOn && <Replies {...replies} />}
      </div>
    </main>
  );
};
