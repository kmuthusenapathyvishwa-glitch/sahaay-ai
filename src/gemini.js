import { GoogleGenAI } from '@google/genai';

/**
 * Create a browser-safe GoogleGenAI client for Gemini Interactions or Live APIs.
 */
export function createGeminiClient(apiKey, { apiVersion } = {}) {
  const key = (apiKey || '').trim();
  if (!key) throw new Error('Gemini API key is required.');
  return new GoogleGenAI(
    apiVersion ? { apiKey: key, httpOptions: { apiVersion } } : { apiKey: key },
  );
}

/**
 * Extract a concise, user-friendly message from Gemini SDK or HTTP errors.
 */
export function formatGeminiError(err) {
  if (!err) return 'Unknown Gemini API error.';
  const raw = err instanceof Error ? err.message : String(err);
  const trimmed = raw.trim();
  if (!trimmed) return 'Gemini API request failed.';
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed?.error?.message) return parsed.error.message;
    } catch {}
  }
  return trimmed;
}

/**
 * Encode raw bytes to base64 safely in chunks to avoid call-stack limits.
 */
export function bytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/**
 * Decode a base64 string to Uint8Array.
 */
export function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Convert a Blob, File, data URL, or object/http URL into base64 and mimeType.
 */
export async function sourceToBase64(source) {
  let dataUrl;
  if (typeof source === 'string') {
    if (source.startsWith('data:')) {
      dataUrl = source;
    } else {
      const res = await fetch(source);
      if (!res.ok) throw new Error('Could not load image data.');
      const blob = await res.blob();
      dataUrl = await blobToDataUrl(blob);
    }
  } else {
    dataUrl = await blobToDataUrl(source);
  }

  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) throw new Error('Unsupported image encoding.');
  return { dataUrl, mimeType: match[1], base64Data: match[2] };
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(blob);
  });
}
