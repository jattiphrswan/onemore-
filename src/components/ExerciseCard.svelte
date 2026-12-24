<script lang="ts">
  import Icon from './Icon.svelte';
  import NumberInput from './NumberInput.svelte';
  import { errMsg, getBarKg, getKgModes, history, setBarKg, setKgMode, type SetRow } from '../lib/db';
  import { entryKg, firstKg, nextKg, totalKg, type KgMode, type Sex } from '../lib/calc';
  import { alternatives, type Item } from '../lib/plan';

  let { item, logged, sex, bodyKg, onlog, onswap }: {
    item: Item; logged: SetRow[]; sex: Sex; bodyKg: number;
    onlog: (reps: number, kg: number) => Promise<void>; onswap: (id: string) => void;
  } = $props();

  const { ex, sets, min, max } = item;
  const unit = ex.unit ?? 'reps';
  const range = min === max ? `${max}` : `${min}-${max}`;
  const video = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${ex.name} proper form`)}`;

  let reps = $state<number | null>(max), kg = $state<number | null>(ex.unit ? 0 : null);
  let hint = $state(''), busy = $state(false), error = $state('');
  // kg is what the user types; total is what gets saved.
  let mode = $state<KgMode>(getKgModes()[ex.id] ?? 'total'), bar = $state<number | null>(getBarKg());
  const total = $derived(totalKg(mode, kg ?? 0, bar ?? 0));
  function setMode(m: KgMode) {
    kg = entryKg(m, total, bar ?? 0);
    mode = m;
    setKgMode(ex.id, m);
  }
  $effect(() => {
    if (bar !== null) setBarKg(bar);
  });

  if (!ex.unit) {
    history(ex.id)
      .then((past) => {
        const next = nextKg(past, sets, min, max, !!ex.lower);
        kg = entryKg(mode, next ?? firstKg(ex.start, sex, bodyKg), bar ?? 0);
        hint = next !== null ? 'Based on your last workouts.'
          : ex.start ? 'First guess: you should still manage 2-3 clean reps.' : 'Start light, then adjust.';
      })
      .catch((e) => (error = errMsg(e)));
  }

  async function log(e: SubmitEvent) {
    e.preventDefault();
    busy = true;
    error = '';
    try {
      await onlog(reps!, total);
    } catch (err) {
      error = errMsg(err);
    }
    busy = false;
  }
</script>

<section class="card ex" class:done={logged.length > 0}>
  <h2>{ex.name}</h2>
  <p class="muted">{sets} × {range} {unit}</p>
  {#if !logged.length}
    <label>
      <Icon name="swap_horiz" />Change exercise
      <select value={ex.id} onchange={(e) => onswap(e.currentTarget.value)}>
        {#each alternatives(ex) as a}<option value={a.id}>{a.name}</option>{/each}
      </select>
    </label>
  {/if}
  <div class="pics">
    {#each [0, 1] as i}
      <img src="/exercises/{ex.id}-{i}.jpg" alt="{ex.name}, {i ? 'end' : 'start'} position" loading="lazy" width="400" height="300" />
    {/each}
  </div>
  <a class="video" href={video}>▶ Video: proper form</a>

  {#each logged as s}
    <p>✓ Set {s.set_no}: <b class="num">{s.reps}</b> {unit}{#if !ex.unit}{' × '}<b class="num">{s.kg}</b> kg{/if}</p>
  {/each}

  {#if logged.length < sets}
    <form onsubmit={log}>
      {#if !ex.unit}
        <label>
          Weight I type is
          <select value={mode} onchange={(e) => setMode(e.currentTarget.value as KgMode)}>
            <option value="total">Total weight</option>
            <option value="dumbbell">One dumbbell (I use two)</option>
            <option value="plates">Plates on one side + rod</option>
          </select>
        </label>
        <NumberInput label={mode === 'total' ? 'Weight' : mode === 'dumbbell' ? 'One dumbbell' : 'Plates, one side'}
          bind:value={kg} min={0} max={500} step={0.5} unit="kg" />
        {#if mode === 'plates'}
          <NumberInput label="Rod" bind:value={bar} min={0} max={50} step={0.5} unit="kg" />
        {/if}
        {#if mode !== 'total'}<p class="muted">Total: <b class="num">{total}</b> kg</p>{/if}
        {#if hint}<p class="muted">{hint}</p>{/if}
      {/if}
      <NumberInput label={unit === 'reps' ? 'Reps' : unit === 's' ? 'Seconds' : 'Minutes'} bind:value={reps} min={1} max={600} unit={unit} />
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <button class="primary" disabled={busy}>✓ Log set {logged.length + 1} of {sets}</button>
    </form>
  {:else}
    <p>✓ Done</p>
  {/if}
</section>
