/**
 * Replies, without accounts. The sender's browser keeps a random reading key;
 * gift links carry only its "box" (a hash of the key). Anyone with a link can
 * leave a reply in the box; only the key reads it back.
 */
import { SUPABASE_KEY, SUPABASE_URL } from './config';

export const REPLY_MAX = 300;

export type Reply = { id: number; name: string; message: string; at: number };

const STORE = 'bouquet:reply-key:v1';

/** This browser's reading key, made on first use. Null if it can't be kept. */
export const myReplyKey = (): string | null => {
  try {
    const old = localStorage.getItem(STORE);
    if (old && /^[0-9a-f]{64}$/.test(old)) return old;
    const key = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(STORE, key);
    return key;
  } catch {
    return null; // private browsing: a key that vanishes would lose replies
  }
};

const OWNER = 'bouquet:owner-password:v1';

/** The site owner's password, if this browser remembers it. */
export const ownerPassword = () => {
  try {
    return localStorage.getItem(OWNER);
  } catch {
    return null;
  }
};

export const rememberOwner = (password: string | null) => {
  try {
    if (password) localStorage.setItem(OWNER, password);
    else localStorage.removeItem(OWNER);
  } catch {
    /* storage blocked: it just has to be typed again */
  }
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

type Row = { id: number; name: string; message: string; created_at: string };

const toReplies = (rows: Row[]): Reply[] => rows.map((r) => ({ id: r.id, name: r.name, message: r.message, at: Date.parse(r.created_at) }));

export const readReplies = async (key: string): Promise<Reply[]> => {
  const box = await boxOf(key);
  const res = await fetch(`${table()}?select=id,name,message,created_at&box=eq.${box}&order=created_at.desc`, {
    headers: { apikey: SUPABASE_KEY, 'x-reply-key': key },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`read ${res.status}`);
  return toReplies((await res.json()) as Row[]);
};

export class WrongPassword extends Error {}

/** Calls one of the database's owner functions (supabase/migrations). */
export const rpc = async <T>(name: string, args: Record<string, string> = {}): Promise<T> => {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    cache: 'no-store',
  });
  if (res.status === 401 || res.status === 403) throw new WrongPassword();
  const body = await res.json().catch(() => null);
  // The functions' own messages ("Use at least 12 characters") are meant to be read.
  if (!res.ok) throw new Error((res.status === 400 && body?.message) || 'That didn’t work. Check your connection and try again.');
  return body as T;
};

/** Every reply to every gift, for whoever knows the owner password. */
export const readAllReplies = async (password: string): Promise<Reply[]> => toReplies(await rpc<Row[]>('all_replies', { password }));
