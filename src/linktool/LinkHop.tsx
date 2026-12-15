import React, { useEffect } from 'react';
import { FONTS } from '../bouquet/fonts';
import './linktool.css';

/** A short link to somewhere else: show the address and let the visitor decide, rather than leaping there. */
export const LinkHop: React.FC<{ url: string }> = ({ url }) => {
  const host = new URL(url).hostname;
  useEffect(() => {
    document.title = `Opening ${host}`;
  }, [host]);
  return (
    <main className="hop">
      <div className="hop__card">
        <h1 style={{ fontFamily: FONTS.serif }}>You’re about to open another site</h1>
        <p className="hop__host">{host}</p>
        <p className="hop__url">{url}</p>
        <p className="hop__note">Someone shared this link with you. Only continue if you trust who sent it.</p>
        <a className="btn btn--primary" href={url} rel="noreferrer noopener">
          Continue to {host}
        </a>
      </div>
    </main>
  );
};
