// Image analysis: OCR text extraction + image description (Gemini API, on-device AI, or local fallback).

import { extractText } from './ocr.js';
import { createGeminiClient, formatGeminiError, sourceToBase64 } from './gemini.js';

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image preview.'));
    img.src = src;
  });
}

/**
 * Compute an offline local visual summary from image dimensions, brightness,
 * dominant color family, and edge/contrast density.
 */
async function analyzeImageLocally(source) {
  const { dataUrl } = await sourceToBase64(source);
  const img = await loadImageElement(dataUrl);
  const sampleW = 96;
  const sampleH = Math.max(1, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * sampleW));
  const canvas = document.createElement('canvas');
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

  let totalLum = 0;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let edgeSum = 0;
  const pixels = sampleW * sampleH;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    rSum += r;
    gSum += g;
    bSum += b;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    totalLum += lum;
    if (i >= 4) {
      const prevLum = 0.2126 * data[i - 4] + 0.7152 * data[i - 3] + 0.0722 * data[i - 2];
      edgeSum += Math.abs(lum - prevLum);
    }
  }

  const avgLum = totalLum / pixels;
  const avgR = rSum / pixels;
  const avgG = gSum / pixels;
  const avgB = bSum / pixels;
  const avgEdge = edgeSum / pixels;

  const orientation = img.naturalWidth > img.naturalHeight * 1.15
    ? 'landscape'
    : img.naturalHeight > img.naturalWidth * 1.15
      ? 'portrait'
      : 'square';

  const lighting = avgLum > 185 ? 'bright, high-key lighting'
    : avgLum > 105 ? 'well-lit'
      : avgLum > 55 ? 'moderate or dim lighting'
        : 'dark or low-light';

  let tone = 'neutral tones';
  const maxC = Math.max(avgR, avgG, avgB);
  const minC = Math.min(avgR, avgG, avgB);
  if (maxC - minC > 18) {
    if (avgR >= avgG && avgR >= avgB) tone = avgG > avgB + 15 ? 'warm yellow/orange tones' : 'warm red/brown tones';
    else if (avgG >= avgR && avgG >= avgB) tone = 'green tones';
    else tone = 'cool blue tones';
  }

  const detail = avgEdge > 22 ? 'high visual detail (likely a busy scene, sign, or printed page)'
    : avgEdge > 10 ? 'moderate visual detail'
      : 'smooth or minimal background';

  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    summary: `This is a ${orientation} image (${img.naturalWidth} by ${img.naturalHeight} pixels) with ${lighting}, mostly ${tone}, and ${detail}.`,
  };
}

/**
 * Optional Chrome on-device multimodal Prompt API (if supported by the browser).
 */
async function askOnDeviceVision(source, promptText, simplified) {
  const model = globalThis.LanguageModel;
  if (!model || typeof model.availability !== 'function') return null;
  if (await model.availability() !== 'available') return null;

  let session;
  const signal = AbortSignal.timeout(15000);
  try {
    session = await model.create({
      signal,
      expectedInputs: [{ type: 'image' }, { type: 'text' }],
      initialPrompts: [{
        role: 'system',
        content: 'You are Sahaay, an accessibility companion for people with low vision. ' +
          'Describe images clearly and concisely, and read any visible text accurately. ' +
          (simplified ? 'Use very simple words and short sentences.' : 'Use plain, helpful language.'),
      }],
    });
    const blob = typeof source === 'string' ? await (await fetch(source)).blob() : source;
    const reply = await session.prompt([{ role: 'user', content: [{ type: 'text', value: promptText }, { type: 'image', value: blob }] }], { signal });
    return reply?.trim() || null;
  } catch {
    return null;
  } finally {
    session?.destroy?.();
  }
}

/**
 * Describe or answer questions about an image using Gemini (gemini-4-hydrogen via Interactions API).
 */
