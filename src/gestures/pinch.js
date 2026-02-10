/**
 * pinch.js – Left-hand gesture state machine.
 *
 * Tracks the left hand through three states:
 *   'absent' → hand not visible
 *   'open'   → palm open (3+ fingers extended)
 *   'closed' → fist or pinch (< 3 fingers extended)
 *
 * Actions fire on transitions:
 *   absent/closed → open  = 'toggle' (toggle write mode)
 *   open → closed         = 'clear'  (clear canvas)
 *
 * Each transition requires LEFT_HAND_CONFIRM_FRAMES consecutive frames
 * in the new state to prevent noise-triggered actions.
 */

import { LEFT_HAND_OPEN_MIN_FINGERS, LEFT_HAND_CONFIRM_FRAMES } from '../config/constants.js';
import { countExtendedFingers } from './fingerState.js';

/** @type {'absent' | 'open' | 'closed'} */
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
 * @param {(action: 'toggle' | 'clear') => void} cb
 */
export function onLeftHandAction(cb) {
  actionCallback = cb;
}

/**
 * Determine the raw state of the left hand this frame.
 *
 * @param {import('@mediapipe/hands').NormalizedLandmarkList | null} landmarks
 * @returns {'absent' | 'open' | 'closed'}
 */
function classifyLeftHand(landmarks) {
  if (!landmarks) return 'absent';

  const extended = countExtendedFingers(landmarks);
  return extended >= LEFT_HAND_OPEN_MIN_FINGERS ? 'open' : 'closed';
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

    // absent/closed → open  = toggle write mode
    if ((prev === 'absent' || prev === 'closed') && confirmedState === 'open') {
      actionCallback('toggle');
    }

    // open → closed = clear canvas
    if (prev === 'open' && confirmedState === 'closed') {
      actionCallback('clear');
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
