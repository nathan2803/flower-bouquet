import { Player, Thumbnail, type PlayerRef } from '@remotion/player';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MusicBox } from '../audio/musicBox';
import { BouquetComposition, type BouquetCompositionProps } from '../bouquet/BouquetComposition';
import { DEFAULT_PALETTE, VIDEO } from '../bouquet/config';
import { FONTS } from '../bouquet/fonts';
import { dark, light } from '../bouquet/geometry';
import { SEAL_PATH, SEAL_RING } from '../bouquet/openingModel';
import { GUST_FRAMES, INTRO_FRAMES } from '../bouquet/timing';
import { LIVE_FRAMES, ReplayIcon, SoundIcon, WindIcon, Icon, usePrefersReducedMotion } from '../Gift';
import { repliesOn } from '../replies/config';
import { ReplySheet } from '../replies/ReplySheet';
import { photosTitleOf, salutationOf, type BirthdayCard } from './card';
import { Gallery } from './Gallery';
import { stationeryFor, variantOfPalette } from './variants';
import { Bow, DriftingLeaves, Doodles, LeafCluster, RibbonBand, Stamp, leaf } from './ornaments';
import { usePhotos } from './photos';
import './birthday.css';

/** Set VITE_AUDIO_SRC in a .env file to play your own track instead of the music box. */
const AUDIO_SRC: string | undefined = import.meta.env.VITE_AUDIO_SRC;

type Phase = 'closed' | 'opening' | 'leaving' | 'open';
/** Seal fades, flap lifts and the letter rises; then it waits to be tapped. */
const OPENING_MS = 1500;
/** The envelope slipping away once tapped. */
const LEAVING_MS = 780;
/** About when the note card has landed; the "Read your letter" button appears. */
const CUE_FRAME = 330;
/**
 * The cover shows the bouquet at this frame (in full bloom, its note card still
 * sliding out) behind the envelope. When the envelope drops away the player
 * carries on from the very same frame, so the bouquet never blinks.
 */
const START_FRAME = 200;

const STEM_X = [22, 38, 54, 70, 86, 102, 118];
const stemY = (x: number) => 24 - 8 * Math.sin((Math.PI * (x - 6)) / 128);

/** A sprig: a gently arched stem with leaves alternating either side. Crisp geometry in the ink colour. */
const Sprig: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 140 44" width="132" height="42" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 24C40 14 100 14 134 24" />
    {STEM_X.map((x, i) => {
      const size = 9 + 6 * Math.sin((Math.PI * (i + 0.5)) / STEM_X.length);
      const up = i % 2 === 0;
      return (
        <path
          key={x}
          d={leaf(size, size * 0.3)}
          fill="currentColor"
          fillOpacity="0.16"
          transform={`translate(${x} ${stemY(x).toFixed(1)}) rotate(${up ? 38 : 142})`}
        />
      );
    })}
    <path d={leaf(8, 2.6)} fill="currentColor" fillOpacity="0.16" transform="translate(134 24) rotate(84)" />
  </svg>
);

const Seal: React.FC<{ wax: string; initial: string }> = ({ wax, initial }) => (
  <svg className="env__seal" viewBox="-86 -86 172 172" aria-hidden="true">
    <defs>
      <radialGradient id="bd-wax" cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor={light(wax, 0.28)} />
        <stop offset="0.55" stopColor={wax} />
        <stop offset="1" stopColor={dark(wax, 0.22)} />
      </radialGradient>
    </defs>
    <path d={SEAL_PATH} fill="url(#bd-wax)" />
    <path d={SEAL_RING} fill="none" stroke={light(wax, 0.5)} strokeWidth="3" opacity="0.55" />
    <text y="24" textAnchor="middle" fontSize="68" fontStyle="italic" fill={light(wax, 0.5)} style={{ fontFamily: FONTS.serif }}>
      {initial}
    </text>
  </svg>
);

/** Reveals each marked element as it scrolls into view (all at once for reduced motion). */
const useReveal = (scroller: React.RefObject<HTMLElement>, ready: boolean, key: unknown) => {
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const root = scroller.current;
    if (!root || !ready) return;
    const els = [...root.querySelectorAll<HTMLElement>('[data-reveal]')];
    if (reduced) return els.forEach((el) => el.classList.add('is-in'));
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }),
      { root, threshold: 0.18 },
    );
    els.forEach((el) => !el.classList.contains('is-in') && io.observe(el));
    return () => io.disconnect();
  }, [scroller, ready, reduced, key]);
};

