/**
 * smoothing.js – Jitter reduction for air-writing points.
 *
 * Uses a simple moving-average filter over the last N points.
 * This is lightweight and produces visually pleasant results
 * without the latency of heavier filters (e.g. Kalman).
 */

import { DRAW } from '../config/constants.js';

/**
 * Create a smoother instance that maintains its own internal buffer.
 *
 * @param {number} [windowSize] – Number of past points to average over.
 * @returns {{ smooth: (pt: {x:number,y:number}) => {x:number,y:number}, reset: () => void }}
 */
export function createSmoother(windowSize = DRAW.SMOOTHING_WINDOW) {
  /** @type {{x: number, y: number}[]} */
  let buffer = [];

  return {
    /**
     * Add a raw point and return the smoothed result.
     */
    smooth(pt) {
      buffer.push(pt);
      if (buffer.length > windowSize) {
        buffer.shift();
      }

      let sumX = 0;
      let sumY = 0;
      for (const p of buffer) {
        sumX += p.x;
        sumY += p.y;
      }

      return {
        x: sumX / buffer.length,
        y: sumY / buffer.length,
      };
    },

    /**
     * Clear the buffer (call when a stroke ends).
     */
    reset() {
      buffer = [];
    },
  };
}
