/** In the maker: the replies to gifts sent from this browser. */
import React, { useCallback, useEffect, useState } from 'react';
import { FONTS } from '../bouquet/fonts';
import { myReplyKey, privateLink, readReplies, replyKeys, type Reply } from './api';
import { repliesOn } from './config';

/** Loads on arrival and whenever the tab comes back into view. */
export const useReplies = () => {
  const [list, setList] = useState<Reply[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | 'unavailable'>('loading');
  const refresh = useCallback(async () => {
    if (!repliesOn) return;
    const keys = replyKeys();
    if (!keys.length) return setState('unavailable');
    setState((s) => (s === 'ready' ? s : 'loading'));
    try {
      setList((await Promise.all(keys.map(readReplies))).flat().sort((a, b) => b.at - a.at));
      setState('ready');
    } catch {
      setState('failed');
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

  return { list, state, refresh };
};

const when = (at: number) => new Date(at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Lets another browser read the same replies. */
const PrivateLink: React.FC = () => {
  const [status, setStatus] = useState('');
  const copy = async () => {
    const key = myReplyKey();
    if (!key) return;
    const link = privateLink(key);
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Copied. Open it in your other browser. Don’t send it to anyone else.');
    } catch {
      setStatus(`Copy this and open it in your other browser. Don’t send it to anyone else: ${link}`);
    }
  };
  return (
    <>
      <p className="hint">To read replies in another browser or on your phone, open your private link there.</p>
      <div className="send__row">
        <button type="button" className="btn btn--quiet" onClick={copy}>
          Copy private link
        </button>
      </div>
      <p className="send__status replies__link" role="status">
        {status}
      </p>
    </>
  );
};

export const Replies: React.FC<ReturnType<typeof useReplies>> = ({ list, state, refresh }) => (
  <section className="panel-section replies" id="replies" aria-labelledby="sec-replies">
    <h2 id="sec-replies" style={{ fontFamily: FONTS.serif }}>
      Replies
    </h2>
    {state === 'unavailable' ? (
      <p className="hint">This browser can’t keep a reply key (private browsing?), so gifts made here have no Reply button.</p>
    ) : (
      <>
        <p className="hint">Gifts you send from this browser have a Reply button. Only you can read what comes back.</p>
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
        <PrivateLink />
      </>
    )}
  </section>
);
