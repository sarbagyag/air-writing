/**
 * airWriter.js – Manages stroke and shape state for air writing.
 *
 * Keeps a list of completed strokes, shapes, and the current in-progress items.
 * Each stroke/shape stores its own colour / width so undo and replay are possible.
 * Unified undo via a history array tracking insertion order.
 */

import { DRAW, LANDMARKS, SHAPE_TYPES, DEFAULT_ARRAY_CELLS, ERASER_RADIUS } from '../config/constants.js';
import { createSmoother } from './smoothing.js';

/**
 * @typedef {{ points: {x:number,y:number}[], color: string, lineWidth: number }} Stroke
 * @typedef {{ type: string, start: {x,y}, end: {x,y}, color: string, lineWidth: number, cellCount?: number }} Shape
 */

/**
 * Create an AirWriter instance.
 *
 * @returns {object} Public API for stroke and shape management.
 */
export function createAirWriter() {
  /** @type {Stroke[]} */
  let strokes = [];

  /** @type {Shape[]} */
  let shapes = [];

  /** @type {{x:number,y:number}[]} */
  let currentPoints = [];

  /** @type {Shape | null} */
  let currentShape = null;

  /** @type {Array<{kind: 'stroke' | 'shape', index: number}>} */
  let history = [];

  let isDrawing = false;
  let color = DRAW.COLOR;
  let lineWidth = DRAW.LINE_WIDTH;
  let selectedShapeType = SHAPE_TYPES.RECTANGLE;
  let arrayCellCount = DEFAULT_ARRAY_CELLS;
  let eraserMode = false;

  const smoother = createSmoother();

  /**
   * Convert a normalised MediaPipe landmark to canvas-pixel coordinates.
   * The x-axis is mirrored because the video feed is flipped.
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
        history.push({ kind: 'stroke', index: strokes.length - 1 });
      }
      currentPoints = [];
      isDrawing = false;
      smoother.reset();
    },

    /** Clear all strokes and shapes. */
    clear() {
      strokes = [];
      shapes = [];
      currentPoints = [];
      currentShape = null;
      history = [];
      isDrawing = false;
      smoother.reset();
    },

    /** Undo the last completed stroke or shape. */
    undo() {
      if (history.length === 0) return;
      const last = history.pop();
      if (last.kind === 'stroke') {
        strokes.splice(last.index, 1);
        // Re-index remaining stroke history entries
        for (const entry of history) {
          if (entry.kind === 'stroke' && entry.index > last.index) {
            entry.index--;
          }
        }
      } else {
        shapes.splice(last.index, 1);
        for (const entry of history) {
          if (entry.kind === 'shape' && entry.index > last.index) {
            entry.index--;
          }
        }
      }
    },

    /** Set the active drawing colour. */
    setColor(c) {
      color = c;
    },

    /** Set the active line width. */
    setLineWidth(w) {
      lineWidth = w;
    },

    /** Set the selected shape type for draw mode. */
    setShapeType(type) {
      selectedShapeType = type;
    },

    /** Set the cell count for array box shapes. */
    setArrayCellCount(n) {
      arrayCellCount = Math.max(1, Math.floor(n));
    },

    /** Toggle eraser mode on/off. */
    setEraserMode(on) {
      eraserMode = on;
    },

    /** Whether eraser mode is active. */
    get eraser() {
      return eraserMode;
    },

    /**
     * Erase any strokes or shapes that fall within ERASER_RADIUS of the
     * given landmark position. Returns true if anything was removed.
     */
    eraseAt(landmarks, canvasW, canvasH) {
      const pt = landmarkToCanvas(landmarks, canvasW, canvasH);
      const r2 = ERASER_RADIUS * ERASER_RADIUS;
      let erased = false;

      // Check strokes – remove any stroke that has a point within radius.
      for (let i = strokes.length - 1; i >= 0; i--) {
        const stroke = strokes[i];
        const hit = stroke.points.some((p) => {
          const dx = p.x - pt.x;
          const dy = p.y - pt.y;
          return dx * dx + dy * dy < r2;
        });
        if (hit) {
          strokes.splice(i, 1);
          // Remove from history and re-index
          history = history.filter((e) => !(e.kind === 'stroke' && e.index === i));
          for (const e of history) {
            if (e.kind === 'stroke' && e.index > i) e.index--;
          }
          erased = true;
        }
      }

      // Check shapes – remove any shape whose bounding box is within radius.
      for (let i = shapes.length - 1; i >= 0; i--) {
        const s = shapes[i];
        const minX = Math.min(s.start.x, s.end.x);
        const maxX = Math.max(s.start.x, s.end.x);
        const minY = Math.min(s.start.y, s.end.y);
        const maxY = Math.max(s.start.y, s.end.y);

        // Closest point on the shape's bounding box to the eraser center
        const cx = Math.max(minX, Math.min(pt.x, maxX));
        const cy = Math.max(minY, Math.min(pt.y, maxY));
        const dx = cx - pt.x;
        const dy = cy - pt.y;

        if (dx * dx + dy * dy < r2) {
          shapes.splice(i, 1);
          history = history.filter((e) => !(e.kind === 'shape' && e.index === i));
          for (const e of history) {
            if (e.kind === 'shape' && e.index > i) e.index--;
          }
          erased = true;
        }
      }

      return erased;
    },

    /** Begin a new shape at the current landmark position. */
    startShape(landmarks, canvasW, canvasH) {
      const pt = landmarkToCanvas(landmarks, canvasW, canvasH);
      currentShape = {
        type: selectedShapeType,
        start: pt,
        end: pt,
        color,
        lineWidth,
        cellCount: arrayCellCount,
      };
    },

    /** Update the end point of the in-progress shape (rubber-band preview). */
    updateShape(landmarks, canvasW, canvasH) {
      if (!currentShape) return;
      currentShape.end = landmarkToCanvas(landmarks, canvasW, canvasH);
    },

    /** Finalise the current shape and add it to the shapes list. */
    endShape() {
      if (!currentShape) return;
      shapes.push({ ...currentShape });
      history.push({ kind: 'shape', index: shapes.length - 1 });
      currentShape = null;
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

    /** Read-only access to completed shapes. */
    get completedShapes() {
      return shapes;
    },

    /** The in-progress shape (for rubber-band preview), or null. */
    get currentShapePreview() {
      return currentShape;
    },

    /** The currently selected shape type. */
    get selectedShape() {
      return selectedShapeType;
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
