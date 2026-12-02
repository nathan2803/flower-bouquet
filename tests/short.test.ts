/** Short links (`?s=`): the id is stable, links read, and saving or loading failing never breaks the long link. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultBouquetProps } from '../src/bouquet/config';
import { giftCode, readLink, readPastedLink } from '../src/share';
import { loadShort, saveShort, shortId } from '../src/short';

const gift = { ...defaultBouquetProps, recipientName: 'Jela', senderName: 'Neytan', message: 'Hi!' };

afterEach(() => vi.unstubAllGlobals());

describe('short links', () => {
  it('reads ?s= links, and rejects malformed ones', () => {
    expect(readLink('?s=abcdefghijk')).toEqual({ kind: 'short', id: 'abcdefghijk' });
    expect(readPastedLink('https://x.github.io/flower-bouquet/?s=ab_-efghijk').kind).toBe('short');
    expect(readLink('?s=short').kind).toBe('broken');
    expect(readLink('?s=').kind).toBe('broken');
  });

  it('gives the same gift the same 11-character id', async () => {
    const a = await shortId(giftCode(gift));
    expect(a).toMatch(/^[A-Za-z0-9_-]{11}$/);
    expect(await shortId(giftCode(gift))).toBe(a);
    expect(await shortId(giftCode({ ...gift, message: 'Hi?' }))).not.toBe(a);
  });

  it('saves a gift and loads it back', async () => {
    const rows = new Map<string, string>();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: { body: string }) => {
        const body = JSON.parse(init.body);
        if (url.endsWith('/short_gifts')) {
          if (rows.has(body.id)) return new Response('{}', { status: 409 });
          rows.set(body.id, body.data);
          return new Response(null, { status: 201 });
        }
        return new Response(JSON.stringify(rows.get(body.code) ?? null), { status: 200 });
      }),
    );
    const id = await saveShort(gift);
    expect(id).not.toBeNull();
    expect(await saveShort(gift)).toBe(id); // 409 = already saved
    const back = await loadShort(id!);
    expect(back).toMatchObject({ recipientName: 'Jela', senderName: 'Neytan', message: 'Hi!' });
    expect(await loadShort('AAAAAAAAAAA')).toBeNull();
  });

  it('falls back quietly when the database is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))));
    expect(await saveShort(gift)).toBeNull();
    expect(await loadShort('AAAAAAAAAAA')).toBe('offline');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 }))); // table not created yet
    expect(await saveShort(gift)).toBeNull();
  });
});
