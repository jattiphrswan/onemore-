<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import RouteMap from '../components/RouteMap.svelte';
  import LiveMap from '../components/LiveMap.svelte';
  import TreadmillForm from '../components/TreadmillForm.svelte';
  import { routeMetres, walkKcal, type Point } from '../lib/calc';
  import { addWalk, deleteWalk, errMsg, latestWeight, list, type Walk } from '../lib/db';
  import { t } from '../lib/i18n';
  import { footRoute, searchPlace, type Place } from '../lib/route';
  import { locate, openSettings, setPlan, startWalk, stopWalk, walk } from '../lib/walk.svelte';

  let walks = $state<Walk[]>([]), picked = $state<Walk | null>(null), places = $state<Place[]>([]), q = $state('');
  let kg = $state(70), now = $state(Date.now()), error = $state(''), busy = $state(false), tread = $state(false);

  async function load() {
    walks = (await list<Walk>('walks')).reverse();
    kg = (await latestWeight()) ?? 70;
  }
  load().catch((e) => (error = errMsg(e)));
  if (!walk.start) setPlan({ kind: location.hash.startsWith('#/run') ? 'run' : 'walk' });
  if (!walk.on) locate();
  $effect(() => {
    const timer = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(timer);
  });

  const minutes = (start: string, end: number) => (end - Date.parse(start)) / 60000;
  const clock = (min: number) => `${Math.floor(min)}:${String(Math.floor((min % 1) * 60)).padStart(2, '0')}`;
  const pace = (m: number, min: number) => (m >= 50 ? clock(min / (m / 1000)) : '–');
  const km = (m: number) => (m / 1000).toFixed(2);
  const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

  const live = $derived.by(() => {
    if (!walk.start) return null;
    const m = routeMetres(walk.pts), min = minutes(walk.start, now);
    return { m, min, kcal: walkKcal(m / 1000, min, kg) };
  });
  const s = $derived(live ?? (picked && { m: picked.m, min: minutes(picked.start, Date.parse(picked.end)), kcal: picked.kcal }));
  const todayM = $derived(
    walks.filter((w) => new Date(w.start).toDateString() === new Date().toDateString()).reduce((n, w) => n + w.m, 0) + (live?.m ?? 0),
  );
  const planning = $derived(!live && !picked && walk.kind === 'run');

  /** Destination chosen (map tap or search): get a real walking route to it. */
  async function goTo(p: Point) {
    if (!planning) return;
    setPlan({ dest: p, plan: [], goal: null });
    places = [];
    error = '';
    if (!walk.here) return void (error = 'Waiting for your location…');
    try {
      const r = await footRoute(walk.here, p);
      setPlan({ plan: r.pts, goal: r.m });
    } catch (e) {
      error = errMsg(e);
    }
  }

  async function search(e: SubmitEvent) {
    e.preventDefault();
    error = '';
    try {
      places = await searchPlace(q.trim(), walk.here);
      if (!places.length) error = 'No places found. Try another name.';
    } catch (err) {
      error = errMsg(err);
    }
  }

  async function stop() {
    busy = true;
    error = '';
    try {
      const w = await stopWalk();
      const m = Math.round(routeMetres(w.pts as Point[]));
      if (m < 20) error = 'Too short to save (under 20 m).';
      else await addWalk({ ...w, m, kcal: walkKcal(m / 1000, minutes(w.start, Date.parse(w.end)), kg) });
      await load();
    } catch (e) {
      error = errMsg(e);
    }
    busy = false;
  }

  async function remove(w: Walk) {
    if (!confirm(`Delete this from ${day(w.start)}?`)) return;
    await deleteWalk(w.id);
    if (picked?.id === w.id) picked = null;
    await load();
  }
</script>

<div class="walkhead">
  <h1>{t(tread ? 'treadmill' : walk.kind)}</h1>
  <span class="chip">{t('today')} <b class="num">{km(todayM)}</b> km</span>
</div>
<div class="chips" role="group" aria-label="Walk or run">
  <button aria-pressed={!tread && walk.kind === 'walk'} disabled={!!live} onclick={() => ((tread = false), setPlan({ kind: 'walk' }))}><Icon name="directions_walk" />{t('walk')}</button>
  <button aria-pressed={!tread && walk.kind === 'run'} disabled={!!live} onclick={() => ((tread = false), setPlan({ kind: 'run' }))}><Icon name="sprint" />{t('run')}</button>
  <button aria-pressed={tread} disabled={!!live} onclick={() => ((tread = true), (picked = null))}><Icon name="fitness_center" />{t('treadmill')}</button>
