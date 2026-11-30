// Wispr Flow Speech-to-Text integration:
// 1. Direct Wispr Flow REST API (/api/v1/dash/api or /client_api for JWTs) using 16kHz mono PCM WAV + Bearer token.
// 2. Built-in "Flow Mode" post-processor (filler removal, self-corrections, punctuation, and voice commands)
//    that works with browser speech recognition or Wispr Flow Desktop dictation when no API token is set.

import { bytesToBase64 } from './gemini.js';

const FILLER_PATTERN = /\b(um+|uh+|er+|ah+|hmm+|you know|i mean|sort of|kind of|basically|actually|literally)\b[,\s]*/gi;
const DEFAULT_API_ENDPOINT = 'https://platform-api.wisprflow.ai/api/v1/dash/api';
const DEFAULT_CLIENT_ENDPOINT = 'https://platform-api.wisprflow.ai/api/v1/dash/client_api';

function normalizeBearerToken(rawToken) {
  return String(rawToken || '').trim().replace(/^Bearer\s+/i, '');
}

function isClientJwt(token) {
  return /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token);
}

/**
 * Clean up raw spoken transcripts in the style of Wispr Flow:
 * - Resolves spoken self-corrections ("at 6, actually 7" -> "at 7", "red, no wait, green" -> "green")
 * - Removes filler words ("um", "uh", "you know", etc.)
 * - Normalizes whitespace, capitalization, and trailing punctuation
 */
