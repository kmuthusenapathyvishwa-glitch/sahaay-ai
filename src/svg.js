// Custom soft-future sci-fi SVG logo, flowing silk-wave schematic, and unified icon library for Sahaay AI.

const CUSTOM_SVGS = {
  'brand-logo': {
    viewBox: '0 0 32 32',
    body: `
      <path class="svg-soft-halo" d="M6.5 22.5C5 16.5 7.5 9.5 14.5 6.5" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="3 3"/>
      <path d="M9.8 11.6C9.8 8.7 12.4 7.2 15.9 7.2C19.1 7.2 21 8.8 21 10.9C21 13.4 17.6 14.3 14.7 15.4C11.4 16.6 9.1 18 9.1 20.9C9.1 23.7 11.7 25.3 15.4 25.3C18.8 25.3 21.3 23.7 21.8 21.2" stroke="currentColor" stroke-width="3.1" stroke-linecap="round"/>
      <path class="svg-star" d="M23.6 4.8L24.6 7.8L27.6 8.8L24.6 9.8L23.6 12.8L22.6 9.8L19.6 8.8L22.6 7.8Z"/>
      <circle class="svg-node" cx="8.2" cy="14.2" r="1.4"/>
    `,
  },

  'core-pulse': {
    viewBox: '0 0 24 24',
    body: `
      <circle class="svg-secondary" cx="12" cy="12" r="9" stroke-width="1.35" stroke-dasharray="4 3"/>
      <path class="svg-fill-soft" d="M12 5.2L13.6 10.4L18.8 12L13.6 13.6L12 18.8L10.4 13.6L5.2 12L10.4 10.4Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      <circle class="svg-node" cx="18.2" cy="6.2" r="1.2"/>
    `,
  },

  'tool-voice': {
    viewBox: '0 0 32 32',
    body: `
      <circle class="svg-secondary" cx="16" cy="16" r="12.6" stroke-width="1.25" stroke-dasharray="4 3"/>
      <rect class="svg-fill-soft" x="12.5" y="7" width="7" height="11" rx="3.5" stroke="currentColor" stroke-width="1.75"/>
      <path d="M9.6 15.5a6.4 6.4 0 0 0 12.8 0" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M16 22v3.8M12.5 25.8h7" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <path class="svg-secondary" d="M6.8 12.8a9 9 0 0 0 0 6.4M25.2 12.8a9 9 0 0 1 0 6.4" stroke-width="1.45" stroke-linecap="round"/>
      <path class="svg-star" d="M24.2 5.2L24.8 7L26.6 7.6L24.8 8.2L24.2 10L23.6 8.2L21.8 7.6L23.6 7Z"/>
    `,
  },

  'tool-speech': {
    viewBox: '0 0 32 32',
    body: `
      <rect class="svg-fill-soft" x="4.5" y="5.5" width="23" height="21" rx="7" stroke="currentColor" stroke-width="1.65"/>
      <path d="M9.6 14v4M12.8 11.2v9.6M16 9v14M19.2 11.8v8.4M22.4 14.2v3.6" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/>
      <circle class="svg-node" cx="16" cy="9" r="1.35"/>
      <path class="svg-star" d="M25.2 4.5L25.7 6L27.2 6.5L25.7 7L25.2 8.5L24.7 7L23.2 6.5L24.7 6Z"/>
    `,
  },

  'tool-image': {
    viewBox: '0 0 32 32',
    body: `
      <path d="M5.5 11V8a2.5 2.5 0 0 1 2.5-2.5h3M21 5.5h3A2.5 2.5 0 0 1 26.5 8v3M26.5 21v3a2.5 2.5 0 0 1-2.5 2.5h-3M11 26.5H8A2.5 2.5 0 0 1 5.5 24v-3" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <circle class="svg-fill-soft" cx="16" cy="16" r="5.6" stroke="currentColor" stroke-width="1.65"/>
      <circle class="svg-secondary" cx="16" cy="16" r="2.2" stroke-width="1.5"/>
      <path class="svg-secondary" d="M7.5 16h17" stroke-width="1.5" stroke-linecap="round"/>
      <path class="svg-star" d="M24 6.2L24.5 7.7L26 8.2L24.5 8.7L24 10.2L23.5 8.7L22 8.2L23.5 7.7Z"/>
    `,
  },

  'tool-simplify': {
    viewBox: '0 0 32 32',
    body: `
      <rect class="svg-fill-soft" x="5.5" y="5" width="21" height="22" rx="5.5" stroke="currentColor" stroke-width="1.65"/>
      <circle class="svg-node" cx="10.4" cy="12" r="1.35"/>
      <circle class="svg-node" cx="10.4" cy="16.5" r="1.35"/>
      <circle class="svg-node" cx="10.4" cy="21" r="1.35"/>
      <path d="M13.6 12h8.2M13.6 16.5h6.6M13.6 21h4.8" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <path class="svg-star" d="M24.2 4.6L24.7 6.1L26.2 6.6L24.7 7.1L24.2 8.6L23.7 7.1L22.2 6.6L23.7 6.1Z"/>
    `,
  },

  'scanner-graphic': {
    viewBox: '0 0 64 64',
    body: `
      <path d="M11 21V15a4 4 0 0 1 4-4h6M43 11h6a4 4 0 0 1 4 4v6M53 43v6a4 4 0 0 1-4 4h-6M21 53h-6a4 4 0 0 1-4-4v-6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <circle class="svg-fill-soft" cx="32" cy="32" r="15" stroke="currentColor" stroke-width="1.4" stroke-dasharray="5 4"/>
      <circle class="svg-secondary" cx="32" cy="32" r="9.5" stroke-width="1.6"/>
      <circle cx="32" cy="32" r="3.8" class="svg-fill-soft" stroke="currentColor" stroke-width="1.6"/>
      <path class="svg-secondary" d="M15 32h34" stroke-width="1.8" stroke-linecap="round"/>
      <path class="svg-star" d="M47 13.5L47.9 16.1L50.5 17L47.9 17.9L47 20.5L46.1 17.9L43.5 17L46.1 16.1Z"/>
    `,
  },

  // ── 24x24 UI & Control Icons ──────────────────────────────────────────────────

  sparkles: {
    viewBox: '0 0 24 24',
    body: `
      <circle class="svg-secondary" cx="12" cy="12" r="8.8" stroke-width="1.35" stroke-dasharray="4 3"/>
      <path class="svg-fill-soft" d="M12 5L13.7 10.3L19 12L13.7 13.7L12 19L10.3 13.7L5 12L10.3 10.3Z" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/>
      <circle class="svg-node" cx="18.2" cy="5.8" r="1.2"/>
    `,
  },

  mic: {
    viewBox: '0 0 24 24',
    body: `
      <rect class="svg-fill-soft" x="9" y="3.8" width="6" height="9.8" rx="3" stroke="currentColor" stroke-width="1.75"/>
      <path d="M5.8 11.5a6.2 6.2 0 0 0 12.4 0" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M12 17.7v3.3M8.8 21h6.4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <circle class="svg-node" cx="17.5" cy="5.5" r="1.15"/>
    `,
  },

  'mic-off': {
    viewBox: '0 0 24 24',
    body: `
      <rect class="svg-fill-soft" x="9" y="3.8" width="6" height="9.8" rx="3" stroke="currentColor" stroke-width="1.75"/>
      <path d="M5.8 11.5a6.2 6.2 0 0 0 10.6 4.4M18.2 11.5c0 .9-.2 1.8-.5 2.6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M12 17.7v3.3M8.8 21h6.4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <path class="svg-secondary" d="M4.5 4.5l15 15" stroke-width="1.85" stroke-linecap="round"/>
    `,
  },

  waves: {
    viewBox: '0 0 24 24',
    body: `
      <path d="M4.5 9.5v5M8.2 6.8v10.4M12 4.4v15.2M15.8 7.5v9M19.5 9.8v4.4" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/>
      <circle class="svg-node" cx="12" cy="4.4" r="1.15"/>
    `,
  },

  'scan-line': {
    viewBox: '0 0 24 24',
    body: `
      <path d="M4.5 9V6.5a2 2 0 0 1 2-2H9M15 4.5h2.5a2 2 0 0 1 2 2V9M19.5 15v2.5a2 2 0 0 1-2 2H15M9 19.5H6.5a2 2 0 0 1-2-2V15" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <path class="svg-secondary" d="M6 12h12" stroke-width="1.75" stroke-linecap="round"/>
      <circle class="svg-fill-soft" cx="12" cy="12" r="2.8" stroke="currentColor" stroke-width="1.5"/>
    `,
  },

  text: {
    viewBox: '0 0 24 24',
    body: `
      <rect class="svg-fill-soft" x="4.5" y="4" width="15" height="16" rx="3.5" stroke="currentColor" stroke-width="1.65"/>
      <circle class="svg-node" cx="8" cy="9.6" r="1"/>
      <circle class="svg-node" cx="8" cy="13.4" r="1"/>
      <path d="M10.8 9.6h5.2M10.8 13.4h4.2M7.8 16.8h5.2" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/>
    `,
  },

  accessibility: {
    viewBox: '0 0 24 24',
    body: `
      <circle class="svg-secondary" cx="12" cy="12" r="9.4" stroke-width="1.45" stroke-dasharray="14 3.5"/>
      <circle cx="12" cy="7.2" r="1.7" class="svg-fill-soft" stroke="currentColor" stroke-width="1.65"/>
      <path d="M7.4 10.8h9.2M12 11v4l-2.2 3.5M12 15l2.2 3.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
    `,
  },

  settings: {
    viewBox: '0 0 24 24',
    body: `
      <rect class="svg-fill-soft" x="4.5" y="4.5" width="15" height="15" rx="5" stroke="currentColor" stroke-width="1.65"/>
      <circle class="svg-secondary" cx="12" cy="12" r="3.4" stroke-width="1.65"/>
      <circle cx="12" cy="12" r="1.2" fill="currentColor"/>
      <path class="svg-secondary" d="M12 5.2v2.2M12 16.6v2.2M5.2 12h2.2M16.6 12h2.2" stroke-width="1.3" stroke-linecap="round"/>
    `,
  },

  camera: {
    viewBox: '0 0 24 24',
    body: `
      <path class="svg-fill-soft" d="M4.5 7.8h3.1l1.4-2.3h6l1.4 2.3h3.1a2 2 0 0 1 2 2v7.9a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V9.8a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      <circle cx="12" cy="13.2" r="3.5" stroke="currentColor" stroke-width="1.65"/>
      <circle class="svg-secondary" cx="12" cy="13.2" r="1.35" stroke-width="1.4"/>
      <circle class="svg-node" cx="17.8" cy="10.4" r="1"/>
    `,
  },

  paperclip: {
    viewBox: '0 0 24 24',
    body: `
      <path d="M15.4 6.8L8.4 13.8a2.8 2.8 0 0 0 4 4l7.2-7.2a4.3 4.3 0 0 0-6.1-6.1l-7.7 7.7a5.9 5.9 0 0 0 8.4 8.4l5.2-5.2" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="svg-node" cx="18" cy="6" r="1.15"/>
    `,
  },

  'arrow-up': {
    viewBox: '0 0 24 24',
    body: `
      <path d="M12 18.5V6M6.8 11L12 5.6L17.2 11" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="svg-secondary" d="M8.8 20.4h6.4" stroke-width="1.5" stroke-linecap="round"/>
    `,
  },

  'arrow-left': {
    viewBox: '0 0 24 24',
    body: `
      <path d="M18.2 12H5.8M11 6.8L5.6 12L11 17.2" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="svg-node" cx="19.2" cy="12" r="1.15"/>
    `,
  },

  'arrow-right': {
    viewBox: '0 0 24 24',
    body: `
      <path d="M5.8 12h12.4M13 6.8L18.4 12L13 17.2" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="svg-node" cx="4.8" cy="12" r="1.15"/>
    `,
  },

  play: {
    viewBox: '0 0 24 24',
    body: `
      <path class="svg-fill-soft" d="M7.5 6.1c0-.9 1-1.5 1.8-1l9.2 5.9c.7.5.7 1.5 0 2l-9.2 5.9c-.8.5-1.8-.1-1.8-1V6.1Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
      <path class="svg-secondary" d="M20.2 8.4a6.2 6.2 0 0 1 0 7.2" stroke-width="1.4" stroke-linecap="round"/>
    `,
  },

  'rotate-ccw': {
    viewBox: '0 0 24 24',
    body: `
      <path d="M5 11.8a7.2 7.2 0 1 0 1.9-4.9L5 8.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M4.8 4.8v4h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="svg-node" cx="12" cy="12" r="1.35"/>
    `,
  },

  pause: {
    viewBox: '0 0 24 24',
    body: `
      <rect class="svg-fill-soft" x="6.5" y="5.5" width="3.8" height="13" rx="1.4" stroke="currentColor" stroke-width="1.75"/>
      <rect class="svg-fill-soft" x="13.7" y="5.5" width="3.8" height="13" rx="1.4" stroke="currentColor" stroke-width="1.75"/>
    `,
  },

  square: {
    viewBox: '0 0 24 24',
    body: `
      <rect class="svg-fill-soft" x="5.8" y="5.8" width="12.4" height="12.4" rx="3" stroke="currentColor" stroke-width="1.75"/>
      <circle class="svg-node" cx="12" cy="12" r="1.35"/>
    `,
  },

  'volume-2': {
    viewBox: '0 0 24 24',
    body: `
      <path class="svg-fill-soft" d="M4.2 9.6h3.6l4.4-3.7a.8.8 0 0 1 1.3.6v11a.8.8 0 0 1-1.3.6l-4.4-3.7H4.2a1 1 0 0 1-1-1v-2.8a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      <path class="svg-secondary" d="M16.2 9.2a4.3 4.3 0 0 1 0 5.6M18.8 6.6a8 8 0 0 1 0 10.8" stroke-width="1.7" stroke-linecap="round"/>
    `,
  },

  image: {
    viewBox: '0 0 24 24',
    body: `
      <rect class="svg-fill-soft" x="4" y="4.5" width="16" height="15" rx="3.5" stroke="currentColor" stroke-width="1.7"/>
      <circle class="svg-node" cx="8.8" cy="9.4" r="1.35"/>
      <path class="svg-secondary" d="M5.5 16.4l3.8-3.8 2.9 2.7 3.2-3.5 4.2 4.6" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>
    `,
  },

  upload: {
    viewBox: '0 0 24 24',
    body: `
      <path d="M12 15.2V5M7.6 9.4L12 4.8L16.4 9.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="svg-secondary" d="M4.8 15.5v2.2a2.2 2.2 0 0 0 2.2 2.2h10a2.2 2.2 0 0 0 2.2-2.2v-2.2" stroke-width="1.75" stroke-linecap="round"/>
    `,
  },

  eye: {
    viewBox: '0 0 24 24',
    body: `
      <path class="svg-fill-soft" d="M3 12s3.5-5.8 9-5.8S21 12 21 12s-3.5 5.8-9 5.8S3 12 3 12Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      <circle class="svg-secondary" cx="12" cy="12" r="3.3" stroke-width="1.65"/>
      <circle cx="12" cy="12" r="1.2" fill="currentColor"/>
    `,
  },

  'trash-2': {
    viewBox: '0 0 24 24',
    body: `
      <path d="M4.8 7h14.4M9.2 7V5.2a1.2 1.2 0 0 1 1.2-1.2h3.2a1.2 1.2 0 0 1 1.2 1.2V7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      <path class="svg-fill-soft" d="M6.8 7l1 11.2a1.8 1.8 0 0 0 1.8 1.6h4.8a1.8 1.8 0 0 0 1.8-1.6L17.2 7" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      <path class="svg-secondary" d="M10.4 10.6v5.2M13.6 10.6v5.2" stroke-width="1.5" stroke-linecap="round"/>
    `,
  },

  check: {
    viewBox: '0 0 24 24',
    body: `
      <path d="M5 12.6l4.5 4.5 9.5-10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="svg-node" cx="19.2" cy="7.2" r="1.2"/>
    `,
  },

  'wand-sparkles': {
    viewBox: '0 0 24 24',
    body: `
      <path d="M4.8 19.2L14.8 9.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
      <path class="svg-star" d="M17.5 3.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z"/>
      <circle class="svg-node" cx="9.6" cy="6.2" r="1.15"/>
      <circle class="svg-node" cx="18.2" cy="14.2" r="1.15"/>
    `,
  },

  ear: {
    viewBox: '0 0 24 24',
    body: `
      <path class="svg-fill-soft" d="M7.2 9.5a4.8 4.8 0 0 1 9.6 0c0 2.9-2.3 3.9-2.7 6.2a2.3 2.3 0 0 1-4.3.7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      <path class="svg-secondary" d="M10.3 10.2a2.1 2.1 0 0 1 3.6 1.5c0 1.3-1.3 1.9-1.3 3" stroke-width="1.5" stroke-linecap="round"/>
      <path class="svg-secondary" d="M19 7a5.8 5.8 0 0 1 0 6" stroke-width="1.45" stroke-linecap="round"/>
    `,
  },

  keyboard: {
    viewBox: '0 0 24 24',
    body: `
      <rect class="svg-fill-soft" x="3.5" y="6" width="17" height="12" rx="2.8" stroke="currentColor" stroke-width="1.7"/>
      <path d="M6.8 9.8h1.8M11.1 9.8h1.8M15.4 9.8h1.8M8 14.2h8" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <circle class="svg-node" cx="17.2" cy="14.2" r="1"/>
    `,
  },

  x: {
    viewBox: '0 0 24 24',
    body: `
      <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
      <circle class="svg-node" cx="12" cy="12" r="1.2"/>
    `,
  },

  'switch-camera': {
    viewBox: '0 0 24 24',
    body: `
      <path d="M6.2 9.5A6.6 6.6 0 0 1 17.4 7l1.4 1.4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M19 5.5v3.1h-3.1" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M17.8 14.5A6.6 6.6 0 0 1 6.6 17l-1.4-1.4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M5 18.5v-3.1h3.1" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="svg-secondary" cx="12" cy="12" r="2.2" stroke-width="1.5"/>
    `,
  },

  'user-round': {
    viewBox: '0 0 24 24',
    body: `
      <circle class="svg-fill-soft" cx="12" cy="8.2" r="3.8" stroke="currentColor" stroke-width="1.75"/>
      <path class="svg-fill-soft" d="M5 19.6a7 7 0 0 1 14 0" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <circle class="svg-node" cx="17.8" cy="5.8" r="1.15"/>
    `,
  },

  shield: {
    viewBox: '0 0 24 24',
    body: `
      <path class="svg-fill-soft" d="M12 3.8l7 3v5.4c0 4.3-2.9 7.5-7 8.8-4.1-1.3-7-4.5-7-8.8V6.8l7-3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      <path class="svg-secondary" d="M9.4 12.2l1.8 1.8 3.6-3.8" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
    `,
  },
};

