/**
 * main.js – Application entry point for air-dsa.
 *
 * Two-hand gesture model:
 *   Right hand → drawing hand (index finger up = draw, down = stop)
 *   Left hand  → control hand:
 *     - Show open palm  → toggle write mode
 *     - Make a fist     → clear canvas
 */

import { initCamera } from './core/camera.js';
import { initHands } from './core/hands.js';
import {
  resizeCanvas,
  drawVideoFrame,
  clearCanvas,
  drawStroke,
} from './core/canvas.js';
import { splitHands, resolveGesture } from './gestures/gestureMap.js';
import { onLeftHandAction, resetLeftHand } from './gestures/pinch.js';
import { createAirWriter } from './drawing/airWriter.js';
import { initToolbar } from './ui/toolbar.js';
import { initIndicators } from './ui/indicators.js';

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
const indicators = initIndicators();
let lastGesture = 'idle';
let writeMode = false;

// ── Canvas sizing ──────────────────────────────────────────────────────────
function handleResize() {
  resizeCanvas(videoCanvas);
  resizeCanvas(drawCanvas);
  redrawAllStrokes();
}

window.addEventListener('resize', handleResize);
handleResize();

// ── Left-hand action handler ───────────────────────────────────────────────
onLeftHandAction((action) => {
  if (action === 'toggle') {
    writeMode = !writeMode;
    console.log(`[main] write mode: ${writeMode ? 'ON' : 'OFF'}`);

    // End any in-progress stroke when turning off.
    if (!writeMode && writer.drawing) {
      writer.endStroke();
    }
  } else if (action === 'clear') {
    console.log('[main] clear canvas');
    writer.clear();
    clearCanvas(drawCtx, drawCanvas);
    writeMode = false;
  }

  indicators.update({ gesture: 'idle', handDetected: true, writeMode });
});

// ── Toolbar ────────────────────────────────────────────────────────────────
initToolbar({
  onColorChange: (c) => writer.setColor(c),
  onWidthChange: (w) => writer.setLineWidth(w),
  onClear: () => {
    writer.clear();
    clearCanvas(drawCtx, drawCanvas);
    resetLeftHand();
    writeMode = false;
  },
  onUndo: () => {
    writer.undo();
    clearCanvas(drawCtx, drawCanvas);
    redrawAllStrokes();
  },
});

// ── Redraw helper ──────────────────────────────────────────────────────────
function redrawAllStrokes() {
  clearCanvas(drawCtx, drawCanvas);
  for (const stroke of writer.completedStrokes) {
    drawStroke(drawCtx, stroke.points, stroke.color, stroke.lineWidth);
  }
}

// ── Render loop ────────────────────────────────────────────────────────────
function renderDrawingCanvas() {
  clearCanvas(drawCtx, drawCanvas);

  for (const stroke of writer.completedStrokes) {
    drawStroke(drawCtx, stroke.points, stroke.color, stroke.lineWidth);
  }

  const current = writer.currentStroke;
  if (current.points.length > 1) {
    drawStroke(drawCtx, current.points, current.color, current.lineWidth);
  }
}

// ── MediaPipe results callback ─────────────────────────────────────────────
function onHandResults(results) {
  drawVideoFrame(videoCtx, results.image, videoCanvas);

  const hands = splitHands(results);
  const handDetected = !!(hands.leftLandmarks || hands.rightLandmarks);

  // resolveGesture processes left hand internally and returns right hand action.
  const gesture = resolveGesture(hands, writeMode);

  if (gesture === 'draw') {
    const rect = drawCanvas.getBoundingClientRect();
    writer.addPoint(hands.rightLandmarks, rect.width, rect.height);
  } else {
    if (writer.drawing) {
      writer.endStroke();
    }
  }

  if (lastGesture === 'draw' && gesture !== 'draw') {
    writer.endStroke();
  }

  lastGesture = gesture;

  renderDrawingCanvas();
  indicators.update({ gesture, handDetected, writeMode });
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
