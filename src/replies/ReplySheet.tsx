/** On the gift: write a reply to whoever sent it. */
import React, { useEffect, useRef, useState } from 'react';
import { FONTS } from '../bouquet/fonts';
import { REPLY_MAX, sendReply } from './api';

type Props = { open: boolean; onClose: () => void; box: string; from: string; to: string };

export const ReplySheet: React.FC<Props> = ({ open, onClose, box, from, to }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(to.slice(0, 40));
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'writing' | 'sending' | 'sent' | 'failed'>('writing');

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const close = () => {
    if (state === 'sent') {
      setMessage('');
      setState('writing');
    }
    onClose();
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === 'sending' || !name.trim() || !message.trim()) return;
    setState('sending');
    try {
      await sendReply(box, name, message);
      setState('sent');
    } catch {
      setState('failed');
    }
  };

  return (
    <dialog ref={dialog} className="reply" aria-labelledby="reply-title" onClose={close}>
      <h2 id="reply-title" style={{ fontFamily: FONTS.serif }}>
        {state === 'sent' ? 'Reply sent' : `Reply to ${from}`}
      </h2>
      {state === 'sent' ? (
        <>
          <p>{from} can read it the next time they open the bouquet maker.</p>
          <button type="button" className="btn btn--primary" onClick={close}>
            Done
          </button>
        </>
      ) : (
        <form onSubmit={send}>
          <label className="reply__field">
            <span>Your name</span>
            <input value={name} maxLength={40} required onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="reply__field">
            <span>Your reply</span>
            <textarea rows={4} value={message} maxLength={REPLY_MAX} required onChange={(e) => setMessage(e.target.value)} />
            <small>
              {message.length} / {REPLY_MAX}
            </small>
          </label>
          {state === 'failed' && (
            <p className="reply__error" role="alert">
              Your reply didn’t send. Check your connection and press Send reply again.
            </p>
          )}
          <div className="reply__row">
            <button type="submit" className="btn btn--primary" disabled={state === 'sending' || !name.trim() || !message.trim()}>
              {state === 'sending' ? 'Sending…' : 'Send reply'}
            </button>
            <button type="button" className="btn btn--ghost" onClick={close}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
};
