// GPS walk and run tracking. Keeps running with the screen off (Android shows a notification).
import { registerPlugin } from '@capacitor/core';
import type { BackgroundGeolocationPlugin, Location } from '@capacitor-community/background-geolocation';
import { metres, type Point } from './calc';
import { errMsg } from './db';

const GPS = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');
const KEY = 'walk'; // the walk in progress, so it survives the app being closed

export type Kind = 'walk' | 'run';
type Plan = { kind: Kind; goal: number | null; dest: Point | null; plan: Point[] };
type Live = Plan & { start: string | null; pts: Point[]; here: Point | null; on: boolean; error: string; denied: boolean };
export const walk: Live = $state({
  kind: 'walk', goal: null, dest: null, plan: [], start: null, pts: [], here: null, on: false, error: '', denied: false,
  ...JSON.parse(localStorage.getItem(KEY) ?? '{}'),
});
let watcher: string | null = null;

const save = () => {
  const { kind, goal, dest, plan, start, pts } = walk;
  localStorage.setItem(KEY, JSON.stringify({ kind, goal, dest, plan, start, pts }));
};

function failed(err: { code?: string; message?: string }) {
  walk.denied = err.code === 'NOT_AUTHORIZED';
  walk.error = walk.denied ? 'Location permission is off. Allow it to use the map.' : errMsg(err);
}

/** Finds where you are now (for the map before you start). */
export async function locate() {
  walk.error = '';
  try {
    let id = '', got = false;
    id = await GPS.addWatcher({ stale: true }, (loc?: Location, err?: { code?: string; message?: string }) => {
      if (err) failed(err);
      else if (loc) walk.here = [loc.latitude, loc.longitude];
      got ||= Boolean(err || loc);
      if (got && id) GPS.removeWatcher({ id });
    });
    if (got) GPS.removeWatcher({ id });
  } catch (e) {
    walk.error = errMsg(e);
  }
}

/** Starts a new walk or run, or resumes one that was in progress when the app closed. */
export async function startWalk() {
  walk.error = '';
  walk.denied = false;
  walk.start ??= new Date().toISOString();
  save();
  try {
    const title = walk.kind === 'run' ? 'Tracking your run' : 'Tracking your walk';
    watcher = await GPS.addWatcher({ backgroundTitle: title, backgroundMessage: 'Open OneMore to stop.', distanceFilter: 5 }, (loc, err) => {
      if (err) return failed(err);
      // Skip rough fixes and GPS jitter while standing still.
      if (!loc || loc.accuracy > 30) return;
      const p: Point = [loc.latitude, loc.longitude];
      walk.here = p;
      const last = walk.pts.at(-1);
      if (last && metres(last, p) < 5) return;
      walk.pts.push(p);
      save();
    });
    walk.on = true;
  } catch (e) {
    walk.error = errMsg(e);
  }
}

/** Stops tracking and returns the finished walk or run. */
export async function stopWalk() {
  if (watcher) await GPS.removeWatcher({ id: watcher });
  watcher = null;
  walk.on = false;
  const done = { kind: walk.kind, start: walk.start!, end: new Date().toISOString(), pts: $state.snapshot(walk.pts) };
  Object.assign(walk, { start: null, pts: [], goal: null, dest: null, plan: [] });
  localStorage.removeItem(KEY);
  return done;
}

/** Changes the plan (walk or run, goal, destination) before starting. */
export function setPlan(p: Partial<Plan>) {
  Object.assign(walk, p);
  if (walk.start) save();
}

export const openSettings = () => GPS.openSettings();
