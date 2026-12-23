<script lang="ts">
  // Smooth map (MapLibre GL + free OpenFreeMap tiles, no key). Pinch to zoom, tap to drop a pin (onpick).
  import { onMount, type Snippet } from 'svelte';
  import { Map, Marker, LngLatBounds, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
  import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
  import 'maplibre-gl/dist/maplibre-gl.css';
  setWorkerUrl(workerUrl); // ship the map worker inside the app
  import type { Point } from '../lib/calc';
  type Props = {
    pts: Point[]; plan?: Point[]; here?: Point | null; pin?: Point | null; live?: boolean;
    height?: number; onpick?: (p: Point) => void; children?: Snippet;
  };
  let { pts, plan = [], here = null, pin = null, live = false, height = 420, onpick, children }: Props = $props();

  let box: HTMLDivElement;
  let map = $state<Map>();
  const ll = ([lat, lon]: Point): [number, number] => [lon, lat];
  const line = (ps: Point[]) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: ps.map(ll) } });
  const dot = (cls: string) => Object.assign(document.createElement('div'), { className: cls });
  const marks = { start: new Marker({ element: dot('mk start') }), finish: new Marker({ element: dot('mk finish') }),
    here: new Marker({ element: dot('mk here') }), pin: new Marker({ element: dot('mk pin'), anchor: 'bottom' }) };

  onMount(() => {
    const dark = document.documentElement.dataset.theme === 'dark';
    const m = new Map({ container: box, style: `https://tiles.openfreemap.org/styles/${dark ? 'fiord' : 'liberty'}`,
      center: [77.2, 28.6], zoom: 3, attributionControl: { compact: true } });
    m.on('load', () => {
      m.addSource('plan', { type: 'geojson', data: line([]) });
      m.addSource('track', { type: 'geojson', data: line([]) });
      const round = { 'line-cap': 'round', 'line-join': 'round' } as const;
      m.addLayer({ id: 'plan', type: 'line', source: 'plan', layout: round, paint: { 'line-color': '#3b82f6', 'line-width': 6, 'line-dasharray': [0, 2] } });
      m.addLayer({ id: 'casing', type: 'line', source: 'track', layout: round, paint: { 'line-color': '#000', 'line-opacity': 0.45, 'line-width': 10 } });
      m.addLayer({ id: 'track', type: 'line', source: 'track', layout: round, paint: { 'line-color': '#22c55e', 'line-width': 6 } });
      box.querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show'); // small ⓘ button
      map = m;
    });
    m.on('click', (e) => onpick?.([e.lngLat.lat, e.lngLat.lng]));
    return () => m.remove();
  });

  // Draw the route and markers, then fit everything in view.
  $effect(() => {
    if (!map) return;
    (map.getSource('track') as GeoJSONSource).setData(line(pts));
    (map.getSource('plan') as GeoJSONSource).setData(line(plan));
    const show = (mk: Marker, p: Point | null | undefined) => (p ? mk.setLngLat(ll(p)).addTo(map!) : mk.remove());
    show(marks.start, pts[0]);
    show(marks.finish, live ? null : pts.at(-1));
    show(marks.here, here);
    show(marks.pin, pin);
    marks.here.getElement().classList.toggle('live', live);
    const all = [...pts, ...plan, ...(here ? [here] : []), ...(pin ? [pin] : [])];
    if (!all.length) return;
    const b = new LngLatBounds(ll(all[0]), ll(all[0]));
    all.forEach((p) => b.extend(ll(p)));
    map.fitBounds(b, { padding: { top: pin ? 72 : 48, bottom: 48, left: 48, right: 48 }, maxZoom: 16, duration: 600 });
  });
</script>

<div class="map" style:height="{height}px">
  <div class="gl" bind:this={box} role="img" aria-label="Map of your route"></div>
  {#if !map}<p class="muted">{live ? 'Finding GPS…' : 'Loading map…'}</p>{/if}
  {@render children?.()}
</div>
