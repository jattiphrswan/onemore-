<script lang="ts">
  // Simple SVG line chart. Nulls are days with no data; the line skips them.
  let { values, label, unit, faint = [], digits = 1 }: {
    values: (number | null)[]; label: string; unit: string; faint?: (number | null)[]; digits?: number;
  } = $props();

  const W = 320, H = 140, PAD = 8;
  const all = $derived([...values, ...faint].filter((v): v is number => v !== null));
  const lo = $derived(Math.min(...all)), hi = $derived(Math.max(...all));
  const x = (i: number) => PAD + (i * (W - 2 * PAD)) / Math.max(1, values.length - 1);
  const y = (v: number) => (hi === lo ? H / 2 : H - PAD - ((v - lo) * (H - 2 * PAD)) / (hi - lo));
  const path = (vs: (number | null)[]) =>
    vs.map((v, i) => (v === null ? '' : `${x(i)},${y(v)}`)).filter(Boolean).join(' ');
  const last = $derived([...values].reverse().find((v) => v !== null));
</script>

{#if all.length}
  <figure class="chart">
    <svg viewBox="0 0 {W} {H}" role="img" aria-label="{label}: from {lo.toFixed(digits)} to {hi.toFixed(digits)} {unit}">
      {#each faint as v, i}
        {#if v !== null}<circle cx={x(i)} cy={y(v)} r="3" fill="var(--muted)" />{/if}
      {/each}
      <polyline points={path(values)} fill="none" stroke="var(--yellow)" stroke-width="3" stroke-linejoin="round" />
      {#each values as v, i}
        {#if v !== null}<circle cx={x(i)} cy={y(v)} r="3.5" fill="var(--yellow)" />{/if}
      {/each}
    </svg>
    <figcaption class="muted">
      Low {lo.toFixed(digits)} · High {hi.toFixed(digits)} · Latest <b class="num">{last?.toFixed(digits)}</b> {unit}
    </figcaption>
  </figure>
{:else}
  <p class="muted">No data yet.</p>
{/if}
