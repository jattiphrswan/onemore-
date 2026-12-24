<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import PasswordInput from '../components/PasswordInput.svelte';
  import SocialIcon from '../components/SocialIcon.svelte';
  import { errMsg } from '../lib/db';
  import { sb } from '../lib/supabase';
  import { auth, back, social, type Social } from '../lib/auth.svelte';

  // in: sign in · up: new account · forgot: send reset code · code: type the emailed code · reset: new password
  type Mode = 'in' | 'up' | 'forgot' | 'code' | 'reset';
  type CodeKind = 'signup' | 'email' | 'recovery';
  let mode = $state<Mode>('in'), kind = $state<CodeKind>('signup');
  let email = $state(''), password = $state(''), confirm = $state(''), code = $state('');
  let busy = $state(false), error = $state(''), info = $state('');

  const SOCIAL: [Social, string][] = [['google', 'Google'], ['azure', 'Microsoft'], ['facebook', 'Facebook']];
  const SUB: Record<Mode, string> = {
    in: 'Welcome back. Let’s train.', up: 'Track every rep, meal and step.', forgot: 'We’ll email you a link.',
    code: 'Open the email on this phone.', reset: 'Pick a password you’ll remember.',
  };
  const TITLE: Record<Mode, string> = {
    in: 'Sign in', up: 'Create account', forgot: 'Reset password', code: 'Check your email', reset: 'New password',
  };

  // A reset link (or code) was accepted: show the new password form.
  $effect(() => {
    if (auth.recovering) mode = 'reset';
  });

  function go(m: Mode) {
    mode = m;
    error = info = auth.error = '';
    password = confirm = code = '';
  }

  /** Runs one step, shows its error, and keeps the button disabled while it runs. */
  async function run(step: () => Promise<unknown>) {
    busy = true;
    error = info = auth.error = '';
    try {
      await step();
    } catch (e) {
      error = errMsg(e);
    }
    busy = false;
  }
  const ok = <T extends { error: unknown }>(r: T) => {
    if (r.error) throw r.error;
    return r;
  };

  const sent = () => `We emailed ${email}. Tap the link in it on this phone to come back here signed in (or type the code if the email has one). Check spam too.`;

  /** Emails a link (and a code if the template has one): confirm a new account, sign in without a password, or reset the password. */
  async function sendCode(k: CodeKind) {
    const emailRedirectTo = back();
    if (k === 'signup') ok(await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo } }));
    else if (k === 'email') ok(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo } }));
    else ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: emailRedirectTo }));
    kind = k;
    mode = 'code';
    info = sent();
  }

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if ((mode === 'up' || mode === 'reset') && password !== confirm) return void (error = 'The two passwords are not the same.');
    run(async () => {
      if (mode === 'in') ok(await sb.auth.signInWithPassword({ email, password }));
      else if (mode === 'up') {
        const r = ok(await sb.auth.signUp({ email, password, options: { emailRedirectTo: back() } }));
        if (!r.data.session) [kind, mode, info] = ['signup', 'code', sent()];
      } else if (mode === 'forgot') await sendCode('recovery');
      else if (mode === 'code') ok(await sb.auth.verifyOtp({ email, token: code.trim(), type: kind }));
      else {
        ok(await sb.auth.updateUser({ password }));
        auth.recovering = false;
      }
    });
  }
</script>

<form class="narrow auth" onsubmit={submit}>
  <div class="brand">
    <span class="logo"><Icon name="fitness_center" size={34} /></span>
    <h1>OneMore</h1>
    <p class="muted">{SUB[mode]}</p>
  </div>

  <div class="card">
    <h2>{TITLE[mode]}</h2>
    {#if mode === 'in' || mode === 'up'}
      {#each SOCIAL as [id, name]}
        <button type="button" class="social" disabled={busy} onclick={() => run(() => social(id, name))}>
          <SocialIcon {id} />Continue with {name}
        </button>
      {/each}
      <p class="or">or with email</p>
    {/if}

    {#if mode !== 'reset'}
      <label>Email <input type="email" bind:value={email} autocomplete="email" required readonly={mode === 'code'} /></label>
    {/if}
    {#if mode === 'in'}
      <PasswordInput label="Password" bind:value={password} autocomplete="current-password" />
      <button type="button" class="link small end" onclick={() => go('forgot')}>Forgot password?</button>
    {:else if mode === 'up' || mode === 'reset'}
      <PasswordInput label={mode === 'up' ? 'Password (8+ characters)' : 'New password (8+ characters)'} bind:value={password} autocomplete="new-password" />
      <PasswordInput label="Confirm password" bind:value={confirm} autocomplete="new-password" />
    {:else if mode === 'code'}
      <label>Code from the email (only if it shows one)
        <input bind:value={code} inputmode="numeric" autocomplete="one-time-code" pattern={'[0-9]{6,10}'} required />
      </label>
    {/if}

    {#if error || auth.error}<p class="error" role="alert">{error || auth.error}</p>{/if}
    {#if info}<p class="muted" role="status">{info}</p>{/if}
    <button class="primary" disabled={busy}>
      {busy ? 'Please wait…' : { in: 'Sign in', up: 'Create account', forgot: 'Send code', code: 'Confirm code', reset: 'Save new password' }[mode]}
    </button>

    {#if mode === 'in'}
      <button type="button" class="link small" disabled={busy || !email} onclick={() => run(() => sendCode('email'))}>
        <Icon name="mail" size={18} />Email me a sign-in code instead
      </button>
    {:else if mode === 'code'}
      <button type="button" class="link small" disabled={busy} onclick={() => run(() => sendCode(kind))}>Send the code again</button>
    {/if}
  </div>

  {#if mode === 'in'}
    <p class="switch">New here? <button type="button" class="link" onclick={() => go('up')}>Create an account</button></p>
  {:else if mode === 'up'}
    <p class="switch">Have an account? <button type="button" class="link" onclick={() => go('in')}>Sign in</button></p>
  {:else if mode !== 'reset'}
    <p class="switch"><button type="button" class="link" onclick={() => go('in')}>← Back to sign in</button></p>
  {/if}
</form>
