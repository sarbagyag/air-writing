/**
 * gestureMap.js – Two-hand gesture resolver.
 *
 * Right hand → drawing (index finger up when write mode ON)
 * Left hand  → control (open palm = toggle, fist = clear)
 *
 * NOTE: MediaPipe labels hands from the camera's perspective.
 * With a front-facing camera, the user's right hand is labelled "Left"
 * by MediaPipe, and vice versa. We flip the labels here.
 */

import { isIndexFingerUp } from './fingerState.js';
import { processLeftHand } from './pinch.js';

/**
 * @typedef {'draw' | 'idle'} GestureAction
 */

/**
 * Split MediaPipe results into left-hand and right-hand landmarks
 * from the USER's perspective (flipped from MediaPipe's camera-perspective labels).
 *
 * @param {import('@mediapipe/hands').Results} results
 * @returns {{ leftLandmarks: object | null, rightLandmarks: object | null }}
 */
export function splitHands(results) {
  let leftLandmarks = null;
  let rightLandmarks = null;

  if (!results.multiHandLandmarks || !results.multiHandedness) {
    return { leftLandmarks, rightLandmarks };
  }

  for (let i = 0; i < results.multiHandLandmarks.length; i++) {
    const landmarks = results.multiHandLandmarks[i];
    const handedness = results.multiHandedness[i];
    if (!handedness || !handedness.label) continue;

    // Flip: MediaPipe "Right" (from camera view) = user's left hand.
    if (handedness.label === 'Right') {
      leftLandmarks = landmarks;
    } else if (handedness.label === 'Left') {
      rightLandmarks = landmarks;
    }
  }

  return { leftLandmarks, rightLandmarks };
}

/**
 * Process the left hand (control hand) and determine the right hand action.
 *
 * @param {{ leftLandmarks: object | null, rightLandmarks: object | null }} hands
 * @param {boolean} writeMode
 * @returns {GestureAction}
 */
export function resolveGesture({ leftLandmarks, rightLandmarks }, writeMode) {
  // Always process left hand state machine (handles toggle/clear internally).
  processLeftHand(leftLandmarks);

  // Right hand only draws when write mode is on and index finger is raised.
  if (writeMode && rightLandmarks && isIndexFingerUp(rightLandmarks)) {
    return 'draw';
  }

  return 'idle';
}
