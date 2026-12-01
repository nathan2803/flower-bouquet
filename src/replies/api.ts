/**
 * Replies, without accounts. The sender's browser keeps a random reading key;
 * gift links carry only its "box" (a hash of the key). Anyone with a link can
 * leave a reply in the box; only the key reads it back.
 */
import { SUPABASE_KEY, SUPABASE_URL } from './config';

export const REPLY_MAX = 300;

export type Reply = { id: number; name: string; message: string; at: number };

const STORE = 'bouquet:reply-key:v1';
/** Keys this browser had before it opened a private link. Kept so nothing is lost. */
const OLDER = 'bouquet:reply-keys-older:v1';
const KEY = /^[0-9a-f]{64}$/;

/** This browser's reading key, made on first use. Null if it can't be kept. */
export const myReplyKey = (): string | null => {
  try {
    const old = localStorage.getItem(STORE);
    if (old && KEY.test(old)) return old;
    const key = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(STORE, key);
    return key;
  } catch {
    return null; // private browsing: a key that vanishes would lose replies
  }
};

/** Every key this browser can read with: the one new gifts use, then older ones. */
export const replyKeys = (): string[] => {
  const mine = myReplyKey();
  if (!mine) return [];
  const older = (localStorage.getItem(OLDER) ?? '').split(' ').filter((k) => KEY.test(k) && k !== mine);
  return [mine, ...older];
};

/** The key travels after `#`, which browsers don't send to the web server. */
export const privateLink = (key: string) => `${location.origin}${location.pathname}#key=${key}`;

/**
 * If the address is a private link, adopt its key. It must be confirmed:
 * someone else's link would send your future replies to them.
 */
export const takePrivateLink = (confirmed: () => boolean): boolean => {
  const key = /^#key=([0-9a-f]{64})$/.exec(location.hash)?.[1];
  if (!key) return false;
  history.replaceState(null, '', location.pathname + location.search);
  const keys = replyKeys();
  if (!keys.length || keys[0] === key || !confirmed()) return false;
  localStorage.setItem(OLDER, keys.filter((k) => k !== key).join(' '));
  localStorage.setItem(STORE, key);
  return true;
};

/** Must match the database's rule: the first 24 hex characters of SHA-256. */
export const boxOf = async (key: string) => {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return [...new Uint8Array(hash)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 24);
};

const table = () => `${SUPABASE_URL}/rest/v1/replies`;

export const sendReply = async (box: string, name: string, message: string) => {
  const res = await fetch(table(), {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ box, name: name.trim().slice(0, 40), message: message.trim().slice(0, REPLY_MAX) }),
  });
  if (!res.ok) throw new Error(`send ${res.status}`);
};

export const readReplies = async (key: string): Promise<Reply[]> => {
  const box = await boxOf(key);
  const res = await fetch(`${table()}?select=id,name,message,created_at&box=eq.${box}&order=created_at.desc`, {
    headers: { apikey: SUPABASE_KEY, 'x-reply-key': key },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`read ${res.status}`);
  const rows = (await res.json()) as { id: number; name: string; message: string; created_at: string }[];
  return rows.map((r) => ({ id: r.id, name: r.name, message: r.message, at: Date.parse(r.created_at) }));
};
