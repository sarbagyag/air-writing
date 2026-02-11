/**
 * canvas.js – Canvas setup and low-level drawing helpers.
 *
 * Manages two layers:
 *   1. **Video canvas** – mirrors the webcam feed (flipped horizontally).
 *   2. **Drawing canvas** – transparent overlay where air-writing strokes appear.
 */

import { POINTER, ERASER_RADIUS } from '../config/constants.js';

/**
 * Resize a canvas to match its CSS pixel size (accounts for devicePixelRatio).
 * Call this on window resize.
 */
export function resizeCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

/**
 * Draw the current video frame onto the video canvas (horizontally mirrored).
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLVideoElement} video
 * @param {HTMLCanvasElement} canvas
 */
export function drawVideoFrame(ctx, video, canvas) {
  const rect = canvas.getBoundingClientRect();
  ctx.save();
  ctx.translate(rect.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, rect.width, rect.height);
  ctx.restore();
}

/**
 * Clear an entire canvas.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLCanvasElement} canvas
 */
export function clearCanvas(ctx, canvas) {
  const rect = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, rect.width, rect.height);
}

/**
 * Draw a smooth polyline through an array of {x, y} points.
 *
 * Uses quadratic curves between midpoints for a natural look.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {{x: number, y: number}[]} points
 * @param {string} color
 * @param {number} lineWidth
 */
export function drawStroke(ctx, points, color, lineWidth) {
  if (!points || points.length < 2) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
  }

  // Draw to the last point.
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw a pointer dot at the given canvas coordinates.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 */
export function drawPointer(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = POINTER.FILL;
  ctx.strokeStyle = POINTER.STROKE;
  ctx.lineWidth = POINTER.STROKE_WIDTH;
  ctx.beginPath();
  ctx.arc(x, y, POINTER.RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw an eraser-style pointer (hollow circle showing erase radius).
 */
export function drawEraserPointer(ctx, x, y) {
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 166, 35, 0.7)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(x, y, ERASER_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
