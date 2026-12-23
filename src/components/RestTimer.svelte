<script lang="ts">
  import Icon from './Icon.svelte';
  // Counts down to `end` (a timestamp). Setting end to 0 closes it.
  let { end = $bindable() }: { end: number } = $props();
  let now = $state(Date.now());

  $effect(() => {
    const t = setInterval(() => (now = Date.now()), 250);
    return () => clearInterval(t);
  });

  const left = $derived(Math.max(0, Math.ceil((end - now) / 1000)));
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
</script>

<div class="timer">
  {#if left > 0}
    <span role="timer">⏱ Rest <b class="num">{fmt(left)}</b></span>
    <button onclick={() => (end += 15000)}>+15 s</button>
    <button onclick={() => (end = 0)}>Skip</button>
  {:else}
    <span role="status"><Icon name="timer" />Rest over: next set!</span>
    <button onclick={() => (end = 0)}>Close</button>
  {/if}
</div>
