export type Sex = 'male' | 'female';
export type Goal = 'bulky' | 'lean' | 'thin';
export type Person = { sex: Sex; kg: number; cm: number; age: number; activity: number; goal: Goal };

export const ACTIVITY = { none: 1.2, light: 1.375, moderate: 1.55, high: 1.725 };
export const MET = { normal: 3.5, heavy: 5, hard: 6, bodyweight: 3 };
const GOALS = { bulky: { kcal: 1.1, protein: 1.8 }, lean: { kcal: 0.9, protein: 2 }, thin: { kcal: 0.8, protein: 2 } };

export function ageOn(birth: string, today = new Date()): number {
  const [y, m, d] = birth.split('-').map(Number);
  const month = today.getMonth() + 1;
  const hadBirthday = month > m || (month === m && today.getDate() >= d);
  return today.getFullYear() - y - (hadBirthday ? 0 : 1);
}

export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2;

export const bmr = (sex: Sex, kg: number, cm: number, age: number) =>
  10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);

export const maintenance = (p: Person) => bmr(p.sex, p.kg, p.cm, p.age) * p.activity;

/** Daily calorie target: never below BMR or 1500 male / 1200 female. */
export function targetKcal(p: Person): number {
  const floor = Math.max(bmr(p.sex, p.kg, p.cm, p.age), p.sex === 'male' ? 1500 : 1200);
  return Math.round(Math.max(maintenance(p) * GOALS[p.goal].kcal, floor));
}

/** Over BMI 25, protein uses the weight that gives BMI 25. */
export function proteinG(goal: Goal, kg: number, cm: number): number {
  const ref = bmi(kg, cm) > 25 ? 25 * (cm / 100) ** 2 : kg;
  return Math.round(ref * GOALS[goal].protein);
}

export const workoutKcal = (met: number, kg: number, minutes: number) => Math.round((met * kg * minutes) / 60);

export const waterMl = (kg: number, gymMinutes = 0) => Math.round(35 * kg + (500 * gymMinutes) / 60);

export const weightLost = (before: number, after: number) => Math.max(0, before - after);

export const sweatL = (before: number, after: number, drunkL: number) => Math.max(0, before - after + drunkL);

/** Range of ml to drink after the gym: 1.25 to 1.5 × weight lost. */
export function drinkAfterMl(before: number, after: number): [number, number] {
  const lost = weightLost(before, after);
  return [Math.round(lost * 1250), Math.round(lost * 1500)];
}

export const roundKg = (kg: number) => Math.round(kg / 2.5) * 2.5;

/** First weight guess: ratio × body weight (female × 0.7). No ratio: start light (0, the user types it). */
export const firstKg = (ratio: number | undefined, sex: Sex, bodyKg: number) =>
  ratio ? roundKg(ratio * bodyKg * (sex === 'female' ? 0.7 : 1)) : 0;

export type Done = { reps: number; kg: number }[];

/** Next weight from past workouts of one exercise, newest first. Null when there is no history. */
export function nextKg(past: Done[], sets: number, min: number, max: number, lower: boolean): number | null {
  if (!past.length) return null;
  const last = past[0];
  const kg = Math.max(...last.map((s) => s.kg));
  if (last.length >= sets && last.every((s) => s.reps >= max)) return kg + (lower ? 5 : 2.5);
  if (past.length >= 2 && past.slice(0, 2).every((w) => w.some((s) => s.reps < min))) return roundKg(kg * 0.9);
  return kg;
}

/** How the user types weight: total, one dumbbell (two used), or plates on each side of a bar. */
export type KgMode = 'total' | 'dumbbell' | 'plates';
export const totalKg = (mode: KgMode, v: number, bar: number) =>
  mode === 'dumbbell' ? v * 2 : mode === 'plates' ? v * 2 + bar : v;
export const entryKg = (mode: KgMode, total: number, bar: number) =>
  mode === 'dumbbell' ? total / 2 : mode === 'plates' ? Math.max(0, (total - bar) / 2) : total;

/** MET for a workout: heavy squat/deadlift 5, only bodyweight/cardio 3, else normal lifting 3.5. */
export const workoutMet = (exs: { heavy?: boolean; unit?: string }[]) =>
  exs.some((e) => e.heavy) ? MET.heavy : exs.every((e) => e.unit) ? MET.bodyweight : MET.normal;

/** Local date as YYYY-MM-DD. */
export function dayKey(d: Date | string): string {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

/** The last n days (oldest first) with the sum, or the average, of values logged on each day. Null = nothing logged. */
export function daily(rows: { at: string; v: number }[], n: number, avg = false, today = new Date()): (number | null)[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (n - 1 - i));
    const vs = rows.filter((r) => dayKey(r.at) === dayKey(d)).map((r) => r.v);
    if (!vs.length) return null;
    const sum = vs.reduce((a, b) => a + b, 0);
    return avg ? sum / vs.length : sum;
  });
}

