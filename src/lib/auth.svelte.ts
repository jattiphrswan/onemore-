// Login state. Google, Microsoft and Facebook open in the phone browser and come back by a deep link.
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import type { Session } from '@supabase/supabase-js';
import { errMsg } from './db';
import { key, sb, url } from './supabase';

export const REDIRECT = 'com.mygymapp.app://login-callback';
export type Social = 'google' | 'azure' | 'facebook';

/** A real account: signed in and not the anonymous guest the AI coach falls back to. */
const real = (s: Session | null) => (s && !s.user.is_anonymous ? s : null);

/** recovering: a reset code was accepted, so a session exists, but a new password is still needed. */
export const auth = $state({ session: null as Session | null, ready: false, recovering: false, error: '' });

sb.auth.getSession()
  .then(({ data }) => (auth.session = real(data.session)))
  .catch((e) => (auth.error = errMsg(e)))
  .finally(() => (auth.ready = true));
sb.auth.onAuthStateChange((event, s) => {
  if (event === 'PASSWORD_RECOVERY') auth.recovering = true; // reset link or code: ask for a new password next
  auth.session = real(s);
});

/** Where email links and social sign-in send you back to: the app on the phone, the page in a browser. */
export const back = () => (Capacitor.isNativePlatform() ? REDIRECT : location.origin);

export async function social(provider: Social, name: string) {
  auth.error = '';
  // Check first: a provider that is off would only show a raw error page in the browser.
  const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
  if (!r.ok) throw new Error(`Could not reach the login server (${r.status}).`);
  if (!(await r.json()).external?.[provider]) throw new Error(`${name} sign-in is not turned on yet in Supabase (docs/AUTH-SETUP.md).`);
  const native = Capacitor.isNativePlatform();
  const { data, error } = await sb.auth.signInWithOAuth({
    provider,
    options: { redirectTo: back(), skipBrowserRedirect: native, scopes: provider === 'azure' ? 'email' : undefined },
  });
  if (error) throw error;
  if (native) location.href = data.url; // Capacitor opens outside links in the browser
}

// Back from the browser: com.mygymapp.app://login-callback?code=… (or ?error_description=…)
App.addListener('appUrlOpen', async ({ url }) => {
  if (!url.startsWith(REDIRECT)) return;
  const u = new URL(url);
  const q = new URLSearchParams(u.search || u.hash.slice(1));
  const code = q.get('code');
  if (!code) return void (auth.error = q.get('error_description') ?? 'Sign-in was cancelled.');
  const { error } = await sb.auth.exchangeCodeForSession(code);
  if (error) auth.error = errMsg(error);
});

export async function signOut() {
  const { error } = await sb.auth.signOut();
  if (error) throw error;
}
