# Deploy (Android APK only)
1. Create a Supabase project and run supabase/schema.sql
2. Set secrets ANTHROPIC_API_KEY and CLAUDE_MODEL, then deploy the "ai" function
3. npm run build
4. npx cap sync android
5. In the android folder: gradlew.bat assembleDebug (macOS/Linux: ./gradlew assembleDebug)
6. APK: android/app/build/outputs/apk/debug/app-debug.apk
7. Test on a real phone, then create a signed release APK
8. Back up the signing key. Never commit the key or .env to git.
