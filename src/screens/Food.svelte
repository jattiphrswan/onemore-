<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import NumberInput from '../components/NumberInput.svelte';
  import DietTips from '../components/DietTips.svelte';
  import PhotoButton from '../components/PhotoButton.svelte';
  import { t } from '../lib/i18n';
  import { askAI } from '../lib/ai';
  import { addMeal, deleteMeal, errMsg, list, type Meal, type Profile } from '../lib/db';
  import { dayKey } from '../lib/calc';

  let { profile }: { profile: Profile } = $props();
  let name = $state(''), kcal = $state<number | null>(null), protein = $state<number | null>(null);
  let carbs = $state<number | null>(null), fat = $state<number | null>(null);
  let busy = $state(false), error = $state('');

  const loadToday = () => list<Meal>('meals').then((ms) => ms.filter((m) => dayKey(m.eaten_at) === dayKey(new Date())));
  let today = $state(loadToday());

  async function save(e: SubmitEvent) {
    e.preventDefault();
    busy = true;
    error = '';
    try {
      await addMeal({ name: name.trim(), kcal: kcal!, protein, carbs, fat });
      name = '';
      kcal = protein = carbs = fat = null;
      today = loadToday();
    } catch (err) {
      error = errMsg(err);
    }
    busy = false;
  }

  type Item = { name: string; grams: number; kcal: number; protein: number; carbs: number; fat: number };
  let guess = $state<{ items: Item[]; confidence: string } | null>(null), asking = $state(false);
  const r1 = (n: number) => Math.round(n * 10) / 10;

  // AI only suggests. Nothing is saved until the user taps Use or Add all.
  async function estimate(data: { image?: string; text?: string }) {
    asking = true;
    error = '';
    guess = null;
    try {
      guess = await askAI('food', data);
    } catch (err) {
      error = errMsg(err);
    }
    asking = false;
  }

  function use(i: Item) {
    name = `${i.name} (${Math.round(i.grams)} g)`;
    kcal = Math.round(i.kcal);
    protein = r1(i.protein);
    carbs = r1(i.carbs);
    fat = r1(i.fat);
    guess = { ...guess!, items: guess!.items.filter((x) => x !== i) };
  }

  async function addAll() {
    try {
      for (const i of guess!.items) {
        await addMeal({ name: `${i.name} (${Math.round(i.grams)} g)`, kcal: Math.round(i.kcal), protein: r1(i.protein), carbs: r1(i.carbs), fat: r1(i.fat) });
      }
      guess = null;
      today = loadToday();
    } catch (err) {
      error = errMsg(err);
    }
  }

  async function remove(m: Meal) {
    if (!confirm(`Delete "${m.name}"?`)) return;
    try {
      await deleteMeal(m.id);
      today = loadToday();
    } catch (err) {
      error = errMsg(err);
    }
  }
</script>

<h1>Food</h1>
<DietTips {profile} />
<div class="grid">
  <PhotoButton label={t('food_photo')} onphoto={(image) => estimate({ image })} />
  <button disabled={asking || !name.trim()} onclick={() => estimate({ text: name.trim() })}><Icon name="smart_toy" />Estimate text</button>
</div>
{#if asking}<p role="status">⏳ Estimating…</p>{/if}
{#if guess}
  <h2><Icon name="smart_toy" />AI guess <span class="muted">({guess.confidence} confidence)</span></h2>
  {#each guess.items as i}
    <div class="card meal">
      <span><b>{i.name}</b> · {Math.round(i.grams)} g<br /><span class="muted">{Math.round(i.kcal)} kcal · {r1(i.protein)} g protein</span></span>
      <button onclick={() => use(i)}>Use</button>
    </div>
  {:else}
    <p class="muted">No food found. Please type it below.</p>
  {/each}
  {#if guess.items.length}<button class="primary" onclick={addAll}>＋ Add all</button>{/if}
  <button onclick={() => (guess = null)}>Discard</button>
{/if}
<form onsubmit={save}>
  <label>What did you eat? <input bind:value={name} placeholder="e.g. 2 roti + dal" maxlength="80" required /></label>
  <NumberInput label="Calories" bind:value={kcal} min={0} max={5000} unit="kcal" />
  <NumberInput label="Protein" bind:value={protein} min={0} max={300} step={0.1} unit="g" />
  <div class="grid">
    <NumberInput label="Carbs (optional)" bind:value={carbs} min={0} max={500} step={0.1} unit="g" required={false} />
    <NumberInput label="Fat (optional)" bind:value={fat} min={0} max={300} step={0.1} unit="g" required={false} />
  </div>
  <p class="muted">Type food and tap Estimate text, or fill the numbers yourself. All kcal numbers are estimates.</p>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <button class="primary" disabled={busy}>{busy ? 'Saving…' : '＋ Add food'}</button>
</form>

<h2>Today</h2>
{#await today}
  <p role="status">Loading…</p>
{:then meals}
  {#each meals as m (m.id)}
    <div class="card meal">
      <span><b>{m.name}</b><br /><span class="muted">{m.kcal} kcal (estimate) · {m.protein ?? 0} g protein</span></span>
      <button onclick={() => remove(m)} aria-label="Delete {m.name}"><Icon name="delete" /></button>
    </div>
  {:else}
    <p class="muted">Nothing logged today.</p>
  {/each}
  {#if meals.length}
    <p>Total: <b class="num">{meals.reduce((a, m) => a + m.kcal, 0)}</b> kcal <span class="muted">estimate</span> ·
      <b class="num">{Math.round(meals.reduce((a, m) => a + (m.protein ?? 0), 0))}</b> g protein</p>
  {/if}
{:catch e}
  <p class="error" role="alert">{errMsg(e)}</p>
{/await}
