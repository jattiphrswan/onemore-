<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import NumberInput from '../components/NumberInput.svelte';
  import PhotoButton from '../components/PhotoButton.svelte';
  import { askAI } from '../lib/ai';
  import { addWeight, errMsg, latestWeight, list, type Weight } from '../lib/db';

  const fromLink = new URLSearchParams(location.hash.split('?')[1]).get('tag');
  let tag = $state<Weight['tag']>(fromLink === 'before' || fromLink === 'after' ? fromLink : 'morning');
  let kg = $state<number | null>(null), last = $state<number | null>(null);
  let busy = $state(false), error = $state(''), saved = $state('');
  let recent = $state(list<Weight>('weights').then((ws) => ws.slice(-7).reverse()));

  latestWeight().then((w) => (last = w)).catch((e) => (error = errMsg(e)));
  const bigJump = $derived(kg !== null && last !== null && Math.abs(kg - last) > 3);

  let reading = $state(false), aiNote = $state('');
  // AI only fills the box. The user checks the number and presses Save.
  async function readPhoto(image: string) {
    reading = true;
    aiNote = error = '';
    try {
      const r = await askAI<{ kg: number; readable: boolean; confidence: string }>('weight', { image });
      if (r.readable) {
        kg = Math.round(r.kg * 10) / 10;
        aiNote = `Read ${kg} kg (${r.confidence} confidence). Check it, then press Save.`;
      } else aiNote = 'Could not read the scale clearly. Please type the weight.';
    } catch (err) {
      error = errMsg(err);
    }
    reading = false;
  }

  async function save(e: SubmitEvent) {
    e.preventDefault();
    busy = true;
    error = saved = '';
    try {
      await addWeight(kg!, tag);
      saved = `Saved ${kg} kg (${tag}).`;
      last = kg;
      kg = null;
      recent = list<Weight>('weights').then((ws) => ws.slice(-7).reverse());
    } catch (err) {
      error = errMsg(err);
    }
    busy = false;
  }
</script>

<h1>Weigh in</h1>
<form onsubmit={save}>
  <fieldset>
    <legend>When</legend>
    {#each [['morning', 'Morning'], ['before', 'Before gym'], ['after', 'After gym']] as [value, text]}
      <label class="pick"><input type="radio" bind:group={tag} {value} /> {text}</label>
    {/each}
  </fieldset>
  <div class="ex"><NumberInput label="Weight" bind:value={kg} min={25} max={350} step={0.1} unit="kg" /></div>
  {#if bigJump}
    <p class="error" role="alert"><Icon name="warning" />This is over 3 kg away from your last weight ({last} kg). Please check the number.</p>
  {/if}
  <PhotoButton label={reading ? 'Reading photo…' : 'Read weight from a photo'} onphoto={readPhoto} />
  {#if aiNote}<p role="status">{aiNote}</p>{/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {#if saved}<p role="status">{saved}</p>{/if}
  <button class="primary" disabled={busy}>{busy ? 'Saving…' : 'Save weight'}</button>
</form>

<h2>Recent</h2>
{#await recent}
  <p role="status">Loading…</p>
{:then ws}
  {#each ws as w}
    <p>{new Date(w.measured_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} · <b>{w.kg} kg</b> · {w.tag}</p>
  {:else}
    <p class="muted">No weights yet.</p>
  {/each}
{:catch e}
  <p class="error" role="alert">{errMsg(e)}</p>
{/await}
