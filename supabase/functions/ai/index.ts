// OneMore AI: POST {action, data}. Steps: check login → use_ai limit → call the AI (Gemini, Claude or OpenAI) → check result → JSON.
import { createClient } from '@supabase/supabase-js';
import { askProvider } from './providers.ts';
import { SAFETY } from './safety.ts';

const cors = {
  'Access-Control-Allow-Origin': 'https://localhost',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const num = { type: 'number' }, str = { type: 'string' };
const obj = (props: Record<string, unknown>) =>
  ({ type: 'object', properties: props, required: Object.keys(props), additionalProperties: false });
const conf = { type: 'string', enum: ['low', 'medium', 'high'] };

const ACTIONS: Record<string, { prompt: string; schema: object; safety?: boolean }> = {
  weight: {
    prompt: 'Read only the body weight shown on this scale or screenshot. Convert lb to kg. If digits are unclear, set readable=false. Never guess.',
    schema: obj({ kg: num, readable: { type: 'boolean' }, confidence: conf }),
  },
  food: {
    prompt: 'Estimate each food. You know Indian meals, roti sizes, katori portions, oil and ghee. Give lower confidence when portions are unclear.',
    schema: obj({
      items: { type: 'array', items: obj({ name: str, grams: num, kcal: num, protein: num, carbs: num, fat: num }) },
      confidence: conf,
    }),
  },
  plan: {
    prompt: 'Suggest at most 3 changes. Use only the exercise IDs supplied. Respect injuries and equipment.',
    schema: obj({
      changes: { type: 'array', items: obj({ day: str, old_id: str, new_id: str, sets: num, reps: num, reason: str }) },
    }),
    safety: true,
  },
  diet: {
    prompt: 'Give practical diet advice for this gym user. Use the daily targets exactly as given; never change them. Respect their diet type. Look at their food, beer and smoking logs and say kindly what to improve. Prefer simple Indian home food. Give 3 to 5 short tips and one day of meals that fits the targets. Follow the safety rules.',
    schema: obj({
      tips: { type: 'array', items: str },
      meals: { type: 'array', items: obj({ meal: str, food: str, kcal: num, protein: num }) },
    }),
    safety: true,
  },
  machine: {
    prompt: 'Name the gym machine or equipment in this photo. Give the main muscles it works, 3 to 5 simple steps to use it safely, and 2 or 3 common mistakes. If it is not gym equipment or the photo is unclear, set known=false. Never guess. Follow the safety rules.',
    schema: obj({ known: { type: 'boolean' }, name: str, muscles: { type: 'array', items: str }, steps: { type: 'array', items: str }, mistakes: { type: 'array', items: str }, confidence: conf }),
    safety: true,
  },
  coach: {
    prompt: "You are a friendly gym coach. Use short, simple words and the user's real logs. Never invent data. Follow the safety rules.",
    schema: obj({ reply: str }),
    safety: true,
  },
};

// Languages the app offers. Only these names reach the prompt.
const LANGS = ['English', 'Hindi', 'Bengali', 'Marathi', 'Telugu', 'Tamil', 'Gujarati', 'Urdu', 'Kannada', 'Odia', 'Malayalam', 'Punjabi', 'Assamese'];

function callAI(action: string, data: Record<string, unknown>) {
  const a = ACTIONS[action];
  const { image, lang, ...rest } = data;
  const language = LANGS.includes(lang as string) ? lang : 'English';
  const prompt = `${a.prompt}
Write every text meant for the user in ${language}. Keep JSON keys, IDs and numbers unchanged.`;
  return askProvider({
    system: a.safety ? `${prompt}

Safety rules:
${SAFETY}` : prompt,
    schema: a.schema,
    text: JSON.stringify(rest),
    image: typeof image === 'string' ? image : undefined,
  });
}

type Out = { kg?: number; readable?: boolean; changes?: { old_id: string; new_id: string }[] };

function check(action: string, data: Record<string, unknown>, out: Out) {
  if (action === 'weight' && out.readable && (out.kg! < 25 || out.kg! > 350)) {
    return { ...out, readable: false };
  }
  if (action === 'plan') {
    const ids = new Set(data.exercise_ids as string[]);
    out.changes = out.changes!.filter((c) => ids.has(c.old_id) && ids.has(c.new_id)).slice(0, 3);
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Use POST.' }, 405);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, (Deno.env.get('SUPABASE_SECRET_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'))!);
  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
  const { data: auth } = await sb.auth.getUser(jwt);
  if (!auth.user) return reply({ error: 'Please sign in again.' }, 401);

  let body: { action?: string; data?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return reply({ error: 'Bad request body.' }, 400);
  }
  const { action = '', data = {} } = body;
  if (!ACTIONS[action]) return reply({ error: 'Unknown action.' }, 400);
  if (action === 'plan' && !Array.isArray(data.exercise_ids)) return reply({ error: 'Missing exercise_ids.' }, 400);

  const { data: allowed, error } = await sb.rpc('use_ai', { uid: auth.user.id });
  if (error) return reply({ error: error.message }, 500);
  if (!allowed) return reply({ error: 'Daily AI limit reached (50). Please enter it by hand.' }, 429);

  try {
    return reply(check(action, data, await callAI(action, data)));
  } catch (e) {
    return reply({ error: e instanceof Error ? e.message : String(e) }, 502);
  }
});