type Props = {
  card: BirthdayCard;
  /** Inside the maker: no sound until asked, no page title, no reply button. */
  preview?: boolean;
};

/**
 * The birthday card, as the person who scans or taps the link sees it: an
 * envelope sealed with wax, the green bouquet growing, then a letter, photos
 * and the closing words, all in one tall page that scrolls inside the frame.
 */
export const BirthdayView: React.FC<Props> = ({ card, preview = false }) => {
  const { gift } = card;
  const name = gift.recipientName;
  const reduced = usePrefersReducedMotion();
  const photos = usePhotos(card.photos);
  const scroller = useRef<HTMLDivElement>(null);
  const letterRef = useRef<HTMLElement>(null);
  const playerRef = useRef<PlayerRef>(null);
  const musicBox = useRef<MusicBox | null>(null);
  const track = useRef<HTMLAudioElement | null>(null);
  const [phase, setPhase] = useState<Phase>('closed');
  /** The letter is out; it can be tapped away. */
  const [letterOut, setLetterOut] = useState(false);
  /** The bouquet has grown enough that the letter can be offered. */
  const [cue, setCue] = useState(false);
  const [soundOn, setSoundOn] = useState(!preview);
  const [gusts, setGusts] = useState<number[]>([]);
  const [gustPulse, setGustPulse] = useState(0);
  const [replying, setReplying] = useState(false);
  const opened = phase === 'open';

  const inputProps: BouquetCompositionProps = useMemo(() => ({ ...gift, gusts, reducedMotion: reduced }), [gift, gusts, reduced]);
  const canReply = !preview && repliesOn && Boolean(gift.replyBox);
  // Deep leaf-green wax, so the seal stands out from the sage envelope.
  const look = useMemo(() => stationeryFor(variantOfPalette(gift.palette), gift.palette?.background ?? DEFAULT_PALETTE.background), [gift.palette]);
  const wax = look?.wax ?? dark(gift.palette?.sage ?? DEFAULT_PALETTE.sage, 0.4);
  const initial = name.trim().charAt(0).toUpperCase();
  const signoff = gift.signoff?.trim() || 'with love,';
  const paragraphs = card.letter.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  useEffect(() => {
    if (!preview) document.title = `A birthday card for ${name}`;
  }, [name, preview]);

  // Track when the intro is over, and loop the hold when the timeline runs out.
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const onFrame = (e: { detail: { frame: number } }) => {
      if (e.detail.frame >= CUE_FRAME) setCue(true);
    };
    const onEnded = () => {
      setGusts([]);
      player.seekTo(INTRO_FRAMES);
      player.play();
    };
    player.addEventListener('frameupdate', onFrame);
    player.addEventListener('ended', onEnded);
    return () => {
      player.removeEventListener('frameupdate', onFrame);
      player.removeEventListener('ended', onEnded);
    };
  }, []);

  // Don't animate or play music in a hidden tab.
  useEffect(() => {
    let resumeOnShow = false;
    const onVisibility = () => {
      const player = playerRef.current;
      if (!player) return;
      if (document.hidden) {
        resumeOnShow = player.isPlaying();
        player.pause();
        musicBox.current?.suspend();
        track.current?.pause();
      } else if (resumeOnShow) {
        player.play();
        musicBox.current?.resume();
        void track.current?.play().catch(() => undefined);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(
    () => () => {
      musicBox.current?.suspend();
      track.current?.pause();
    },
    [],
  );

  const startSound = useCallback(() => {
    if (!soundOn) return;
    musicBox.current ??= new MusicBox();
    musicBox.current.setMuted(false);
    if (AUDIO_SRC) {
      musicBox.current.start(false);
      track.current ??= Object.assign(new Audio(AUDIO_SRC), { loop: true, volume: 0.6 });
      track.current.muted = false;
      void track.current.play().catch(() => undefined);
    } else {
      musicBox.current.start();
    }
  }, [soundOn]);

  const open = () => {
    if (phase !== 'closed') return;
    // Sound has to start inside the tap, or the browser won't allow it.
    startSound();
    setPhase('opening');
    window.setTimeout(() => setLetterOut(true), reduced ? 120 : OPENING_MS);
  };

  /** The second tap: the letter and envelope slip away and the bouquet carries on from the same frame. */
  const proceed = () => {
    if (phase !== 'opening' || !letterOut) return;
    setPhase('leaving');
    window.setTimeout(
      () => {
        setPhase('open');
        setGusts([]);
        playerRef.current?.seekTo(START_FRAME);
        playerRef.current?.play();
      },
      reduced ? 120 : LEAVING_MS,
    );
  };

  const blow = () => {
    const frame = playerRef.current?.getCurrentFrame() ?? 0;
    setGusts((g) => [...g.filter((x) => frame - x < GUST_FRAMES), frame + 1]);
    setGustPulse((p) => p + 1);
    musicBox.current?.whoosh();
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (next && !musicBox.current && opened) {
      musicBox.current = new MusicBox();
      musicBox.current.start();
    }
    if (track.current) track.current.muted = !next;
    musicBox.current?.setMuted(!next);
  };

  const scrollTo = (top: number | HTMLElement | null) => {
    const el = scroller.current;
    if (!el || top === null) return;
    const y = typeof top === 'number' ? top : top.offsetTop;
    el.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  };

  const replay = () => {
    setGusts([]);
    scrollTo(0);
    playerRef.current?.seekTo(0);
    playerRef.current?.play();
  };

  useReveal(scroller, opened && photos !== null, `${card.letter}|${card.closing}|${photos?.length}`);

  return (
    <div className={`bday bday--${phase}`} style={look?.vars as React.CSSProperties | undefined}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
        <filter id="bd-rough" x="-3%" y="-3%" width="106%" height="106%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="bday__scroll" ref={scroller} tabIndex={opened ? 0 : -1} aria-label="Your birthday card">
        <section className="slide slide--bouquet" aria-label="The bouquet">
          <Player
            ref={playerRef}
            component={BouquetComposition}
            inputProps={inputProps}
            durationInFrames={LIVE_FRAMES}
            fps={VIDEO.fps}
            compositionWidth={VIDEO.width}
            compositionHeight={VIDEO.height}
            style={{ width: '100%', height: '100%' }}
            controls={false}
            clickToPlay={false}
            doubleClickToFullscreen={false}
            spaceKeyToPlayOrPause={false}
            initialFrame={START_FRAME}
          />
          <div className="slide__fade" aria-hidden="true" />
          {opened && (
            <div className="dock bday__dock">
              <div className="dock__row">
                <button type="button" className="btn btn--ghost breeze" onClick={blow} title="Breeze">
                  <span className="breeze__icon" key={gustPulse}>
                    <WindIcon />
                  </span>
                  Breeze
                </button>
                <button
                  type="button"
                  className={`btn btn--primary bday__cue ${cue ? 'is-ready' : ''}`}
                  onClick={() => scrollTo(letterRef.current)}
                >
                  Read your letter
                  <Icon>
                    <path d="M12 5v14m-6-6 6 6 6-6" />
                  </Icon>
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="slide slide--letter" ref={letterRef} aria-label="Your letter">
          <DriftingLeaves />
          <article className="sheet" data-reveal>
            {/* the paper: a small stack of sheets with slightly rough edges */}
            <div className="sheet__paper" aria-hidden="true">
              <span className="sheet__leaf sheet__leaf--c" />
              <span className="sheet__leaf sheet__leaf--b" />
              <span className="sheet__leaf sheet__leaf--a" />
            </div>
            <LeafCluster className="sheet__leaves sheet__leaves--r" />
            <LeafCluster className="sheet__leaves sheet__leaves--l" />
            <RibbonBand className="sheet__ribbon" />
            <Bow className="sheet__bow" />
            <h2 className="sheet__to">{salutationOf(card)}</h2>
            <div className="sheet__body">
              {paragraphs.map((p, i) => (
                <p key={i} data-reveal style={{ '--d': `${i * 120}ms` } as React.CSSProperties}>
                  {p}
                </p>
              ))}
            </div>
            <Doodles className="sheet__doodles" />
          </article>
        </section>

        <section className="slide slide--photos" aria-label="Photos">
          <DriftingLeaves />
          <Bow className="photos__bow" />
          <h2 className="photos__title" data-reveal>
            {photosTitleOf(card)}
          </h2>
          <div className="photos__deck" data-reveal style={{ '--d': '140ms' } as React.CSSProperties}>
            {photos && <Gallery photos={photos} />}
          </div>
        </section>

        <section className="slide slide--closing" aria-label="Closing words">
          <DriftingLeaves />
          <LeafCluster className="closing__leaves closing__leaves--r" />
          <LeafCluster className="closing__leaves closing__leaves--l" />
          <Bow className="closing__bow" />
          {card.closing.trim() && (
            <p className="closing__text" data-reveal>
              {card.closing}
            </p>
          )}
          <p className="closing__sign" data-reveal style={{ '--d': '160ms' } as React.CSSProperties}>
            <span className="closing__with">{signoff}</span>
            <span className="closing__name">{gift.senderName}</span>
          </p>
          <div className="closing__buttons" data-reveal style={{ '--d': '260ms' } as React.CSSProperties}>
            {canReply && (
              <button type="button" className="btn btn--primary" onClick={() => setReplying(true)}>
                Reply
              </button>
            )}
            <button type="button" className="btn btn--ghost" onClick={replay}>
              <ReplayIcon />
              Watch again
            </button>
          </div>
        </section>
      </div>

      <div className={`cover bday-cover bday-cover--${phase}`} aria-hidden={phase === 'open'}>
        <h1 className="sr-only">
          {gift.heading} {name}
        </h1>
        <div className="bday-cover__scene" aria-hidden="true">
          <Thumbnail
            component={BouquetComposition}
            inputProps={{ ...gift, reducedMotion: reduced }}
            durationInFrames={LIVE_FRAMES}
            fps={VIDEO.fps}
            compositionWidth={VIDEO.width}
            compositionHeight={VIDEO.height}
            frameToDisplay={START_FRAME}
            style={{ width: '100%', height: '100%' }}
          />
        </div>
        <div className="bday-cover__front">
          <div
            className={`env ${phase === 'opening' && letterOut ? 'env--tappable' : ''}`}
            role="img"
            aria-label={`An envelope sealed with green wax, for ${name}`}
            onClick={proceed}
          >
            <div className="env__back" />
            <div className="env__letter">
              <RibbonBand className="env__ribbon" />
              <Bow className="env__bow" />
              <span className="env__hello" style={{ fontFamily: FONTS.hand }}>
                Happy birthday
              </span>
              <span className="env__for">for {name}</span>
              <Sprig className="env__sprig" />
            </div>
            <div className="env__front" />
            <span className="env__hand" style={{ fontFamily: FONTS.hand }}>
              for {name}
            </span>
            <Stamp className="env__stamp" />
            <div className="env__flap">
              <div className="env__flap-outer" />
              <div className="env__flap-inner" />
            </div>
            <LeafCluster className="env__tuck env__tuck--r" />
            <LeafCluster className="env__tuck env__tuck--l" />
            <Seal wax={wax} initial={initial} />
          </div>
          <button
            type="button"
            className="btn btn--primary bday-cover__button"
            onClick={phase === 'closed' ? open : proceed}
            disabled={phase === 'leaving' || phase === 'open' || (phase === 'opening' && !letterOut)}
          >
            {phase === 'closed' ? 'Tap to open' : 'Tap to continue'}
          </button>
        </div>
      </div>

      <button
        type="button"
        className="round sound"
        onClick={toggleSound}
        aria-pressed={soundOn}
        aria-label={soundOn ? 'Turn music off' : 'Turn music on'}
        title={soundOn ? 'Music on' : 'Music off'}
      >
        <SoundIcon on={soundOn} />
      </button>

      {canReply && <ReplySheet open={replying} onClose={() => setReplying(false)} box={gift.replyBox!} from={gift.senderName} to={name} />}
    </div>
  );
};

/** The card full-screen, as a recipient sees it. */
export const BirthdayPage: React.FC<{ card: BirthdayCard }> = ({ card }) => {
  // The strip around the card takes the card's colour too.
  const look = useMemo(() => stationeryFor(variantOfPalette(card.gift.palette), card.gift.palette?.background ?? DEFAULT_PALETTE.background), [card.gift.palette]);
  return (
    <main className="page bday-page" style={look?.vars as React.CSSProperties | undefined}>
      <div className="stage">
        <BirthdayView card={card} />
      </div>
    </main>
  );
};
