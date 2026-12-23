# AI: one Edge Function, POST {action, data}
Steps: check login → use_ai limit → call the AI → check result → return JSON.
Secrets: AI_PROVIDER (gemini | claude | openai), AI_API_KEY, AI_MODEL (optional). Code per company: supabase/functions/ai/providers.ts. Setup: docs/AI-SETUP.md
Use each company's structured JSON output. Follow each company's current API docs.

| Action | Input | Output |
|---|---|---|
| weight | image | kg, readable, confidence |
| food | image or text | items: name, grams, kcal, protein, carbs, fat; confidence |
| plan | profile, last 14 days | changes: day, old_id, new_id, sets, reps, reason |
| coach | message, last 14 days | reply |
| diet | targets from calc.ts, diet, last 14 days | tips, one day of meals |

## Prompts
weight: "Read only the body weight shown on this scale or screenshot. Convert lb to kg. If digits are unclear, set readable=false. Never guess."
food: "Estimate each food. You know Indian meals, roti sizes, katori portions, oil and ghee. Give lower confidence when portions are unclear."
plan: "Suggest at most 3 changes. Use only the exercise IDs supplied. Respect injuries and equipment."
coach: "You are a friendly gym coach. Use short, simple English and the user's real logs. Never invent data. Follow the safety rules."

## Checks
- Weight must be 25-350 kg. Warn if it differs over 3 kg from the last one.
- Reject unknown exercise IDs.
- Photos are sent for reading and not stored by our app.
- If AI fails, show manual entry.
- Send the text of docs/SAFETY.md with plan and coach prompts.
- CORS: allow the Capacitor app origin https://localhost.
