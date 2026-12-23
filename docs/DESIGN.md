# Design
- Phone layout only, 360 to 480 px wide. Bottom menu. Portrait only. Respect the status bar area.
- Yellow and black theme, as CSS variables in one file:
  background #0A0A0A, card #171717, border #2E2E2E, text #FFFFFF, muted text #B3B3B3,
  main yellow #FFD60A, pressed yellow #E6BF00, error #FF6B6B.
- Yellow buttons always use black text. Use yellow only for main buttons, active menu,
  progress and key numbers. Never put white text on yellow.
- System font, 16 px minimum. Kg and reps numbers 28 px or larger.
- Buttons at least 48 px high. Workout screen must work with one hand.
- Show icon + word, not color alone. Respect reduced-motion setting.
- Every screen has loading, empty, error and offline states.
- Themes: System / Light / Dark on the Profile screen (theme.ts). Light: background #F5F3EC, text #111111,
  yellow-ish text #7A5C00 (yellow #FFD60A stays for buttons and rings; never yellow text on light).
- Style: frosted glass cards and menu, soft shadows, 3D yellow buttons, Outfit font (public/fonts, OFL).
  Rounded cards (22 px), pill buttons, floating bottom menu. Progress as rings (Ring.svelte).
- Setup: one question per screen (gender cards, age, height slider, weight, goal, training, extras).
- Home: date + week strip (dot = trained that day), today's workout card with START TRAINING, calorie ring.
- Workout: exercises on a timeline; the dot turns yellow once a set is logged.
