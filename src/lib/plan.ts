import exercises from '../data/exercises.json';
import plans from '../data/plans.json';
import type { Goal } from './calc';

export type Exercise = {
  id: string; name: string; group: string; lower?: boolean; big?: boolean; heavy?: boolean; start?: number; unit?: 's' | 'min';
};
/** `slot` is the plan's exercise ID; `ex` is what the user does there (it may be swapped). */
export type Item = { slot: string; ex: Exercise; sets: number; min: number; max: number };
type Day = [string, number, number, number][];

const EX = exercises as Record<string, Omit<Exercise, 'id'>>;
const PLANS = plans as Record<Goal, Record<string, Day | string>>;
const FOCUS = plans.focus as Record<string, Day>;
/** Workouts the user can choose instead of the plan day. */
export const FOCUS_NAMES: Record<string, string> = {
  push: '⬆️ Push', pull: '🚣 Pull', legs: '🦵 Legs', chest: '🛡️ Chest', back: '🔙 Back',
  shoulders: '🙆 Shoulders', arms: '💪 Arms', biceps: '💪 Biceps', triceps: '🦾 Triceps', abs: '🧱 Abs',
  full: '🏋️ Full body', cardio: '🚶 Cardio', rest: '😴 Rest',
};
export const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const DAY_NAMES: Record<string, string> = {
  mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun',
};

export const today = (d = new Date()) => WEEK[(d.getDay() + 6) % 7];

export function exercise(id: string): Exercise {
  const e = EX[id];
  if (!e) throw new Error(`Unknown exercise ID: ${id}`);
  return { id, ...e };
}

/**
 * A plan weekday ('mon'), a focus ('push') or several focuses ('biceps+abs').
 * A string in a plan points to a focus.
 */
function rawDay(goal: Goal, day: string): Day | null {
  if (day.includes('+')) {
    const all = day.split('+').flatMap((k) => FOCUS[k] ?? []);
    return all.filter(([id], i) => all.findIndex(([x]) => x === id) === i);
  }
  const v = FOCUS[day] ?? PLANS[goal][day];
  return (typeof v === 'string' ? FOCUS[v] : v) ?? null;
}

/** Days in the week that have something planned. */
export const planDays = (goal: Goal) => WEEK.filter((d) => rawDay(goal, d));

/** Gym days = days with lifting, not only cardio. */
const gymDays = (goal: Goal) => planDays(goal).filter((d) => rawDay(goal, d)!.some(([id]) => !EX[id]?.unit)).length;

/** Fewer gym days than the goal's plan: use the Thin full-body plan. */
export const planFor = (goal: Goal, days: number): Goal => (days < gymDays(goal) ? 'thin' : goal);

/** Other exercises for the same muscle group. */
export const alternatives = (ex: Exercise) =>
  Object.keys(EX).map(exercise).filter((e) => e.group === ex.group);

/** Default target when a swap changes the unit (e.g. plank seconds → crunch reps). */
const UNIT_RANGE = { reps: [12, 15], s: [30, 45], min: [15, 30] };

/**
 * Exercises for one day, or null on a rest day. Beginner: 2 sets each for the first 2 weeks.
 * swaps maps a plan exercise ID to the one the user picked instead.
 */
export function dayItems(goal: Goal, day: string, beginner: boolean, swaps: Record<string, string> = {}): Item[] | null {
  return rawDay(goal, day)?.map(([slot, sets, min, max]) => {
    const plan = exercise(slot);
    const ex = EX[swaps[slot]] ? exercise(swaps[slot]) : plan;
    const [lo, hi] = ex.unit === plan.unit ? [min, max] : UNIT_RANGE[ex.unit ?? 'reps'];
    return { slot, ex, sets: beginner ? Math.min(sets, 2) : sets, min: lo, max: hi };
  }) ?? null;
}
