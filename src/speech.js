const engine = window.speechSynthesis;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognitionErrors = {
  'not-allowed': 'Microphone access was denied. You can type or try the sample transcript.',
  'audio-capture': 'No microphone was found. You can type or try the sample transcript.',
  'no-speech': 'No speech was detected. Try again or type instead.',
  network: 'The speech service could not connect. You can type instead.',
  'language-not-supported': 'This speech language is unavailable. Change it in Accessibility settings or type instead.',
};

let recognition;
let utterance;
let isPaused = false;

export function cancelListening() {
  const previous = recognition;
  recognition = undefined;
  previous?.abort();
}

export function toggleListening({ language, continuous, existing, onText, onState }) {
  if (recognition) {
    recognition.stop();
    return;
  }
  if (!Recognition) {
    onState(false, 'Speech recognition is unavailable here. You can type instead.');
    return;
  }

  try {
    const session = new Recognition();
    recognition = session;
    session.lang = language;
    session.interimResults = true;
    session.continuous = continuous;
    let committed = existing;
    let error = '';
    let heard = false;

    session.onstart = () => {
      if (recognition === session) onState(true, 'Listening…');
    };
    session.onresult = event => {
      if (recognition !== session) return;
      const results = Array.from(event.results);
      const final = results.filter(result => result.isFinal).map(result => result[0].transcript.trim());
      const interim = results.filter(result => !result.isFinal).map(result => result[0].transcript.trim());
      committed = [existing, ...final].filter(Boolean).join(' ');
      heard ||= final.length > 0;
      onText(committed, [committed, ...interim].filter(Boolean).join(' '));
    };
    session.onerror = event => {
      if (recognition !== session) return;
      error = recognitionErrors[event.error] || 'Speech recognition stopped. You can type instead.';
      onState(true, error);
    };
    session.onend = () => {
      if (recognition !== session) return;
      recognition = undefined;
      onText(committed, committed);
      onState(false, error || (heard ? 'Listening stopped. You can edit the text.' : 'No speech was captured. Try again or type instead.'));
    };
    session.start();
    onState(true, 'Starting microphone…');
  } catch {
    recognition = undefined;
    onState(false, 'Could not start the microphone. You can type instead.');
  }
}

export function cancelPlayback() {
  if (!utterance) return;
  utterance = undefined;
  isPaused = false;
  engine.cancel();
}

export function togglePlayback(onState) {
  if (!utterance) return;
  isPaused = !isPaused;
  if (isPaused) engine.pause();
  else engine.resume();
  onState(isPaused ? 'paused' : 'playing', isPaused ? 'Playback paused.' : 'Reading aloud…');
}

export function playText(text, language, rate, onState) {
  cancelPlayback();
  if (!engine || !window.SpeechSynthesisUtterance) {
    onState('idle', 'Speech playback is unavailable here. You can read the text on screen.');
    return;
  }

  const speech = new SpeechSynthesisUtterance(text);
  const voices = engine.getVoices();
  const code = language.toLowerCase();
  const matchingVoice = voices.find(voice => voice.lang.toLowerCase() === code) ||
    voices.find(voice => voice.lang.toLowerCase().split(/[-_]/)[0] === code.split('-')[0]);
  if (matchingVoice) speech.voice = matchingVoice;
  speech.lang = language;
  speech.rate = rate;

  function finish(message) {
    if (utterance !== speech) return;
    utterance = undefined;
    isPaused = false;
    onState('idle', message);
  }
  speech.onend = () => finish('Playback finished.');
  speech.onerror = () => finish('This voice could not play. You can read the text or try the prerecorded sample in Speech tools.');
  utterance = speech;
  onState('playing', 'Reading aloud…');
  try { engine.speak(speech); } catch { speech.onerror(); }
}
