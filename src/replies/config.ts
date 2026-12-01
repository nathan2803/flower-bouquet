/**
 * The Supabase project that holds replies. Both values are public by design:
 * what they can do is decided by the database's own rules
 * (supabase/migrations). The environment variables override them; empty switches
 * replies off.
 */
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? 'https://amhyphoqhtnvqzrucckn.supabase.co';
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_BVh1oVig_mNfQN7yUnHr7g_5GNL_QEq';
export const repliesOn = Boolean(SUPABASE_URL && SUPABASE_KEY);
