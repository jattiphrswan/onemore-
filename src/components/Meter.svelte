<script lang="ts">
  import { LEVELS } from '../lib/calc';

  let { label, level, detail }: { label: string; level: number; detail: string } = $props();
</script>

<div class="meter">
  <p><b>{label}</b> · <span class="lvl{level}">{LEVELS[level]}</span></p>
  <div class="bar" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={4} aria-valuenow={level} aria-valuetext={LEVELS[level]}>
    {#each [1, 2, 3, 4] as i}<span class={i <= level ? `lvl${level}` : ''}></span>{/each}
  </div>
  <p class="muted">{detail}</p>
</div>
