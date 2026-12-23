<script lang="ts">
  // Photo of a gym machine → AI says what it is and how to use it. Nothing is saved.
  import Icon from './Icon.svelte';
  import PhotoButton from './PhotoButton.svelte';
  import { askAI } from '../lib/ai';
  import { errMsg } from '../lib/db';
  import { t } from '../lib/i18n';

  type Answer = { known: boolean; name: string; muscles: string[]; steps: string[]; mistakes: string[]; confidence: string };
  let answer = $state<Answer | null>(null), busy = $state(false), error = $state('');

  async function scan(image: string) {
    busy = true;
    error = '';
    answer = null;
    try {
      answer = await askAI<Answer>('machine', { image });
    } catch (e) {
      error = errMsg(e);
    }
    busy = false;
  }
</script>

<PhotoButton label={busy ? 'Looking at the photo…' : t('scan_machine')} onphoto={scan} />
{#if error}<p class="error" role="alert">{error}</p>{/if}
{#if answer}
  <div class="card machine">
    {#if answer.known}
      <h2><Icon name="fitness_center" />{answer.name} <span class="muted">({answer.confidence})</span></h2>
      <p><b>Works:</b> {answer.muscles.join(', ')}</p>
      <p><b>How to use</b></p>
      <ol>{#each answer.steps as s}<li>{s}</li>{/each}</ol>
      <p><b>Avoid</b></p>
      <ul>{#each answer.mistakes as m}<li>{m}</li>{/each}</ul>
    {:else}
      <p>Could not tell what this is. Try a clear photo of the whole machine.</p>
    {/if}
    <button onclick={() => (answer = null)}>Close</button>
  </div>
{/if}
