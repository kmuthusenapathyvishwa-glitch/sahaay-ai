import { base64ToBytes, createGeminiClient, formatGeminiError } from './gemini.js';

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
let activeAudio;
let activeAudioUrl;
let playbackJobId = 0;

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

function cleanupAudioElement() {
  if (activeAudio) {
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio.pause();
    activeAudio.src = '';
    activeAudio = undefined;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = undefined;
  }
}

export function cancelPlayback() {
  playbackJobId += 1;
  cleanupAudioElement();
  if (!utterance) return;
  utterance = undefined;
  isPaused = false;
  engine?.cancel();
}

export function togglePlayback(onState) {
  if (activeAudio) {
    if (activeAudio.paused) {
      void activeAudio.play().then(
        () => onState('playing', 'Reading aloud with Gemini TTS…'),
        () => onState('paused', 'Could not resume audio playback.'),
      );
    } else {
      activeAudio.pause();
      onState('paused', 'Playback paused.');
    }
    return;
  }
  if (!utterance) return;
  isPaused = !isPaused;
  if (isPaused) engine.pause();
  else engine.resume();
  onState(isPaused ? 'paused' : 'playing', isPaused ? 'Playback paused.' : 'Reading aloud…');
}

function playWithBrowserSpeech(text, language, rate, onState, prefixMessage = '') {
  if (!engine || !window.SpeechSynthesisUtterance) {
    onState('idle', prefixMessage || 'Speech playback is unavailable here. You can read the text on screen.');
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
  onState('playing', prefixMessage ? `${prefixMessage} Reading with browser voice…` : 'Reading aloud…');
  try { engine.speak(speech); } catch { speech.onerror(); }
}

/**
 * Convert text to speech using Gemini TTS (gemini-3.8-flash-lite-tts) when a Gemini API key
 * is available, falling back to browser SpeechSynthesis offline or on error.
 */
export async function playText(text, language, rate, onState, { geminiKey = '', voice = 'Kore' } = {}) {
  cancelPlayback();
  const jobId = playbackJobId;
  const numericRate = Number(rate) || 1;

  if (!geminiKey) {
    playWithBrowserSpeech(text, language, numericRate, onState);
    return;
  }

  onState('loading', 'Generating speech with Gemini TTS…');
  try {
    const client = createGeminiClient(geminiKey, { apiVersion: 'v1beta' });
    const interaction = await client.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [{
        type: 'user_input',
        content: [{
          type: 'text',
          text,
        }],
      }],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ voice: voice || 'Kore' }],
      },
    });
    if (jobId !== playbackJobId) return;

    const outputAudio = interaction.output_audio;
    if (!outputAudio?.data) {
      throw new Error('Gemini TTS did not return audio data.');
    }

    const bytes = base64ToBytes(outputAudio.data);
    const blob = new Blob([bytes], { type: outputAudio.mime_type || 'audio/wav' });
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.playbackRate = numericRate;
    audio.preservesPitch = true;

    activeAudio = audio;
    activeAudioUrl = url;

    audio.onended = () => {
      if (activeAudio !== audio) return;
      cleanupAudioElement();
      onState('idle', 'Playback finished.');
    };
    audio.onerror = () => {
      if (activeAudio !== audio) return;
      cleanupAudioElement();
      playWithBrowserSpeech(text, language, numericRate, onState, 'Gemini audio failed to play.');
    };

    try {
      await audio.play();
      if (jobId !== playbackJobId) {
        cleanupAudioElement();
        return;
      }
      onState('playing', `Reading aloud with Gemini TTS (${voice || 'Kore'})…`);
    } catch (playErr) {
      if (jobId !== playbackJobId) {
        cleanupAudioElement();
        return;
      }
      cleanupAudioElement();
      if (playErr?.name === 'NotAllowedError') {
        onState('idle', 'Audio ready, but browser blocked autoplay. Select Read aloud to play.');
      } else {
        playWithBrowserSpeech(text, language, numericRate, onState, 'Gemini audio blocked.');
      }
    }
  } catch (err) {
    if (jobId !== playbackJobId) return;
    const message = formatGeminiError(err);
    playWithBrowserSpeech(text, language, numericRate, onState, `Gemini TTS unavailable (${message}).`);
  }
}
