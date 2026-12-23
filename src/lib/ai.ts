// Calls the Supabase "ai" Edge Function. The AI key lives only in Supabase secrets.
import { aiLang } from './i18n';
import { list, type Habit, type Meal, type SetRow, type Weight, type Workout } from './db';

export const aiReady = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
export const NOT_READY = 'AI is not set up yet (needs Supabase). Please enter it by hand.';

export async function askAI<T>(action: 'weight' | 'food' | 'plan' | 'coach' | 'diet' | 'machine', data: object): Promise<T> {
  if (!aiReady) throw new Error(NOT_READY);
  const { sb } = await import('./supabase');
  // No login screen: an anonymous Supabase user is created once and kept on the phone.
  const { data: s } = await sb.auth.getSession();
  if (!s.session) {
    const { error } = await sb.auth.signInAnonymously();
    if (error) throw error;
  }
  const { data: out, error } = await sb.functions.invoke('ai', { body: { action, data: { ...data, lang: aiLang } } });
  if (error) {
    const body = await error.context?.json?.().catch(() => null);
    throw new Error(body?.error ?? error.message);
  }
  return out as T;
}

// Shrink a photo to max 1200px JPEG and return base64 (no "data:" prefix).
export async function photoBase64(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
}

// The user's real logs from the last 14 days, kept small.
export async function last14Days() {
  const since = Date.now() - 14 * 864e5;
  const recent = <T>(rows: T[], at: (r: T) => string) => rows.filter((r) => Date.parse(at(r)) >= since);
  const [weights, meals, workouts, sets, habits] = await Promise.all([
    list<Weight>('weights'), list<Meal>('meals'), list<Workout>('workouts'), list<SetRow>('sets'), list<Habit>('habits'),
  ]);
  return {
    weights: recent(weights, (w) => w.measured_at).map((w) => ({ at: w.measured_at.slice(0, 10), kg: w.kg, tag: w.tag })),
    meals: recent(meals, (m) => m.eaten_at).map((m) => ({ at: m.eaten_at.slice(0, 10), name: m.name, kcal: m.kcal, protein: m.protein })),
    workouts: recent(workouts, (w) => w.started_at).map((w) => ({
      at: w.started_at.slice(0, 10),
      sets: sets.filter((s) => s.workout_id === w.id).map((s) => `${s.exercise_id} ${s.reps}x${s.kg}kg`),
    })),
    beer_and_smoking: recent(habits, (h) => h.at).map((h) => ({ at: h.at.slice(0, 10), kind: h.kind, ml: h.ml, abv: h.abv })),
  };
}
