import { describe, expect, it } from 'vitest';
import { WrongPassword, boxOf, readAllReplies } from '../src/replies/api';

describe('reply box', () => {
  it('is the hash the database rule checks', async () => {
    // Same value as: select left(encode(sha256(convert_to('secret-one','UTF8')),'hex'),24)
    expect(await boxOf('secret-one')).toBe('ea77193cc4e6f18656f3130e');
    expect(await boxOf('secret-one')).not.toBe(await boxOf('secret-two'));
  });
});

describe('owner password', () => {
  it('tells a wrong password apart from a failure', async () => {
    const answer = (status: number) => (globalThis.fetch = async () => new Response('[]', { status }));
    answer(403);
    await expect(readAllReplies('nope')).rejects.toBeInstanceOf(WrongPassword);
    answer(500);
    await expect(readAllReplies('nope')).rejects.not.toBeInstanceOf(WrongPassword);
    answer(200);
    await expect(readAllReplies('right')).resolves.toEqual([]);
  });
});
