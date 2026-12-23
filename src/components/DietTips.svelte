<script lang="ts">
  import Icon from './Icon.svelte';
  import { askAI, last14Days } from '../lib/ai';
  import { errMsg, latestWeight, type Profile } from '../lib/db';
  import { ageOn, proteinG, targetKcal, waterMl } from '../lib/calc';

  let { profile }: { profile: Profile } = $props();
  type Tips = { tips: string[]; meals: { meal: string; food: string; kcal: number; protein: number }[] };
  let result = $state<Tips | null>(null), busy = $state(false), error = $state('');

  async function ask() {
    busy = true;
    error = '';
    try {
      const kg = await latestWeight();
      if (!kg) throw new Error('Please weigh in first, so your targets can be worked out.');
      const p = profile;
      // Targets are worked out here (calc.ts), never by the AI.
      const targets = {
        kcal: targetKcal({ sex: p.sex, kg, cm: p.height_cm, age: ageOn(p.birth_date), activity: p.activity, goal: p.goal }),
        protein_g: proteinG(p.goal, kg, p.height_cm),
        water_ml: waterMl(kg),
      };
      result = await askAI<Tips>('diet', {
        goal: p.goal, diet: p.diet, sex: p.sex, injuries: p.injuries, targets, logs: await last14Days(),
      });
    } catch (e) {
      error = errMsg(e);
    }
    busy = false;
  }
</script>

<button onclick={ask} disabled={busy}>{busy ? 'Thinking…' : 'Diet tips for me'}</button>
{#if error}<p class="error" role="alert">{error}</p>{/if}
{#if result}
  <div class="card">
    <h2><Icon name="nutrition" />Your diet tips</h2>
    {#each result.tips as tip}<p>• {tip}</p>{/each}
    <h2><Icon name="restaurant" />A day of meals</h2>
    {#each result.meals as m}
      <p><b>{m.meal}:</b> {m.food} <span class="muted">· ~{Math.round(m.kcal)} kcal · {Math.round(m.protein)} g protein</span></p>
    {/each}
    <p class="muted">AI ideas and estimates. Nothing is saved. Add what you really eat below.</p>
    <button onclick={() => (result = null)}>Close</button>
  </div>
{/if}
