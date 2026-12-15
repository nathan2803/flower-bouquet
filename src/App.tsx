import React, { useEffect, useMemo, useState } from 'react';
import { BirthdayMaker } from './birthday/BirthdayMaker';
import { BirthdayPage } from './birthday/BirthdayView';
import { readPacked, unpackCard } from './birthday/card';
import { Builder } from './Builder';
import { Gift } from './Gift';
import { LinkHop } from './linktool/LinkHop';
import { LinkTool } from './linktool/LinkTool';
import { unpackUrl } from './linktool/link';
import { readLink } from './share';
import { loadShortData } from './short';
import { Unavailable } from './Unavailable';

/**
 * The plain site URL opens the maker (`?make=birthday`: the birthday card maker). A gift link (`?b=…`, or the short `?s=…`) opens the gift;
 * a birthday card link (`?c=…`, or a short one) opens the card.
 * Retired links (older versions, `?g=…`, `?to=…`) say the gift is no longer
 * available; links that can't be read say so too.
 */
/** A short link: look the gift or card up, then show it like any other. */
const ShortGift: React.FC<{ id: string; still: number | null }> = ({ id, still }) => {
  const [found, setFound] = useState<Awaited<ReturnType<typeof loadShortData>> | undefined>();
  useEffect(() => {
    loadShortData(id).then(setFound);
  }, [id]);
  if (found === undefined) return null;
  if (found === 'offline') return <Unavailable reason="offline" />;
  const target = found ? unpackUrl(found) : null;
  if (target) return <LinkHop url={target} />;
  const read = found ? readPacked(found) : null;
  if (read?.kind === 'gift') return <Gift gift={read.gift} still={still} />;
  if (read?.kind === 'card') return <BirthdayPage card={read.card} />;
  return <Unavailable reason="broken" />;
};

export const App: React.FC = () => {
  const { link, still, make } = useMemo(() => {
    const q = new URLSearchParams(window.location.search);
    const frame = Number(q.get('frame'));
    return {
      link: readLink(window.location.search),
      still: Number.isFinite(frame) && frame > 0 ? frame : null,
      make: q.get('make'),
    };
  }, []);
  if (link.kind === 'maker') return make === 'link' ? <LinkTool /> : make === 'birthday' ? <BirthdayMaker /> : <Builder />;
  if (link.kind === 'card') {
    const card = unpackCard(link.code);
    return card ? <BirthdayPage card={card} /> : <Unavailable reason="broken" />;
  }
  if (link.kind === 'gift') return <Gift gift={link.gift} still={still} />;
  if (link.kind === 'short') return <ShortGift id={link.id} still={still} />;
  return <Unavailable reason={link.kind} />;
};
