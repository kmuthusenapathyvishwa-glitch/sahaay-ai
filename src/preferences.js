const storageKey = 'sahaay-settings';
export const accessibilityKey = 'sahaay_accessibility_v1';

export const geminiVoices = [
  ['Kore', 'Kore (Firm, clear)'],
  ['Aoede', 'Aoede (Breezy)'],
  ['Sulafat', 'Sulafat (Warm)'],
  ['Charon', 'Charon (Informative)'],
  ['Puck', 'Puck (Upbeat)'],
  ['Zephyr', 'Zephyr (Bright)'],
];

const defaults = {
  language: 'en-IN',
  size: 'default',
  contrast: false,
  modes: [],
  flowMode: true,
  autoSpeakImages: true,
  geminiVoice: 'Kore',
  wisprToken: '',
  wisprEndpoint: '',
  geminiKey: '',
};

export const languages = [
  ['en-IN', 'English (India)'],
  ['hi-IN', 'हिन्दी (Hindi)', 'hin'],
  ['ta-IN', 'தமிழ் (Tamil)', 'tam'],
  ['te-IN', 'తెలుగు (Telugu)', 'tel'],
];

export const modes = [
  ['visual', 'eye', 'Visual assistance', 'Larger text and spoken assistant replies.'],
  ['hearing', 'ear', 'Hearing assistance', 'Put Speech to text first in Speech tools.'],
  ['speech', 'volume-2', 'Speech assistance', 'Put Text to speech first in Speech tools.'],
  ['mobility', 'keyboard', 'Mobility-friendly controls', 'Extra room around controls and larger targets.'],
  ['cognitive', 'text', 'Simplified help', 'Shorter assistant replies and simpler instructions.'],
];

/**
 * Validate and normalize the 7 accessibility & tool preferences synced with Supabase.
 */
export function normalizeAccessibilitySettings(saved = {}) {
  const source = saved && typeof saved === 'object' ? saved : {};
  return {
    language: languages.some(([code]) => code === source.language) ? source.language : defaults.language,
    size: ['default', 'large', 'extra'].includes(source.size) ? source.size : defaults.size,
    contrast: source.contrast === true,
    modes: Array.isArray(source.modes) ? modes.map(([mode]) => mode).filter(mode => source.modes.includes(mode)) : [],
    flowMode: source.flowMode !== false,
    autoSpeakImages: source.autoSpeakImages !== false,
    geminiVoice: geminiVoices.some(([voice]) => voice === source.geminiVoice) ? source.geminiVoice : defaults.geminiVoice,
  };
}

/**
 * Return a plain object of accessibility preferences safe for Supabase user_metadata (excludes API keys).
 */
export function accountPreferencesSnapshot(source = settings) {
  return normalizeAccessibilitySettings(source);
}

function readRawLocal() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return {};
  }
}

function readSettings() {
  const saved = readRawLocal();
  return {
    ...normalizeAccessibilitySettings(saved),
    wisprToken: typeof saved.wisprToken === 'string' ? saved.wisprToken : '',
    wisprEndpoint: typeof saved.wisprEndpoint === 'string' ? saved.wisprEndpoint : '',
    geminiKey: typeof saved.geminiKey === 'string' ? saved.geminiKey : '',
  };
}

export const settings = readSettings();
export const active = mode => settings.modes.includes(mode);

const envValue = key => (import.meta.env?.[key] || '').trim();

export const hasEnvGeminiKey = () => Boolean(envValue('VITE_GEMINI_API_KEY'));
export const hasEnvWisprToken = () => Boolean(envValue('VITE_WISPR_TOKEN'));
export const getGeminiKey = () => settings.geminiKey.trim() || envValue('VITE_GEMINI_API_KEY');
export const getWisprToken = () => settings.wisprToken.trim() || envValue('VITE_WISPR_TOKEN');
export const getWisprEndpoint = () => settings.wisprEndpoint.trim() || envValue('VITE_WISPR_ENDPOINT');

export function applySettings() {
  const { dataset } = document.documentElement;
  dataset.contrast = String(settings.contrast);
  dataset.size = settings.size === 'default' && active('visual') ? 'large' : settings.size;
  dataset.mobility = String(active('mobility'));
}

export function updateSettings(patch) {
  Object.assign(settings, patch);
  try { localStorage.setItem(storageKey, JSON.stringify(settings)); } catch {}
  applySettings();
}

/**
 * Apply account-synced accessibility preferences in memory while preserving device-local API keys.
 */
export function setAccountSettings(saved = {}) {
  Object.assign(settings, normalizeAccessibilitySettings(saved));
  applySettings();
}

/**
 * Persist device-local API keys in localStorage without sending them to Supabase or overwriting guest prefs.
 */
export function updateLocalKeys(patch) {
  const localPatch = {};
  for (const key of ['geminiKey', 'wisprToken', 'wisprEndpoint']) {
    if (Object.hasOwn(patch, key)) localPatch[key] = patch[key];
  }
  Object.assign(settings, localPatch);
  const existing = readRawLocal();
  try { localStorage.setItem(storageKey, JSON.stringify({ ...existing, ...localPatch })); } catch {}
}

/**
 * Restore local guest preferences and API keys when signing out.
 */
export function restoreLocalSettings() {
  Object.assign(settings, readSettings());
  applySettings();
}
