const storageKey = 'sahaay-settings';
const defaults = { language: 'en-IN', size: 'default', contrast: false, modes: [] };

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

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || typeof saved !== 'object') return { ...defaults };
    return {
      language: languages.some(([code]) => code === saved.language) ? saved.language : defaults.language,
      size: ['default', 'large', 'extra'].includes(saved.size) ? saved.size : defaults.size,
      contrast: saved.contrast === true,
      modes: Array.isArray(saved.modes) ? modes.map(([mode]) => mode).filter(mode => saved.modes.includes(mode)) : [],
    };
  } catch {
    return { ...defaults };
  }
}

export const settings = readSettings();
export const active = mode => settings.modes.includes(mode);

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
