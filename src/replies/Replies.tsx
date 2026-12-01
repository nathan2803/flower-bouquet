/** In the maker: the replies to gifts sent from this browser. */
import React, { useCallback, useEffect, useState } from 'react';
import { FONTS } from '../bouquet/fonts';
import { WrongPassword, myReplyKey, ownerPassword, readAllReplies, readReplies, rememberOwner, type Reply } from './api';
import { repliesOn } from './config';
import { Owner } from './Owner';

/** Loads on arrival and whenever the tab comes back into view. */
export const useReplies = () => {
  const [list, setList] = useState<Reply[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | 'unavailable'>('loading');
  const [owner, setOwner] = useState(() => ownerPassword() !== null);
  const [wrong, setWrong] = useState(false);

  const refresh = useCallback(async () => {
    if (!repliesOn) return;
    const password = ownerPassword();
    const key = password ? null : myReplyKey();
    if (!password && !key) return setState('unavailable');
    setState((s) => (s === 'ready' ? s : 'loading'));
    try {
      setList(password ? await readAllReplies(password) : await readReplies(key!));
      setOwner(password !== null);
      setState('ready');
    } catch (e) {
      if (!(e instanceof WrongPassword)) return setState('failed');
      rememberOwner(null);
      setOwner(false);
      setWrong(true);
      await refresh();
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onShow = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [refresh]);

  /** Show everything (with the password), or go back to this browser's own (null). */
  const unlock = (password: string | null) => {
    rememberOwner(password);
    setWrong(false);
    setList([]);
    setState('loading');
    void refresh();
  };

  return { list, state, refresh, owner, wrong, unlock };
};

const when = (at: number) => new Date(at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const Replies: React.FC<ReturnType<typeof useReplies>> = ({ list, state, refresh, owner, wrong, unlock }) => (
  <section className="panel-section replies" id="replies" aria-labelledby="sec-replies">
    <h2 id="sec-replies" style={{ fontFamily: FONTS.serif }}>
      Replies
    </h2>
    {state === 'unavailable' && !owner ? (
      <p className="hint">This browser can’t keep a reply key (private browsing?), so gifts made here have no Reply button.</p>
    ) : (
      <>
        <p className="hint">Replies to gifts made in this browser show here. The site’s owner can also read every reply.</p>
        {list.length > 0 && (
          <ul className="replies__list">
            {list.map((r) => (
              <li key={r.id}>
                <p className="replies__who">
                  <strong>{r.name}</strong> replied <time dateTime={new Date(r.at).toISOString()}>{when(r.at)}</time>
                </p>
                <p className="replies__msg">{r.message}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="send__status" role="status">
          {state === 'loading' && 'Checking for replies…'}
          {state === 'failed' && 'Couldn’t check for replies. Check your connection and try again.'}
          {state === 'ready' && list.length === 0 && 'No replies yet.'}
        </p>
        <div className="send__row">
          <button type="button" className="btn btn--ghost" onClick={() => void refresh()}>
            Check for replies
          </button>
        </div>
      </>
    )}
    <Owner owner={owner} wrong={wrong} unlock={unlock} />
  </section>
);
