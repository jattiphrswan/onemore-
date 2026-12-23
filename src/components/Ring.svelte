<script lang="ts">
  // Circular progress: value out of max. big = the main ring on Home.
  let { value, max, label, unit, big = false }: { value: number; max: number; label: string; unit: string; big?: boolean } = $props();
  const r = 42, len = 2 * Math.PI * r;
  const pct = $derived(max > 0 ? Math.round((value / max) * 100) : 0);
</script>

<div class="ring" class:big role="img" aria-label="{label}: {value} of {max} {unit} ({pct}%)">
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r={r} class="track" />
    <circle cx="50" cy="50" r={r} class="fill" stroke-dasharray={len} stroke-dashoffset={len * (1 - Math.min(pct, 100) / 100)} />
  </svg>
  <div class="inside">
    <b class="num">{pct}%</b>
    <span class="muted">{value} / {max} {unit}</span>
  </div>
  <p>{label}</p>
</div>
