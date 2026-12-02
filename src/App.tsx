import React, { useEffect, useMemo, useState } from 'react';
import { Builder } from './Builder';
import { Gift } from './Gift';
import { readLink } from './share';
import { loadShort } from './short';
import { Unavailable } from './Unavailable';

/**
 * The plain site URL opens the maker. A gift link (`?b=…`, or the short `?s=…`) opens the gift.
 * Retired links (older versions, `?g=…`, `?to=…`) say the gift is no longer
 * available; links that can't be read say so too.
 */
/** A short link: look the gift up, then show it like any other. */
const ShortGift: React.FC<{ id: string; still: number | null }> = ({ id, still }) => {
  const [found, setFound] = useState<Awaited<ReturnType<typeof loadShort>> | undefined>();
  useEffect(() => {
    loadShort(id).then(setFound);
  }, [id]);
  if (found === undefined) return null;
  if (found === 'offline') return <Unavailable reason="offline" />;
  return found ? <Gift gift={found} still={still} /> : <Unavailable reason="broken" />;
};

export const App: React.FC = () => {
  const { link, still } = useMemo(() => {
    const q = new URLSearchParams(window.location.search);
    const frame = Number(q.get('frame'));
    return { link: readLink(window.location.search), still: Number.isFinite(frame) && frame > 0 ? frame : null };
  }, []);
  if (link.kind === 'maker') return <Builder />;
  if (link.kind === 'gift') return <Gift gift={link.gift} still={still} />;
  if (link.kind === 'short') return <ShortGift id={link.id} still={still} />;
  return <Unavailable reason={link.kind} />;
};
