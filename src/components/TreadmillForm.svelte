<script lang="ts">
  // Treadmill has no GPS: type time, speed and incline from the treadmill screen.
  import NumberInput from './NumberInput.svelte';
  import { treadmillMet, workoutKcal } from '../lib/calc';
  import { addWalk, errMsg } from '../lib/db';

  let { kg, onsaved }: { kg: number; onsaved: () => Promise<void> } = $props();
  let min = $state<number | null>(30), kmh = $state<number | null>(5), incline = $state<number | null>(0);
  let busy = $state(false), error = $state('');

  const m = $derived(Math.round(((kmh ?? 0) * (min ?? 0) * 1000) / 60));
  const kcal = $derived(workoutKcal(treadmillMet(kmh ?? 0, incline ?? 0), kg, min ?? 0));

  async function save(e: SubmitEvent) {
    e.preventDefault();
    busy = true;
    error = '';
    try {
      const end = new Date();
      const start = new Date(end.getTime() - min! * 60000).toISOString();
      await addWalk({ kind: 'treadmill', start, end: end.toISOString(), m, kcal, pts: [] });
      await onsaved();
    } catch (err) {
      error = errMsg(err);
    }
    busy = false;
  }
</script>

<form class="card" onsubmit={save}>
  <NumberInput label="Time" bind:value={min} min={1} max={300} unit="min" />
  <NumberInput label="Speed" bind:value={kmh} min={1} max={25} step={0.1} unit="km/h" />
  <NumberInput label="Incline" bind:value={incline} min={0} max={20} step={0.5} unit="%" />
  <p class="muted">Distance: <b class="num">{(m / 1000).toFixed(2)}</b> km · About <b class="num">{kcal}</b> kcal</p>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <button class="primary" disabled={busy}>Save treadmill</button>
</form>
