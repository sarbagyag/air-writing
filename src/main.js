/**
 * main.js – Application entry point for air-dsa.
 *
 * Two-hand gesture model:
 *   Right hand → drawing hand (index finger up = draw/shape, down = stop)
 *   Left hand  → control hand:
 *     - Show open palm    → toggle write mode (freehand)
 *     - Show index finger → toggle draw mode (shapes)
 *     - Make a fist       → clear canvas
 */

import { initCamera } from './core/camera.js';
import { initHands } from './core/hands.js';
import {
  resizeCanvas,
  drawVideoFrame,
  clearCanvas,
  drawStroke,
  drawPointer,
  drawEraserPointer,
} from './core/canvas.js';
import { splitHands, resolveGesture } from './gestures/gestureMap.js';
import { isThumbIndexPinch } from './gestures/fingerState.js';
import { onLeftHandAction, resetLeftHand } from './gestures/pinch.js';
import { createAirWriter } from './drawing/airWriter.js';
import { drawShape } from './drawing/shapes.js';
import { initToolbar } from './ui/toolbar.js';
import { createRecorder } from './core/recorder.js';
import { initIndicators } from './ui/indicators.js';
import { LANDMARKS } from './config/constants.js';

// ── DOM references ─────────────────────────────────────────────────────────
const videoEl = document.getElementById('input-video');
const videoCanvas = document.getElementById('video-canvas');
const drawCanvas = document.getElementById('draw-canvas');

if (!videoEl || !videoCanvas || !drawCanvas) {
  throw new Error('[main] Required DOM elements not found. Check index.html.');
}

const videoCtx = videoCanvas.getContext('2d');
const drawCtx = drawCanvas.getContext('2d');

// ── State ──────────────────────────────────────────────────────────────────
const writer = createAirWriter();
const recorder = createRecorder(videoCanvas, drawCanvas, writer);
const indicators = initIndicators();
let lastGesture = 'idle';
let writeMode = false;
let drawMode = false;
let shapeStarted = false;
let pinchCooldown = 0;

// ── Toolbar gesture helpers ───────────────────────────────────────────────
const toolbarEl = document.querySelector('.toolbar');

function getPointerScreenPos(rightLandmarks) {
  const rect = drawCanvas.getBoundingClientRect();
  const tip = rightLandmarks[LANDMARKS.INDEX_TIP];
  return {
    x: rect.left + (1 - tip.x) * rect.width,
    y: rect.top + tip.y * rect.height,
  };
}

function clearToolbarHover() {
  if (!toolbarEl) return;
  for (const btn of toolbarEl.querySelectorAll('button.hover')) {
    btn.classList.remove('hover');
  }
}

// ── Canvas sizing ──────────────────────────────────────────────────────────
function handleResize() {
  resizeCanvas(videoCanvas);
  resizeCanvas(drawCanvas);
  redrawAll();
}

window.addEventListener('resize', handleResize);
handleResize();

// ── Left-hand action handler ───────────────────────────────────────────────
onLeftHandAction((action) => {
  if (action === 'toggle') {
    writeMode = !writeMode;
    drawMode = false; // mutually exclusive
    console.log(`[main] write mode: ${writeMode ? 'ON' : 'OFF'}, draw mode: OFF`);

    // End any in-progress stroke when turning off.
    if (!writeMode && writer.drawing) {
      writer.endStroke();
    }
    // Cancel any in-progress shape
    if (shapeStarted) {
      shapeStarted = false;
    }
  } else if (action === 'toggleDraw') {
    drawMode = !drawMode;
    writeMode = false; // mutually exclusive
    console.log(`[main] draw mode: ${drawMode ? 'ON' : 'OFF'}, write mode: OFF`);

    // End any in-progress stroke
    if (writer.drawing) {
      writer.endStroke();
    }
    if (!drawMode && shapeStarted) {
      shapeStarted = false;
    }
  } else if (action === 'deactivate') {
    console.log('[main] deactivate modes');
    if (writer.drawing) writer.endStroke();
    if (shapeStarted) {
      writer.endShape();
      shapeStarted = false;
    }
    writeMode = false;
    drawMode = false;
  }

  indicators.update({ gesture: 'idle', handDetected: true, writeMode, drawMode });
});

// ── Toolbar ────────────────────────────────────────────────────────────────
initToolbar({
  onColorChange: (c) => writer.setColor(c),
  onWidthChange: (w) => writer.setLineWidth(w),
  onShapeSelect: (type) => writer.setShapeType(type),
  onCellCountChange: (n) => writer.setArrayCellCount(n),
  onEraserToggle: (on) => writer.setEraserMode(on),
  onClear: () => {
    writer.clear();
    clearCanvas(drawCtx, drawCanvas);
    resetLeftHand();
    writeMode = false;
    drawMode = false;
    shapeStarted = false;
  },
  onUndo: () => {
    writer.undo();
    redrawAll();
  },
  onRecordToggle: (active) => {
    if (active) {
      recorder.startRecording();
    } else {
      recorder.stopRecording();
    }
  },
});

// ── Redraw helper ──────────────────────────────────────────────────────────
function redrawAll() {
  clearCanvas(drawCtx, drawCanvas);
  for (const stroke of writer.completedStrokes) {
    drawStroke(drawCtx, stroke.points, stroke.color, stroke.lineWidth);
  }
  for (const shape of writer.completedShapes) {
    drawShape(drawCtx, shape);
  }
}

