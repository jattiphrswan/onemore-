<script lang="ts">
  // Route drawn on OpenStreetMap tiles. Plain <img> tiles + SVG line, no map library.
  import type { Snippet } from 'svelte';
  import type { Point } from '../lib/calc';
  let { pts, height = 260, live = false, children }: { pts: Point[]; height?: number; live?: boolean; children?: Snippet } = $props();
  let width = $state(0);

  // Web Mercator: GPS point → world pixels at zoom z (256 px tiles).
  function px([lat, lon]: Point, z: number): [number, number] {
    const n = 256 * 2 ** z, s = Math.sin((lat * Math.PI) / 180);
    return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
  }

  const view = $derived.by(() => {
    if (!pts.length || !width) return null;
    // The closest zoom (max 17) where the whole route fits with a margin.
    let z = 17, xs: number[] = [], ys: number[] = [];
    for (; z > 2; z--) {
      const p = pts.map((q) => px(q, z));
      xs = p.map((q) => q[0]);
      ys = p.map((q) => q[1]);
      if (Math.max(...xs) - Math.min(...xs) < width - 64 && Math.max(...ys) - Math.min(...ys) < height - 64) break;
    }
    const x0 = (Math.max(...xs) + Math.min(...xs) - width) / 2, y0 = (Math.max(...ys) + Math.min(...ys) - height) / 2;
    const tiles = [];
    for (let tx = Math.floor(x0 / 256); tx * 256 < x0 + width; tx++)
      for (let ty = Math.floor(y0 / 256); ty * 256 < y0 + height; ty++)
        tiles.push({ src: `https://tile.openstreetmap.org/${z}/${tx}/${ty}.png`, left: tx * 256 - x0, top: ty * 256 - y0 });
    const line = xs.map((x, i) => [x - x0, ys[i] - y0]);
    return { tiles, start: line[0], end: line.at(-1)!, points: line.map((p) => p.join(',')).join(' ') };
  });
</script>

<div class="map" style:height="{height}px" bind:clientWidth={width} role="img" aria-label="Map of your route">
  {#if view}
    {#each view.tiles as t (t.src)}
      <img src={t.src} alt="" style:left="{t.left}px" style:top="{t.top}px" />
    {/each}
    <svg width="100%" height="100%">
      <polyline class="casing" points={view.points} />
      <polyline class="route" points={view.points} />
      <circle class="start" cx={view.start[0]} cy={view.start[1]} r="8" />
      {#if live}<circle class="pulse" cx={view.end[0]} cy={view.end[1]} r="9" />{/if}
      <circle class={live ? 'here' : 'finish'} cx={view.end[0]} cy={view.end[1]} r="8" />
    </svg>
  {:else}
    <p class="muted">{live ? 'Finding GPS…' : 'Your route will show here.'}</p>
  {/if}
  {@render children?.()}
  <a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
</div>
