// Real-time bidirectional voice assistant using the Gemini Live API (gemini-3.8-live).
// Streams 16kHz little-endian mono PCM audio from the mic and plays 24kHz PCM audio from Gemini.

import { Modality } from '@google/genai';
import { base64ToBytes, bytesToBase64, createGeminiClient, formatGeminiError, sourceToBase64 } from './gemini.js';

const LIVE_MODEL = 'gemini-3.8-live';
const INPUT_SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;

const WORKLET_CODE = `
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(2048);
    this.offset = 0;
  }
  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input) return true;
    let i = 0;
    while (i < input.length) {
      const space = this.buffer.length - this.offset;
      const copyCount = Math.min(space, input.length - i);
      this.buffer.set(input.subarray(i, i + copyCount), this.offset);
      this.offset += copyCount;
      i += copyCount;
      if (this.offset >= this.buffer.length) {
        this.port.postMessage(this.buffer.slice());
        this.offset = 0;
      }
    }
    return true;
  }
}
registerProcessor('sahaay-pcm-capture', PcmCaptureProcessor);
`;

function downsampleToInt16Pcm(float32Samples, inputSampleRate) {
  const ratio = inputSampleRate / INPUT_SAMPLE_RATE;
  const outLength = Math.max(1, Math.floor(float32Samples.length / ratio));
  const buffer = new ArrayBuffer(outLength * 2);
  const view = new DataView(buffer);

  for (let i = 0; i < outLength; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(float32Samples.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
    let sum = 0;
    for (let j = start; j < end; j += 1) sum += float32Samples[j];
    const sample = Math.max(-1, Math.min(1, sum / (end - start)));
    view.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }

  return bytesToBase64(new Uint8Array(buffer));
}

async function encodeImageAsJpegBase64(source) {
  const { dataUrl } = await sourceToBase64(source);
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image.'));
    el.src = dataUrl;
  });

  const maxSide = 1024;
  const scale = Math.min(1, maxSide / Math.max(1, img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(img, 0, 0, width, height);
  const jpegUrl = canvas.toDataURL('image/jpeg', 0.85);
  return jpegUrl.split(',')[1];
}

let activeLiveController = null;

export function isLiveSessionActive() {
  return Boolean(activeLiveController);
}

export function getActiveLiveSession() {
  return activeLiveController;
}

export function stopLiveSession() {
  activeLiveController?.stop();
}

/**
 * Start a live Gemini 3.8 audio/multimodal voice assistant session.
 */
export async function startLiveSession({
  apiKey,
  voice = 'Kore',
  simplified = false,
  language = 'en-IN',
  onStatus,
  onTranscript,
  onAudioState,
  onClose,
}) {
  stopLiveSession();

  if (!apiKey) {
    throw new Error('Add a Gemini API key in Accessibility settings (or VITE_GEMINI_API_KEY in .env) to start Live voice.');
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Microphone capture is unavailable in this browser.');
  }

  const languageNames = { 'en-IN': 'English', 'hi-IN': 'Hindi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu' };
  const preferredLang = languageNames[language] || 'English';
  const systemInstruction = [
    'You are Sahaay, a warm, concise real-time voice accessibility companion.',
    simplified
      ? 'Use very simple words and short, clear sentences.'
      : 'Speak clearly and concisely in natural conversational sentences.',
    `Default to ${preferredLang} unless the user speaks another language.`,
    'When the user shares a photo, describe the key objects, scene, and any visible text clearly.',
  ].join(' ');

  let closed = false;
  let muted = false;
  let micStream = null;
  let captureCtx = null;
  let playbackCtx = null;
  let workletNode = null;
  let scriptNode = null;
  let micSource = null;
  let workletUrl = '';
  let session = null;
  let nextPlayTime = 0;
  const activeSources = new Set();

  const clearPlaybackQueue = () => {
    for (const node of activeSources) {
      try { node.stop(); } catch {}
    }
    activeSources.clear();
    nextPlayTime = 0;
    onAudioState?.(false);
  };

  const schedulePcmAudio = base64Data => {
    if (closed || !playbackCtx) return;
    if (playbackCtx.state === 'suspended') {
      void playbackCtx.resume();
    }
    const bytes = base64ToBytes(base64Data);
    const sampleCount = Math.floor(bytes.byteLength / 2);
    if (!sampleCount) return;

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const float32 = new Float32Array(sampleCount);
    for (let i = 0; i < sampleCount; i += 1) {
      float32[i] = view.getInt16(i * 2, true) / 32768;
    }

    const audioBuffer = playbackCtx.createBuffer(1, sampleCount, OUTPUT_SAMPLE_RATE);
    audioBuffer.copyToChannel(float32, 0);
    const source = playbackCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(playbackCtx.destination);

    const now = playbackCtx.currentTime;
    const startAt = Math.max(now + 0.01, nextPlayTime);
    nextPlayTime = startAt + audioBuffer.duration;
    activeSources.add(source);
    onAudioState?.(true);

    source.onended = () => {
      activeSources.delete(source);
      if (activeSources.size === 0) onAudioState?.(false);
    };
    source.start(startAt);
  };

  const cleanup = reason => {
    if (closed) return;
    closed = true;
    if (activeLiveController === controller) activeLiveController = null;

    clearPlaybackQueue();
    if (workletNode) {
      workletNode.port.onmessage = null;
      workletNode.disconnect();
      workletNode = null;
    }
    if (scriptNode) {
      scriptNode.onaudioprocess = null;
      scriptNode.disconnect();
      scriptNode = null;
    }
    if (micSource) {
      micSource.disconnect();
      micSource = null;
    }
    if (workletUrl) {
      URL.revokeObjectURL(workletUrl);
      workletUrl = '';
    }
    if (micStream) {
      micStream.getTracks().forEach(track => track.stop());
      micStream = null;
    }
    if (captureCtx) {
      void captureCtx.close().catch(() => {});
      captureCtx = null;
    }
    if (playbackCtx) {
      void playbackCtx.close().catch(() => {});
      playbackCtx = null;
    }
    if (session) {
      try {
        session.sendRealtimeInput({ audioStreamEnd: true });
      } catch {}
      try {
        session.close();
      } catch {}
      session = null;
    }
    onClose?.(reason || 'Live voice session ended.');
  };

  const controller = {
    isMuted: () => muted,
    setMuted: nextMuted => {
      muted = Boolean(nextMuted);
      if (muted && session && !closed) {
        try { session.sendRealtimeInput({ audioStreamEnd: true }); } catch {}
      }
      onStatus?.(muted ? 'Microphone muted. Gemini is still listening when you unmute.' : 'Live voice active — speak naturally.');
    },
    sendText: text => {
      const clean = String(text || '').trim();
      if (!clean || !session || closed) return false;
      clearPlaybackQueue();
      session.sendClientContent({
        turns: [{ role: 'user', parts: [{ text: clean }] }],
        turnComplete: true,
      });
      onTranscript?.('user', clean, true);
      return true;
    },
    sendImage: async (source, caption = '') => {
      if (!session || closed) return false;
      const jpegBase64 = await encodeImageAsJpegBase64(source);
      session.sendRealtimeInput({
        video: { data: jpegBase64, mimeType: 'image/jpeg' },
      });
      if (caption.trim()) {
        session.sendClientContent({
          turns: [{ role: 'user', parts: [{ text: caption.trim() }] }],
          turnComplete: true,
        });
        onTranscript?.('user', caption.trim(), true);
      }
      return true;
    },
    stop: () => cleanup('Live voice session ended.'),
  };

  activeLiveController = controller;

  try {
    onStatus?.('Requesting microphone and connecting to Gemini Live…');

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    playbackCtx = new AudioCtx({ sampleRate: OUTPUT_SAMPLE_RATE });
    if (playbackCtx.state === 'suspended') await playbackCtx.resume();

    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });

    const ai = createGeminiClient(apiKey, { apiVersion: 'v1beta' });
    session = await ai.live.connect({
      model: LIVE_MODEL,
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice || 'Kore' },
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: { parts: [{ text: systemInstruction }] },
      },
      callbacks: {
        onopen: () => {
          onStatus?.('Live voice connected — speak naturally or interrupt anytime.');
        },
        onmessage: message => {
          if (closed) return;
          const content = message?.serverContent;
          if (!content) return;

          if (content.interrupted) {
            clearPlaybackQueue();
          }
          if (content.inputTranscription?.text) {
            onTranscript?.('user', content.inputTranscription.text, Boolean(content.inputTranscription.finished));
          }
          if (content.outputTranscription?.text) {
            onTranscript?.('assistant', content.outputTranscription.text, Boolean(content.outputTranscription.finished));
          }
          if (content.modelTurn?.parts) {
            for (const part of content.modelTurn.parts) {
              if (part.inlineData?.data) {
                schedulePcmAudio(part.inlineData.data);
              }
            }
          }
          if (content.turnComplete) {
            onTranscript?.('turn', '', true);
          }
        },
        onerror: err => {
          const msg = formatGeminiError(err?.error || err?.message || err);
          onStatus?.(`Gemini Live error: ${msg}`);
        },
        onclose: event => {
          const reason = event?.reason ? `Live session closed (${event.reason}).` : 'Live voice session closed.';
          cleanup(reason);
        },
      },
    });

    if (closed) return controller;

    captureCtx = new AudioCtx({ sampleRate: INPUT_SAMPLE_RATE });
    if (captureCtx.state === 'suspended') await captureCtx.resume();
    micSource = captureCtx.createMediaStreamSource(micStream);

    const pushSamples = float32 => {
      if (closed || muted || !session) return;
      const base64Audio = downsampleToInt16Pcm(float32, captureCtx.sampleRate);
      try {
        session.sendRealtimeInput({
          audio: { data: base64Audio, mimeType: 'audio/pcm;rate=16000' },
        });
      } catch {}
    };

    if (captureCtx.audioWorklet) {
      workletUrl = URL.createObjectURL(new Blob([WORKLET_CODE], { type: 'application/javascript' }));
      await captureCtx.audioWorklet.addModule(workletUrl);
      if (closed) return controller;
      workletNode = new AudioWorkletNode(captureCtx, 'sahaay-pcm-capture');
      workletNode.port.onmessage = event => pushSamples(event.data);
      micSource.connect(workletNode);
      // Connect to a silent gain node so browsers keep the audio graph alive without mic echo
      const silent = captureCtx.createGain();
      silent.gain.value = 0;
      workletNode.connect(silent);
      silent.connect(captureCtx.destination);
    } else {
      scriptNode = captureCtx.createScriptProcessor(2048, 1, 1);
      scriptNode.onaudioprocess = event => pushSamples(event.inputBuffer.getChannelData(0));
      micSource.connect(scriptNode);
      const silent = captureCtx.createGain();
      silent.gain.value = 0;
      scriptNode.connect(silent);
      silent.connect(captureCtx.destination);
    }

    onStatus?.('Live voice active — speak naturally.');
    return controller;
  } catch (err) {
    const msg = formatGeminiError(err);
    cleanup(`Could not start Live voice (${msg}).`);
    throw new Error(msg);
  }
}
