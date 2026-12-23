# OneMore

A personal gym app for Android. It tracks workouts, weight, food, water, beer and smoking, and it has an AI coach. It works offline, and all data stays on the phone.

## Screenshots

<p align="center">
  <img src="docs/screenshots/home.jpg" width="19%" alt="Home: today's workout and calories" />
  <img src="docs/screenshots/workout.jpg" width="19%" alt="Workout: exercise with photos, weight and reps" />
  <img src="docs/screenshots/food.jpg" width="19%" alt="Food: photo or text calorie estimate" />
  <img src="docs/screenshots/walk.jpg" width="19%" alt="Walk: live map with your location" />
  <img src="docs/screenshots/run.jpg" width="19%" alt="Run: goal, place search and route to a pin" />
</p>

## Features

- **Workouts:** a weekly plan for your goal, sets and reps logging, a rest timer, exercise swaps and a summary with sweat loss and personal bests.
- **Home:** a week strip, calorie / protein / water rings and today's plan.
- **Food and water:** log meals and water. The AI estimates calories from a photo or text, and gives diet tips.
- **Walk & run:** GPS tracking with the screen off, live map, run goals, place search, tap-to-pin and walking routes A→B.
- **Gym machines:** take a photo and the AI explains the machine and how to use it.
- **Languages:** English and 12 Indian languages; AI answers in your language.
- **Weight:** log by hand or read it from a photo of the scale. Progress charts show weight, calories and best lifts.
- **Beer and smoking:** a daily effect scale and a 7-day view.
- **AI coach:** chat and plan suggestions. Every AI answer is shown to you before anything is saved.
- **Look:** light, dark or system theme, a glass style and line icons.

All targets (calories, protein, water, BMI) are calculated in normal code in `src/lib/calc.ts`. The AI never calculates them.

## Tech

Svelte 5, Vite, TypeScript, plain CSS, Capacitor (Android), idb-keyval (storage on the phone), and a Supabase Edge Function for AI. The AI can be Gemini, Claude or OpenAI.

## Setup

1. Install Node.js 20+ and Android Studio.
2. Install and set up the environment:
   ```sh
   npm install
   cp .env.example .env   # add your Supabase URL and publishable key
   ```
3. Run it:
   ```sh
   npm run dev      # in the browser
   npm test         # unit tests
   ```

AI setup (Supabase project, AI key, deploy): see [docs/AI-SETUP.md](docs/AI-SETUP.md).

### Maps

The live map uses MapLibre GL with free OpenFreeMap tiles. Walking routes and place search use free OpenStreetMap services (FOSSGIS routing and Nominatim). No key or card needed.

## Build the APK

```sh
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

More details are in [docs/DEPLOY.md](docs/DEPLOY.md).

## Security

- AI keys live only in Supabase secrets. They are never in the app or in this repo.
- `.env`, keystores and build output are git-ignored.
- Database tables use row-level security ([supabase/schema.sql](supabase/schema.sql)).

## Project layout

```
src/screens/     app pages
src/components/  shared UI
src/lib/         calc, storage, AI client, plans
supabase/        database schema and AI edge function
docs/            product, design and safety notes
```

## Credits

- Exercise images: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain).
- Icons: [Material Symbols](https://fonts.google.com/icons) (Apache 2.0).
- Font: [Outfit](https://fonts.google.com/specimen/Outfit) (OFL).
