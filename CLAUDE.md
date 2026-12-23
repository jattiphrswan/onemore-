# MyGymApp: rules for Claude Code
Personal gym app: Android APK only. Read the matching file in docs/ before each task.

## Stack
Svelte 5 + Vite + TypeScript, plain CSS, Supabase, Capacitor (Android).

## Less code rules
- Write the smallest clear code that works. No unused options or "for later" code.
- Allowed packages: svelte, vite, typescript, vitest, @supabase/supabase-js, idb-keyval,
  Capacitor. Ask before adding any other.
- No UI library, chart library, state library or router library. Use CSS, SVG, Svelte state, hash routes.
- Reuse one component for similar things. Keep most files under 150 lines.
- Do not remove security, error messages, tests or accessibility to save lines.

## Always
- Math is normal code in src/lib/calc.ts. Never ask AI to calculate targets.
- Claude API key stays only in Supabase secrets.
- Every AI result is shown to the user for approval before saving.
- Work on one phase at a time. Run the full tests and build once, at the end of the phase, then stop.

## Fixing errors and saving tokens
- Fix only the reported error. Do not restart, rebuild or rewrite the project.
- Start from the file and line in the error. Search for the exact name; open only the files needed.
- Find the real cause, then make the smallest edit. Do not rewrite whole files.
- Do not refactor, rename, restyle or upgrade packages during a fix.
- After a fix, run only the related test or check. Run everything only at the end of a phase.
- Shorten long output: show only the error lines.
- If two tries fail, stop. Tell me the cause and what you need.
- Do not hide an error by deleting tests, turning off checks or using empty catch blocks.
- Do not re-read files that are already in context and unchanged. Read only the docs file the task needs.
- Reply in 3 lines or fewer: cause, file changed, check result.
