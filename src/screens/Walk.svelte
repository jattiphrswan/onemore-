<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import RouteMap from '../components/RouteMap.svelte';
  import { routeMetres, walkKcal, type Point } from '../lib/calc';
  import { addWalk, deleteWalk, errMsg, latestWeight, list, type Walk } from '../lib/db';
  import { openSettings, startWalk, stopWalk, walk } from '../lib/walk.svelte';

  let walks = $state<Walk[]>([]), picked = $state<Walk | null>(null);
  let kg = $state(70), now = $state(Date.now()), error = $state(''), busy = $state(false);

  async function load() {
    walks = (await list<Walk>('walks')).reverse();
    kg = (await latestWeight()) ?? 70;
  }
  load().catch((e) => (error = errMsg(e)));
  $effect(() => {
    const t = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(t);
  });

  const minutes = (start: string, end: number) => (end - Date.parse(start)) / 60000;
  const clock = (min: number) => `${Math.floor(min)}:${String(Math.floor((min % 1) * 60)).padStart(2, '0')}`;
  const pace = (m: number, min: number) => (m >= 50 ? clock(min / (m / 1000)) : '–');
  const km = (m: number) => (m / 1000).toFixed(2);
  const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const statsOf = (w: Walk) => ({ m: w.m, min: minutes(w.start, Date.parse(w.end)), kcal: w.kcal });

  // The big view: the walk in progress, else the walk tapped in History, else the latest one.
  const shown = $derived(picked ?? walks[0] ?? null);
  const live = $derived.by(() => {
    if (!walk.start) return null;
    const m = routeMetres(walk.pts), min = minutes(walk.start, now);
    return { m, min, kcal: walkKcal(m / 1000, min, kg) };
  });
  const s = $derived(live ?? (shown && statsOf(shown)));
  const todayM = $derived(
    walks.filter((w) => new Date(w.start).toDateString() === new Date().toDateString()).reduce((t, w) => t + w.m, 0) + (live?.m ?? 0),
  );

  async function stop() {
    busy = true;
    error = '';
    try {
      const w = await stopWalk();
      const m = Math.round(routeMetres(w.pts as Point[]));
      if (m < 20) error = 'Walk was too short to save (under 20 m).';
      else {
        await addWalk({ ...w, m, kcal: walkKcal(m / 1000, minutes(w.start, Date.parse(w.end)), kg) });
        picked = null;
        await load();
      }
    } catch (e) {
      error = errMsg(e);
    }
    busy = false;
  }

  async function remove(w: Walk) {
    if (!confirm(`Delete the walk from ${day(w.start)}?`)) return;
    await deleteWalk(w.id);
    if (picked?.id === w.id) picked = null;
    await load();
  }

  function pick(w: Walk) {
    picked = w;
    scrollTo({ top: 0, behavior: 'smooth' });
  }
</script>

<div class="walkhead">
  <h1>Walk</h1>
  <span class="chip">Today <b class="num">{km(todayM)}</b> km</span>
</div>

<RouteMap pts={live ? walk.pts : (shown?.pts ?? [])} live={!!live} height={420}>
  <div class="overlay">
    {#if live}<span class="rec">● {walk.on ? 'Tracking' : 'Paused'}</span>
    {:else if shown}<span>{day(shown.start)}</span>{/if}
  </div>
</RouteMap>

<div class="card walkstats">
  <p class="big-value">{s ? km(s.m) : '0.00'} <small>km</small></p>
  <div class="stats">
    <p><b class="num">{s ? clock(s.min) : '0:00'}</b>time</p>
    <p><b class="num">{s ? pace(s.m, s.min) : '–'}</b>min / km</p>
    <p><b class="num">{s?.kcal ?? 0}</b>kcal</p>
  </div>
  {#if !live}
    <button class="primary" onclick={startWalk}><Icon name="directions_walk" />Start walk</button>
  {:else if walk.on}
    <button class="primary" disabled={busy} onclick={stop}>Finish and save</button>
  {:else}
    <p class="muted">This walk was paused when the app closed.</p>
    <div class="row"><button class="primary" onclick={startWalk}>Resume</button><button disabled={busy} onclick={stop}>Finish</button></div>
  {/if}
  {#if walk.error || error}<p class="error" role="alert">{walk.error || error}</p>{/if}
  {#if walk.denied}<button onclick={openSettings}>Open settings</button>{/if}
</div>
<p class="muted">Keeps tracking with the screen off. Calories are an estimate.</p>

{#if walks.length}
  <h2>History</h2>
  {#each walks as w (w.id)}
    <div class="card walkcard" class:sel={!live && shown?.id === w.id}>
      <button class="link" onclick={() => pick(w)} aria-label="Show walk on {day(w.start)} on the big map">
        <RouteMap pts={w.pts} height={140} />
      </button>
      <div class="row">
        <p><b>{day(w.start)}</b><br /><span class="num">{km(w.m)}</span> km · {clock(statsOf(w).min)} · {w.kcal} kcal</p>
        <button onclick={() => remove(w)} aria-label="Delete walk on {day(w.start)}"><Icon name="delete" /></button>
      </div>
    </div>
  {/each}
{/if}
