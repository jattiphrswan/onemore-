# Login setup (Supabase dashboard, once)
App code is done. These switches live in your Supabase project. Supabase sends you to Google,
Microsoft and Facebook; their keys stay in Supabase, never in the app.

## 1. Redirect URL (needed for email links and Google, Microsoft, Facebook)
Authentication → URL Configuration → Redirect URLs → add:
```
com.mygymapp.app://login-callback
```

## 2. Email links
The default emails have a link. Open the email **on the phone with the app** and tap it: the app
opens and finishes the step (confirm account, sign in, or set a new password). This needs the
redirect URL from step 1, or the link opens a broken localhost page.

Optional: codes too. Supabase lets you edit email templates only after you add your own SMTP
(Authentication → Emails → SMTP Settings, e.g. a free Brevo account). Then add `{{ .Token }}` to
"Confirm signup", "Magic link" and "Reset password", and the app's code box works as well.
The free built-in sender sends only a few emails per hour.

## 3. Google
1. console.cloud.google.com → APIs & Services → Credentials → Create credentials →
   OAuth client ID → type **Web application**.
2. Authorised redirect URI: `https://<your project ref>.supabase.co/auth/v1/callback`
3. Supabase → Authentication → Sign In / Providers → Google → turn on, paste Client ID and Secret.

## 4. Microsoft (Azure)
1. portal.azure.com → Microsoft Entra ID → App registrations → New registration.
   Accounts: "Any Entra ID tenant + personal Microsoft accounts".
   Redirect URI (Web): `https://<your project ref>.supabase.co/auth/v1/callback`
2. Certificates & secrets → New client secret → copy the **Value**.
3. Supabase → Providers → Azure → turn on, paste Application (client) ID and the secret value.
   Leave Azure Tenant URL empty.

## 5. Facebook
1. developers.facebook.com → My Apps → Create app → "Authenticate and request data from users
   with Facebook Login".
2. Facebook Login → Settings → Valid OAuth Redirect URIs:
   `https://<your project ref>.supabase.co/auth/v1/callback`
3. App settings → Basic: copy App ID and App Secret. Use cases → add the `email` permission.
4. Supabase → Providers → Facebook → turn on, paste them. The app must be switched to Live mode
   for people other than you.

## How the app uses it
- Sign in: email + password, or Continue with Google / Microsoft / Facebook. The first time you
  use Google, Microsoft or Facebook, it creates your account.
- New account: email + password + confirm password, then the emailed code.
- Forgot password: email → code → new password + confirm.
- "Email me a sign-in code": sign in with no password.
- The eye button shows or hides the password. Profile → Sign out.
- Workouts, food and weight stay saved on the phone, not in the account.
