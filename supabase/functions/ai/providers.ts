// One function per AI company. Pick one with the AI_PROVIDER secret: gemini | claude | openai.
// Each returns the JSON text the AI wrote, matching `schema`.
type Ask = { system: string; schema: object; text: string; image?: string; key: string; model?: string };

async function post(url: string, headers: Record<string, string>, body: object) {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`AI error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

async function gemini(a: Ask) {
  const input: object[] = [{ type: 'text', text: a.text }];
  if (a.image) input.push({ type: 'image', data: a.image, mime_type: 'image/jpeg' });
  const out = await post('https://generativelanguage.googleapis.com/v1beta/interactions', { 'x-goog-api-key': a.key }, {
    model: a.model ?? 'gemini-3.5-flash-lite',
    system_instruction: a.system,
    input,
    store: false,
    response_format: { type: 'text', mime_type: 'application/json', schema: a.schema },
  });
  if (out.status !== 'completed') throw new Error(`The AI did not finish (${out.status}).`);
  const step = out.steps?.findLast((s: { type: string }) => s.type === 'model_output');
  return step?.content?.find((c: { type: string }) => c.type === 'text')?.text;
}

async function claude(a: Ask) {
  const content: object[] = [];
  if (a.image) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: a.image } });
  content.push({ type: 'text', text: a.text });
  const out = await post('https://api.anthropic.com/v1/messages', {
    'x-api-key': a.key, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01',
  }, {
    model: a.model ?? 'claude-sonnet-5-5',
    max_tokens: 4000,
    fallbacks: 'default',
    system: a.system,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: a.schema } },
    messages: [{ role: 'user', content }],
  });
  if (out.stop_reason === 'refusal') throw new Error('The AI declined this request.');
  if (out.stop_reason === 'max_tokens') throw new Error('The AI answer was cut off.');
  return out.content.find((b: { type: string }) => b.type === 'text')?.text;
}

async function openai(a: Ask) {
  if (!a.model) throw new Error('Set the AI_MODEL secret for OpenAI.');
  const content: object[] = [{ type: 'text', text: a.text }];
  if (a.image) content.push({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${a.image}` } });
  const out = await post('https://api.openai.com/v1/chat/completions', { authorization: `Bearer ${a.key}` }, {
    model: a.model,
    messages: [{ role: 'system', content: a.system }, { role: 'user', content }],
    response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: a.schema } },
  });
  const msg = out.choices?.[0]?.message;
  if (msg?.refusal) throw new Error('The AI declined this request.');
  return msg?.content;
}

const PROVIDERS: Record<string, (a: Ask) => Promise<string | undefined>> = { gemini, claude, openai };

export async function askProvider(a: Omit<Ask, 'key' | 'model'>) {
  const name = Deno.env.get('AI_PROVIDER') ?? 'gemini';
  const key = Deno.env.get('AI_API_KEY');
  if (!PROVIDERS[name]) throw new Error(`Unknown AI_PROVIDER "${name}". Use gemini, claude or openai.`);
  if (!key) throw new Error('The AI_API_KEY secret is not set.');
  const text = await PROVIDERS[name]({ ...a, key, model: Deno.env.get('AI_MODEL') || undefined });
  if (!text) throw new Error('The AI gave no answer.');
  return JSON.parse(text);
}