/** Average of the last 7 values that are not null, at each point. */
export const rollingAvg = (vs: (number | null)[]) =>
  vs.map((_, i) => {
    const w = vs.slice(Math.max(0, i - 6), i + 1).filter((v): v is number => v !== null);
    return w.length ? w.reduce((a, b) => a + b, 0) / w.length : null;
  });

/** Best kg per exercise. */
export function bestKg(sets: { exercise_id: string; kg: number }[]): Record<string, number> {
  const best: Record<string, number> = {};
  for (const s of sets) best[s.exercise_id] = Math.max(best[s.exercise_id] ?? 0, s.kg);
  return best;
}

/** Exercises where this workout beat every earlier kg. */
export function newRecords(now: { exercise_id: string; kg: number }[], before: { exercise_id: string; kg: number }[]) {
  const old = bestKg(before);
  return Object.entries(bestKg(now)).filter(([id, kg]) => kg > 0 && kg > (old[id] ?? 0)).map(([id, kg]) => ({ id, kg }));
}

type Weighed = { kg: number; tag: string; measured_at: string };
/** The 'before' and 'after' weights for a workout: up to 3 hours before it starts / after it ends. */
export function workoutWeights(ws: Weighed[], start: string, end: string) {
  const t = (w: Weighed) => Date.parse(w.measured_at), s = Date.parse(start), e = Date.parse(end), h3 = 3 * 3600e3;
  const before = ws.filter((w) => w.tag === 'before' && t(w) >= s - h3 && t(w) <= e).at(-1)?.kg ?? null;
  const after = ws.filter((w) => w.tag === 'after' && t(w) >= s && t(w) <= e + h3).at(-1)?.kg ?? null;
  return { before, after };
}

/** Safety: no weight-loss plan under 18 or BMI below 18.5. */
export const canLoseWeight = (age: number, bmiValue: number) => age >= 18 && bmiValue >= 18.5;

/** UK alcohol units (8 g alcohol each) in a drink. */
export const units = (ml: number, abv: number) => Math.round(((ml * abv) / 1000) * 10) / 10;

/** Beer calories: alcohol 7 kcal/g plus about 3.5 g carbs per 100 ml. */
export const beerKcal = (ml: number, abv: number) => Math.round((ml * abv) / 100 * 0.789 * 7 + (ml / 100) * 3.5 * 4);

export const LEVELS = ['None', 'Low', 'Medium', 'High', 'Very high'];

/** Daily alcohol level 0-4. Binge = over 8 units (men) or 6 (women) in a day. */
export function alcoholLevel(u: number, sex: Sex): number {
  const binge = sex === 'male' ? 8 : 6;
  if (u <= 0) return 0;
  if (u <= 2) return 1;
  if (u <= binge / 2) return 2;
  return u <= binge ? 3 : 4;
}

/** Daily smoking level 0-4. There is no safe level, so even 1 counts. */
export const smokeLevel = (n: number) => (n <= 0 ? 0 : n <= 2 ? 1 : n <= 9 ? 2 : n <= 19 ? 3 : 4);

/** Minutes of exercise at this MET needed to burn kcal (the reverse of workoutKcal). */
export const burnMinutes = (kcal: number, met: number, kg: number) => Math.round((kcal * 60) / (met * kg));

/** A birth date that gives this age today (29 Feb becomes 28 Feb). */
export function birthFromAge(age: number, today = new Date()): string {
  const y = today.getFullYear() - age, m = today.getMonth() + 1;
  const d = m === 2 && today.getDate() === 29 ? 28 : today.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export type Point = [lat: number, lon: number];

/** Metres between two GPS points (haversine, earth radius 6371 km). */
export function metres(a: Point, b: Point): number {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export const routeMetres = (pts: Point[]) => pts.slice(1).reduce((m, p, i) => m + metres(pts[i], p), 0);

/** MET by speed (Compendium of Physical Activities): slow, normal, brisk walk, jog. */
export const walkMet = (kmh: number) => (kmh < 4 ? 2.8 : kmh < 5.6 ? 3.5 : kmh < 7 ? 5 : 8.3);

/**
 * Treadmill MET from speed and incline (ACSM equations; running from 8 km/h).
 * VO2 = 3.5 + h·v + g·v·grade, v in m/min; MET = VO2 / 3.5.
 */
export function treadmillMet(kmh: number, inclinePct: number): number {
  const v = (kmh * 1000) / 60, grade = inclinePct / 100;
  const [h, g] = kmh >= 8 ? [0.2, 0.9] : [0.1, 1.8];
  return (3.5 + h * v + g * v * grade) / 3.5;
}

export const walkKcal = (km: number, min: number, kg: number) =>
  min > 0 ? workoutKcal(walkMet(km / (min / 60)), kg, min) : 0;
