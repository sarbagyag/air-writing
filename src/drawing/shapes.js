/**
 * shapes.js – Shape rendering functions for structured drawing.
 *
 * Supports: line, arrow, arrow_line, rectangle, array_box.
 */

import { SHAPE_TYPES } from '../config/constants.js';

/**
 * Draw a straight line between two points.
 */
export function drawLine(ctx, start, end, color, lineWidth) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw a filled arrowhead at the tip of a line.
 */
function drawArrowHead(ctx, from, to, color, size) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(
    to.x - size * Math.cos(angle - Math.PI / 6),
    to.y - size * Math.sin(angle - Math.PI / 6),
  );
  ctx.lineTo(
    to.x - size * Math.cos(angle + Math.PI / 6),
    to.y - size * Math.sin(angle + Math.PI / 6),
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw a line with an arrowhead at the end.
 */
export function drawArrow(ctx, start, end, color, lineWidth) {
  drawLine(ctx, start, end, color, lineWidth);
  const headSize = Math.max(lineWidth * 4, 14);
  drawArrowHead(ctx, start, end, color, headSize);
}

/**
 * Draw a line with arrowheads on both ends.
 */
export function drawArrowLine(ctx, start, end, color, lineWidth) {
  drawLine(ctx, start, end, color, lineWidth);
  const headSize = Math.max(lineWidth * 4, 14);
  drawArrowHead(ctx, start, end, color, headSize);
  drawArrowHead(ctx, end, start, color, headSize);
}

/**
 * Draw an outline rectangle defined by two corner points.
 */
export function drawRectangle(ctx, start, end, color, lineWidth) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'miter';
  ctx.strokeRect(
    Math.min(start.x, end.x),
    Math.min(start.y, end.y),
    Math.abs(end.x - start.x),
    Math.abs(end.y - start.y),
  );
  ctx.restore();
}

/**
 * Draw an array box — outer rectangle divided into N cells.
 */
export function drawArrayBox(ctx, start, end, cellCount, color, lineWidth) {
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  const w = Math.abs(end.x - start.x);
  const h = Math.abs(end.y - start.y);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'miter';

  // Outer rectangle
  ctx.strokeRect(x, y, w, h);

  // Vertical dividers
  const cellW = w / cellCount;
  for (let i = 1; i < cellCount; i++) {
    const dx = x + cellW * i;
    ctx.beginPath();
    ctx.moveTo(dx, y);
    ctx.lineTo(dx, y + h);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Dispatcher — draw any shape from a shape descriptor object.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ type: string, start: {x,y}, end: {x,y}, color: string, lineWidth: number, cellCount?: number }} shape
 */
export function drawShape(ctx, shape) {
  const { type, start, end, color, lineWidth, cellCount } = shape;
  switch (type) {
    case SHAPE_TYPES.LINE:
      drawLine(ctx, start, end, color, lineWidth);
      break;
    case SHAPE_TYPES.ARROW:
      drawArrow(ctx, start, end, color, lineWidth);
      break;
    case SHAPE_TYPES.ARROW_LINE:
      drawArrowLine(ctx, start, end, color, lineWidth);
      break;
    case SHAPE_TYPES.RECTANGLE:
      drawRectangle(ctx, start, end, color, lineWidth);
      break;
    case SHAPE_TYPES.ARRAY_BOX:
      drawArrayBox(ctx, start, end, cellCount || 5, color, lineWidth);
      break;
  }
}
