# Architecture
Login with Supabase (docs/AUTH-SETUP.md). App data is still saved on the phone (idb-keyval in src/lib/db.ts).
Supabase (free plan) is added back later; src/lib/supabase.ts and Login.svelte are kept for that.
Svelte app → Supabase (login, database)
Svelte app → Edge Function "ai" → Claude API

## Folders
src/App.svelte          hash routes and bottom menu
src/screens/            one file per screen
src/components/         Button, Card, NumberInput, LineChart (SVG), RestTimer
src/lib/calc.ts         all formulas
src/lib/db.ts           Supabase calls and offline queue
src/lib/ai.ts           calls the "ai" function
src/data/exercises.json only exercises used in the app
src/data/plans.json     weekly plans
public/exercises/       400 px JPEG images (no WebP tool on this PC)
supabase/schema.sql
supabase/functions/ai/index.ts   one function, four actions

## Offline
- Create row IDs on the phone with crypto.randomUUID().
- Save first to idb-keyval, then upsert to Supabase by ID, so a retry makes no duplicate.
- Send workouts before their sets. Keep an item in the queue until Supabase confirms it.

## Speed
- Load each screen only when opened. Lazy-load images.
- Target: first load JavaScript under 150 KB gzip.
- Resize photos to max 1200 px JPEG before upload.
