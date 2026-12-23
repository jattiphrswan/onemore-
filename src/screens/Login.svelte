<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import { errMsg } from '../lib/db';
  import { sb } from '../lib/supabase';

  let email = $state(''), password = $state(''), signup = $state(false);
  let busy = $state(false), error = $state(''), info = $state('');

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    busy = true;
    error = info = '';
    try {
      const r = signup
        ? await sb.auth.signUp({ email, password })
        : await sb.auth.signInWithPassword({ email, password });
      if (r.error) throw r.error;
      if (signup && !r.data.session) info = 'Check your email to confirm your account, then sign in.';
    } catch (err) {
      error = errMsg(err);
    }
    busy = false;
  }
</script>

<form class="narrow" onsubmit={submit}>
  <h1><Icon name="fitness_center" size={32} />OneMore</h1>
  <label>Email <input type="email" bind:value={email} autocomplete="email" required /></label>
  <label>
    Password
    <input type="password" bind:value={password} minlength="6" required
      autocomplete={signup ? 'new-password' : 'current-password'} />
  </label>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {#if info}<p role="status">{info}</p>{/if}
  <button class="primary" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</button>
  <button type="button" class="link" onclick={() => (signup = !signup)}>
    {signup ? 'I already have an account' : 'Create an account'}
  </button>
</form>
