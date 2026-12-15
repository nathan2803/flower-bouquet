import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Icon, usePrefersReducedMotion } from '../Gift';
import { Bow } from './ornaments';
import type { Photo } from './photos';

const TINTS = ([['#fff', 0], ['var(--bd-sage)', 20], ['#fff', 25], ['var(--bd-sage)', 45], ['#fff', 40], ['var(--bd-sage)', 12], ['#fff', 10]] as const).map(
  ([c, p]) => `color-mix(in srgb, var(--bd-tint) ${100 - p}%, ${c})`,
);
const EVERY_MS = 4800;

const Placeholder: React.FC<{ n: number }> = ({ n }) => (
  <div className="arch__blank" style={{ background: `linear-gradient(165deg, ${TINTS[(n - 1) % TINTS.length]}, ${TINTS[n % TINTS.length]})` }}>
    <svg viewBox="0 0 48 48" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="9" width="36" height="30" rx="3" />
      <circle cx="17" cy="20" r="3.4" />
      <path d="m6 33 10-9 8 7 6-5 12 9" />
    </svg>
    <span>Photo {n} goes here</span>
  </div>
);

const Chevron: React.FC<{ dir: 'left' | 'right' }> = ({ dir }) => (
  <Icon>
    <path d={dir === 'left' ? 'm14.5 6-6 6 6 6' : 'm9.5 6 6 6-6 6'} />
  </Icon>
);

/**
 * The photos, hung in arched frames from a blush ribbon, each tied on with a
 * little bow and swaying a touch. Swipe sideways (or use the arrows, dots or
 * arrow keys) and the frame in the middle comes forward. It drifts on by
 * itself every few seconds, but never for people who ask for reduced motion,
 * and anyone can pause it.
 */
export const Gallery: React.FC<{ photos: Photo[] }> = ({ photos }) => {
  const count = photos.length;
  const reduced = usePrefersReducedMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const frame = useRef(0);
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(false);
  const playing = auto && !held && visible && !reduced && count > 1;

  const goTo = useCallback(
    (to: number) => {
      const sc = scroller.current;
      const el = items.current[((to % count) + count) % count];
      if (!sc || !el) return;
      sc.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - sc.clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' });
    },
    [count, reduced],
  );

  // Whichever frame is nearest the middle is the one in front.
  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const sc = scroller.current;
      if (!sc) return;
      const mid = sc.scrollLeft + sc.clientWidth / 2;
      let best = 0;
      let gap = Infinity;
      items.current.forEach((el, i) => {
        if (!el) return;
        const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid);
        if (d < gap) {
          best = i;
          gap = d;
        }
      });
      setIndex(best);
    });
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && e.intersectionRatio > 0.4), { threshold: [0, 0.4, 0.7] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => goTo(index + 1), EVERY_MS);
    return () => window.clearTimeout(t);
  }, [playing, index, goTo]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') goTo(index + 1);
    else if (e.key === 'ArrowLeft') goTo(index - 1);
    else return;
    e.preventDefault();
  };

  return (
    <div
      className="gallery"
      role="group"
      aria-roledescription="carousel"
      aria-label="Photos"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onTouchStart={() => setHeld(true)}
      onTouchEnd={() => setHeld(false)}
    >
      <div className="garland" ref={scroller} onScroll={onScroll} onKeyDown={onKey} tabIndex={0} aria-label={`Photo ${index + 1} of ${count}`}>
        <ul className="garland__track">
          {photos.map((p, i) => (
            <li
              key={p.n}
              ref={(el) => {
                items.current[i] = el;
              }}
              className={`hang ${i === index ? 'hang--on' : ''}`}
              style={{ '--i': i } as React.CSSProperties}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
            >
              <Bow className="hang__bow" />
              <div className="hang__swing">
                <span className="hang__string" aria-hidden="true" />
                <figure className="arch">
                  <div className="arch__img">
                    {p.src ? <img src={p.src} alt={p.caption || `Photo ${p.n}`} draggable={false} decoding="async" /> : <Placeholder n={p.n} />}
                  </div>
                  <figcaption className="arch__caption">{p.caption || ' '}</figcaption>
                </figure>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {count > 1 && (
        <div className="gallery__bar">
          <button type="button" className="round gallery__btn" onClick={() => goTo(index - 1)} aria-label="Previous photo">
            <Chevron dir="left" />
          </button>
          <button
            type="button"
            className="round gallery__btn"
            onClick={() => setAuto((a) => !a)}
            aria-pressed={!auto}
            aria-label={auto && !reduced ? 'Pause the slideshow' : 'Play the slideshow'}
            title={auto && !reduced ? 'Pause' : 'Play'}
            disabled={reduced}
          >
            <Icon>{auto && !reduced ? <path d="M9 6.5v11M15 6.5v11" /> : <path d="m8.5 6.5 9 5.5-9 5.5Z" />}</Icon>
          </button>
          <button type="button" className="round gallery__btn" onClick={() => goTo(index + 1)} aria-label="Next photo">
            <Chevron dir="right" />
          </button>
        </div>
      )}
      {count > 1 && (
        <div className="gallery__dots" role="group" aria-label="Choose a photo">
          {photos.map((p, i) => (
            <button
              key={p.n}
              type="button"
              className={`dot ${i === index ? 'dot--on' : ''}`}
              aria-label={`Photo ${i + 1} of ${count}`}
              aria-current={i === index || undefined}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      )}
      <p className="sr-only" aria-live={playing ? 'off' : 'polite'}>
        Photo {index + 1} of {count}
        {photos[index]?.caption ? `: ${photos[index].caption}` : ''}
      </p>
    </div>
  );
};
