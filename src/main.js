import '@fontsource-variable/plus-jakarta-sans';
import './tokens.css';
import './style.css';
import './home.css';
import { cancelListening, cancelPlayback, playText, toggleListening, togglePlayback } from './speech.js';
import { askBrowser, demoAnswer, samplePrompts, sampleText, sampleTranscript, simpleSteps } from './assistant.js';
import { active, applySettings, languages, modes, settings, updateSettings } from './preferences.js';
import sampleAudio from './assets/sahaay-sample.wav?url';

const icons = import.meta.glob('/node_modules/lucide-static/icons/{accessibility,arrow-down,arrow-left,arrow-right,arrow-up,check,chevron-right,ear,eye,globe,image,keyboard,leaf,menu,mic,pause,play,rotate-ccw,settings,scan-line,sparkles,square,text,upload,volume-2,waves,x,camera}.svg', { query: '?raw', import: 'default', eager: true });
const icon = name => (icons['/node_modules/lucide-static/icons/' + name + '.svg'] || '').replace('<svg', '<svg aria-hidden="true" focusable="false"');
const app = document.querySelector('#app');
const sampleImageText = 'LIBRARY HOURS\nMonday to Friday\n9 AM to 6 PM';

const tools = [
  ['voice', 'mic', 'Voice assistant', 'Ask a question out loud or type it instead.', 'mint'],
  ['speech', 'waves', 'Speech tools', 'Turn text into speech or speech into text.', 'lime'],
  ['image', 'scan-line', 'Image reader', 'Extract readable text from a photo.', 'sage'],
  ['simplify', 'text', 'Simplify text', 'Turn difficult text into small, clear steps.', 'sand'],
];
const pages = { home: 'Home', voice: 'Voice assistant', tools: 'Tools', speech: 'Speech tools', image: 'Image reader', simplify: 'Simplify text', settings: 'Accessibility settings', setup: 'Make Sahaay yours' };
const state = { question: '', voice: '', spoken: '', transcript: '', complex: '', steps: [], answer: null, pending: false, speechTab: '', rate: '1' };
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
    <a class="brand" href="#/home"><span class="brand-mark">${icon('leaf')}</span><span>Sahaay<span class="brand-ai"> AI</span></span></a>
    <nav aria-label="Main navigation" class="nav-links">
      ${[['home', 'Home'], ['voice', 'Assistant'], ['tools', 'Tools']].map(([key, label]) =>
    `<a href="#/${key}" ${route === key ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
      <a class="button nav-settings" href="#/settings" ${route === 'settings' ? 'aria-current="page"' : ''}>${icon('settings')}<span>Accessibility</span></a>
    </nav>
  </div></header>`;
}

function shortcuts() {
  return `<div class="tool-grid">${tools.map(([key, glyph, title, description, tint]) =>
    `<a class="tool-card" href="#/${key}"><span class="tool-icon ${tint}">${icon(glyph)}</span><span class="card-title">${title}</span><span class="card-copy">${description}</span></a>`).join('')}</div>`;
}

function composer(field) {
  return `<form class="composer" data-form="assistant" data-field="${field}">
    <label class="sr-only" for="${field}">Ask Sahaay</label>
    <textarea id="${field}" data-field="${field}" rows="2" maxlength="4000" required placeholder="Ask a question…">${escapeHtml(state[field])}</textarea>
    <div class="compose-actions">
      ${button('Speak', 'mic', `data-action="mic" data-target="${field}"`, 'button mic-button')}
      <button class="button send-button" type="submit" ${state.pending ? 'disabled' : ''}>${icon('arrow-up')} Send</button>
    </div>
  </form><p class="status compose-status" id="mic-status" role="status"></p>`;
}

function suggestions() {
  return `<div class="suggestions" role="group" aria-label="Try asking">
    ${[['simplify', 'Simplify a notice'], ['speak', 'Read aloud'], ['image', 'Read a photo']].map(([id, label]) =>
    button(label, '', `data-action="suggest" data-target="${id}"`, 'button chip')).join('')}
  </div>`;
}

function home() {
  return `<section class="hero" aria-labelledby="page-title">
    <div class="hero-decoration" aria-hidden="true"></div>
    <div class="hero-content">
      <div class="hero-intro">
        <h1 id="page-title" tabindex="-1">A little help.<br><em>A lot more access.</em></h1>
        <p class="hero-copy">Read text aloud, turn speech into text, or make a difficult notice easier to follow.</p>
      </div>
      <div class="hero-workspace">${composer('question')}${suggestions()}</div>
    </div>
  </section>
  <section class="home-tools" aria-labelledby="tool-title">
    <div class="section-heading"><h2 id="tool-title">Find the right kind of help</h2>
    ${link('Personalize', 'setup', 'accessibility')}</div>
    ${shortcuts()}
  </section>`;
}

function page(title, description, content) {
  return `<div class="page"><a class="back-link" href="#/home">${icon('arrow-left')} Back to home</a>
    <div class="page-heading"><h1 id="page-title" tabindex="-1">${title}</h1><p>${description}</p></div>${content}</div>`;
}
function voicePage() {
  return page('Voice assistant', 'Speak or type a question, then read or listen to the reply.',
    `<section class="panel">${composer('voice')}${suggestions()}
    <div id="answer" aria-live="polite">${answerMarkup()}</div>
    <p class="muted note">Microphone recognition may use your browser’s online speech service.</p></section>`);
}
function answerMarkup() {
  if (state.pending) return '<p class="status">Preparing a reply…</p>';
  if (!state.answer) return '';
  const { question, text, source, route: target } = state.answer;
  return `<div class="output">
    <p class="output-label">Your question</p><p class="output-text">${escapeHtml(question)}</p>
    <p class="output-label">${source}</p><p class="output-text" id="answer-text">${escapeHtml(text)}</p>
    <div class="actions">${target ? link('Open ' + pages[target], target, 'arrow-right') : ''}${audioButtons('answer')}</div>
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
  return page('Speech tools', 'Read written words aloud or turn speech into editable text.', `
    <section class="panel"><div class="switcher" role="group" aria-label="Speech tool">
      ${tabs.map(key => button(key === 'speak' ? 'Text to speech' : 'Speech to text', key === 'speak' ? 'volume-2' : 'mic',
    `data-action="speech-tab" data-target="${key}" aria-pressed="${tab === key}"`)).join('')}</div>
      ${transcribing ? `
        <label for="transcript">Transcript</label>
        <textarea id="transcript" data-field="transcript" rows="5" placeholder="Spoken words will appear here. You can also type or edit the text.">${escapeHtml(state.transcript)}</textarea>
        <div class="actions">${button('Start microphone', 'mic', 'data-action="mic" data-target="transcript"', 'button primary')}
        ${button('Try sample transcript', 'text', 'data-action="sample-transcript"')}</div>
        <p class="status" id="mic-status" role="status"></p>
        <p class="muted note">Microphone recognition may use your browser’s online speech service.</p>
      ` : `
        <label for="spoken">Text to read aloud</label>
        <textarea id="spoken" data-field="spoken" rows="5" maxlength="4000" placeholder="Type or paste something to read aloud.">${escapeHtml(state.spoken)}</textarea>
        <div class="rate"><label for="rate">Playback speed</label>
          <select id="rate">${[['0.75', 'Slow (0.75×)'], ['1', 'Normal (1×)'], ['1.25', 'Fast (1.25×)']].map(([key, label]) => `<option value="${key}" ${state.rate === key ? 'selected' : ''}>${label}</option>`).join('')}</select>
        </div>
        <div class="actions">${audioButtons('spoken', true)}${button('Use sample text', 'text', 'data-action="sample-spoken"')}</div>
        <p class="status" id="audio-status" role="status"></p>
        <details class="audio-fallback"><summary>Prerecorded sample</summary>
          <p class="muted">Hear a sample even when live speech playback is unavailable.</p>
          <audio id="sample-audio" controls preload="none" src="${sampleAudio}">Your browser cannot play the recording.</audio></details>
      `}
    </section>`);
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
  return page('Image reader', 'Choose a photo or use your phone’s camera to extract text from an image.',
    `<section class="panel">
      <div class="image-drop">
        ${imageUrl ? `<img src="${imageUrl}" alt="Selected image preview"><p>${escapeHtml(imageFile?.name || 'Sample library sign')}</p>` : `<span class="tool-icon sage">${icon('image')}</span><p>Choose an image with clear, printed text.</p>`}
        <div class="actions image-actions">
          <label class="button secondary file-label">${icon('upload')} Upload image<input type="file" id="upload" accept="image/*"></label>
          <label class="button secondary file-label">${icon('camera')} Use camera<input type="file" id="capture" accept="image/*" capture="environment"></label>
          ${button('Use sample image', 'image', 'data-action="sample-image"')}
        </div>
      </div>
      <div class="actions">${button('Extract text', 'scan-line', `data-action="ocr" ${!imageUrl || readingImage ? 'disabled' : ''}`, 'button primary')}
        ${button('Enter text manually', 'text', 'data-action="manual-image"')}
        ${imageUrl && !imageFile ? button('Use sample result', '', 'data-action="sample-image-result"') : ''}
      </div>
      <p class="status" id="image-status" role="status">${escapeHtml(imageStatus)}</p>
      ${imageResult || manualImage ? `<label for="extracted">${manualImage ? 'Image text' : 'Extracted text'}</label><textarea id="extracted" rows="4" placeholder="Type the words from the image.">${escapeHtml(imageResult)}</textarea><div class="actions">${audioButtons('extracted')}</div><p class="status" id="audio-status" role="status"></p>` : ''}
      <p class="muted note">Image recognition can make mistakes. Check important details against the original. English data ships with the site. Other languages may need a download.</p>
    </section>`);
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
    </section>`);
}

