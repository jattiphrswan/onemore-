# Turn on AI (free with Gemini)
The app works without AI. Do this once to turn it on. All AI keys stay in Supabase secrets, never in the app.

## 1. Free Supabase project
1. Sign up at supabase.com and create a project (free plan, no card).
2. SQL Editor → paste all of `supabase/schema.sql` → Run.
3. Authentication → Sign In / Providers → turn on **Anonymous sign-ins**.
4. Project Settings → API: copy the Project URL and the anon key into `.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```

## 2. Get an AI key
| Company | Where | Cost | AI_PROVIDER | AI_MODEL |
|---|---|---|---|---|
| Google Gemini | aistudio.google.com → Get API key | Free tier | `gemini` | optional (default `gemini-3.5-flash-lite`) |
| Anthropic Claude | console.anthropic.com → API keys | Pay per use | `claude` | optional (default `claude-sonnet-5-5`) |
| OpenAI (ChatGPT) | platform.openai.com → API keys | Pay per use | `openai` | required, e.g. a current GPT model name |

## 3. Put the key in Supabase and deploy (run in d:\mygymapp)
```
npx supabase login
npx supabase link --project-ref <your project ref>
npx supabase secrets set AI_PROVIDER=gemini AI_API_KEY=<your key>
npx supabase functions deploy ai --no-verify-jwt
```
The project ref is the `xxxx` part of your Project URL. `--no-verify-jwt` is needed with the new Supabase keys; the function checks the user itself.

## 4. Rebuild the APK
Tell Claude Code "build the APK", or run `npm run build` and `npx cap sync android`, then build in Android Studio.

## Switch to another AI later
Only change the secrets and the change is live at once. No new APK is needed:
```
npx supabase secrets set AI_PROVIDER=claude AI_API_KEY=<claude key>
```
To go back to Gemini, set `AI_PROVIDER=gemini` and your Gemini key again.

## Notes
- Free Gemini: Google may use free-tier prompts and photos to improve its products. Paid keys do not.
- Free Supabase projects pause after 7 days without use. Open the dashboard and press Restore.
- The app allows 50 AI calls per day.
