/**
 * airWriter.js – Manages stroke state for air writing.
 *
 * Keeps a list of completed strokes and the current in-progress stroke.
 * Each stroke stores its own colour / width so undo and replay are possible.
 */

import { DRAW, LANDMARKS } from '../config/constants.js';
import { createSmoother } from './smoothing.js';

/**
 * @typedef {{ points: {x:number,y:number}[], color: string, lineWidth: number }} Stroke
 */

/**
 * Create an AirWriter instance.
 *
 * @returns {object} Public API for stroke management.
 */
export function createAirWriter() {
  /** @type {Stroke[]} */
  let strokes = [];

  /** @type {{x:number,y:number}[]} */
  let currentPoints = [];

  let isDrawing = false;
  let color = DRAW.COLOR;
  let lineWidth = DRAW.LINE_WIDTH;

  const smoother = createSmoother();

  /**
   * Convert a normalised MediaPipe landmark to canvas-pixel coordinates.
   * The x-axis is mirrored because the video feed is flipped.
   *
   * @param {import('@mediapipe/hands').NormalizedLandmarkList} landmarks
   * @param {number} canvasW – CSS width of the drawing canvas.
   * @param {number} canvasH – CSS height of the drawing canvas.
   * @returns {{x: number, y: number}}
   */
  function landmarkToCanvas(landmarks, canvasW, canvasH) {
    const tip = landmarks[LANDMARKS.INDEX_TIP];
    return {
      x: (1 - tip.x) * canvasW,   // mirror x
      y: tip.y * canvasH,
    };
  }

  return {
    /** Start or continue a stroke from the current landmark position. */
    addPoint(landmarks, canvasW, canvasH) {
      const raw = landmarkToCanvas(landmarks, canvasW, canvasH);
      const pt = smoother.smooth(raw);

      // Skip points that are too close to the previous one.
      if (currentPoints.length > 0) {
        const prev = currentPoints[currentPoints.length - 1];
        const dx = pt.x - prev.x;
        const dy = pt.y - prev.y;
        if (dx * dx + dy * dy < DRAW.MIN_POINT_DISTANCE * DRAW.MIN_POINT_DISTANCE) {
          return;
        }
      }

      if (!isDrawing) {
        isDrawing = true;
      }

      currentPoints.push(pt);
    },

    /** End the current stroke and archive it. */
    endStroke() {
      if (currentPoints.length > 1) {
        strokes.push({
          points: [...currentPoints],
          color,
          lineWidth,
        });
      }
      currentPoints = [];
      isDrawing = false;
      smoother.reset();
    },

    /** Clear all strokes. */
    clear() {
      strokes = [];
      currentPoints = [];
      isDrawing = false;
      smoother.reset();
    },

    /** Undo the last completed stroke. */
    undo() {
      strokes.pop();
    },

    /** Set the active drawing colour. */
    setColor(c) {
      color = c;
    },

    /** Set the active line width. */
    setLineWidth(w) {
      lineWidth = w;
    },

    /** Whether a stroke is currently in progress. */
    get drawing() {
      return isDrawing;
    },

    /** Read-only access to completed strokes. */
    get completedStrokes() {
      return strokes;
    },

    /** The in-progress points. */
    get currentStroke() {
      return { points: currentPoints, color, lineWidth };
    },

    /** Active drawing colour. */
    get activeColor() {
      return color;
    },

    /** Active line width. */
    get activeLineWidth() {
      return lineWidth;
    },
  };
}