async function askGeminiVision(source, promptText, apiKey, simplified) {
  if (!apiKey) return null;
  const { mimeType, base64Data } = await sourceToBase64(source);
  const client = createGeminiClient(apiKey);
  const systemInstruction = [
    'You are Sahaay, an accessibility companion helping someone understand an image.',
    'Describe key objects, layout, people or actions, safety warnings, and read any important visible text accurately.',
    'Write plain text without markdown formatting so it sounds natural when read aloud.',
    simplified
      ? 'Use very simple words and short sentences.'
      : 'Be clear, concise, and helpful for someone listening to this read aloud.',
  ].join(' ');

  const interaction = await client.interactions.create({
    model: 'gemini-4-hydrogen',
    input: [
      { type: 'text', text: promptText },
      { type: 'image', data: base64Data, mime_type: mimeType },
    ],
    system_instruction: systemInstruction,
  });
  return interaction.output_text?.trim() || null;
}

/**
 * Process an image according to mode ('ocr' | 'describe' | 'auto'):
 * - 'ocr': extracts text with Tesseract.js
 * - 'describe': uses Gemini Vision (gemini-4-hydrogen) / on-device multimodal AI if available, or local visual + OCR summary
 * - 'auto': inspects user prompt; reads text if asked only to read/extract, otherwise uses Gemini Vision / fallback
 */
export async function processImage({ source, prompt = '', mode = 'auto', ocrLanguage, geminiKey, simplified = false, onProgress }) {
  const lower = prompt.toLowerCase();
  const wantsRead = mode === 'ocr' || /\b(read|text|ocr|words|say|sign|notice|extract|transcribe)\b/.test(lower);
  const wantsDescribe = mode === 'describe' || /\b(describe|what is|what's in|look|see|scene|picture|photo|image|explain)\b/.test(lower);

  if (wantsRead && !wantsDescribe) {
    onProgress?.('Extracting text from image…');
    const text = await extractText(source, ocrLanguage, p => onProgress?.(`Extracting text… ${Math.round(p * 100)}%`));
    return {
      mode: 'ocr',
      extractedText: text,
      answer: text || 'No readable text was found in this image. Try a sharper photo or choose Describe image.',
      sourceLabel: 'Image text (OCR)',
    };
  }

  const visionPrompt = prompt.trim() || 'Describe what is in this image clearly and read any important visible text.';
  let geminiFailure = '';

  if (geminiKey) {
    try {
      onProgress?.('Generating image description with Gemini…');
      const reply = await askGeminiVision(source, visionPrompt, geminiKey, simplified);
      if (reply) {
        return {
          mode: 'describe',
          extractedText: '',
          answer: reply,
          sourceLabel: 'Gemini image description',
        };
      }
    } catch (err) {
      geminiFailure = formatGeminiError(err);
      onProgress?.(`Gemini unavailable (${geminiFailure}). Falling back to local analysis…`);
    }
  }

  onProgress?.('Checking on-device vision…');
  const onDevice = await askOnDeviceVision(source, visionPrompt, simplified);
  if (onDevice) {
    return {
      mode: 'describe',
      extractedText: '',
      answer: onDevice,
      sourceLabel: 'On-device AI image description',
    };
  }

  onProgress?.('Analyzing image locally…');
  const [localVisual, ocrText] = await Promise.all([
    analyzeImageLocally(source),
    extractText(source, ocrLanguage, p => onProgress?.(`Scanning image & text… ${Math.round(p * 100)}%`)).catch(() => ''),
  ]);

  const parts = [localVisual.summary];
  if (ocrText) {
    parts.push(`Text found in the image: ${ocrText}`);
  } else if (geminiFailure) {
    parts.push(`Gemini image description failed (${geminiFailure}) and no clear printed text was detected locally.`);
  } else {
    parts.push('No clear printed text was detected. For rich AI scene descriptions, add a Gemini API key in Accessibility settings (or VITE_GEMINI_API_KEY in .env).');
  }

  return {
    mode: 'describe',
    extractedText: ocrText,
    answer: parts.join('\n\n'),
    sourceLabel: geminiFailure ? 'Local fallback summary' : 'Local visual & text summary',
  };
}
