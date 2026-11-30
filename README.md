# Sahaay AI

A pastel-green, mobile-first accessibility companion for live voice assistance, speech tools, image descriptions, and plain-language support.

## Run or submit

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To build the static `dist` bundle, run `npm run build` and test locally with `npm run preview`. Production deployments should use HTTPS for browser microphone and camera features. [Vite static deployment guide](https://vite.dev/guide/static-deploy)

## API configuration

Sahaay AI works in static mode with optional runtime keys in **Accessibility settings** (`localStorage`) or Vite environment variables in `.env` (see `.env.example`):

- `VITE_GEMINI_API_KEY`: Powers the **Voice assistant** (`gemini-3.8-live` real-time voice + `gemini-4-hydrogen` Interactions API), **Image descriptions** (`gemini-4-hydrogen`), and **Text-to-speech** (`gemini-3.8-flash-lite-tts`).
- `VITE_WISPR_TOKEN`: Powers **Speech-to-text** via the Wispr Flow Voice Interface API (supports org API keys via `/api` and client JWTs via `/client_api`).
- `VITE_WISPR_ENDPOINT`: Optional custom Wispr Flow endpoint URL override.

> Note: Wispr Flow only provides **Speech-to-Text** (dictation), not Text-to-Speech. Text-to-Speech uses **Gemini TTS (`gemini-3.8-flash-lite-tts`)** when a Gemini API key is configured, falling back to browser `window.speechSynthesis` when offline or unconfigured.

## Demo flow

1. Open **Accessibility** (`#/settings`) or **Personalize** (`#/setup`) to configure accessibility preferences and optional Gemini / Wispr Flow keys (or copy `.env.example` to `.env` for local Vite development).
2. On **Home** or **Voice assistant** (`#/voice`), click **Start live voice** for a real-time two-way spoken conversation with `gemini-3.8-live`, or type/dictate a question or attach a photo for `gemini-4-hydrogen`.
3. In **Speech tools** (`#/speech`), use **Text to speech** (Gemini TTS with voice & speed controls, plus prerecorded fallback) or switch to **Speech to text** to transcribe with Wispr Flow (or browser speech + local Flow Mode cleanup).
4. In **Image reader** (`#/image`), load the sample sign, upload a photo, or take a camera photo, then choose **Describe image** (Gemini multimodal description with local visual fallback) or **Read text aloud** (local Tesseract OCR).
5. In **Simplify text** (`#/simplify`), load sample text and turn notices into numbered plain-language steps.

## Architecture

| Module | Responsibility |
| --- | --- |
| `src/main.js` | Screens, navigation, page input/output state, Live voice panel |
| `src/preferences.js` | Validated `localStorage` settings, `.env` key fallback, and theme attributes |
| `src/gemini.js` | Shared `@google/genai` client factory, error formatting, and base64 helpers |
| `src/live.js` | Real-time bidirectional voice & photo streaming via Gemini Live API (`gemini-3.8-live`) |
| `src/assistant.js` | Gemini Interactions API (`gemini-4-hydrogen`) assistant, on-device AI, and rule-based simplification |
| `src/vision.js` | Gemini image descriptions (`gemini-4-hydrogen`), OCR dispatch, and local visual summary fallback |
| `src/speech.js` | Gemini TTS (`gemini-3.8-flash-lite-tts`) playback, browser `speechSynthesis`, and Web Speech fallback |
| `src/wispr.js` | Wispr Flow REST Speech-to-Text (`/api` & `/client_api`), local Flow Mode cleanup, and voice commands |
| `src/ocr.js` | Lazy-loaded Tesseract worker and bundled English OCR data |
| `src/camera.js` | Modal `getUserMedia` camera capture with front/back camera switching |
| `src/tokens.css`, `src/style.css`, `src/home.css` | Global theme and interaction tokens, shared styles, and home layout |
