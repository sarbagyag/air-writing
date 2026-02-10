/**
 * pinch.js – Left-hand gesture state machine.
 *
 * Tracks the left hand through four states:
 *   'absent' → hand not visible
 *   'open'   → palm open (3+ fingers extended)
 *   'index'  → only index finger up (1 finger extended)
 *   'closed' → fist (0 fingers extended)
 *
 * Actions fire on transitions:
 *   absent/closed → open   = 'toggle'     (toggle write mode)
 *   absent/closed → index  = 'toggleDraw' (toggle draw mode)
 *   open/index → closed    = 'clear'      (clear canvas)
 *
 * Each transition requires LEFT_HAND_CONFIRM_FRAMES consecutive frames
 * in the new state to prevent noise-triggered actions.
 */

import { LEFT_HAND_OPEN_MIN_FINGERS, LEFT_HAND_CONFIRM_FRAMES } from '../config/constants.js';
import { countExtendedFingers, isIndexFingerUp } from './fingerState.js';

/** @type {'absent' | 'open' | 'index' | 'closed'} */
let confirmedState = 'absent';

/** The state we're currently seeing but haven't confirmed yet. */
let pendingState = 'absent';

/** How many consecutive frames we've seen pendingState. */
let pendingFrames = 0;

/** Callback for state-change actions. */
let actionCallback = null;

/**
 * Register a callback for left-hand actions.
 *
 * @param {(action: 'toggle' | 'toggleDraw' | 'clear') => void} cb
 */
export function onLeftHandAction(cb) {
  actionCallback = cb;
}

/**
 * Determine the raw state of the left hand this frame.
 *
 * @param {import('@mediapipe/hands').NormalizedLandmarkList | null} landmarks
 * @returns {'absent' | 'open' | 'index' | 'closed'}
 */
function classifyLeftHand(landmarks) {
  if (!landmarks) return 'absent';

  const extended = countExtendedFingers(landmarks);

  if (extended >= LEFT_HAND_OPEN_MIN_FINGERS) return 'open';
  if (isIndexFingerUp(landmarks) && extended <= 1) return 'index';
  return 'closed';
}

/**
 * Process one frame of left-hand detection.
 *
 * @param {import('@mediapipe/hands').NormalizedLandmarkList | null} landmarks
 */
export function processLeftHand(landmarks) {
  const rawState = classifyLeftHand(landmarks);

  // If raw state matches what we're already waiting to confirm, increment.
  if (rawState === pendingState) {
    pendingFrames++;
  } else {
    // New state detected — start counting from 1.
    pendingState = rawState;
    pendingFrames = 1;
  }

  // Once we've seen enough consistent frames, confirm the transition.
  if (pendingFrames >= LEFT_HAND_CONFIRM_FRAMES && pendingState !== confirmedState) {
    const prev = confirmedState;
    confirmedState = pendingState;

    console.log(`[left-hand] ${prev} → ${confirmedState}`);

    if (!actionCallback) return;

    // → open = toggle write mode (from absent, closed, or index)
    if ((prev === 'absent' || prev === 'closed' || prev === 'index') && confirmedState === 'open') {
      actionCallback('toggle');
    }

    // → index = toggle draw mode (from absent, closed, or open)
    if ((prev === 'absent' || prev === 'closed' || prev === 'open') && confirmedState === 'index') {
      actionCallback('toggleDraw');
    }

    // → closed = deactivate modes (no clearing via gesture)
    if (confirmedState === 'closed' && (prev === 'open' || prev === 'index')) {
      actionCallback('deactivate');
    }
  }
}

/**
 * Reset internal state (e.g. after clearing canvas).
 */
export function resetLeftHand() {
  confirmedState = 'absent';
  pendingState = 'absent';
  pendingFrames = 0;
}
