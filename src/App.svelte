<script lang="ts">
  import Icon from './components/Icon.svelte';
  import type { IconName } from './lib/icons';
  import { t } from './lib/i18n';
  import type { Component } from 'svelte';
  import { App as CapApp } from '@capacitor/app';
  import { errMsg, getProfile, type Profile } from './lib/db';
  import { auth } from './lib/auth.svelte';
  import Login from './screens/Login.svelte';

  type Loader = () => Promise<{ default: Component<any> }>;
  const screens: Record<string, Loader> = {
    '/': () => import('./screens/Home.svelte'),
    '/workout': () => import('./screens/Workout.svelte'),
    '/summary': () => import('./screens/Summary.svelte'),
    '/weigh': () => import('./screens/Weigh.svelte'),
    '/food': () => import('./screens/Food.svelte'),
    '/progress': () => import('./screens/Progress.svelte'),
    '/coach': () => import('./screens/Coach.svelte'),
    '/habits': () => import('./screens/Habits.svelte'),
    '/walk': () => import('./screens/Walk.svelte'),
    '/run': () => import('./screens/Walk.svelte'),
    '/profile': () => import('./screens/Setup.svelte'),
  };

  let profile = $state<Profile | null>(null);
  let ready = $state(false), error = $state(''), online = $state(navigator.onLine);
  // The path without ?query, e.g. '#/weigh?tag=after' → '/weigh'.
  const path = () => location.hash.slice(1).split('?')[0] || '/';
  let route = $state(path());

  async function load() {
    ready = false;
    error = '';
    try {
      profile = await getProfile();
    } catch (e) {
      error = errMsg(e);
    }
    ready = true;
  }
  load();

  // Android back button: previous screen, or close the app on the first screen.
  CapApp.addListener('backButton', ({ canGoBack }) => (canGoBack ? history.back() : CapApp.exitApp()));

  const signedIn = $derived(!!auth.session && !auth.recovering);
  const view = $derived(
    !profile ? import('./screens/Setup.svelte')
    : (screens[route] ?? screens['/'])(),
  );

  function saved(p: Profile) {
    profile = p;
    location.hash = '#/';
  }
</script>

<svelte:window
  onhashchange={() => (route = path())}
  ononline={() => (online = true)}
  onoffline={() => (online = false)}
/>

{#if !online}<p class="offline" role="status">You are offline</p>{/if}
<main>
  {#if !ready || !auth.ready}
    <p role="status">Loading…</p>
  {:else if !signedIn}
    <Login />
  {:else if error}
    <p class="error" role="alert">{error}</p>
    <button onclick={load}>Retry</button>
  {:else}
    {#await view}
      <p role="status">Loading…</p>
    {:then m}
      <m.default {profile} onsaved={saved} />
    {:catch e}
      <p class="error" role="alert">{errMsg(e)}</p>
    {/await}
  {/if}
</main>
{#if ready && profile && signedIn}
  <nav aria-label="Main">
    {#each [['/', 'home', t('home')], ['/workout', 'fitness_center', t('workout')], ['/food', 'restaurant', t('food')], ['/progress', 'monitoring', t('progress')], ['/profile', 'person', t('profile')]] as [href, icon, text]}
      <a href="#{href}" aria-current={route === href ? 'page' : undefined}><Icon name={icon as IconName} />{text}</a>
    {/each}
  </nav>
{/if}
