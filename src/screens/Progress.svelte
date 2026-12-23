<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import LineChart from '../components/LineChart.svelte';
  import { errMsg, list, type Meal, type SetRow, type Weight } from '../lib/db';
  import { bestKg, daily, rollingAvg } from '../lib/calc';
  import { exercise } from '../lib/plan';

  async function load() {
    const [weights, meals, sets] = await Promise.all([list<Weight>('weights'), list<Meal>('meals'), list<SetRow>('sets')]);
    const dayWeights = daily(weights.map((w) => ({ at: w.measured_at, v: w.kg })), 30, true);
    const kcal = daily(meals.map((m) => ({ at: m.eaten_at, v: m.kcal })), 14);
    const lifts = Object.entries(bestKg(sets))
      .filter(([, kg]) => kg > 0)
      .map(([id, kg]) => ({ name: exercise(id).name, kg }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return { dayWeights, avg: rollingAvg(dayWeights), kcal, lifts };
  }
  let data = $state(load());
</script>

<h1>Progress</h1>
{#await data}
  <p role="status">Loading…</p>
{:then p}
  <section class="card ex">
    <h2><Icon name="monitor_weight" />Weight, last 30 days</h2>
    <p class="muted">Yellow line: 7-day average. Grey dots: each day.</p>
    <LineChart values={p.avg} faint={p.dayWeights} label="7-day average weight" unit="kg" />
  </section>

  <section class="card ex">
    <h2><Icon name="local_fire_department" />Calories eaten, last 14 days</h2>
    <LineChart values={p.kcal} label="Calories per day" unit="kcal (estimate)" digits={0} />
  </section>

  <section class="card ex">
    <h2><Icon name="fitness_center" />Best lifts</h2>
    {#each p.lifts as l}
      <p>{l.name}: <b class="num">{l.kg}</b> kg</p>
    {:else}
      <p class="muted">Log a workout to see your best lifts.</p>
    {/each}
  </section>
{:catch e}
  <p class="error" role="alert">{errMsg(e)}</p>
  <button onclick={() => (data = load())}>Retry</button>
{/await}
