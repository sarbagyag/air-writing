/**
 * camera.js – Webcam initialisation and frame loop.
 *
 * Exports a single `initCamera` function that:
 *  1. Requests user media with the desired constraints.
 *  2. Pipes the stream into a hidden <video> element.
 *  3. Returns a `startFrameLoop(callback)` helper that fires `callback`
 *     on every animation frame with the current video element.
 */

import { CAMERA_CONFIG } from '../config/constants.js';

/**
 * Initialise the webcam.
 *
 * @param {HTMLVideoElement} videoEl – The hidden video element to receive the stream.
 * @returns {Promise<{ startFrameLoop: (cb: (video: HTMLVideoElement) => void) => void }>}
 */
export async function initCamera(videoEl) {
  if (!videoEl) {
    throw new Error('[camera] No <video> element provided.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      width: { ideal: CAMERA_CONFIG.width },
      height: { ideal: CAMERA_CONFIG.height },
      facingMode: CAMERA_CONFIG.facingMode,
    },
    audio: false,
  });

  videoEl.srcObject = stream;

  // Wait until the video is ready to play.
  await new Promise((resolve) => {
    videoEl.onloadedmetadata = () => {
      videoEl.play();
      resolve();
    };
  });

  return {
    /**
     * Start a requestAnimationFrame loop that passes the video element
     * to `callback` on every frame.
     */
    startFrameLoop(callback) {
      const loop = async () => {
        if (videoEl.readyState >= 2) {
          await callback(videoEl);
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },
  };
}
