// Supabase: login (src/lib/auth.svelte.ts) and the AI function. App data stays on the phone (db.ts).
import { createClient } from '@supabase/supabase-js';

export const url = import.meta.env.VITE_SUPABASE_URL;
export const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env');
// PKCE: social sign-in comes back with a ?code= that the app swaps for a session.
export const sb = createClient(url, key, { auth: { flowType: 'pkce', detectSessionInUrl: true } });
