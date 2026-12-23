<script lang="ts">
  import { askAI, last14Days } from '../lib/ai';
  import { errMsg, type Profile } from '../lib/db';
  import { alternatives, exercise, type Item } from '../lib/plan';

  let { profile, day, items, onswap }: {
    profile: Profile; day: string; items: Item[]; onswap: (slot: string, id: string) => void;
  } = $props();

  type Change = { day: string; old_id: string; new_id: string; sets: number; reps: number; reason: string };
  let changes = $state<Change[] | null>(null), busy = $state(false), error = $state('');

  async function ask() {
    busy = true;
    error = '';
    try {
      // Only today's exercises and their same-muscle alternatives are allowed.
      const exercise_ids = [...new Set(items.flatMap((i) => [i.ex.id, ...alternatives(i.ex).map((a) => a.id)]))];
      const today = items.map((i) => ({ id: i.ex.id, sets: i.sets, reps: `${i.min}-${i.max}` }));
      const { birth_date: _b, user_id: _u, ...p } = profile;
      const r = await askAI<{ changes: Change[] }>('plan', { profile: p, day, today, exercise_ids, logs: await last14Days() });
      changes = r.changes.filter((c) => items.some((i) => i.ex.id === c.old_id));
    } catch (e) {
      error = errMsg(e);
    }
    busy = false;
  }

  function apply(c: Change) {
    onswap(items.find((i) => i.ex.id === c.old_id)!.slot, c.new_id);
    changes = changes!.filter((x) => x !== c);
  }
</script>

<button onclick={ask} disabled={busy}>{busy ? 'Asking coach…' : 'Suggest changes for today'}</button>
{#if error}<p class="error" role="alert">{error}</p>{/if}
{#if changes}
  {#each changes as c}
    <div class="card">
      <p><b>{exercise(c.old_id).name}</b> → <b>{exercise(c.new_id).name}</b></p>
      <p class="muted">{c.reason} (AI idea: {c.sets} × {c.reps})</p>
      <button class="primary" onclick={() => apply(c)}>Apply</button>
      <button onclick={() => (changes = changes!.filter((x) => x !== c))}>Skip</button>
    </div>
  {:else}
    <p class="muted">No changes needed today.</p>
  {/each}
{/if}