// ── Pointer helper ─────────────────────────────────────────────────────────
function renderPointer(rightLandmarks) {
  if (!rightLandmarks) return;
  const rect = drawCanvas.getBoundingClientRect();
  const tip = rightLandmarks[LANDMARKS.INDEX_TIP];
  const x = (1 - tip.x) * rect.width;
  const y = tip.y * rect.height;
  drawPointer(drawCtx, x, y);
  if (writer.eraser) {
    drawEraserPointer(drawCtx, x, y);
  }
}

// ── Render loop ────────────────────────────────────────────────────────────
function renderDrawingCanvas(rightLandmarks) {
  clearCanvas(drawCtx, drawCanvas);

  // Draw completed strokes
  for (const stroke of writer.completedStrokes) {
    drawStroke(drawCtx, stroke.points, stroke.color, stroke.lineWidth);
  }

  // Draw completed shapes
  for (const shape of writer.completedShapes) {
    drawShape(drawCtx, shape);
  }

  // Draw in-progress stroke
  const current = writer.currentStroke;
  if (current.points.length > 1) {
    drawStroke(drawCtx, current.points, current.color, current.lineWidth);
  }

  // Draw shape preview (rubber-band)
  const preview = writer.currentShapePreview;
  if (preview) {
    drawShape(drawCtx, preview);
  }

  // Snapshot clean canvas for recording (before pointer/eraser)
  recorder.renderRecordingFrame();

  // Always render pointer when right hand detected
  renderPointer(rightLandmarks);
}

// ── MediaPipe results callback ─────────────────────────────────────────────
function onHandResults(results) {
  drawVideoFrame(videoCtx, results.image, videoCanvas);

  const hands = splitHands(results);
  const handDetected = !!(hands.leftLandmarks || hands.rightLandmarks);

  // resolveGesture processes left hand internally and returns right hand action.
  const gesture = resolveGesture(hands, writeMode, drawMode);

  // ── Toolbar gesture interaction ───────────────────────────────────────
  if (pinchCooldown > 0) pinchCooldown--;

  let overToolbar = false;
  if (hands.rightLandmarks && toolbarEl) {
    const pos = getPointerScreenPos(hands.rightLandmarks);
    const tbRect = toolbarEl.getBoundingClientRect();
    if (
      pos.x >= tbRect.left && pos.x <= tbRect.right &&
      pos.y >= tbRect.top && pos.y <= tbRect.bottom
    ) {
      overToolbar = true;
      const el = document.elementFromPoint(pos.x, pos.y);
      const btn = el && el.closest ? el.closest('button') : null;
      clearToolbarHover();
      if (btn && toolbarEl.contains(btn)) {
        btn.classList.add('hover');
        if (isThumbIndexPinch(hands.rightLandmarks) && pinchCooldown <= 0) {
          btn.click();
          pinchCooldown = 15;
        }
      }
    }
  }

  if (overToolbar) {
    // Skip draw/shape/erase — just render and return
    renderDrawingCanvas(hands.rightLandmarks);
    indicators.update({ gesture, handDetected, writeMode, drawMode });
    return;
  }

  clearToolbarHover();

  if (gesture === 'draw' && writer.eraser) {
    // Eraser mode – remove strokes/shapes near the pointer
    const rect = drawCanvas.getBoundingClientRect();
    writer.eraseAt(hands.rightLandmarks, rect.width, rect.height);
  } else if (gesture === 'draw') {
    // Freehand drawing
    const rect = drawCanvas.getBoundingClientRect();
    writer.addPoint(hands.rightLandmarks, rect.width, rect.height);
  } else if (gesture === 'shape') {
    // Shape drawing
    const rect = drawCanvas.getBoundingClientRect();
    if (!shapeStarted) {
      writer.startShape(hands.rightLandmarks, rect.width, rect.height);
      shapeStarted = true;
    } else {
      writer.updateShape(hands.rightLandmarks, rect.width, rect.height);
    }
  } else {
    // Idle — finalize any in-progress work
    if (writer.drawing) {
      writer.endStroke();
    }
    if (shapeStarted) {
      writer.endShape();
      shapeStarted = false;
    }
  }

  if (lastGesture === 'draw' && gesture !== 'draw') {
    writer.endStroke();
  }

  lastGesture = gesture;

  renderDrawingCanvas(hands.rightLandmarks);
  indicators.update({ gesture, handDetected, writeMode, drawMode });
}

// ── Bootstrap ──────────────────────────────────────────────────────────────
async function start() {
  const statusEl = document.getElementById('loading-status');
  try {
    if (statusEl) statusEl.textContent = 'Requesting camera access...';

    const hands = initHands(onHandResults);
    const camera = await initCamera(videoEl);

    if (statusEl) statusEl.textContent = 'Loading hand model...';

    camera.startFrameLoop(async (video) => {
      await hands.send({ image: video });
    });

    if (statusEl) {
      setTimeout(() => {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) overlay.classList.add('hidden');
      }, 2000);
    }
  } catch (err) {
    console.error('[main] Startup failed:', err);
    if (statusEl) {
      statusEl.textContent = `Error: ${err.message}`;
      statusEl.style.color = '#e94560';
    }
  }
}

start();
