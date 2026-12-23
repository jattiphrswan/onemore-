// GPS walk tracking. Keeps running with the screen off (Android shows a notification).
import { registerPlugin } from '@capacitor/core';
import type { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation';
import { metres, type Point } from './calc';
import { errMsg } from './db';

const GPS = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');
const KEY = 'walk'; // the walk in progress, so it survives the app being closed

type Live = { start: string | null; pts: Point[]; on: boolean; error: string; denied: boolean };
export const walk: Live = $state({ start: null, pts: [], on: false, error: '', denied: false, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') });
let watcher: string | null = null;

const save = () => localStorage.setItem(KEY, JSON.stringify({ start: walk.start, pts: walk.pts }));

/** Starts a new walk, or resumes one that was in progress when the app closed. */
export async function startWalk() {
  walk.error = '';
  walk.denied = false;
  walk.start ??= new Date().toISOString();
  save();
  try {
    watcher = await GPS.addWatcher(
      { backgroundTitle: 'Tracking your walk', backgroundMessage: 'Open OneMore to stop.', distanceFilter: 5 },
      (loc, err) => {
        if (err) {
          walk.denied = err.code === 'NOT_AUTHORIZED';
          walk.error = walk.denied ? 'Location permission is off. Allow it to track walks.' : errMsg(err);
          return;
        }
        // Skip rough fixes and GPS jitter while standing still.
        if (!loc || loc.accuracy > 30) return;
        const p: Point = [loc.latitude, loc.longitude];
        const last = walk.pts.at(-1);
        if (last && metres(last, p) < 5) return;
        walk.pts.push(p);
        save();
      },
    );
    walk.on = true;
  } catch (e) {
    walk.error = errMsg(e);
  }
}

/** Stops tracking and returns the finished walk. */
export async function stopWalk() {
  if (watcher) await GPS.removeWatcher({ id: watcher });
  watcher = null;
  walk.on = false;
  const done = { start: walk.start!, end: new Date().toISOString(), pts: $state.snapshot(walk.pts) };
  walk.start = null;
  walk.pts = [];
  localStorage.removeItem(KEY);
  return done;
}

export const openSettings = () => GPS.openSettings();
