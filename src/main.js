import '@fontsource-variable/plus-jakarta-sans';
import './tokens.css';
import './style.css';
import './home.css';
import { cancelListening, cancelPlayback, playText, toggleListening, togglePlayback } from './speech.js';
import { askBrowser, askGeminiAssistant, demoAnswer, samplePrompts, sampleText, sampleTranscript, simpleSteps } from './assistant.js';
import {
  active,
  applySettings,
  geminiVoices,
  getGeminiKey,
  getWisprEndpoint,
  getWisprToken,
  hasEnvGeminiKey,
  hasEnvWisprToken,
  languages,
  modes,
  settings,
  updateSettings,
} from './preferences.js';
import { capturePhotoFromCamera } from './camera.js';
import { processImage } from './vision.js';
import { getActiveLiveSession, isLiveSessionActive, startLiveSession, stopLiveSession } from './live.js';
import { cleanFlowTranscript, isWisprRecording, parseFlowCommand, stopWisprRecording, toggleWisprApiRecording } from './wispr.js';
import { heroHudGraphic, icon } from './svg.js';
import sampleAudio from './assets/sahaay-sample.wav?url';

const app = document.querySelector('#app');

// Add animated background + floating particles (purely decorative, aria-hidden)
if (!document.querySelector('.animated-bg')) {
  const bg = document.createElement('div');
  bg.className = 'animated-bg';
  bg.setAttribute('aria-hidden', 'true');
  document.body.prepend(bg);

  const particles = document.createElement('div');
  particles.className = 'particles';
  particles.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 8; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    particles.appendChild(p);
  }
  document.body.prepend(particles);
}
const sampleImageText = 'LIBRARY HOURS\nMonday to Friday\n9 AM to 6 PM';

const tools = [
  ['voice', 'tool-voice', 'MODULE 01 // VOICE', 'Voice assistant', 'Talk live with Gemini or ask typed and photo questions.', 'mint'],
  ['speech', 'tool-speech', 'MODULE 02 // SPEECH', 'Speech tools', 'Wispr Flow speech-to-text and Gemini text-to-speech.', 'lime'],
  ['image', 'tool-image', 'MODULE 03 // OPTICS', 'Image reader', 'Generate Gemini image descriptions or extract text.', 'sage'],
  ['simplify', 'tool-simplify', 'MODULE 04 // CLARITY', 'Simplify text', 'Turn difficult text into small, clear steps.', 'sand'],
];
const pages = { home: 'Home', voice: 'Voice assistant', tools: 'Tools', speech: 'Speech tools', image: 'Image reader', simplify: 'Simplify text', settings: 'Accessibility settings', setup: 'Make Sahaay yours' };
const state = {
  question: '',
  voice: '',
  spoken: '',
  transcript: '',
  complex: '',
  imagePrompt: '',
  steps: [],
  answer: null,
  previousInteractionId: '',
  pending: false,
  speechTab: '',
  rate: '1',
  attachedFile: null,
  attachedUrl: '',
  liveActive: false,
  liveConnecting: false,
  liveMuted: false,
  liveSpeaking: false,
  liveStatus: '',
  liveTurns: [],
};
let route = '';
let imageFile;
let imageUrl = '';
let imageResult = '';
let imageStatus = '';
let readingImage = false;
let manualImage = false;
let imageJob = 0;

const button = (text, glyph, attributes = '', style = 'button secondary') =>
  `<button type="button" class="${style}" ${attributes}>${glyph ? icon(glyph) : ''}${text}</button>`;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const link = (name, target, glyph, style = 'button secondary') =>
  `<a class="${style}" href="#/${target}">${glyph ? icon(glyph) : ''}${name}</a>`;

