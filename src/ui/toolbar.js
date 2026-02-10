/**
 * toolbar.js – Builds the floating toolbar for colour / width selection and actions.
 */

import { COLORS, LINE_WIDTHS } from '../config/constants.js';

/**
 * Initialise the toolbar and wire up callbacks.
 *
 * @param {object} opts
 * @param {(color: string) => void} opts.onColorChange
 * @param {(width: number) => void} opts.onWidthChange
 * @param {() => void} opts.onClear
 * @param {() => void} opts.onUndo
 */
export function initToolbar({ onColorChange, onWidthChange, onClear, onUndo }) {
  const toolbar = document.getElementById('toolbar');
  if (!toolbar) return;

  // ── Colour swatches ────────────────────────────────────────────────────
  const colorGroup = document.createElement('div');
  colorGroup.className = 'toolbar-group';

  COLORS.forEach((c, i) => {
    const btn = document.createElement('button');
    btn.className = 'color-swatch' + (i === 0 ? ' active' : '');
    btn.style.backgroundColor = c;
    btn.setAttribute('aria-label', `Colour ${c}`);
    btn.addEventListener('click', () => {
      colorGroup.querySelectorAll('.color-swatch').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      onColorChange(c);
    });
    colorGroup.appendChild(btn);
  });

  toolbar.appendChild(colorGroup);

  // ── Line width buttons ─────────────────────────────────────────────────
  const widthGroup = document.createElement('div');
  widthGroup.className = 'toolbar-group';

  LINE_WIDTHS.forEach((w, i) => {
    const btn = document.createElement('button');
    btn.className = 'width-btn' + (i === 1 ? ' active' : '');
    btn.textContent = `${w}px`;
    btn.setAttribute('aria-label', `Line width ${w}px`);
    btn.addEventListener('click', () => {
      widthGroup.querySelectorAll('.width-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      onWidthChange(w);
    });
    widthGroup.appendChild(btn);
  });

  toolbar.appendChild(widthGroup);

  // ── Action buttons ─────────────────────────────────────────────────────
  const actionGroup = document.createElement('div');
  actionGroup.className = 'toolbar-group';

  const undoBtn = document.createElement('button');
  undoBtn.className = 'action-btn';
  undoBtn.textContent = 'Undo';
  undoBtn.setAttribute('aria-label', 'Undo last stroke');
  undoBtn.addEventListener('click', onUndo);
  actionGroup.appendChild(undoBtn);

  const clearBtn = document.createElement('button');
  clearBtn.className = 'action-btn action-btn--danger';
  clearBtn.textContent = 'Clear';
  clearBtn.setAttribute('aria-label', 'Clear canvas');
  clearBtn.addEventListener('click', onClear);
  actionGroup.appendChild(clearBtn);

  toolbar.appendChild(actionGroup);
}
