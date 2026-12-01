import { describe, expect, it } from 'vitest';
import { boxOf, myReplyKey, privateLink, replyKeys, takePrivateLink } from '../src/replies/api';

describe('reply box', () => {
  it('is the hash the database rule checks', async () => {
    // Same value as: select left(encode(sha256(convert_to('secret-one','UTF8')),'hex'),24)
    expect(await boxOf('secret-one')).toBe('ea77193cc4e6f18656f3130e');
    expect(await boxOf('secret-one')).not.toBe(await boxOf('secret-two'));
  });
});

describe('private link', () => {
  const store = new Map<string, string>();
  const at = { origin: 'https://x.test', pathname: '/maker/', search: '', hash: '' };
  Object.assign(globalThis, {
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) },
    location: at,
    history: { replaceState: () => void (at.hash = '') },
  });
  const other = 'ab'.repeat(32);

  it('adopts the key only when confirmed, and keeps the old one', () => {
    const mine = myReplyKey()!;
    at.hash = privateLink(other).slice(privateLink(other).indexOf('#'));
    expect(takePrivateLink(() => false)).toBe(false);
    expect(replyKeys()).toEqual([mine]);

    at.hash = `#key=${other}`;
    expect(takePrivateLink(() => true)).toBe(true);
    expect(replyKeys()).toEqual([other, mine]);
    expect(at.hash).toBe('');
  });

  it('ignores anything else after #', () => {
    at.hash = '#replies';
    expect(takePrivateLink(() => true)).toBe(false);
  });
});
