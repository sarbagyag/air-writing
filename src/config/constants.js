/**
 * Application-wide constants for air-dsa.
 * Centralised here so every module pulls from one source of truth.
 */

// ── MediaPipe Hands configuration ──────────────────────────────────────────
export const HANDS_CONFIG = {
  maxNumHands: 2,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.6,
};

// ── Camera / video feed ────────────────────────────────────────────────────
export const CAMERA_CONFIG = {
  width: 1280,
  height: 720,
  facingMode: 'user',
};

// ── Landmark indices (MediaPipe hand model) ────────────────────────────────
export const LANDMARKS = {
  WRIST: 0,
  THUMB_TIP: 4,
  THUMB_IP: 3,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_DIP: 7,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_TIP: 12,
  RING_PIP: 14,
  RING_TIP: 16,
  PINKY_PIP: 18,
  PINKY_TIP: 20,
};

// ── Gesture thresholds ─────────────────────────────────────────────────────

/**
 * Finger is considered "up" when the tip is above (lower y) the PIP joint
 * by at least this normalised margin.
 */
export const FINGER_UP_MARGIN = 0.02;

/**
 * Maximum normalised distance between thumb tip and index tip
 * to count as a "pinch" on the right (drawing) hand.
 */
export const PINCH_THRESHOLD = 0.06;

/**
 * Minimum number of fingers that must be extended on the left hand
 * for it to count as "open". 3+ fingers open = open palm.
 */
export const LEFT_HAND_OPEN_MIN_FINGERS = 3;

/**
 * Consecutive frames the left hand must hold a state before we act on it.
 * Prevents flickering between open/closed on noisy frames.
 */
export const LEFT_HAND_CONFIRM_FRAMES = 6;

// ── Drawing ────────────────────────────────────────────────────────────────
export const DRAW = {
  COLOR: '#ffffff',
  LINE_WIDTH: 4,
  /** Number of past points used for moving-average smoothing. */
  SMOOTHING_WINDOW: 5,
  /** Minimum pixel distance between two recorded points (reduces clutter). */
  MIN_POINT_DISTANCE: 2,
};

// ── Shape types ────────────────────────────────────────────────────────────
export const SHAPE_TYPES = {
  LINE: 'line',
  ARROW: 'arrow',
  ARROW_LINE: 'arrow_line',
  RECTANGLE: 'rectangle',
  ARRAY_BOX: 'array_box',
};

export const DEFAULT_ARRAY_CELLS = 5;

// ── Pointer cursor ─────────────────────────────────────────────────────────
export const POINTER = {
  RADIUS: 8,
  FILL: 'rgba(233, 69, 96, 0.6)',
  STROKE: '#e94560',
  STROKE_WIDTH: 2,
};

// ── UI ─────────────────────────────────────────────────────────────────────
export const COLORS = [
  '#ffffff',
  '#e94560',
  '#0f3460',
  '#16c79a',
  '#f5a623',
  '#8b5cf6',
  '#1a1a2e',
];

export const LINE_WIDTHS = [2, 4, 6, 10];

/** Radius (in canvas pixels) around the pointer used for erasing. */
export const ERASER_RADIUS = 20;
