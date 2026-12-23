<script lang="ts">
  // Free map: OpenStreetMap tiles as <img> + SVG lines, no map library. Tap to drop a pin (onpick).
  import type { Snippet } from 'svelte';
  import type { Point } from '../lib/calc';
  type Props = {
    pts: Point[]; plan?: Point[]; here?: Point | null; pin?: Point | null; live?: boolean;
    height?: number; onpick?: (p: Point) => void; children?: Snippet;
  };
  let { pts, plan = [], here = null, pin = null, live = false, height = 260, onpick, children }: Props = $props();
  let width = $state(0);

  // Web Mercator: GPS point ↔ world pixels at zoom z (256 px tiles).
  const size = (z: number) => 256 * 2 ** z;
  function px([lat, lon]: Point, z: number): [number, number] {
    const s = Math.sin((lat * Math.PI) / 180);
    return [((lon + 180) / 360) * size(z), (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * size(z)];
  }
  function unpx(x: number, y: number, z: number): Point {
    const n = Math.PI - (2 * Math.PI * y) / size(z);
    return [(Math.atan(Math.sinh(n)) * 180) / Math.PI, (x / size(z)) * 360 - 180];
  }

  const view = $derived.by(() => {
    const all = [...pts, ...plan, ...(here ? [here] : []), ...(pin ? [pin] : [])];
    if (!all.length || !width) return null;
    // The closest zoom (max 17) where everything fits with a margin.
    let z = 17, xs: number[] = [], ys: number[] = [];
    for (; z > 2; z--) {
      xs = all.map((q) => px(q, z)[0]);
      ys = all.map((q) => px(q, z)[1]);
      if (pin) ys.push(px(pin, z)[1] - 40); // room for the pin drawn above its point
      if (Math.max(...xs) - Math.min(...xs) < width - 64 && Math.max(...ys) - Math.min(...ys) < height - 64) break;
    }
    const x0 = (Math.max(...xs) + Math.min(...xs) - width) / 2, y0 = (Math.max(...ys) + Math.min(...ys) - height) / 2;
    const tiles = [];
    for (let tx = Math.floor(x0 / 256); tx * 256 < x0 + width; tx++)
      for (let ty = Math.floor(y0 / 256); ty * 256 < y0 + height; ty++)
        tiles.push({ src: `https://tile.openstreetmap.org/${z}/${tx}/${ty}.png`, left: tx * 256 - x0, top: ty * 256 - y0 });
    const at = (p: Point) => { const [x, y] = px(p, z); return [x - x0, y - y0]; };
    const line = (ps: Point[]) => ps.map((p) => at(p).join(',')).join(' ');
    return { z, x0, y0, tiles, at, track: line(pts), plan: line(plan) };
  });

  function tap(e: MouseEvent) {
    if (!onpick || !view) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    onpick(unpx(view.x0 + e.clientX - r.left, view.y0 + e.clientY - r.top, view.z));
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="map" style:height="{height}px" bind:clientWidth={width} onclick={tap} role="img" aria-label="Map of your route">
  {#if view}
    {#each view.tiles as t (t.src)}
      <img src={t.src} alt="" style:left="{t.left}px" style:top="{t.top}px" />
    {/each}
    <svg width="100%" height="100%">
      {#if plan.length}<polyline class="plan" points={view.plan} />{/if}
      {#if pts.length}
        <polyline class="casing" points={view.track} />
        <polyline class="route" points={view.track} />
        <circle class="start" cx={view.at(pts[0])[0]} cy={view.at(pts[0])[1]} r="8" />
        {#if !live}<circle class="finish" cx={view.at(pts.at(-1)!)[0]} cy={view.at(pts.at(-1)!)[1]} r="8" />{/if}
      {/if}
      {#if pin}
        {@const [x, y] = view.at(pin)}
        <path class="pin" d="M{x} {y}c-3-10-13-15-13-25a13 13 0 0 1 26 0c0 10-10 15-13 25z" />
        <circle class="pinhole" cx={x} cy={y - 25} r="5" />
      {/if}
      {#if here}
        {@const [x, y] = view.at(here)}
        {#if live}<circle class="pulse" cx={x} cy={y} r="9" />{/if}
        <circle class="here" cx={x} cy={y} r="8" />
      {/if}
    </svg>
  {:else}
    <p class="muted">{live ? 'Finding GPS…' : 'Your route will show here.'}</p>
  {/if}
  {@render children?.()}
  <a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
</div>