export function icon(name, extraClass = '') {
  const def = CUSTOM_SVGS[name];
  if (!def) return '';
  const cls = extraClass ? ` class="scifi-svg ${extraClass}"` : ' class="scifi-svg"';
  return `<svg${cls} viewBox="${def.viewBox}" fill="none" aria-hidden="true" focusable="false">${def.body}</svg>`;
}

export function heroHudGraphic() {
  return `<svg class="hero-hud-svg" viewBox="0 0 1200 620" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="silk-wave-main" x1="0" y1="470" x2="1200" y2="210" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.12"/>
        <stop offset="32%" stop-color="#3b82f6" stop-opacity="0.46"/>
        <stop offset="68%" stop-color="#6366f1" stop-opacity="0.42"/>
        <stop offset="100%" stop-color="#a78bfa" stop-opacity="0.16"/>
      </linearGradient>
      <linearGradient id="silk-wave-soft" x1="0" y1="540" x2="1200" y2="260" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#60a5fa" stop-opacity="0.06"/>
        <stop offset="45%" stop-color="#818cf8" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.08"/>
      </linearGradient>
      <linearGradient id="silk-highlight" x1="60" y1="450" x2="1120" y2="220" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="42%" stop-color="#ffffff" stop-opacity="0.72"/>
        <stop offset="72%" stop-color="#bae6fd" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="orbit-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#60a5fa" stop-opacity="0.2"/>
        <stop offset="65%" stop-color="#818cf8" stop-opacity="0.06"/>
        <stop offset="100%" stop-color="#818cf8" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <!-- Soft ambient orbital halo behind hero center-left -->
    <circle cx="330" cy="300" r="240" fill="url(#orbit-glow)"/>
    <g transform="translate(330 300)" opacity="0.5">
      <g class="hud-orbit-cw">
        <circle r="210" stroke="#60a5fa" stroke-width="0.9" stroke-dasharray="14 18" stroke-opacity="0.38"/>
        <circle cx="210" cy="0" r="2.8" fill="#3b82f6" fill-opacity="0.65"/>
        <circle cx="-210" cy="0" r="2.8" fill="#818cf8" fill-opacity="0.65"/>
      </g>
      <g class="hud-orbit-ccw">
        <circle r="154" stroke="#818cf8" stroke-width="0.8" stroke-dasharray="6 14" stroke-opacity="0.34"/>
      </g>
    </g>

    <!-- Dreamy sweeping silk-aurora wave ribbons -->
    <path d="M-40 430 C 210 535, 455 375, 725 275 C 920 202, 1085 230, 1250 185 L 1250 495 C 1020 420, 815 470, 560 545 C 310 618, 95 570, -40 520 Z" fill="url(#silk-wave-soft)"/>
    <path d="M-40 455 C 215 545, 450 385, 710 295 C 920 222, 1090 250, 1250 205 L 1250 365 C 1050 325, 845 365, 595 460 C 335 558, 125 535, -40 495 Z" fill="url(#silk-wave-main)"/>
    <path d="M-30 455 C 215 545, 450 385, 710 295 C 920 222, 1090 250, 1240 205" stroke="url(#silk-highlight)" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M-30 478 C 235 555, 470 405, 730 318 C 930 252, 1095 278, 1240 236" stroke="#ffffff" stroke-opacity="0.45" stroke-width="1" stroke-linecap="round"/>

    <!-- Subtle bokeh / sci-fi spark stars -->
    <g opacity="0.72">
      <circle cx="145" cy="215" r="3" fill="#60a5fa" fill-opacity="0.4"/>
      <circle cx="195" cy="390" r="4.5" fill="#818cf8" fill-opacity="0.28"/>
      <circle cx="485" cy="168" r="2.6" fill="#38bdf8" fill-opacity="0.48"/>
      <circle cx="620" cy="410" r="3.4" fill="#6366f1" fill-opacity="0.32"/>
      <circle cx="1065" cy="145" r="3" fill="#3b82f6" fill-opacity="0.42"/>
      <path d="M448 118l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5Z" fill="#3b82f6" fill-opacity="0.45"/>
      <path d="M180 462l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2Z" fill="#6366f1" fill-opacity="0.42"/>
    </g>
  </svg>`;
}
