// Live camera capture using getUserMedia with clean modal UI and front/back switching.

import { icon } from './svg.js';

let activeStream = null;
let currentFacing = 'environment';

export function stopCameraStream() {
  if (!activeStream) return;
  activeStream.getTracks().forEach(track => track.stop());
  activeStream = null;
}

/**
 * Open a full-accessible camera modal, let the user preview and capture a JPEG File,
 * and return the captured File (or null if cancelled).
 * Rejects if getUserMedia is unavailable/denied so caller can fall back to file input.
 */
export async function capturePhotoFromCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Camera API unavailable in this browser.');
  }

  let facing = currentFacing;
  const dialog = document.createElement('dialog');
  dialog.className = 'camera-dialog';
  dialog.setAttribute('aria-label', 'Take a photo');
  dialog.innerHTML = `
    <div class="camera-shell">
      <div class="camera-header">
        <div class="camera-title-wrap">
          <span class="page-kicker" aria-hidden="true">OPTIC MODULE // LIVE CAPTURE</span>
          <h2>Take a photo</h2>
        </div>
        <button type="button" class="button secondary" data-cam="close" aria-label="Close camera">${icon('x')} Close</button>
      </div>
      <div class="camera-stage">
        <video autoplay playsinline muted></video>
        <div class="camera-hud" aria-hidden="true">
          <span class="camera-hud-tag">OPTIC FEED // STANDBY</span>
          <div class="camera-reticle"></div>
        </div>
      </div>
      <p class="status camera-status" role="status">Starting camera…</p>
      <div class="actions camera-actions">
        <button type="button" class="button primary" data-cam="snap" disabled>${icon('camera')} Take picture</button>
        <button type="button" class="button secondary" data-cam="flip">${icon('switch-camera')} Switch camera</button>
      </div>
    </div>
  `;

  document.body.appendChild(dialog);
  const video = dialog.querySelector('video');
  const statusEl = dialog.querySelector('.camera-status');
  const hudTag = dialog.querySelector('.camera-hud-tag');
  const snapBtn = dialog.querySelector('[data-cam="snap"]');
  const flipBtn = dialog.querySelector('[data-cam="flip"]');
  const closeBtn = dialog.querySelector('[data-cam="close"]');

  async function startStream(facingMode) {
    stopCameraStream();
    statusEl.textContent = 'Starting camera…';
    if (hudTag) hudTag.textContent = 'OPTIC FEED // INITIALIZING';
    snapBtn.disabled = true;
    try {
      activeStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
    } catch {
      activeStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    }
    video.srcObject = activeStream;
    await video.play();
    snapBtn.disabled = false;
    if (hudTag) hudTag.textContent = 'OPTIC FEED // LOCKED';
    statusEl.textContent = 'Camera ready. Hold steady and select Take picture.';
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      stopCameraStream();
      if (dialog.open) dialog.close();
      dialog.remove();
    };

    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      if (settled) return;
      settled = true;
      cleanup();
      resolve(null);
    });

    closeBtn.addEventListener('click', () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(null);
    });

    flipBtn.addEventListener('click', async () => {
      facing = facing === 'environment' ? 'user' : 'environment';
      currentFacing = facing;
      try {
        await startStream(facing);
      } catch {
        statusEl.textContent = 'Could not switch camera.';
      }
    });

    snapBtn.addEventListener('click', () => {
      if (settled || !video.videoWidth) return;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => {
        if (settled) return;
        settled = true;
        cleanup();
        if (!blob) {
          resolve(null);
          return;
        }
        const file = new File([blob], `sahaay-photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
        resolve(file);
      }, 'image/jpeg', 0.9);
    });

    dialog.showModal();
    startStream(facing).catch(err => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    });
  });
}