export function cleanFlowTranscript(raw) {
  let text = String(raw || '').trim();
  if (!text) return '';

  // Handle common spoken self-corrections
  text = text.replace(/\b[^,.!?]+?\b,?\s*\b(?:no wait|wait no|actually|i mean|rather|scratch that)\b[,\s]*/gi, '');

  // Strip filler words
  text = text.replace(FILLER_PATTERN, ' ');

  // Collapse extra spaces and fix spacing before punctuation
  text = text.replace(/\s{2,}/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();
  if (!text) return '';

  // Capitalize first letter
  text = text[0].toUpperCase() + text.slice(1);
  if (!/[.!?]$/.test(text)) {
    const isQuestion = /^(what|where|when|who|why|how|can|could|would|should|is|are|do|does|did|tell me)\b/i.test(text);
    text += isQuestion ? '?' : '.';
  }
  return text;
}

/**
 * Detect hands-free voice commands so users can control Sahaay AI with Wispr Flow.
 * Returns { command, payload } or null if it's a normal question/dictation.
 */
export function parseFlowCommand(text) {
  const normalized = String(text || '').trim().toLowerCase().replace(/[.!?]+$/, '');
  if (!normalized) return null;

  if (/^(take a (photo|picture|pic)|open camera|snap a (photo|picture|pic))$/.test(normalized)) {
    return { command: 'camera' };
  }
  if (/^(describe (this |the )?(image|photo|picture)|what('s| is) in (this |the )?(image|photo|picture))$/.test(normalized)) {
    return { command: 'describe-image' };
  }
  if (/^(read (this |the )?(image|photo|picture|text)|extract text|read aloud)$/.test(normalized)) {
    return { command: 'read-image' };
  }
  if (/^(stop( reading| speaking| playback)?|be quiet|pause)$/.test(normalized)) {
    return { command: 'stop-audio' };
  }
  if (/^(simplify( this| it)?|make it simpler)$/.test(normalized)) {
    return { command: 'simplify' };
  }
  return null;
}

function mixDownToMono(audioBuffer) {
  const { numberOfChannels, length } = audioBuffer;
  if (numberOfChannels <= 1) return audioBuffer.getChannelData(0);
  const mono = new Float32Array(length);
  for (let ch = 0; ch < numberOfChannels; ch += 1) {
    const channelData = audioBuffer.getChannelData(ch);
    for (let i = 0; i < length; i += 1) {
      mono[i] += channelData[i] / numberOfChannels;
    }
  }
  return mono;
}

/**
 * Encode Float32Array PCM samples into a 16kHz mono 16-bit PCM WAV base64 string
 * for the Wispr Flow REST API.
 */
function encodeWav16kBase64(float32Samples, inputSampleRate) {
  const targetRate = 16000;
  const ratio = inputSampleRate / targetRate;
  const outLength = Math.max(1, Math.floor(float32Samples.length / ratio));
  const buffer = new ArrayBuffer(44 + outLength * 2);
  const view = new DataView(buffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + outLength * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, outLength * 2, true);

  let offset = 44;
  for (let i = 0; i < outLength; i += 1) {
    const srcIndex = Math.min(float32Samples.length - 1, Math.floor(i * ratio));
    const clamped = Math.max(-1, Math.min(1, float32Samples[srcIndex]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return bytesToBase64(new Uint8Array(buffer));
}

let activeRecorder = null;

export function isWisprRecording() {
  return Boolean(activeRecorder);
}

export function stopWisprRecording() {
  if (!activeRecorder) return;
  activeRecorder.stop();
}

/**
 * Record audio from the microphone and transcribe via Wispr Flow REST API
 * when a Bearer token / client JWT is configured.
 */
export async function toggleWisprApiRecording({
  token,
  endpoint,
  language,
  beforeText,
  appType = 'ai',
  onResult,
  onState,
}) {
  if (activeRecorder) {
    activeRecorder.stop();
    return;
  }
  const cleanToken = normalizeBearerToken(token);
  if (!cleanToken) {
    onState(false, 'Add a Wispr Flow token in Accessibility settings (or VITE_WISPR_TOKEN in .env).');
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    onState(false, 'Audio recording is unavailable in this browser.');
    return;
  }

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    const recorder = new MediaRecorder(stream);
    activeRecorder = {
      stop: () => {
        if (recorder.state !== 'inactive') recorder.stop();
      },
    };

    recorder.ondataavailable = event => {
      if (event.data.size > 0) chunks.push(event.data);
    };

    recorder.onstop = async () => {
      activeRecorder = null;
      stream.getTracks().forEach(track => track.stop());
      if (!chunks.length) {
        onState(false, 'No audio was captured.');
        return;
      }
      onState(false, 'Transcribing speech with Wispr Flow…');
      try {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const arrayBuf = await blob.arrayBuffer();
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        let decoded;
        try {
          decoded = await audioCtx.decodeAudioData(arrayBuf);
        } finally {
          await audioCtx.close();
        }
        const mono = mixDownToMono(decoded);
        const wavBase64 = encodeWav16kBase64(mono, decoded.sampleRate);

        const defaultUrl = isClientJwt(cleanToken) ? DEFAULT_CLIENT_ENDPOINT : DEFAULT_API_ENDPOINT;
        const apiUrl = (endpoint || defaultUrl).trim();
        const isoLang = String(language || 'en').split('-')[0] || 'en';
        const res = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cleanToken}`,
          },
          body: JSON.stringify({
            audio: wavBase64,
            language: [isoLang],
            context: {
              app: { name: 'Sahaay AI', type: appType },
              dictionary_context: ['Sahaay', 'Sahaay AI', 'Gemini', 'Wispr Flow'],
              textbox_contents: { before_text: beforeText || '', selected_text: '', after_text: '' },
            },
          }),
        });

        if (!res.ok) {
          let detail = `HTTP ${res.status}`;
          try {
            const errBody = await res.json();
            if (errBody?.detail) detail = `${res.status}: ${errBody.detail}`;
          } catch {}
          throw new Error(detail);
        }
        const data = await res.json();
        const transcript = (data.text || data.transcript || '').trim();
        if (transcript) {
          onResult(transcript, 'wispr-api');
          onState(false, 'Transcribed with Wispr Flow.');
        } else {
          onState(false, 'Wispr Flow returned no speech. Try speaking again.');
        }
      } catch (err) {
        onState(false, `Wispr Flow API error (${err.message}). Check your token or network.`);
      }
    };

    recorder.start();
    onState(true, 'Listening with Wispr Flow… Click Stop when finished.');
  } catch {
    if (stream) stream.getTracks().forEach(track => track.stop());
    activeRecorder = null;
    onState(false, 'Microphone access was denied or unavailable.');
  }
}
