<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import { t as tr } from '../lib/i18n';
  import Card from '../components/Card.svelte';
  import Ring from '../components/Ring.svelte';
  import { addWater, errMsg, getSwaps, latestWeight, list, todayChoice, todayTotals, type Profile, type Workout } from '../lib/db';
  import { ageOn, bmi, dayKey, proteinG, targetKcal, waterMl } from '../lib/calc';
  import { dayItems, planFor, today } from '../lib/plan';

  let { profile }: { profile: Profile } = $props();
  const todays = $derived(dayItems(planFor(profile.goal, profile.gym_days), todayChoice() ?? today(), false, getSwaps()));
  const load = () => Promise.all([latestWeight(), todayTotals(), list<Workout>('workouts')]);

  // This week, Monday first, for the date strip.
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  const cheer = (pct: number) =>
    pct < 25 ? "Let's get started" : pct < 90 ? "You're doing great! Keep going" : pct <= 110 ? 'Target reached' : 'Over your target today';
  let data = $state(load());
  let custom = $state<number | null>(null), waterError = $state('');

  async function drink(ml: number) {
    waterError = '';
    try {
      await addWater(ml);
      custom = null;
      data = load();
    } catch (e) {
      waterError = errMsg(e);
    }
  }
</script>

<p class="muted date">{now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</p>
<h1>{tr('today')}</h1>
{#await data then [, , ws]}
  <div class="weekstrip" aria-label="This week">
    {#each week as d}
      {@const trained = ws.some((w) => w.ended_at && dayKey(w.started_at) === dayKey(d))}
      <div class:on={dayKey(d) === dayKey(now)} aria-current={dayKey(d) === dayKey(now) ? 'date' : undefined}>
        <small>{d.toLocaleDateString([], { weekday: 'short' })}</small>
        <b>{d.getDate()}</b>
        <i class:dot={trained} aria-label={trained ? 'trained' : undefined}></i>
      </div>
    {/each}
  </div>
{/await}
<div class="card plan">
  {#if todays}
    <h2><Icon name="fitness_center" />Today's workout</h2>
    <p><b>{todays.length} exercises</b> <span class="muted">· {todays.map((i) => i.ex.name).join(', ')}</span></p>
    <a class="btn primary" href="#/workout">{tr('start_training')}</a>
  {:else}
    <h2>Rest day today</h2>
    <a class="btn" href="#/workout">Train anyway →</a>
  {/if}
</div>
{#await data}
  <p role="status">Loading…</p>
{:then [kg, t]}
  {#if kg === null}
    <a class="card today" href="#/weigh"><Icon name="monitor_weight" />No weight logged yet. Weigh in <b>→</b></a>
  {:else}
    {@const p = profile}
    {@const kcal = targetKcal({ sex: p.sex, kg, cm: p.height_cm, age: ageOn(p.birth_date), activity: p.activity, goal: p.goal })}
    <div class="card center">
      <h2><Icon name="local_fire_department" />Calories eaten <span class="muted">(estimate)</span></h2>
      <Ring big value={t.kcal} max={kcal} label="Calories" unit="kcal" />
      <p class="cheer">{cheer((t.kcal / kcal) * 100)}</p>
    </div>
    <div class="grid two">
      <div class="card center"><Ring value={t.protein} max={proteinG(p.goal, kg, p.height_cm)} label="Protein" unit="g" /></div>
      <div class="card center"><Ring value={t.water} max={waterMl(kg)} label="Water" unit="ml" /></div>
    </div>
    <Card title="Weight" icon="monitor_weight"><span class="num">{kg}</span> kg · BMI {bmi(kg, p.height_cm).toFixed(1)}</Card>
    <div class="row water" role="group" aria-label="Add water">
      <button onclick={() => drink(250)}><Icon name="water_drop" />+250 ml</button>
      <button onclick={() => drink(500)}><Icon name="water_drop" />+500 ml</button>
    </div>
    <form class="row water" onsubmit={(e) => { e.preventDefault(); drink(custom!); }}>
      <input type="number" inputmode="numeric" bind:value={custom} min="1" max="3000" placeholder="Other ml" aria-label="Water in ml" required />
      <button>＋ Add</button>
    </form>
    {#if waterError}<p class="error" role="alert">{waterError}</p>{/if}
    <div class="row water">
      <a class="card today" href="#/weigh"><Icon name="monitor_weight" />{tr('weigh_in')}</a>
      <a class="card today" href="#/food"><Icon name="restaurant" />{tr('add_food')}</a>
    </div>
    <a class="card today" href="#/walk"><Icon name="directions_walk" />{tr('walk_run')} <b>→</b></a>
    <a class="card today" href="#/coach"><Icon name="chat" />{tr('ask_coach')} <b>→</b></a>
    <a class="card today" href="#/habits"><Icon name="sports_bar" />{tr('beer_smoking')} <b>→</b></a>
  {/if}
{:catch e}
  <p class="error" role="alert">{errMsg(e)}</p>
  <button onclick={() => (data = load())}>Retry</button>
{/await}
