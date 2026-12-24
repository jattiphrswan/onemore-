<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import ExerciseCard from '../components/ExerciseCard.svelte';
  import PlanAdvice from '../components/PlanAdvice.svelte';
  import MachineScan from '../components/MachineScan.svelte';
  import { t } from '../lib/i18n';
  import RestTimer from '../components/RestTimer.svelte';
  import * as db from '../lib/db';
  import { workoutKcal, workoutMet } from '../lib/calc';
  import { DAY_NAMES, FOCUS_NAMES, dayItems, planDays, planFor, today, type Exercise } from '../lib/plan';

  let { profile }: { profile: db.Profile } = $props();
  const goal = $derived(planFor(profile.goal, profile.gym_days));
  const days = $derived(planDays(goal));

  let day = $state(db.todayChoice() ?? today());
  function pick(key: string) {
    day = key;
    db.setTodayChoice(key);
  }
  /** Focus chips: tap several to combine them (e.g. Biceps + Abs). Rest stays alone. */
  const focus = $derived(day.split('+').filter((k) => k in FOCUS_NAMES));
  function toggle(key: string) {
    const on = focus.includes(key) ? focus.filter((k) => k !== key) : [...focus.filter((k) => k !== 'rest'), key];
    pick(key === 'rest' ? 'rest' : on.join('+') || today());
  }
  let workout = $state<db.Workout | null>(null), sets = $state<db.SetRow[]>([]);
  let bodyKg = $state(0), beginner = $state(false);
  let swaps = $state(db.getSwaps());
  const items = $derived(dayItems(goal, day, beginner, swaps));
  function swap(slot: string, id: string) {
    db.setSwap(slot, id);
    swaps = db.getSwaps();
  }
  let rest = $state(0), gymMl = $state(0), error = $state('');

  async function load() {
    const [w, kg, first] = await Promise.all([db.activeWorkout(), db.latestWeight(), db.firstWorkoutAt()]);
    workout = w;
    gymMl = w?.gym_water_ml ?? 0;
    sets = w ? await db.setsOf(w.id) : [];
    const twoWeeks = !first || Date.now() - Date.parse(first) < 14 * 864e5;
    bodyKg = kg ?? 0;
    beginner = profile.level === 'beginner' && twoWeeks;
  }
  let data = $state(load());

  async function logSet(ex: Exercise, reps: number, kg: number) {
    workout ??= await db.startWorkout();
    const done = sets.filter((s) => s.exercise_id === ex.id).length;
    const row = await db.addSet({ workout_id: workout.id, exercise_id: ex.id, set_no: done + 1, reps, kg });
    sets = [...sets, row];
    rest = Date.now() + (ex.big ? 150 : 75) * 1000;
  }

  async function finish(exs: Exercise[]) {
    error = '';
    try {
      const minutes = Math.round((Date.now() - Date.parse(workout!.started_at)) / 60000);
      const met = workoutMet(exs.filter((e) => sets.some((s) => s.exercise_id === e.id)));
      const kcal = workoutKcal(met, bodyKg, minutes);
      await db.finishWorkout(workout!.id, met, kcal);
      location.hash = '#/summary';
    } catch (e) {
      error = db.errMsg(e);
    }
  }

  async function gymWater() {
    error = '';
    try {
      await db.addGymWater(workout!.id, 250);
      gymMl += 250;
    } catch (e) {
      error = db.errMsg(e);
    }
  }
</script>

<h1>{t('workout')}</h1>
<MachineScan />
<p class="muted">Your plan:</p>
<div class="chips" role="group" aria-label="Plan day">
  {#each days as d}
    <button aria-pressed={d === day} onclick={() => pick(d)}>{DAY_NAMES[d]}{d === today() ? ' (today)' : ''}</button>
  {/each}
</div>
<p class="muted">Or train what you feel like today (tap more than one to combine):</p>
<div class="chips" role="group" aria-label="Muscle focus">
  {#each Object.entries(FOCUS_NAMES) as [key, name]}
    <button aria-pressed={focus.includes(key)} onclick={() => toggle(key)}>{name}</button>
  {/each}
</div>

{#await data}
  <p role="status">Loading…</p>
{:then}
  {#if !items}
    <p>Rest day. Recovery helps muscles grow. Pick a workout above if you want to train anyway.</p>
  {:else}
    {#if !workout}
      <a class="card today" href="#/weigh?tag=before"><Icon name="monitor_weight" />Weigh before the gym (for sweat loss) <b>→</b></a>
      {#key day}<PlanAdvice {profile} {day} {items} onswap={swap} />{/key}
    {/if}
    <p class="muted"><Icon name="local_fire_department" size={18} />Warm-up: 5 min cardio + 2 light sets of the first lift.</p>
    {#if profile.injuries}
      <p class="muted"><Icon name="warning" size={18} />Your injury: {profile.injuries}. Skip or go lighter on anything that hurts it.</p>
    {/if}
    <p class="muted">Stop if you feel sharp pain. Chest pain, fainting or severe breathlessness: stop and get medical help.</p>
    <div class="timeline">
      {#each items as item (day + item.slot + item.ex.id)}
        <ExerciseCard {item} {bodyKg} sex={profile.sex} logged={sets.filter((s) => s.exercise_id === item.ex.id)}
          onlog={(reps, kg) => logSet(item.ex, reps, kg)} onswap={(id) => swap(item.slot, id)} />
      {/each}
    </div>
    {#if workout}
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <button class="water" onclick={gymWater}><Icon name="water_drop" />Drank 250 ml{gymMl ? ` (${gymMl} ml so far)` : ''}</button>
      <button class="primary" onclick={() => finish(items.map((i) => i.ex))}>Finish workout</button>
    {/if}
  {/if}
{:catch e}
  <p class="error" role="alert">{db.errMsg(e)}</p>
  <button onclick={() => (data = load())}>Retry</button>
{/await}

{#if rest}<RestTimer bind:end={rest} />{/if}
