/**
 * Short links to any web address (`?s=…`, the same ids as gifts and cards).
 * The address is saved under its short id in the same table; opening the short
 * link shows where it goes and asks before leaving (see LinkHop), so the site
 * can't be used to bounce people somewhere unseen.
 */
import { base64UrlToBytes, bytesToBase64Url, siteBase } from '../share';

/** First byte of a saved address (cards use 0xb1, gifts a version byte). */
export const URL_MARK = 0xb2;
export const MAX_URL = 2000;

/** A safe, complete web address from what someone typed, or null. Only http and https, never credentials. */
export const cleanUrl = (raw: string): string | null => {
  const text = raw.trim();
  if (!text || /\s/.test(text) || text.length > MAX_URL) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (u.username || u.password) return null;
    if (!u.hostname.includes('.') && u.hostname !== 'localhost') return null;
    return u.href.length > MAX_URL ? null : u.href;
  } catch {
    return null;
  }
};

/** What gets saved under a short id. */
export const packUrl = (url: string): string => bytesToBase64Url(Uint8Array.from([URL_MARK, ...new TextEncoder().encode(url)]));

/** The address inside saved data, or null if it holds something else (or nothing safe). */
export const unpackUrl = (data: string): string | null => {
  try {
    const bytes = base64UrlToBytes(data);
    if (bytes[0] !== URL_MARK) return null;
    return cleanUrl(new TextDecoder('utf-8', { fatal: true }).decode(bytes.slice(1)));
  } catch {
    return null;
  }
};

export const shortLink = (id: string) => `${siteBase()}?s=${id}`;
/** The address of the link and QR code tool. */
export const toolLink = () => `${siteBase()}?make=link`;
