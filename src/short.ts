/**
 * Short gift links (`?s=abcdefghijk`). The design is saved once under a short id
 * and the link only carries the id, so the QR code on a card stays sparse. Long
 * `?b=` links keep working forever, and are the fallback whenever saving fails
 * (offline, replies switched off, table not created yet).
 */
import { SUPABASE_KEY, SUPABASE_URL, repliesOn } from './replies/config';
import type { BouquetProps } from './bouquet/types';
import { giftCode, unpackGift } from './share';

const toBase64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** The id of a packed gift: 8 bytes of its SHA-256, so the same gift always gets the same id. */
export const shortId = async (code: string) =>
  toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code))).slice(0, 8));

/** Saves a gift and returns its short id, or null if it couldn't be saved. */
export const saveShort = async (gift: BouquetProps): Promise<string | null> => {
  if (!repliesOn) return null;
  try {
    const data = giftCode(gift);
    const id = await shortId(data);
    const res = await fetch(`${SUPABASE_URL}/rest/v1/short_gifts`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ id, data }),
    });
    // 409: already saved (same id means same gift).
    return res.ok || res.status === 409 ? id : null;
  } catch {
    return null;
  }
};

/** Looks a short id up: the gift, null if there is none, or 'offline' if the lookup itself failed. */
export const loadShort = async (id: string): Promise<BouquetProps | null | 'offline'> => {
  if (!repliesOn) return 'offline';
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/short_gift`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: id }),
    });
    if (!res.ok) return 'offline';
    const data = (await res.json()) as string | null;
    return data ? unpackGift(data) : null;
  } catch {
    return 'offline';
  }
};