function settingsPage(setup) {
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
        <label class="contrast"><input id="contrast" type="checkbox" ${settings.contrast ? 'checked' : ''}> High contrast</label>
      </div><p class="muted note">The interface is in English. Speech languages depend on your browser and installed voices.</p></fieldset>
      <div class="actions">${link('Done', 'home', 'check', 'button primary')}</div>
    </section>`);
}

function render(focus = false) {
  const views = {
    home, voice: voicePage, tools: () => page('Tools', 'Choose how you’d like to interact.', shortcuts()),
    speech: speechPage, image: imagePage, simplify: simplifyPage,
    settings: () => settingsPage(false), setup: () => settingsPage(true),
  };
  app.innerHTML = `${nav()}<main class="main" id="main" tabindex="-1">${views[route]()}</main>
    <footer><span>Sahaay AI</span><span>Accessibility companion prototype</span></footer>`;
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

function navigate() {
  const next = location.hash.startsWith('#/') ? location.hash.slice(2) : 'home';
  const current = Object.hasOwn(pages, next) ? next : 'home';
  if (route === current) return;
  const focus = Boolean(route);
  stopRecognition();
  stopPlayback();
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
function micState(listening) {
  const mic = document.querySelector('[data-action="mic"]');
  if (!mic) return;
  const ready = mic.dataset.target === 'transcript' ? 'Start microphone' : 'Speak';
  mic.dataset.listening = String(listening);
  mic.innerHTML = icon(listening ? 'square' : 'mic') + (listening ? 'Stop microphone' : ready);
}
function stopRecognition() {
  cancelListening();
  micState(false);
}
function toggleMic(field) {
  stopPlayback();
  toggleListening({
    language: settings.language,
    continuous: field === 'transcript',
    existing: state[field].trim(),
    onText: (committed, preview) => {
      state[field] = committed;
      const input = document.getElementById(field);
      if (input) input.value = preview;
    },
    onState: (listening, message) => {
      micState(listening);
      status('mic-status', message);
    },
  });
}

function audioState(next, message) {
  const pause = document.querySelector('[data-action="pause"]');
  const stop = document.querySelector('[data-action="stop"]');
  if (pause) {
    pause.disabled = next === 'idle';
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
  playText(content, language, Number(state.rate), audioState);
}

async function submitQuestion(form) {
  const field = form.dataset.field;
  const input = document.getElementById(field).value.trim();
  if (!input || state.pending) return;
  state[field] = input;
  state.voice = input;
  state.pending = true;
  if (route === 'home') location.hash = '/voice';
  else {
    document.querySelector('.send-button').disabled = true;
    document.querySelector('#answer').innerHTML = answerMarkup();
  }
  let response;
  const simplified = active('cognitive');
  if (!Object.values(samplePrompts).includes(input)) {
    try { response = await askBrowser(input, simplified); } catch {}
  }
  state.answer = response
    ? { question: input, text: response, source: 'On-device AI reply' }
    : { question: input, ...demoAnswer(input, simplified), source: 'Sample reply · Local demo' };
  state.pending = false;
  if (route === 'voice') {
    stopPlayback();
    document.querySelector('.send-button').disabled = false;
    document.querySelector('#answer').innerHTML = answerMarkup();
    if (active('visual')) speak('answer');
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
  refreshImage('[data-action="ocr"]');
}
async function readImage() {
  if (!imageUrl || readingImage) return;
  const job = ++imageJob;
  const file = imageFile;
  const source = file || imageUrl;
  readingImage = true;
  imageResult = '';
  manualImage = false;
  imageStatus = 'Preparing image recognition…';
  refreshImage('[data-action="manual-image"]');
  try {
    const { extractText } = await import('./ocr.js');
    if (job !== imageJob) return;
    const language = file ? languages.find(([code]) => code === settings.language)?.[2] : undefined;
    const progress = value => {
      if (job === imageJob) status('image-status', 'Extracting text… ' + Math.round(value * 100) + '%');
    };
    const text = await extractText(source, language, progress);
    if (job !== imageJob) return;
    imageResult = text;
    imageStatus = imageResult ? 'Text extracted. You can edit it below.' : 'No readable text found. Try a sharper image of printed words.';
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
  } else if (control.id === 'contrast') {
    updateSettings({ contrast: control.checked });
  } else if (['language', 'size'].includes(control.id)) {
    updateSettings({ [control.id]: control.value });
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
    case 'ocr': void readImage(); break;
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
