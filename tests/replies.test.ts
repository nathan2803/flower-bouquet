import { describe, expect, it } from 'vitest';
import { boxOf } from '../src/replies/api';

describe('reply box', () => {
  it('is the hash the database rule checks', async () => {
    // Same value as: select left(encode(sha256(convert_to('secret-one','UTF8')),'hex'),24)
    expect(await boxOf('secret-one')).toBe('ea77193cc4e6f18656f3130e');
    expect(await boxOf('secret-one')).not.toBe(await boxOf('secret-two'));
  });
});
