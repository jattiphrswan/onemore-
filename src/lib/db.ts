// Local-only test mode: all data is saved on the phone with idb-keyval. Supabase comes later.
import { get, set, update } from 'idb-keyval';
import { beerKcal, type Goal, type KgMode, type Point, type Sex } from './calc';

export type Profile = {
  user_id: string; birth_date: string; sex: Sex; height_cm: number; goal: Goal; level: string;
  activity: number; gym_days: number; equipment: string[]; injuries: string | null; diet: string | null;
};
export type Weight = { id: string; kg: number; tag: 'morning' | 'before' | 'after'; measured_at: string };
export type Meal = {
  id: string; name: string; kcal: number; protein: number | null; carbs: number | null; fat: number | null; eaten_at: string;
};
type Water = { id: string; ml: number; logged_at: string };
export type Workout = {
  id: string; started_at: string; ended_at: string | null; met: number | null; kcal: number | null; gym_water_ml?: number;
};
/** A beer (ml + strength %) or one cigarette. */
export type Habit = { id: string; kind: 'beer' | 'cig'; ml?: number; abv?: number; at: string };
/** A GPS-tracked walk or run. */
export type Walk = { id: string; kind?: 'walk' | 'run' | 'treadmill'; start: string; end: string; m: number; kcal: number; pts: Point[] };
export type SetRow = { id: string; workout_id: string; exercise_id: string; set_no: number; reps: number; kg: number };

export const list = async <T>(key: 'weights' | 'meals' | 'water' | 'workouts' | 'sets' | 'habits' | 'walks') => (await get<T[]>(key)) ?? [];
const add = <T>(key: string, row: T) => update<T[]>(key, (rows = []) => [...rows, row]);

export function errMsg(e: unknown): string {
  return (e as { message?: string })?.message || 'Something went wrong. Please try again.';
}

export const getProfile = async () => (await get<Profile>('profile')) ?? null;

export async function saveProfile(p: Omit<Profile, 'user_id'>): Promise<Profile> {
  const saved = { ...p, user_id: 'local' };
  await set('profile', saved);
  return saved;
}

export async function addWeight(kg: number, tag: Weight['tag']) {
  const row = { id: crypto.randomUUID(), kg, tag, measured_at: new Date().toISOString() };
  await add('weights', row);
}

export async function addWater(ml: number) {
  await add('water', { id: crypto.randomUUID(), ml, logged_at: new Date().toISOString() });
}

/** Water drunk during a workout: counts for the day and for the sweat estimate. */
export async function addGymWater(workoutId: string, ml: number) {
  await update<Workout[]>('workouts', (rows = []) =>
    rows.map((w) => (w.id === workoutId ? { ...w, gym_water_ml: (w.gym_water_ml ?? 0) + ml } : w)));
  await addWater(ml);
}

export async function addMeal(m: Omit<Meal, 'id' | 'eaten_at'>) {
  await add('meals', { id: crypto.randomUUID(), ...m, eaten_at: new Date().toISOString() });
}

export const deleteMeal = (id: string) => update<Meal[]>('meals', (rows = []) => rows.filter((m) => m.id !== id));

/** What the user chose to train today (a plan day or a focus), forgotten at midnight. */
export function todayChoice(): string | null {
  const [day, key] = (localStorage.getItem('choice') ?? '').split('|');
  return day === new Date().toDateString() ? key : null;
}
export const setTodayChoice = (key: string) => localStorage.setItem('choice', `${new Date().toDateString()}|${key}`);

/** Exercises the user swapped in: plan exercise ID → chosen exercise ID. Kept until changed. */
export const getSwaps = (): Record<string, string> => JSON.parse(localStorage.getItem('swaps') ?? '{}');
export const setSwap = (slot: string, id: string) =>
  localStorage.setItem('swaps', JSON.stringify({ ...getSwaps(), [slot]: id }));

/** How the user types weight for each exercise, and their bar (rod) weight. Kept until changed. */
export const getKgModes = (): Record<string, KgMode> => JSON.parse(localStorage.getItem('kgmodes') ?? '{}');
export const setKgMode = (id: string, mode: KgMode) =>
  localStorage.setItem('kgmodes', JSON.stringify({ ...getKgModes(), [id]: mode }));
export const getBarKg = () => Number(localStorage.getItem('barkg') ?? 20);
export const setBarKg = (kg: number) => localStorage.setItem('barkg', String(kg));

export const activeWorkout = async () => (await list<Workout>('workouts')).find((w) => !w.ended_at) ?? null;

export const firstWorkoutAt = async () => (await list<Workout>('workouts'))[0]?.started_at ?? null;

export async function startWorkout(): Promise<Workout> {
  const w = { id: crypto.randomUUID(), started_at: new Date().toISOString(), ended_at: null, met: null, kcal: null };
  await add('workouts', w);
  return w;
}

export async function finishWorkout(id: string, met: number, kcal: number) {
  const ended_at = new Date().toISOString();
  await update<Workout[]>('workouts', (rows = []) => rows.map((w) => (w.id === id ? { ...w, ended_at, met, kcal } : w)));
}

export async function addSet(s: Omit<SetRow, 'id'>): Promise<SetRow> {
  const row = { id: crypto.randomUUID(), ...s };
  await add('sets', row);
  return row;
}

export const setsOf = async (workoutId: string) => (await list<SetRow>('sets')).filter((s) => s.workout_id === workoutId);

/** Sets of one exercise in each finished workout, newest first. */
export async function history(exerciseId: string): Promise<SetRow[][]> {
  const sets = (await list<SetRow>('sets')).filter((s) => s.exercise_id === exerciseId);
  const done = (await list<Workout>('workouts')).filter((w) => w.ended_at).reverse();
  return done.map((w) => sets.filter((s) => s.workout_id === w.id)).filter((x) => x.length);
}

export const addHabit = (h: Omit<Habit, 'id' | 'at'>) =>
  add('habits', { ...h, id: crypto.randomUUID(), at: new Date().toISOString() });
export const deleteHabit = (id: string) => update<Habit[]>('habits', (rows = []) => rows.filter((h) => h.id !== id));

export const addWalk = (w: Omit<Walk, 'id'>) => add('walks', { ...w, id: crypto.randomUUID() });
export const deleteWalk = (id: string) => update<Walk[]>('walks', (rows = []) => rows.filter((w) => w.id !== id));

export async function latestWeight(): Promise<number | null> {
  const rows = (await get<Weight[]>('weights')) ?? [];
  return rows.at(-1)?.kg ?? null;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Food (including beer calories) and water logged since local midnight. */
export async function todayTotals() {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const today = (iso: string) => new Date(iso) >= since;
  const meals = ((await get<Meal[]>('meals')) ?? []).filter((m) => today(m.eaten_at));
  const water = ((await get<Water[]>('water')) ?? []).filter((w) => today(w.logged_at));
  const beers = ((await get<Habit[]>('habits')) ?? []).filter((h) => h.kind === 'beer' && today(h.at));
  return {
    kcal: sum(meals.map((m) => m.kcal)) + sum(beers.map((b) => beerKcal(b.ml!, b.abv!))),
    protein: Math.round(sum(meals.map((m) => m.protein ?? 0))),
    water: sum(water.map((w) => w.ml)),
  };
}
