/**
 * hands.js – MediaPipe Hands initialisation.
 *
 * Wraps the MediaPipe Hands solution so the rest of the app never
 * touches the CDN objects directly.
 */

import { HANDS_CONFIG } from '../config/constants.js';

/**
 * Create and configure a MediaPipe Hands instance.
 *
 * @param {(results: import('@mediapipe/hands').Results) => void} onResults
 *   Callback invoked every time new hand landmarks are available.
 * @returns {import('@mediapipe/hands').Hands} The configured Hands instance.
 */
export function initHands(onResults) {
  /* global Hands – loaded from CDN in index.html */
  if (typeof Hands === 'undefined') {
    throw new Error(
      '[hands] MediaPipe Hands not found. Make sure the CDN script is loaded before main.js.',
    );
  }

  const hands = new Hands({
    locateFile: (file) =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
  });

  hands.setOptions({
    maxNumHands: HANDS_CONFIG.maxNumHands,
    modelComplexity: HANDS_CONFIG.modelComplexity,
    minDetectionConfidence: HANDS_CONFIG.minDetectionConfidence,
    minTrackingConfidence: HANDS_CONFIG.minTrackingConfidence,
  });

  hands.onResults(onResults);

  return hands;
}
