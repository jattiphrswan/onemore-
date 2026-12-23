<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import Meter from '../components/Meter.svelte';
  import { addHabit, deleteHabit, errMsg, latestWeight, list, type Habit, type Profile } from '../lib/db';
  import { MET, alcoholLevel, beerKcal, burnMinutes, dayKey, smokeLevel, units } from '../lib/calc';

  let { profile }: { profile: Profile } = $props();
  let strong = $state(false), error = $state('');
  const load = () => Promise.all([list<Habit>('habits'), latestWeight()]);
  let data = $state(load());

  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 864e5));
  // Units, beer kcal and cigarettes on one day.
  function day(hs: Habit[], d: Date) {
    const on = hs.filter((h) => dayKey(h.at) === dayKey(d));
    const beers = on.filter((h) => h.kind === 'beer');
    return {
      units: Math.round(beers.reduce((a, b) => a + units(b.ml!, b.abv!), 0) * 10) / 10,
      kcal: beers.reduce((a, b) => a + beerKcal(b.ml!, b.abv!), 0),
      cigs: on.filter((h) => h.kind === 'cig').length,
    };
  }

  async function log(h: Omit<Habit, 'id' | 'at'>) {
    error = '';
    try {
      await addHabit(h);
      data = load();
    } catch (e) {
      error = errMsg(e);
    }
  }

  async function undo(hs: Habit[]) {
    const last = hs.filter((h) => dayKey(h.at) === dayKey(new Date())).at(-1);
    if (!last || !confirm('Remove the last thing you logged today?')) return;
    await deleteHabit(last.id);
    data = load();
  }
</script>

<h1>Beer & smoking</h1>
<p class="muted">Log it honestly to see how it affects your body. Estimates, not medical advice.</p>

{#await data}
  <p role="status">Loading…</p>
{:then [hs, kg]}
  {@const t = day(hs, new Date())}
  <div class="card">
    <Meter label="Alcohol today" level={alcoholLevel(t.units, profile.sex)}
      detail="{t.units} units · {t.kcal} kcal{t.kcal && kg ? ` · about ${burnMinutes(t.kcal, MET.hard, kg)} min of hard cardio to burn` : ''}" />
    <Meter label="Smoking today" level={smokeLevel(t.cigs)} detail="{t.cigs} cigarette{t.cigs === 1 ? '' : 's'} · no amount is safe" />
  </div>

  <h2>Add</h2>
  <label class="pick"><input type="checkbox" bind:checked={strong} /> Strong beer (8%) instead of normal (5%)</label>
  <div class="row water">
    {#each [330, 500, 650] as ml}
      <button onclick={() => log({ kind: 'beer', ml, abv: strong ? 8 : 5 })}><Icon name="sports_bar" />{ml} ml</button>
    {/each}
  </div>
  <div class="row water">
    <button onclick={() => log({ kind: 'cig' })}><Icon name="smoking_rooms" />+1 cigarette</button>
    <button onclick={() => undo(hs)}>↩️ Undo last</button>
  </div>
  {#if error}<p class="error" role="alert">{error}</p>{/if}

  <h2>Last 7 days</h2>
  {@const week = days.map((d) => day(hs, d))}
  <div class="week" aria-label="Alcohol and smoking levels for the last 7 days">
    {#each days as d, i}
      <div>
        {d.toLocaleDateString([], { weekday: 'short' })}
        <span class="dot lvl{alcoholLevel(week[i].units, profile.sex)}" title="{week[i].units} units"></span>
        <span class="dot lvl{smokeLevel(week[i].cigs)}" title="{week[i].cigs} cigarettes"></span>
      </div>
    {/each}
  </div>
  <p class="muted">Top row beer, bottom row smoking. Green low → red very high.</p>
  <p>This week: <b class="num">{Math.round(week.reduce((a, w) => a + w.units, 0) * 10) / 10}</b> / 14 units
    <span class="muted">(UK low-risk limit)</span> · <b class="num">{week.reduce((a, w) => a + w.cigs, 0)}</b> cigarettes</p>

  <h2>How it affects you</h2>
  <p><Icon name="sports_bar" size={18} /> Beer calories count in today's calories. A 650 ml strong beer is about {beerKcal(650, 8)} kcal, like a full meal.</p>
  <p><Icon name="sports_bar" size={18} /> Alcohol after training slows muscle repair. In one study, heavy drinking after exercise cut muscle building by about a quarter to a third, even with protein.</p>
  <p><Icon name="sports_bar" size={18} /> Alcohol makes sleep worse and dries you out. Drink a glass of water with each beer.</p>
  <p><Icon name="sports_bar" size={18} /> Over 14 units a week raises the risk of liver disease, some cancers and high blood pressure.</p>
  <p><Icon name="smoking_rooms" size={18} /> Smoke puts carbon monoxide in your blood, so it carries less oxygen. Cardio and high-rep sets feel harder.</p>
  <p><Icon name="smoking_rooms" size={18} /> Each cigarette raises your heart rate and blood pressure for a while.</p>
  <p><Icon name="smoking_rooms" size={18} /> There is no safe number. Even 1–5 a day raises heart disease risk a lot. Cutting down helps; quitting helps most, at any age.</p>
{:catch e}
  <p class="error" role="alert">{errMsg(e)}</p>
{/await}
