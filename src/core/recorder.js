/**
 * recorder.js – Screen recording with offscreen canvas compositing.
 *
 * Captures the video feed + annotations (strokes/shapes) onto an offscreen
 * canvas, mixes with microphone audio, and records as a .webm file.
 * Excludes toolbar, status badges, finger pointer, and eraser cursor.
 */

import { drawStroke } from './canvas.js';
import { drawShape } from '../drawing/shapes.js';

/**
 * Create a recorder instance bound to the given canvases and writer.
 *
 * @param {HTMLCanvasElement} videoCanvas  – the visible video layer
 * @param {HTMLCanvasElement} drawCanvas   – the visible drawing layer
 * @param {object} writer                 – the AirWriter instance
 */
export function createRecorder(videoCanvas, drawCanvas, writer) {
  const offscreen = document.createElement('canvas');
  const offCtx = offscreen.getContext('2d');

  let mediaRecorder = null;
  let chunks = [];
  let recording = false;
  let micStream = null;

  const REC_W = 1920;
  const REC_H = 1080;
  offscreen.width = REC_W;
  offscreen.height = REC_H;

  /**
   * Render one composited frame onto the offscreen canvas.
   * Scales from the visible canvas coordinates to 1920x1080.
   */
  function renderRecordingFrame() {
    if (!recording) return;

    const srcRect = drawCanvas.getBoundingClientRect();
    const scaleX = REC_W / srcRect.width;
    const scaleY = REC_H / srcRect.height;

    offCtx.clearRect(0, 0, REC_W, REC_H);

    // 1. Draw the video frame with aspect-ratio-preserving cover
    const srcW = videoCanvas.width;
    const srcH = videoCanvas.height;
    const srcAspect = srcW / srcH;
    const dstAspect = REC_W / REC_H;
    let sx = 0, sy = 0, sw = srcW, sh = srcH;
    if (srcAspect > dstAspect) {
      // Source is wider — crop sides
      sw = srcH * dstAspect;
      sx = (srcW - sw) / 2;
    } else {
      // Source is taller — crop top/bottom
      sh = srcW / dstAspect;
      sy = (srcH - sh) / 2;
    }
    offCtx.drawImage(videoCanvas, sx, sy, sw, sh, 0, 0, REC_W, REC_H);

    // 2. Dark overlay to match the on-screen dimmed video (opacity ~0.75)
    offCtx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    offCtx.fillRect(0, 0, REC_W, REC_H);

    // 3. Scale stroke/shape coordinates to recording resolution
    offCtx.save();
    offCtx.scale(scaleX, scaleY);

    // 4. Draw completed strokes
    for (const stroke of writer.completedStrokes) {
      drawStroke(offCtx, stroke.points, stroke.color, stroke.lineWidth);
    }

    // 5. Draw completed shapes
    for (const shape of writer.completedShapes) {
      drawShape(offCtx, shape);
    }

    // 6. Draw in-progress stroke
    const current = writer.currentStroke;
    if (current.points.length > 1) {
      drawStroke(offCtx, current.points, current.color, current.lineWidth);
    }

    // 7. Draw shape preview (rubber-band)
    const preview = writer.currentShapePreview;
    if (preview) {
      drawShape(offCtx, preview);
    }

    offCtx.restore();
  }

  /**
   * Start recording. Requests microphone access and begins MediaRecorder.
   */
  async function startRecording() {
    if (recording) return;

    chunks = [];

    // Capture the offscreen canvas stream
    const canvasStream = offscreen.captureStream(30);

    // Request microphone
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      console.warn('[recorder] Mic access denied, recording without audio:', err.message);
      micStream = null;
    }

    // Combine video + audio tracks
    const tracks = [...canvasStream.getVideoTracks()];
    if (micStream) {
      tracks.push(...micStream.getAudioTracks());
    }
    const combinedStream = new MediaStream(tracks);

    // Pick a supported MIME type
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';

    mediaRecorder = new MediaRecorder(combinedStream, { mimeType });

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunks.push(e.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `air-dsa-${Date.now()}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      chunks = [];
    };

    mediaRecorder.start(100); // collect data every 100ms
    recording = true;
    console.log('[recorder] Recording started');
  }

  /**
   * Stop the current recording. Triggers .webm download.
   */
  function stopRecording() {
    if (!recording || !mediaRecorder) return;

    mediaRecorder.stop();
    recording = false;

    // Stop mic tracks
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }

    console.log('[recorder] Recording stopped');
  }

  return {
    startRecording,
    stopRecording,
    renderRecordingFrame,
    get isRecording() {
      return recording;
    },
  };
}
