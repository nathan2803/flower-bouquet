/**
 * The site owner's corner under Replies: unlock every reply, change the
 * password, set a security question, and reset a forgotten password with it.
 * The first password is set in Supabase, so no visitor can claim the site.
 */
import React, { useState } from 'react';
import { WrongPassword, rpc } from './api';

type Props = { owner: boolean; wrong: boolean; unlock: (password: string | null) => void };

const MIN = 12;

/** A small form: its fields, one button, and whatever the server said back. */
const Form: React.FC<{
  fields: { label: string; type?: 'password'; autoComplete?: string; min?: number }[];
  button: string;
  send: (values: string[]) => Promise<string>;
}> = ({ fields, button, send }) => {
  const [values, setValues] = useState(() => fields.map(() => ''));
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus('');
    try {
      setStatus(await send(values));
    } catch (err) {
      setStatus(err instanceof WrongPassword ? 'That password didn’t work.' : err instanceof Error ? err.message : 'That didn’t work.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="owner__form" onSubmit={submit}>
      {fields.map((f, i) => (
        <label className="field" key={f.label}>
          <span>{f.label}</span>
          <input
            type={f.type ?? 'text'}
            autoComplete={f.autoComplete ?? 'off'}
            required
            minLength={f.min}
            maxLength={200}
            value={values[i]}
            onChange={(e) => setValues((v) => v.map((x, j) => (j === i ? e.target.value : x)))}
          />
        </label>
      ))}
      <div>
        <button type="submit" className="btn btn--ghost" disabled={busy}>
          {button}
        </button>
      </div>
      <p className="send__status" role="status">
        {status}
      </p>
    </form>
  );
};

const CURRENT = { label: 'Current password', type: 'password' as const, autoComplete: 'current-password' };
const NEW = { label: 'New password (12 or more characters)', type: 'password' as const, autoComplete: 'new-password', min: MIN };

const Forgot: React.FC<Pick<Props, 'unlock'>> = ({ unlock }) => {
  // undefined = not asked yet, null = none set.
  const [question, setQuestion] = useState<string | null>();
  const [failed, setFailed] = useState(false);

  const ask = async () => {
    setFailed(false);
    try {
      setQuestion(await rpc<string | null>('security_question'));
    } catch {
      setFailed(true);
    }
  };

  if (question === undefined) {
    return (
      <>
        <button type="button" className="btn btn--quiet" onClick={ask}>
          Forgot password?
        </button>
        {failed && <p className="reply__error" role="alert">Couldn’t get your question. Check your connection and try again.</p>}
      </>
    );
  }
  if (question === null) {
    return <p className="hint">No security question is set. Set a new password in Supabase, in the SQL editor.</p>;
  }
  return (
    <>
      <p className="owner__question">{question}</p>
      <Form
        fields={[{ label: 'Your answer' }, NEW]}
        button="Reset password"
        send={async ([answer, password]) => {
          const result = await rpc<string>('reset_owner_password', { answer, new_password: password });
          if (result === 'ok') {
            unlock(password);
            return 'Password changed.';
          }
          if (result === 'locked') return 'Too many wrong answers. Try again in 24 hours, or set a new password in Supabase.';
          return result === 'wrong' ? 'That answer didn’t match.' : 'The password wasn’t changed.';
        }}
      />
    </>
  );
};

export const Owner: React.FC<Props> = ({ owner, wrong, unlock }) => {
  if (!owner) {
    return (
      <details className="owner" open={wrong || undefined}>
        <summary>Site owner: show all replies</summary>
        <Form
          fields={[{ label: 'Owner password', type: 'password', autoComplete: 'current-password' }]}
          button="Show all"
          send={async ([password]) => {
            unlock(password);
            return '';
          }}
        />
        {wrong && (
          <p className="reply__error" role="alert">
            That password didn’t work.
          </p>
        )}
        <Forgot unlock={unlock} />
      </details>
    );
  }
  return (
    <>
      <p className="hint">
        Showing every reply on this site.{' '}
        <button type="button" className="btn btn--quiet" onClick={() => unlock(null)}>
          Forget password on this browser
        </button>
      </p>
      <details className="owner">
        <summary>Password settings</summary>
        <h3>Change password</h3>
        <Form
          fields={[CURRENT, NEW]}
          button="Change password"
          send={async ([password, next]) => {
            await rpc('change_owner_password', { password, new_password: next });
            unlock(next);
            return 'Password changed.';
          }}
        />
        <h3>Security question</h3>
        <p className="hint">
          Anyone who can answer it can take over this password and read every reply. Pick something people who know you can’t guess.
          Anyone can see the question.
        </p>
        <Form
          fields={[CURRENT, { label: 'Question' }, { label: 'Answer (6 or more characters)', min: 6 }]}
          button="Save question"
          send={async ([password, question, answer]) => rpc<string>('set_security_question', { password, question, answer })}
        />
      </details>
    </>
  );
};