function nav() {
  return `<header class="header"><div class="nav-wrap">
    <a class="brand" href="#/home">
      <span class="brand-mark">${icon('brand-logo')}</span>
      <span class="brand-text">Sahaay<span class="brand-ai">AI</span></span>
      <span class="brand-live-dot" aria-hidden="true"></span>
    </a>
    <nav aria-label="Main navigation" class="nav-links">
      ${[['home', 'Home'], ['voice', 'Assistant'], ['tools', 'Tools']].map(([key, label]) =>
    `<a href="#/${key}" ${route === key ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
      <a class="button nav-settings" href="#/settings" ${route === 'settings' ? 'aria-current="page"' : ''}>${icon('settings')}<span>Accessibility</span></a>
    </nav>
  </div></header>`;
}

function shortcuts() {
  return `<div class="tool-grid">${tools.map(([key, glyph, tag, title, description, tint]) =>
    `<a class="tool-card" href="#/${key}"><span class="tool-icon ${tint}">${icon(glyph)}</span><span class="card-tag" aria-hidden="true">${tag}</span><span class="card-title">${title}</span><span class="card-copy">${description}</span><span class="card-arrow" aria-hidden="true">${icon('arrow-right')}</span></a>`).join('')}</div>`;
}

function micButtonLabel(field) {
  if (field === 'transcript') {
    return getWisprToken() ? 'Speak with Wispr Flow' : 'Start microphone';
  }
  return getWisprToken() || settings.flowMode ? 'Flow' : 'Speak';
}

function composer(field) {
  const placeholder = state.attachedUrl
    ? 'Ask about this photo (e.g. "Describe image" or "Read text"), or press Send…'
    : (state.liveActive && field === 'voice'
      ? 'Send a typed message or photo into the active Gemini Live session…'
      : 'Ask Gemini a question or attach a photo…');
  return `<div class="composer-shell">
    ${state.attachedUrl ? `<div class="composer-attachment">
      <img src="${state.attachedUrl}" alt="Attached photo preview">
      <div class="composer-attachment-info">
        <strong>${escapeHtml(state.attachedFile?.name || 'Captured photo')}</strong>
        <span>${state.liveActive && field === 'voice' ? 'Will share with Gemini Live' : 'Will describe with Gemini or extract text'}</span>
      </div>
      ${button('Remove', 'trash-2', 'data-action="clear-attachment"')}
    </div>` : ''}
    <form class="composer" data-form="assistant" data-field="${field}">
      <label class="sr-only" for="${field}">Ask Sahaay</label>
      <textarea id="${field}" data-field="${field}" rows="2" maxlength="4000" ${state.attachedUrl ? '' : 'required'} placeholder="${placeholder}">${escapeHtml(state[field])}</textarea>
      <div class="compose-actions">
        ${button('Photo', 'camera', `data-action="composer-camera" data-target="${field}"`, 'button secondary')}
        <label class="button secondary file-label" title="Upload a photo">${icon('paperclip')}<span>Attach</span><input type="file" id="composer-upload" accept="image/*"></label>
        ${button(micButtonLabel(field), 'mic', `data-action="mic" data-target="${field}"`, 'button mic-button')}
        <button class="button send-button" type="submit" ${state.pending ? 'disabled' : ''}>${icon('arrow-up')} Send</button>
      </div>
    </form>
    <p class="status compose-status" id="mic-status" role="status"></p>
  </div>`;
}

function suggestions(extraClass = '') {
  return `<div class="suggestions${extraClass ? ' ' + extraClass : ''}" role="group" aria-label="Try asking">
    ${[['simplify', 'Simplify a notice'], ['speak', 'Read aloud'], ['image', 'Read a photo']].map(([id, label]) =>
    button(label, '', `data-action="suggest" data-target="${id}"`, 'button chip')).join('')}
  </div>`;
}

function home() {
  return `<section class="hero" aria-labelledby="page-title">
    <div class="hero-decoration" aria-hidden="true">${heroHudGraphic()}</div>
    <div class="hero-content">
      <div class="hero-intro">
        <div class="hero-badge" aria-hidden="true">${icon('core-pulse')} <span>THE FUTURE OF ACCESS</span></div>
        <h1 id="page-title" tabindex="-1">A little help.<br><em>A lot more access.</em></h1>
        <p class="hero-copy">Talk with the Gemini voice assistant, transcribe speech with Wispr Flow, describe photos, or simplify difficult text.</p>
        ${suggestions('hero-float-chips')}
      </div>
      <div class="hero-workspace">
        <div class="hero-card">
          <div class="hero-card-header">
            <span class="hero-card-title">Ask Sahaay</span>
            <span class="hero-card-tag" aria-hidden="true">GEMINI &amp; WISPR</span>
          </div>
          ${composer('question')}
        </div>
      </div>
    </div>
  </section>
  <section class="home-tools" aria-labelledby="tool-title">
    <div class="section-heading"><div><div class="section-kicker" aria-hidden="true">SYSTEM MODULES // 04 ACTIVE</div><h2 id="tool-title">Find the right kind of help</h2></div>
    ${link('Personalize', 'setup', 'accessibility')}</div>
    ${shortcuts()}
  </section>`;
}

function page(title, description, content, kicker = 'SAHAAY // MODULE') {
  return `<div class="page"><a class="back-link" href="#/home">${icon('arrow-left')} Back to home</a>
    <div class="page-heading"><span class="page-kicker" aria-hidden="true">${kicker}</span><h1 id="page-title" tabindex="-1">${title}</h1><p>${description}</p></div>${content}</div>`;
}

function liveTranscriptMarkup() {
  if (!state.liveTurns.length) return '';
  return `<div class="live-transcript" aria-live="polite">
    <p class="output-label">Live conversation transcript</p>
    ${state.liveTurns.map(turn => `
      <div class="transcript-turn ${turn.role === 'user' ? 'is-user' : 'is-assistant'}">
        <span class="transcript-role">${turn.role === 'user' ? 'You' : 'Gemini Live'}</span>
        <p>${escapeHtml(turn.text)}</p>
      </div>
    `).join('')}
  </div>`;
}

function livePanelMarkup() {
  const hasKey = Boolean(getGeminiKey());
  const busy = state.liveConnecting;
  return `<div class="live-card">
    <div class="live-card-head">
      <div>
        <h2>Real-time Gemini Live voice</h2>
        <p class="muted">Have a continuous two-way voice conversation (with barge-in) using <code>gemini-3.8-live</code>.</p>
      </div>
      <div class="actions live-actions">
        ${state.liveActive
    ? `${button(state.liveMuted ? 'Unmute mic' : 'Mute mic', state.liveMuted ? 'mic-off' : 'mic', 'data-action="live-mute"', 'button secondary')}
       ${button('End live voice', 'square', 'data-action="live-stop"', 'button primary')}`
    : button(busy ? 'Connecting…' : 'Start live voice', 'waves', `data-action="live-start" ${busy ? 'disabled' : ''}`, 'button primary')}
      </div>
    </div>
    <p class="status" id="live-status" role="status">${escapeHtml(state.liveStatus || (hasKey ? '' : 'Add a Gemini API key in Accessibility settings (or VITE_GEMINI_API_KEY in .env) to enable Live voice.'))}</p>
    <div id="live-transcript-box">${liveTranscriptMarkup()}</div>
  </div>`;
}

function voicePage() {
  return page('Voice assistant', 'Start a real-time Gemini Live voice session, or dictate/type questions and photo requests below.',
    `<section class="panel">
      ${livePanelMarkup()}
      <div class="voice-divider"><span>Or ask a turn-based question or photo request</span></div>
      ${composer('voice')}${suggestions()}
      <div id="answer" aria-live="polite">${answerMarkup()}</div>
      <p class="muted note">${getGeminiKey() ? 'Text &amp; photo replies use Gemini (gemini-4-hydrogen) and read aloud with Gemini TTS.' : 'Add a Gemini API key in Accessibility settings (or .env) for Gemini AI answers and TTS.'} Dictation uses ${getWisprToken() ? 'Wispr Flow API' : 'browser speech + local Flow Mode'}.</p>
    </section>`,
    'MODULE 01 // VOICE ASSISTANT');
}

function answerMarkup() {
  if (state.pending) return '<p class="status">Asking Gemini…</p>';
  if (!state.answer) return '';
  const { question, text, source, route: target, imageUrl: answerImage } = state.answer;
  return `<div class="output">
    ${answerImage ? `<img class="output-image" src="${answerImage}" alt="Submitted photo">` : ''}
    <p class="output-label">Your request</p><p class="output-text">${escapeHtml(question)}</p>
    <p class="output-label">${escapeHtml(source)}</p><p class="output-text" id="answer-text">${escapeHtml(text)}</p>
    <div class="actions">
      ${target ? link('Open ' + pages[target], target, 'arrow-right') : ''}
      ${audioButtons('answer')}
      ${state.previousInteractionId ? button('New chat', 'rotate-ccw', 'data-action="reset-chat"') : ''}
    </div>
    <p id="audio-status" class="status" role="status"></p>
  </div>`;
}

function audioButtons(target, full = false) {
  const play = button(full ? 'Play' : 'Read aloud', 'play', `data-action="play" data-target="${target}"`, 'button primary');
  return play + button('Repeat', 'rotate-ccw', `data-action="repeat" data-target="${target}"`) +
    button('Pause', 'pause', 'data-action="pause" disabled') +
    button('Stop', 'square', 'data-action="stop" disabled');
}

function speechPage() {
  const preferredTab = active('hearing') && !active('speech') ? 'transcribe' : 'speak';
  const tab = state.speechTab || preferredTab;
  const transcribing = tab === 'transcribe';
  const tabs = preferredTab === 'transcribe' ? ['transcribe', 'speak'] : ['speak', 'transcribe'];
  const hasGemini = Boolean(getGeminiKey());
  const hasWispr = Boolean(getWisprToken());
  return page('Speech tools', 'Convert speech to clean text with Wispr Flow, or turn written words into speech with Gemini TTS.', `
    <section class="panel"><div class="switcher" role="group" aria-label="Speech tool">
      ${tabs.map(key => button(key === 'speak' ? 'Text to speech' : 'Speech to text', key === 'speak' ? 'volume-2' : 'mic',
    `data-action="speech-tab" data-target="${key}" aria-pressed="${tab === key}"`)).join('')}</div>
      ${transcribing ? `
        <label for="transcript">Transcript (Wispr Flow speech-to-text)</label>
        <textarea id="transcript" data-field="transcript" rows="5" placeholder="Spoken words will appear here. You can also type or edit the text.">${escapeHtml(state.transcript)}</textarea>
        <div class="actions">${button(micButtonLabel('transcript'), 'mic', 'data-action="mic" data-target="transcript"', 'button primary')}
        ${button('Try sample transcript', 'text', 'data-action="sample-transcript"')}</div>
        <p class="status" id="mic-status" role="status"></p>
        <p class="muted note">${hasWispr
    ? 'Connected to Wispr Flow API for automatic filler removal, self-corrections, and punctuation.'
    : 'Using browser speech recognition with local Flow Mode cleanup. Add a Wispr Flow token in Accessibility settings (or VITE_WISPR_TOKEN in .env) for Wispr Flow cloud transcription.'}</p>
      ` : `
        <label for="spoken">Text to read aloud</label>
        <textarea id="spoken" data-field="spoken" rows="5" maxlength="4000" placeholder="Type or paste something to read aloud.">${escapeHtml(state.spoken)}</textarea>
        <div class="speech-controls">
          <div class="rate"><label for="rate">Playback speed</label>
            <select id="rate">${[['0.75', 'Slow (0.75×)'], ['1', 'Normal (1×)'], ['1.25', 'Fast (1.25×)']].map(([key, label]) => `<option value="${key}" ${state.rate === key ? 'selected' : ''}>${label}</option>`).join('')}</select>
          </div>
          <div class="rate"><label for="geminiVoice">Gemini TTS voice</label>
            <select id="geminiVoice">${geminiVoices.map(([key, label]) => `<option value="${key}" ${settings.geminiVoice === key ? 'selected' : ''}>${label}</option>`).join('')}</select>
          </div>
        </div>
        <div class="actions">${audioButtons('spoken', true)}${button('Use sample text', 'text', 'data-action="sample-spoken"')}</div>
        <p class="status" id="audio-status" role="status"></p>
        <p class="muted note">${hasGemini
    ? 'Text-to-speech uses Gemini TTS (gemini-3.8-flash-lite-tts) with browser voice fallback. Note: Wispr Flow supports speech-to-text only.'
    : 'Using browser voice synthesis (Wispr Flow supports speech-to-text only). Add a Gemini API key in Accessibility settings for Gemini TTS.'}</p>
        <details class="audio-fallback"><summary>Prerecorded sample</summary>
          <p class="muted">Hear a sample even when live speech playback is unavailable.</p>
          <audio id="sample-audio" controls preload="none" src="${sampleAudio}">Your browser cannot play the recording.</audio></details>
      `}
    </section>`,
    'MODULE 02 // SPEECH SYNTHESIS');
}

function sampleImage() {
  const canvas = document.createElement('canvas');
  canvas.width = 840;
  canvas.height = 280;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f6fbef';
  ctx.fillRect(0, 0, 840, 280);
  ctx.fillStyle = '#1a3428';
  ctx.font = 'bold 58px Arial';
  ctx.fillText('LIBRARY HOURS', 50, 100);
  ctx.font = '40px Arial';
  ctx.fillText('Monday to Friday', 50, 179);
  ctx.fillText('9 AM to 6 PM', 50, 239);
  return canvas.toDataURL();
}

function imagePage() {
  return page('Image reader', 'Take a photo or upload one to generate a Gemini description or extract text aloud.',
    `<section class="panel">
      <div class="image-drop${readingImage ? ' is-scanning' : ''}">
        ${imageUrl ? `<img src="${imageUrl}" alt="Selected image preview"><p>${escapeHtml(imageFile?.name || 'Sample library sign')}</p>` : `${icon('scanner-graphic', 'scanner-emblem')}<p>Take a picture or choose an image to describe what’s in it or read text.</p>`}
        <div class="actions image-actions">
          ${button('Take photo', 'camera', 'data-action="live-camera"', 'button primary')}
          <label class="button secondary file-label">${icon('upload')} Upload image<input type="file" id="upload" accept="image/*"></label>
          <input type="file" id="capture" accept="image/*" capture="environment" class="sr-only" tabindex="-1" aria-hidden="true">
          ${button('Use sample image', 'image', 'data-action="sample-image"')}
        </div>
      </div>
      <div class="actions">
        ${button('Describe image', 'eye', `data-action="describe" ${!imageUrl || readingImage ? 'disabled' : ''}`, 'button primary')}
        ${button('Read text aloud', 'scan-line', `data-action="ocr" ${!imageUrl || readingImage ? 'disabled' : ''}`, 'button secondary')}
        ${button('Enter text manually', 'text', 'data-action="manual-image"')}
        ${imageUrl && !imageFile ? button('Use sample result', '', 'data-action="sample-image-result"') : ''}
      </div>
      ${imageUrl ? `<form class="composer" style="margin-top:.85rem" data-form="image-ask">
        <label class="sr-only" for="imagePrompt">Ask about this image</label>
        <textarea id="imagePrompt" data-field="imagePrompt" rows="1" maxlength="1000" placeholder="Ask Gemini about this photo (e.g. 'What does this sign mean?')…">${escapeHtml(state.imagePrompt)}</textarea>
        <div class="compose-actions">
          ${button(micButtonLabel('imagePrompt'), 'mic', 'data-action="mic" data-target="imagePrompt"', 'button mic-button')}
          <button class="button send-button" type="submit" ${readingImage ? 'disabled' : ''}>${icon('arrow-up')} Ask</button>
        </div>
      </form><p class="status" id="mic-status" role="status"></p>` : ''}
      <p class="status" id="image-status" role="status">${escapeHtml(imageStatus)}</p>
      ${imageResult || manualImage ? `<label for="extracted">${manualImage ? 'Image text' : 'Result'}</label><textarea id="extracted" rows="4" placeholder="Type the words from the image.">${escapeHtml(imageResult)}</textarea><div class="actions">${audioButtons('extracted')}</div><p class="status" id="audio-status" role="status"></p>` : ''}
      <p class="muted note">Image descriptions use Gemini (gemini-4-hydrogen) when configured, with local OCR &amp; visual summary fallback. Voice prompts use ${getWisprToken() ? 'Wispr Flow' : 'local Flow Mode'}.</p>
    </section>`,
    'MODULE 03 // OPTICAL READER');
}

function simplifyPage() {
  return page('Simplify text', 'Paste a notice or instructions to break them into smaller steps.',
    `<section class="panel"><form data-form="simplify">
      <label for="complex">Text to simplify</label>
      <textarea id="complex" data-field="complex" rows="5" maxlength="8000" required placeholder="Paste instructions or a notice here.">${escapeHtml(state.complex)}</textarea>
      <div class="actions"><button type="submit" class="button primary">${icon('text')} Make it simpler</button>
      ${button('Use sample text', 'text', 'data-action="sample-complex"')}</div></form>
      <div id="simple-output" aria-live="polite"></div>
      <p class="muted note">This local demo splits sentences and replaces common difficult words. Check the result against the original.</p>
    </section>`,
    'MODULE 04 // TEXT CLARITY');
}

function settingsPage(setup) {
  const envGemini = hasEnvGeminiKey();
  const envWispr = hasEnvWisprToken();
  return page(setup ? 'Make Sahaay yours' : 'Accessibility settings', 'Choose any combination of preferences. Changes take effect as you make them.', `
    <section class="panel settings-panel">
      <fieldset><legend>Accessibility preferences</legend><div class="preferences">
        ${modes.map(([id, glyph, title, description]) => `<label class="preference"><span class="tool-icon mint">${icon(glyph)}</span><span><strong id="preference-${id}">${title}</strong><span class="muted" id="description-${id}">${description}</span></span>
          <input type="checkbox" name="mode" value="${id}" aria-labelledby="preference-${id}" aria-describedby="description-${id}" ${active(id) ? 'checked' : ''}></label>`).join('')}
      </div></fieldset>
      <fieldset><legend>Display and language</legend><div class="setting-grid">
        <label for="language">Speech language<select id="language">
          ${languages.map(([key, label]) =>
    `<option value="${key}" ${settings.language === key ? 'selected' : ''}>${label}</option>`).join('')}
        </select></label>
        <label for="size">Text size<select id="size">
          ${[['default', 'Default'], ['large', 'Large'], ['extra', 'Extra large']].map(([key, label]) =>
    `<option value="${key}" ${settings.size === key ? 'selected' : ''}>${label}</option>`).join('')}
        </select></label>
        <label for="geminiVoice">Gemini voice<select id="geminiVoice">
          ${geminiVoices.map(([key, label]) =>
    `<option value="${key}" ${settings.geminiVoice === key ? 'selected' : ''}>${label}</option>`).join('')}
        </select></label>
      </div>
      <div class="actions"><label class="contrast"><input id="contrast" type="checkbox" ${settings.contrast ? 'checked' : ''}> High contrast</label></div>
      <p class="muted note">The interface is in English. Gemini TTS and Live voice support 100+ languages automatically.</p></fieldset>
      <fieldset><legend>Gemini AI &amp; Wispr Flow</legend>
        <div class="preferences">
          <label class="preference"><span class="tool-icon mint">${icon('wand-sparkles')}</span><span><strong>Wispr Flow smart dictation</strong><span class="muted">Clean filler words, resolve self-corrections, and run voice commands like “take a photo” or “describe this image”.</span></span>
            <input type="checkbox" id="flowMode" ${settings.flowMode ? 'checked' : ''}></label>
          <label class="preference"><span class="tool-icon sage">${icon('volume-2')}</span><span><strong>Auto-read image results aloud</strong><span class="muted">Automatically speak extracted text or Gemini image descriptions.</span></span>
            <input type="checkbox" id="autoSpeakImages" ${settings.autoSpeakImages ? 'checked' : ''}></label>
        </div>
        <div class="setting-inputs">
          <label for="geminiKey">Gemini API Key (for Voice Assistant, Image Descriptions &amp; TTS)
            <input type="password" id="geminiKey" value="${escapeHtml(settings.geminiKey)}" placeholder="${envGemini ? 'Loaded from VITE_GEMINI_API_KEY (.env) — enter to override' : 'AIza… (or set VITE_GEMINI_API_KEY in .env)'}" autocomplete="off">
            ${envGemini ? '<span class="muted setting-hint">A Gemini key is active from your Vite environment (.env).</span>' : ''}
          </label>
          <label for="wisprToken">Wispr Flow API Token / Client JWT (for Speech-to-Text)
            <input type="password" id="wisprToken" value="${escapeHtml(settings.wisprToken)}" placeholder="${envWispr ? 'Loaded from VITE_WISPR_TOKEN (.env) — enter to override' : 'Leave blank to use browser speech + local Flow Mode'}" autocomplete="off">
            ${envWispr ? '<span class="muted setting-hint">A Wispr Flow token is active from your Vite environment (.env).</span>' : ''}
          </label>
          <label for="wisprEndpoint">Wispr Flow Endpoint URL (optional)
            <input type="url" id="wisprEndpoint" value="${escapeHtml(settings.wisprEndpoint)}" placeholder="Default: Wispr Flow /api (API key) or /client_api (JWT)" autocomplete="off">
          </label>
        </div>
      </fieldset>
      <div class="actions">${link('Done', 'home', 'check', 'button primary')}</div>
    </section>`,
    'SYSTEM // ACCESSIBILITY MATRIX');
}

function render(focus = false) {
  const views = {
    home, voice: voicePage, tools: () => page('Tools', 'Choose how you’d like to interact.', shortcuts(), 'SYSTEM // TOOL MATRIX'),
    speech: speechPage, image: imagePage, simplify: simplifyPage,
    settings: () => settingsPage(false), setup: () => settingsPage(true),
  };
  app.innerHTML = `${nav()}<main class="main" id="main" tabindex="-1">${views[route]()}</main>
    <footer><span class="footer-brand">${icon('brand-logo')} Sahaay AI</span><span class="footer-meta">GEMINI &amp; WISPR ACCESSIBILITY CORE · BUILT WITH CARE</span></footer>`;
  document.title = route === 'home' ? 'Sahaay AI — Accessibility Companion' : pages[route] + ' | Sahaay AI';
  if (route === 'simplify') renderSteps();
  if (focus) {
    window.scrollTo(0, 0);
    document.querySelector('#page-title').focus({ preventScroll: true });
  }
}

function renderSteps() {
  const output = document.querySelector('#simple-output');
  if (!state.steps.length || !output) return;
  output.innerHTML = `<div class="output"><p class="output-label">Simplified steps</p><ol class="steps">${state.steps.map(line => '<li>' + escapeHtml(line) + '</li>').join('')}</ol>
    <div class="actions">${audioButtons('steps')}</div><p class="status" id="audio-status" role="status"></p></div>`;
}

function renderLiveCard() {
  if (route !== 'voice') return;
  const existingCard = document.querySelector('.live-card');
  if (!existingCard) return;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = livePanelMarkup();
  existingCard.replaceWith(wrapper.firstElementChild);
  const transcriptBox = document.querySelector('.live-transcript');
  if (transcriptBox) transcriptBox.scrollTop = transcriptBox.scrollHeight;
}

function navigate() {
  const next = location.hash.startsWith('#/') ? location.hash.slice(2) : 'home';
  const current = Object.hasOwn(pages, next) ? next : 'home';
  if (route === current) return;
  const focus = Boolean(route);
  stopRecognition();
  stopPlayback();
  if (route === 'voice' && current !== 'voice' && isLiveSessionActive()) {
    stopLiveSession();
    state.liveActive = false;
    state.liveConnecting = false;
    state.liveMuted = false;
    state.liveSpeaking = false;
  }
  route = current;
  render(focus);
}
window.addEventListener('hashchange', navigate);
applySettings();
navigate();

function status(id, message) {
  const element = document.getElementById(id);
  if (element) element.textContent = message;
}
function setField(field, value) {
  state[field] = value;
  const input = document.getElementById(field);
  if (input) input.value = value;
}
function micState(listening, activeField) {
  const mic = activeField
    ? document.querySelector(`[data-action="mic"][data-target="${activeField}"]`)
    : document.querySelector('[data-action="mic"]');
  if (!mic) return;
  const ready = micButtonLabel(mic.dataset.target);
  mic.dataset.listening = String(listening);
  mic.innerHTML = icon(listening ? 'square' : 'mic') + (listening ? 'Stop' : ready);
}
function stopRecognition() {
  cancelListening();
  if (isWisprRecording()) stopWisprRecording();
  micState(false);
}

function appendDictatedText(existing, addition) {
  const prev = String(existing || '').trim();
  const next = String(addition || '').trim();
  if (!prev) return next;
  if (!next) return prev;
  return `${prev} ${next}`;
}

function handleFlowTranscript(field, rawText, source, existingBefore = '') {
  const cleaned = settings.flowMode && source !== 'wispr-api' ? cleanFlowTranscript(rawText) : rawText.trim();
  if (!cleaned) return;

  const cmd = settings.flowMode ? parseFlowCommand(cleaned) : null;
  if (cmd) {
    if (cmd.command === 'camera') {
      if (route === 'image') void openLiveCamera('image');
      else void openLiveCamera('composer', field);
      status('mic-status', 'Wispr Flow command: opening camera…');
      return;
    }
    if (cmd.command === 'stop-audio') {
      stopPlayback();
      status('mic-status', 'Wispr Flow command: stopped playback.');
      return;
    }
    if (cmd.command === 'describe-image') {
      if (route === 'image' && imageUrl) { void readImage('describe'); return; }
      if (state.attachedUrl) {
        setField(field, 'Describe this image');
        document.getElementById(field)?.form?.requestSubmit();
        return;
      }
    }
    if (cmd.command === 'read-image') {
      if (route === 'image' && imageUrl) { void readImage('ocr'); return; }
      if (state.attachedUrl) {
        setField(field, 'Read text in this image');
        document.getElementById(field)?.form?.requestSubmit();
        return;
      }
    }
    if (cmd.command === 'simplify' && route === 'simplify') {
      document.querySelector('[data-form="simplify"]')?.requestSubmit();
      return;
    }
  }

  setField(field, appendDictatedText(existingBefore, cleaned));
  if (field === 'imagePrompt' && imageUrl) {
    void readImage('auto', cleaned);
  }
}

function toggleMic(field) {
  stopPlayback();
  const wisprToken = getWisprToken();
  if (wisprToken) {
    const existingBefore = state[field];
    void toggleWisprApiRecording({
      token: wisprToken,
      endpoint: getWisprEndpoint(),
      language: settings.language,
      beforeText: existingBefore,
      appType: field === 'transcript' ? 'other' : 'ai',
      onResult: (text, source) => handleFlowTranscript(field, text, source, existingBefore),
      onState: (listening, message) => {
        micState(listening, field);
        status('mic-status', message);
      },
    });
    return;
  }
  const initialExisting = state[field].trim();
  let lastCommitted = initialExisting;
  toggleListening({
    language: settings.language,
    continuous: field === 'transcript',
    existing: initialExisting,
    onText: (committed, preview) => {
      lastCommitted = committed;
      state[field] = committed;
      const input = document.getElementById(field);
      if (input) input.value = preview;
    },
    onState: (listening, message) => {
      micState(listening, field);
      status('mic-status', message);
      if (!listening && lastCommitted && lastCommitted !== initialExisting) {
        const newlySpoken = initialExisting ? lastCommitted.slice(initialExisting.length).trim() : lastCommitted;
        if (newlySpoken) handleFlowTranscript(field, newlySpoken, 'local-flow', initialExisting);
      }
    },
  });
}

function appendLiveTurn(role, textChunk, finished) {
  if (role === 'turn') {
    for (const turn of state.liveTurns) turn.open = false;
    renderLiveCard();
    return;
  }
  const chunk = String(textChunk || '');
  if (!chunk) return;
  const last = state.liveTurns[state.liveTurns.length - 1];
  if (last && last.role === role && last.open) {
    last.text += chunk;
    if (finished) last.open = false;
  } else {
    state.liveTurns.push({ role, text: chunk.trimStart(), open: !finished });
  }
  renderLiveCard();
}

async function beginLiveVoice() {
  if (state.liveActive || state.liveConnecting) return;
  stopRecognition();
  stopPlayback();
  state.liveConnecting = true;
  state.liveMuted = false;
  state.liveStatus = 'Connecting to Gemini Live…';
  renderLiveCard();

  try {
    await startLiveSession({
      apiKey: getGeminiKey(),
      voice: settings.geminiVoice,
      simplified: active('cognitive'),
      language: settings.language,
      onStatus: msg => {
        state.liveStatus = msg;
        status('live-status', msg);
      },
      onTranscript: appendLiveTurn,
      onAudioState: speaking => {
        state.liveSpeaking = speaking;
        if (state.liveActive && !state.liveMuted) {
          const msg = speaking
            ? 'Gemini is speaking… (speak anytime to interrupt)'
            : 'Live voice active — speak naturally.';
          state.liveStatus = msg;
          status('live-status', msg);
        }
      },
      onClose: reason => {
        state.liveActive = false;
        state.liveConnecting = false;
        state.liveMuted = false;
        state.liveSpeaking = false;
        state.liveStatus = reason;
        renderLiveCard();
      },
    });
    state.liveActive = true;
    state.liveConnecting = false;
    renderLiveCard();
  } catch (err) {
    state.liveActive = false;
    state.liveConnecting = false;
    state.liveStatus = err.message || 'Could not start Gemini Live.';
    renderLiveCard();
  }
}

function audioState(next, message) {
  const pause = document.querySelector('[data-action="pause"]');
  const stop = document.querySelector('[data-action="stop"]');
  if (pause) {
    pause.disabled = next === 'idle' || next === 'loading';
    pause.innerHTML = next === 'paused' ? icon('play') + 'Resume' : icon('pause') + 'Pause';
  }
  if (stop) stop.disabled = next === 'idle';
  status('audio-status', message);
}
function stopPlayback() {
  cancelPlayback();
  document.querySelector('#sample-audio')?.pause();
  audioState('idle', '');
}
function speak(target) {
  const content = {
    spoken: () => state.spoken,
    answer: () => state.answer?.text,
    steps: () => state.steps.map((line, index) => (index + 1) + '. ' + line).join(' '),
    extracted: () => document.querySelector('#extracted')?.value,
  }[target]?.()?.trim();
  if (!content) {
    status('audio-status', 'Enter some text to read aloud.');
    return;
  }
  stopRecognition();
  stopPlayback();
  const language = target === 'answer' || target === 'steps' ? 'en-IN' : settings.language;
  void playText(content, language, Number(state.rate), audioState, {
    geminiKey: getGeminiKey(),
    voice: settings.geminiVoice,
  });
}

function clearComposerAttachment() {
  if (state.attachedUrl.startsWith('blob:')) URL.revokeObjectURL(state.attachedUrl);
  state.attachedFile = null;
  state.attachedUrl = '';
}
function setComposerAttachment(file) {
  clearComposerAttachment();
  state.attachedFile = file;
  state.attachedUrl = URL.createObjectURL(file);
  render();
  status('mic-status', 'Photo attached. Ask a question or press Send to describe or read it.');
}
async function openLiveCamera(target, field) {
  try {
    const file = await capturePhotoFromCamera();
    if (!file) return;
    if (target === 'image') setImage(file);
    else setComposerAttachment(file);
  } catch {
    const fallback = document.getElementById(target === 'image' ? 'capture' : 'composer-upload');
    if (fallback) fallback.click();
    else status(target === 'image' ? 'image-status' : 'mic-status', 'Camera unavailable. Please upload an image instead.');
  }
  if (field && document.getElementById(field)) document.getElementById(field).focus();
}

async function submitQuestion(form) {
  const field = form.dataset.field;
  const input = document.getElementById(field).value.trim();
  const hasAttachment = Boolean(state.attachedFile || state.attachedUrl);
  if ((!input && !hasAttachment) || state.pending) return;

  const liveSession = field === 'voice' && state.liveActive ? getActiveLiveSession() : null;
  if (liveSession) {
    const attachedSource = state.attachedFile || state.attachedUrl;
    setField(field, '');
    state.attachedFile = null;
    if (state.attachedUrl.startsWith('blob:')) URL.revokeObjectURL(state.attachedUrl);
    state.attachedUrl = '';
    render();
    try {
      if (hasAttachment && attachedSource) {
        await liveSession.sendImage(attachedSource, input || 'Describe what is in this photo.');
        status('mic-status', 'Sent photo to Gemini Live.');
      } else {
        liveSession.sendText(input);
        status('mic-status', 'Sent message to Gemini Live.');
      }
    } catch (err) {
      status('mic-status', `Could not send to Gemini Live: ${err.message}`);
    }
    return;
  }

  const displayQuestion = input || 'Describe or read this photo';
  const attachedSource = state.attachedFile || state.attachedUrl;
  const previewUrl = state.attachedUrl;

  state[field] = '';
  state.voice = '';
  state.attachedFile = null;
  state.attachedUrl = '';
  state.pending = true;

  if (route === 'home') location.hash = '/voice';
  else {
    render();
    document.querySelector('.send-button').disabled = true;
    document.querySelector('#answer').innerHTML = answerMarkup();
  }

  const simplified = active('cognitive');
  const geminiKey = getGeminiKey();

  if (hasAttachment && attachedSource) {
    try {
      const language = languages.find(([code]) => code === settings.language)?.[2];
      const result = await processImage({
        source: attachedSource,
        prompt: input,
        mode: 'auto',
        ocrLanguage: language,
        geminiKey,
        simplified,
        onProgress: msg => status('mic-status', msg),
      });
      state.answer = {
        question: displayQuestion,
        text: result.answer,
        source: result.sourceLabel,
        imageUrl: previewUrl,
      };
    } catch {
      state.answer = {
        question: displayQuestion,
        text: 'Could not read that image. Try a clearer photo or open Image reader.',
        source: 'Image reader',
        route: 'image',
        imageUrl: previewUrl,
      };
    }
  } else {
    let geminiReply = null;
    let geminiError = '';
    if (geminiKey) {
      try {
        geminiReply = await askGeminiAssistant({
          input,
          apiKey: geminiKey,
          simplified,
          language: settings.language,
          previousInteractionId: state.previousInteractionId,
        });
      } catch (err) {
        geminiError = err.message;
      }
    }

    if (geminiReply?.text) {
      state.previousInteractionId = geminiReply.interactionId || state.previousInteractionId;
      state.answer = {
        question: input,
        text: geminiReply.text,
        source: 'Gemini Voice Assistant (gemini-4-hydrogen)',
      };
    } else {
      let browserResponse = null;
      if (!Object.values(samplePrompts).includes(input)) {
        try { browserResponse = await askBrowser(input, simplified); } catch {}
      }
      if (browserResponse) {
        state.answer = { question: input, text: browserResponse, source: 'On-device AI reply' };
      } else {
        const fallback = demoAnswer(input, simplified);
        state.answer = {
          question: input,
          text: geminiError ? `Gemini API error (${geminiError}).\n\n${fallback.text}` : fallback.text,
          route: fallback.route,
          source: geminiError ? 'Fallback reply · Gemini unavailable' : 'Sample reply · Local demo',
        };
      }
    }
  }

  state.pending = false;
  if (route === 'voice') {
    stopPlayback();
    const sendBtn = document.querySelector('.send-button');
    if (sendBtn) sendBtn.disabled = false;
    const answerEl = document.querySelector('#answer');
    if (answerEl) answerEl.innerHTML = answerMarkup();
    if (active('visual') || (hasAttachment && settings.autoSpeakImages)) speak('answer');
  }
}

function refreshImage(selector) {
  if (route !== 'image') return;
  const previousStatus = document.getElementById('image-status');
  stopPlayback();
  render();
  if (previousStatus) {
    document.getElementById('image-status').replaceWith(previousStatus);
    previousStatus.textContent = imageStatus;
  }
  if (selector) document.querySelector(selector)?.focus();
}
function discardImageJob() {
  imageJob += 1;
  readingImage = false;
}
function setImage(file) {
  discardImageJob();
  if (imageUrl.startsWith('blob:')) URL.revokeObjectURL(imageUrl);
  imageFile = file;
  imageUrl = file ? URL.createObjectURL(file) : sampleImage();
  imageResult = '';
  manualImage = false;
  imageStatus = file ? 'Image selected.' : 'Sample library sign loaded.';
  refreshImage('[data-action="describe"]');
}
async function readImage(mode = 'ocr', customPrompt = '') {
  if (!imageUrl || readingImage) return;
  const job = ++imageJob;
  const file = imageFile;
  const source = file || imageUrl;
  readingImage = true;
  imageResult = '';
  manualImage = false;
  imageStatus = mode === 'describe' ? 'Generating image description with Gemini…' : 'Preparing image recognition…';
  refreshImage('[data-action="manual-image"]');
  try {
    const language = file ? languages.find(([code]) => code === settings.language)?.[2] : undefined;
    const result = await processImage({
      source,
      prompt: customPrompt,
      mode,
      ocrLanguage: language,
      geminiKey: getGeminiKey(),
      simplified: active('cognitive'),
      onProgress: msg => {
        if (job === imageJob) status('image-status', msg);
      },
    });
    if (job !== imageJob) return;
    imageResult = result.answer;
    imageStatus = `${result.sourceLabel} ready. You can edit or listen below.`;
  } catch {
    if (job !== imageJob) return;
    if (!file) {
      imageResult = sampleImageText;
      imageStatus = 'Sample output · Image recognition was unavailable.';
    } else {
      manualImage = true;
      imageStatus = 'Image recognition was unavailable. Enter text manually, try another image, or use the sample.';
    }
  } finally {
    if (job === imageJob) {
      const focusManual = document.activeElement?.dataset.action === 'manual-image';
      readingImage = false;
      refreshImage(focusManual ? '[data-action="manual-image"]' : undefined);
      if (imageResult && (settings.autoSpeakImages || active('visual'))) {
        speak('extracted');
      }
    }
  }
}

app.addEventListener('input', event => {
  const { field } = event.target.dataset;
  if (field) state[field] = event.target.value;
  if (event.target.id === 'extracted') imageResult = event.target.value;
});
app.addEventListener('change', event => {
  const control = event.target;
  if (control.name === 'mode') {
    const selected = control.checked
      ? [...new Set([...settings.modes, control.value])]
      : settings.modes.filter(mode => mode !== control.value);
    updateSettings({ modes: selected });
    state.speechTab = '';
  } else if (control.id === 'rate') {
    state.rate = control.value;
    return;
  } else if (control.id === 'contrast' || control.id === 'flowMode' || control.id === 'autoSpeakImages') {
    updateSettings({ [control.id]: control.checked });
  } else if (['wisprToken', 'wisprEndpoint', 'geminiKey'].includes(control.id)) {
    updateSettings({ [control.id]: control.value.trim() });
  } else if (['language', 'size', 'geminiVoice'].includes(control.id)) {
    updateSettings({ [control.id]: control.value });
  } else if (control.id === 'composer-upload') {
    const file = control.files[0];
    if (file && file.size <= 20 * 1024 * 1024 && (!file.type || file.type.startsWith('image/'))) setComposerAttachment(file);
    else if (file) status('mic-status', 'Choose an image smaller than 20 MB.');
    return;
  } else if (['upload', 'capture'].includes(control.id)) {
    const file = control.files[0];
    if (file && file.size <= 20 * 1024 * 1024 && (!file.type || file.type.startsWith('image/'))) setImage(file);
    else if (file) status('image-status', 'Choose an image smaller than 20 MB.');
    return;
  } else return;
});
app.addEventListener('submit', event => {
  const form = event.target;
  event.preventDefault();
  if (form.dataset.form === 'assistant') void submitQuestion(form);
  if (form.dataset.form === 'image-ask') {
    const prompt = state.imagePrompt.trim();
    if (imageUrl) void readImage('auto', prompt);
  }
  if (form.dataset.form === 'simplify') {
    stopPlayback();
    state.steps = simpleSteps(state.complex);
    const output = document.querySelector('#simple-output');
    output.replaceChildren();
    if (state.steps.length) renderSteps();
    else output.textContent = 'Enter a sentence or instructions to simplify.';
  }
});

app.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const { action, target } = control.dataset;
  switch (action) {
    case 'mic': toggleMic(target); break;
    case 'live-start': void beginLiveVoice(); break;
    case 'live-stop': stopLiveSession(); break;
    case 'live-mute': {
      const liveSession = getActiveLiveSession();
      if (liveSession) {
        state.liveMuted = !state.liveMuted;
        liveSession.setMuted(state.liveMuted);
        renderLiveCard();
      }
      break;
    }
    case 'reset-chat':
      state.previousInteractionId = '';
      state.answer = null;
      if (route === 'voice') {
        const answerEl = document.querySelector('#answer');
        if (answerEl) answerEl.innerHTML = '';
      }
      break;
    case 'suggest': {
      const field = route === 'home' ? 'question' : 'voice';
      setField(field, samplePrompts[target]);
      document.getElementById(field).form.requestSubmit();
      break;
    }
    case 'speech-tab':
      stopRecognition();
      stopPlayback();
      state.speechTab = target;
      render();
      document.querySelector('[data-action="speech-tab"][aria-pressed="true"]').focus();
      break;
    case 'play':
    case 'repeat': speak(target); break;
    case 'stop':
      stopPlayback();
      status('audio-status', 'Playback stopped.');
      break;
    case 'pause': togglePlayback(audioState); break;
    case 'sample-spoken': setField('spoken', 'Hello! Welcome to Sahaay AI. You can change the playback speed or repeat this message.'); document.getElementById('spoken').focus(); break;
    case 'sample-transcript': stopRecognition(); setField('transcript', sampleTranscript); status('mic-status', 'Sample transcript loaded.'); document.getElementById('transcript').focus(); break;
    case 'sample-complex': setField('complex', sampleText); document.getElementById('complex').focus(); break;
    case 'sample-image': setImage(); break;
    case 'manual-image':
      discardImageJob();
      manualImage = true;
      imageStatus = 'You can enter or edit the image text below.';
      refreshImage('#extracted');
      break;
    case 'sample-image-result':
      discardImageJob();
      imageResult = sampleImageText;
      manualImage = false;
      imageStatus = 'Sample output loaded.';
      refreshImage('#extracted');
      break;
    case 'ocr': void readImage('ocr'); break;
    case 'describe': void readImage('describe'); break;
    case 'live-camera': void openLiveCamera('image'); break;
    case 'composer-camera': void openLiveCamera('composer', target); break;
    case 'clear-attachment':
      clearComposerAttachment();
      render();
      break;
  }
});
app.addEventListener('play', event => {
  if (event.target.id !== 'sample-audio') return;
  stopRecognition();
  cancelPlayback();
  audioState('idle', 'Playing the prerecorded sample.');
}, true);
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#main').focus();
});