</div>

{#if tread}
  <TreadmillForm {kg} onsaved={async () => ((tread = false), await load())} />
{:else}
{#if planning}
  <div class="card">
    <h2>{t('run_goal')}</h2>
    <div class="chips">
      {#each [1, 2, 3, 5, 10] as k}
        <button aria-pressed={walk.goal === k * 1000 && !walk.dest} onclick={() => setPlan({ goal: k * 1000, dest: null, plan: [] })}>{k} km</button>
      {/each}
    </div>
    <form class="row" onsubmit={search}>
      <input bind:value={q} placeholder={t('search_place')} aria-label={t('search_place')} required />
      <button aria-label="Search"><Icon name="map" /></button>
    </form>
    {#each places as p}<button class="place" onclick={() => goTo(p.pt)}>{p.name}</button>{/each}
    <p class="muted">{t('pin_hint')}</p>
    {#if walk.dest}
      <div class="row"><p>{walk.goal ? `Route: ${km(walk.goal)} km` : 'Finding route…'}</p><button onclick={() => setPlan({ dest: null, plan: [], goal: null })}>Clear</button></div>
    {/if}
  </div>
{/if}

<LiveMap pts={live ? walk.pts : (picked?.pts ?? [])} plan={picked ? [] : walk.plan} here={picked ? null : walk.here}
  pin={picked ? null : walk.dest} live={!!live} height={420} onpick={goTo}>
  <div class="overlay">
    {#if live}<span class="rec">● {walk.on ? 'Tracking' : 'Paused'}</span>
    {:else if picked}<span>{day(picked.start)} <button class="x" onclick={() => (picked = null)} aria-label="Close this walk">✕</button></span>{/if}
  </div>
</LiveMap>

<div class="card walkstats">
  <p class="big-value">{s ? km(s.m) : '0.00'} <small>km</small></p>
  {#if live && walk.goal}
    <progress max={walk.goal} value={live.m}></progress>
    <p class="muted">{live.m >= walk.goal ? t('reached') : `${km(walk.goal - live.m)} km ${t('left')}`}</p>
  {/if}
  <div class="stats">
    <p><b class="num">{s ? clock(s.min) : '0:00'}</b>{t('time')}</p>
    <p><b class="num">{s ? pace(s.m, s.min) : '–'}</b>{t('pace')}</p>
    <p><b class="num">{s?.kcal ?? 0}</b>{t('kcal')}</p>
  </div>
  {#if !live}
    <button class="primary" onclick={() => ((picked = null), startWalk())}>
      <Icon name={walk.kind === 'run' ? 'sprint' : 'directions_walk'} />{t(walk.kind === 'run' ? 'start_run' : 'start_walk')}
    </button>
  {:else if walk.on}
    <button class="primary" disabled={busy} onclick={stop}>{t('finish_save')}</button>
  {:else}
    <p class="muted">This was paused when the app closed.</p>
    <div class="row"><button class="primary" onclick={startWalk}>Resume</button><button disabled={busy} onclick={stop}>Finish</button></div>
  {/if}
  {#if walk.error || error}<p class="error" role="alert">{walk.error || error}</p>{/if}
  {#if walk.denied}<button onclick={openSettings}>Open settings</button>{/if}
</div>
<p class="muted">Keeps tracking with the screen off. Calories are an estimate.</p>
{/if}

{#if walks.length}
  <h2>{t('history')}</h2>
  {#each walks as w (w.id)}
    <div class="card walkcard" class:sel={picked?.id === w.id}>
      {#if w.pts.length}
        <button class="link" onclick={() => ((picked = w), (tread = false), scrollTo({ top: 0, behavior: 'smooth' }))} aria-label="Show {day(w.start)} on the big map">
          <RouteMap pts={w.pts} height={140} />
        </button>
      {/if}
      <div class="row">
        <p><b><Icon name={w.kind === 'run' ? 'sprint' : w.kind === 'treadmill' ? 'fitness_center' : 'directions_walk'} size={18} />{day(w.start)}{w.kind === 'treadmill' ? ` · ${t('treadmill')}` : ''}</b><br />
          <span class="num">{km(w.m)}</span> km · {clock(minutes(w.start, Date.parse(w.end)))} · {w.kcal} kcal</p>
        <button onclick={() => remove(w)} aria-label="Delete {day(w.start)}"><Icon name="delete" /></button>
      </div>
    </div>
  {/each}
{/if}
