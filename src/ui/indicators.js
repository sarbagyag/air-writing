/**
 * indicators.js – On-screen status indicators.
 *
 * Shows hand detection, write-mode status, draw-mode status, and current gesture.
 */

/**
 * @typedef {object} IndicatorState
 * @property {string} gesture
 * @property {boolean} handDetected
 * @property {boolean} writeMode
 * @property {boolean} drawMode
 */

/**
 * Initialise status indicator elements.
 *
 * @returns {{ update: (state: IndicatorState) => void }}
 */
export function initIndicators() {
  const gestureEl = document.getElementById('gesture-status');
  const handEl = document.getElementById('hand-status');
  const modeEl = document.getElementById('mode-status');
  const drawModeEl = document.getElementById('draw-mode-status');

  let lastGesture = '';
  let lastHand = false;
  let lastMode = null;
  let lastDrawMode = null;

  return {
    update({ gesture, handDetected, writeMode, drawMode }) {
      if (gesture !== lastGesture && gestureEl) {
        gestureEl.textContent = formatGesture(gesture);
        gestureEl.dataset.state = gesture;
        lastGesture = gesture;
      }

      if (handDetected !== lastHand && handEl) {
        handEl.textContent = handDetected ? 'Hand detected' : 'No hand';
        handEl.dataset.active = String(handDetected);
        lastHand = handDetected;
      }

      if (writeMode !== lastMode && modeEl) {
        modeEl.textContent = writeMode ? 'Write ON' : 'Write OFF';
        modeEl.dataset.active = String(writeMode);
        lastMode = writeMode;
      }

      if (drawMode !== lastDrawMode && drawModeEl) {
        drawModeEl.textContent = drawMode ? 'Draw ON' : 'Draw OFF';
        drawModeEl.dataset.active = String(drawMode);
        lastDrawMode = drawMode;
      }
    },
  };
}

function formatGesture(gesture) {
  switch (gesture) {
    case 'draw':
      return 'Drawing';
    case 'shape':
      return 'Shaping';
    case 'idle':
      return 'Idle';
    default:
      return '—';
  }
}
