import { describe, expect, it } from 'vitest';
import { cleanUrl, packUrl, unpackUrl } from '../src/linktool/link';
import { readPacked } from '../src/birthday/card';

describe('link tool', () => {
  it('accepts web addresses, adding https when it is missing', () => {
    expect(cleanUrl('example.com/a?b=1')).toBe('https://example.com/a?b=1');
    expect(cleanUrl('  http://example.com ')).toBe('http://example.com/');
    expect(cleanUrl('https://nathan.github.io/flower-bouquet/?c=abc')).toBe('https://nathan.github.io/flower-bouquet/?c=abc');
  });

  it('refuses anything that is not a plain http(s) address', () => {
    for (const bad of ['', 'hello', 'javascript:alert(1)', 'data:text/html,x', 'ftp://example.com', 'https://user:pw@example.com', 'two words.com', 'file:///etc/passwd', 'x'.repeat(2100) + '.com']) {
      expect(cleanUrl(bad)).toBeNull();
    }
  });

  it('round-trips through what is saved, including non-ASCII', () => {
    const url = cleanUrl('https://example.com/caf%C3%A9?q=café')!;
    expect(unpackUrl(packUrl(url))).toBe(url);
  });

  it('is not mistaken for a gift or card, and they are not mistaken for it', () => {
    expect(readPacked(packUrl('https://example.com/'))).toBeNull();
    expect(unpackUrl('AAAA')).toBeNull();
    expect(unpackUrl('not base64 !!')).toBeNull();
  });
});
