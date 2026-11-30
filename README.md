# Sahaay AI

A pastel-green, mobile-first accessibility companion for live voice assistance, speech tools, image descriptions, and plain-language support.

## Run or submit

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To build the static `dist` bundle, run `npm run build` and test locally with `npm run preview`. Production deployments should use HTTPS for browser microphone and camera features. [Vite static deployment guide](https://vite.dev/guide/static-deploy)

## API & Supabase Auth configuration

### Supabase Auth (Login, Sign Up, Password Reset & Account Sync)

Sahaay tools and local accessibility preferences are available to visitors without an account. Supabase adds email accounts and preference sync.

1. In a dedicated Sahaay Supabase project, enable the **Email** provider, allow signups, and keep **Confirm email** enabled. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) so confirmation and reset emails can reach users outside the Supabase team.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` for local use (see `.env.example`). Set the same public values in the Vercel production environment and redeploy. Vite bundles these public values into the frontend; keep service-role and secret keys on the server.
3. In **Authentication → URL Configuration**, set **Site URL** to your deployed app URL and allowlist `http://127.0.0.1:5173/?auth=confirm` and `http://127.0.0.1:5173/?auth=recovery` (plus the corresponding deployed URLs) under **Redirect URLs**.
4. Signed-in users sync accessibility preferences under `sahaay_accessibility_v1` and their editable display name under `display_name` in Supabase Auth user metadata (`PUT /auth/v1/user`). Optional AI API keys remain local to `localStorage` / `.env` and are never uploaded to user metadata.

### Gemini & Wispr Flow configuration

Sahaay AI also supports optional runtime keys in **Accessibility settings** (`localStorage`) or Vite environment variables in `.env` (see `.env.example`):

- `VITE_GEMINI_API_KEY`: Powers the **Voice assistant** (`gemini-3.8-live` real-time voice + `gemini-4-hydrogen` Interactions API), **Image descriptions** (`gemini-4-hydrogen`), and **Text-to-speech** (`gemini-3.8-flash-lite-tts`).
- `VITE_WISPR_TOKEN`: Powers **Speech-to-text** via the Wispr Flow Voice Interface API (supports org API keys via `/api` and client JWTs via `/client_api`).
- `VITE_WISPR_ENDPOINT`: Optional custom Wispr Flow endpoint URL override.

> Note: Wispr Flow only provides **Speech-to-Text** (dictation), not Text-to-Speech. Text-to-Speech uses **Gemini TTS (`gemini-3.8-flash-lite-tts`)** when a Gemini API key is configured, falling back to browser `window.speechSynthesis` when offline or unconfigured.

## Demo flow

1. Open any tool as a guest. Where account sign-in is configured, choose **Login** or **Sign Up** to sync preferences, and confirm your email when prompted.
2. Open **Accessibility** (`#/settings`) or **Personalize** (`#/setup`) to configure accessibility preferences (stored on this device as a guest and synced to your Supabase account when signed in) and optional local Gemini / Wispr Flow keys (never uploaded to your account).
3. After signing in, use the profile menu in the header to open **My Profile** (`#/profile`, edit display name) or **Account Settings** (`#/account-settings`, reset password or log out).
4. On **Home** or **Voice assistant** (`#/voice`), click **Start live voice** for a real-time two-way spoken conversation with `gemini-3.8-live`, or type/dictate a question or attach a photo for `gemini-4-hydrogen`.
5. In **Speech tools** (`#/speech`), use **Text to speech** (Gemini TTS with voice & speed controls, plus prerecorded fallback) or switch to **Speech to text** to transcribe with Wispr Flow (or browser speech + local Flow Mode cleanup).
6. In **Image reader** (`#/image`), load the sample sign, upload a photo, or take a camera photo, then choose **Describe image** (Gemini multimodal description with local visual fallback) or **Read text aloud** (local Tesseract OCR).
7. In **Simplify text** (`#/simplify`), load sample text and turn notices into numbered plain-language steps.

## Architecture

| Module | Responsibility |
| --- | --- |
| `src/main.js` | Screens, public tool routes, protected profile/account views, and Live voice panel |
| `src/auth.js`, `src/auth-view.js`, `src/auth.css` | Supabase PKCE auth client, login/signup/password-reset forms, profile menu, and auth styles |
| `src/preferences.js` | Synced account accessibility preferences, local device API keys, and theme attributes |
| `src/gemini.js` | Shared `@google/genai` client factory, error formatting, and base64 helpers |
| `src/live.js` | Real-time bidirectional voice & photo streaming via Gemini Live API (`gemini-3.8-live`) |
| `src/assistant.js` | Gemini Interactions API (`gemini-4-hydrogen`) assistant, on-device AI, and rule-based simplification |
| `src/vision.js` | Gemini image descriptions (`gemini-4-hydrogen`), OCR dispatch, and local visual summary fallback |
| `src/speech.js` | Gemini TTS (`gemini-3.8-flash-lite-tts`) playback, browser `speechSynthesis`, and Web Speech fallback |
| `src/wispr.js` | Wispr Flow REST Speech-to-Text (`/api` & `/client_api`), local Flow Mode cleanup, and voice commands |
| `src/ocr.js` | Lazy-loaded Tesseract worker and bundled English OCR data |
| `src/camera.js` | Modal `getUserMedia` camera capture with front/back camera switching |
| `src/tokens.css`, `src/style.css`, `src/home.css` | Global theme and interaction tokens, shared styles, and home layout |
