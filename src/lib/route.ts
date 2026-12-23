// Free OpenStreetMap services: walking routes (FOSSGIS OSRM) and place search (Nominatim).
import type { Point } from './calc';

/** Walking route from a to b along real roads and paths. */
export async function footRoute(a: Point, b: Point): Promise<{ pts: Point[]; m: number }> {
  const url = `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`;
  const res = await fetch(url).catch(() => null);
  if (!res?.ok) throw new Error('Could not get a route. Check your internet and try again.');
  const route = (await res.json()).routes?.[0];
  if (!route) throw new Error('No walking route found to that place.');
  const pts = (route.geometry.coordinates as [number, number][]).map(([lon, lat]): Point => [lat, lon]);
  return { pts, m: Math.round(route.distance) };
}

export type Place = { name: string; pt: Point };

/** Up to 5 places matching the text, nearest to `near` first. */
export async function searchPlace(q: string, near: Point | null): Promise<Place[]> {
  const box = near ? `&viewbox=${near[1] - 0.3},${near[0] + 0.3},${near[1] + 0.3},${near[0] - 0.3}` : '';
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(q)}${box}`).catch(() => null);
  if (!res?.ok) throw new Error('Search failed. Check your internet and try again.');
  const rows: { display_name: string; lat: string; lon: string }[] = await res.json();
  return rows.map((r) => ({ name: r.display_name, pt: [Number(r.lat), Number(r.lon)] }));
}
