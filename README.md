# Sahaay AI

A pastel-green, mobile-first accessibility companion for voice, text, and images.

## Run or submit

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For submission, run `npm run build` and serve the generated `dist` directory on a static host. Use `npm run preview` to test the production build locally. Production deployments should use HTTPS for browser device features. [Vite static deployment guide](https://vite.dev/guide/static-deploy)

## Demo flow

1. Open **Personalize** and enable any combination of accessibility preferences. Try larger text or high contrast.
2. On **Home**, choose **Simplify a notice** to see a labeled sample reply. Follow the link to **Simplify text**, load the example, and get numbered steps.
3. In **Speech tools**, load sample text and try **Play**, **Repeat**, and speed adjustment. Expand **Prerecorded sample** if the device has no working voice. Switch to **Speech to text** for microphone input or **Try sample transcript**.
4. In **Image reader**, load the sample sign or select a photo and choose **Extract text**. If OCR is unavailable, choose **Enter text manually** or load the sample sign and choose **Use sample result**.

## Architecture

The build serves static files. There is no application server, account, database, or API key.

| Module | Responsibility |
| --- | --- |
| `src/main.js` | Screens, navigation, page input and output state |
| `src/preferences.js` | Validated browser storage, accessibility preferences, and document theme attributes |
| `src/speech.js` | Browser speech recognition and playback, including device errors |
| `src/assistant.js` | Optional on-device AI, labeled sample replies, and rule-based English simplification |
| `src/ocr.js` | Lazy-loaded Tesseract worker and bundled English data |
| `src/tokens.css`, `src/style.css`, `src/home.css` | Global theme and interaction tokens, shared styles, and the home layout |

Speech recognition may use your browser provider’s online service. Playback uses the voices available on the device. OCR processes images in the browser. Hindi, Tamil, and Telugu OCR may fetch additional language files. The interface and rule-based simplification are in English. [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) · [Tesseract.js](https://github.com/naptha/tesseract.js)

## UI review checklist

The prototype review covered 25 checks, grouped below. These checks are a design and implementation review rather than a WCAG conformance claim. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [USWDS button guidance](https://designsystem.digital.gov/components/buttons/) · [Design patterns reviewed](https://slopfix.getbags.app/checklist)

| Area | Checks |
| --- | --- |
| Visual design | 1. Reference-led pastel palette. 2. One soft gradient behind the workspace. 3. Solid headline colors. 4. Readable geometric typography. 5. Tool-led layout. |
| Icons and copy | 6. No emoji controls. 7. Consistent line icons. 8. Action labels visible alongside icons. 9. Task-specific descriptions. 10. No decorative badges, fake metrics, or invented endorsements. |
| Interaction | 11. Native buttons and links. 12. Proper field labels. 13. Visible active navigation and speech mode. 14. Clear disabled controls. 15. Understandable empty, loading, error, and success states. |
| Accessibility | 16. Keyboard and skip link. 17. Visible focus. 18. 44px minimum primary button targets. 19. High contrast and larger text. 20. Mobile reflow and live status announcements. |
| Demo resilience | 21. Labeled sample replies. 22. Prerecorded audio. 23. Editable sample transcript. 24. Manual and sample image text. 25. Local English OCR and rules-based simplification. |
