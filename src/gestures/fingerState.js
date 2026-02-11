/**
 * fingerState.js – Detect whether individual fingers are extended or curled.
 *
 * The core heuristic: a finger is "up" when its TIP landmark has a lower y
 * value (higher on screen) than its PIP (proximal interphalangeal) joint,
 * with a configurable margin to avoid jitter.
 */

import { LANDMARKS, FINGER_UP_MARGIN, PINCH_THRESHOLD } from '../config/constants.js';

/**
 * Check if the index finger is extended.
 *
 * @param {import('@mediapipe/hands').NormalizedLandmarkList} landmarks
 * @returns {boolean}
 */
export function isIndexFingerUp(landmarks) {
  if (!landmarks || landmarks.length === 0) return false;

  const tip = landmarks[LANDMARKS.INDEX_TIP];
  const pip = landmarks[LANDMARKS.INDEX_PIP];
  if (!tip || !pip) return false;

  return tip.y < pip.y - FINGER_UP_MARGIN;
}

/**
 * Check if the pinky finger is extended.
 *
 * @param {import('@mediapipe/hands').NormalizedLandmarkList} landmarks
 * @returns {boolean}
 */
export function isPinkyUp(landmarks) {
  if (!landmarks || landmarks.length === 0) return false;

  const tip = landmarks[LANDMARKS.PINKY_TIP];
  const pip = landmarks[LANDMARKS.PINKY_PIP];
  if (!tip || !pip) return false;

  return tip.y < pip.y - FINGER_UP_MARGIN;
}

/**
 * Count how many of the four main fingers (index, middle, ring, pinky)
 * are extended. Used to distinguish open palm from fist on the left hand.
 *
 * @param {import('@mediapipe/hands').NormalizedLandmarkList} landmarks
 * @returns {number} 0–4
 */
/**
 * Check if the thumb tip and index tip are close enough for a "pinch".
 *
 * @param {import('@mediapipe/hands').NormalizedLandmarkList} landmarks
 * @returns {boolean}
 */
export function isThumbIndexPinch(landmarks) {
  if (!landmarks || landmarks.length === 0) return false;

  const thumb = landmarks[LANDMARKS.THUMB_TIP];
  const index = landmarks[LANDMARKS.INDEX_TIP];
  if (!thumb || !index) return false;

  const dx = thumb.x - index.x;
  const dy = thumb.y - index.y;
  return Math.sqrt(dx * dx + dy * dy) < PINCH_THRESHOLD;
}

export function countExtendedFingers(landmarks) {
  if (!landmarks || landmarks.length === 0) return 0;

  const pairs = [
    [LANDMARKS.INDEX_TIP, LANDMARKS.INDEX_PIP],
    [LANDMARKS.MIDDLE_TIP, LANDMARKS.MIDDLE_PIP],
    [LANDMARKS.RING_TIP, LANDMARKS.RING_PIP],
    [LANDMARKS.PINKY_TIP, LANDMARKS.PINKY_PIP],
  ];

  let count = 0;
  for (const [tipIdx, pipIdx] of pairs) {
    const tip = landmarks[tipIdx];
    const pip = landmarks[pipIdx];
    if (tip && pip && tip.y < pip.y - FINGER_UP_MARGIN) {
      count++;
    }
  }

  return count;
}
