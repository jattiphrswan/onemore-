<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import Card from '../components/Card.svelte';
  import { errMsg, list, type SetRow, type Weight, type Workout } from '../lib/db';
  import { drinkAfterMl, newRecords, sweatL, weightLost, workoutWeights } from '../lib/calc';
  import { exercise } from '../lib/plan';

  async function load() {
    const [workouts, sets, weights] = await Promise.all([
      list<Workout>('workouts'), list<SetRow>('sets'), list<Weight>('weights'),
    ]);
    const w = workouts.filter((x) => x.ended_at).at(-1);
    if (!w) return null;
    const mine = sets.filter((s) => s.workout_id === w.id);
    const earlierIds = new Set(workouts.filter((x) => x.ended_at && x.started_at < w.started_at).map((x) => x.id));
    const records = newRecords(mine, sets.filter((s) => earlierIds.has(s.workout_id)));
    const minutes = Math.round((Date.parse(w.ended_at!) - Date.parse(w.started_at)) / 60000);
    const { before, after } = workoutWeights(weights, w.started_at, w.ended_at!);
    const drunk = (w.gym_water_ml ?? 0) / 1000;
    const drink = before !== null && after !== null ? drinkAfterMl(before, after) : [0, 0];
    return { w, minutes, records, sets: mine.length, before, after, drunk, drink };
  }
  let data = $state(load());
</script>

<h1>Workout summary</h1>
{#await data}
  <p role="status">Loading…</p>
{:then s}
  {#if !s}
    <p>No finished workout yet. <a href="#/workout">Start one</a>.</p>
  {:else}
    <p class="muted">{new Date(s.w.started_at).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })}</p>
    <div class="grid">
      <Card title="⏱ Time"><span class="num">{s.minutes}</span> min · {s.sets} {s.sets === 1 ? 'set' : 'sets'}</Card>
      <Card title="Burned" icon="local_fire_department"><span class="num">{s.w.kcal ?? 0}</span> kcal <span class="muted">estimate</span></Card>
      <Card title="Drank in gym" icon="water_drop"><span class="num">{s.drunk.toFixed(2)}</span> L</Card>
    </div>

    <h2><Icon name="water_drop" />Sweat and water</h2>
    {#if s.before === null || s.after === null}
      <p>Weigh yourself before and after the gym to see sweat loss and how much to drink.</p>
      {#if s.before === null}<a class="card today" href="#/weigh?tag=before"><Icon name="monitor_weight" />Add before-gym weight <b>→</b></a>{/if}
      {#if s.after === null}<a class="card today" href="#/weigh?tag=after"><Icon name="monitor_weight" />Add after-gym weight <b>→</b></a>{/if}
    {:else}
      <div class="grid">
        <Card title="Before → after">{s.before} → {s.after} kg</Card>
        <Card title="Weight lost"><span class="num">{weightLost(s.before, s.after).toFixed(1)}</span> kg</Card>
        <Card title="Sweat"><span class="num">{sweatL(s.before, s.after, s.drunk).toFixed(1)}</span> L</Card>
        <Card title="Drink over the next few hours"><span class="num">{s.drink[0]}-{s.drink[1]}</span> ml</Card>
      </div>
      <p class="muted">ℹ️ Weight lost in one workout is mostly water, not fat.</p>
    {/if}

    <h2><Icon name="fitness_center" />Records</h2>
    {#each s.records as r}
      <p>New best: <b>{exercise(r.id).name}</b> <span class="num">{r.kg}</span> kg</p>
    {:else}
      <p class="muted">No new records this time. Keep going!</p>
    {/each}
  {/if}
{:catch e}
  <p class="error" role="alert">{errMsg(e)}</p>
  <button onclick={() => (data = load())}>Retry</button>
{/await}
