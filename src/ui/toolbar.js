/**
 * toolbar.js – Builds the floating toolbar for colour / width / shape selection and actions.
 */

import { COLORS, LINE_WIDTHS, SHAPE_TYPES } from '../config/constants.js';

const SHAPE_BUTTONS = [
  { type: SHAPE_TYPES.RECTANGLE, label: '▭ Rect' },
  { type: SHAPE_TYPES.ARRAY_BOX, label: '▦ Array' },
  { type: SHAPE_TYPES.LINE, label: '─ Line' },
  { type: SHAPE_TYPES.ARROW, label: '➤ Arrow' },
  { type: SHAPE_TYPES.ARROW_LINE, label: '↔ Both' },
];

/**
 * Initialise the toolbar and wire up callbacks.
 *
 * @param {object} opts
 * @param {(color: string) => void} opts.onColorChange
 * @param {(width: number) => void} opts.onWidthChange
 * @param {() => void} opts.onClear
 * @param {() => void} opts.onUndo
 * @param {(type: string) => void} opts.onShapeSelect
 * @param {(n: number) => void} opts.onCellCountChange
 * @param {(on: boolean) => void} opts.onEraserToggle
 */
export function initToolbar({ onColorChange, onWidthChange, onClear, onUndo, onShapeSelect, onCellCountChange, onEraserToggle, onRecordToggle }) {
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

  // ── Shape buttons ──────────────────────────────────────────────────────
  const shapeGroup = document.createElement('div');
  shapeGroup.className = 'toolbar-group';

  SHAPE_BUTTONS.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.className = 'shape-btn' + (i === 0 ? ' active' : '');
    btn.textContent = s.label;
    btn.setAttribute('aria-label', `Shape: ${s.type}`);
    btn.addEventListener('click', () => {
      shapeGroup.querySelectorAll('.shape-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      onShapeSelect(s.type);

      // Show/hide cell count input
      cellCountInput.style.display = s.type === SHAPE_TYPES.ARRAY_BOX ? 'inline-block' : 'none';
    });
    shapeGroup.appendChild(btn);
  });

  // Cell count input (for Array Box)
  const cellCountInput = document.createElement('input');
  cellCountInput.type = 'number';
  cellCountInput.className = 'cell-count-input';
  cellCountInput.min = '1';
  cellCountInput.max = '20';
  cellCountInput.value = '5';
  cellCountInput.title = 'Array cells';
  cellCountInput.style.display = 'none'; // hidden until Array Box selected
  cellCountInput.addEventListener('change', () => {
    const n = parseInt(cellCountInput.value, 10);
    if (n >= 1 && n <= 20) onCellCountChange(n);
  });
  shapeGroup.appendChild(cellCountInput);

  toolbar.appendChild(shapeGroup);

  // ── Eraser toggle ──────────────────────────────────────────────────────
  const eraserGroup = document.createElement('div');
  eraserGroup.className = 'toolbar-group';

  const eraserBtn = document.createElement('button');
  eraserBtn.className = 'eraser-btn';
  eraserBtn.textContent = 'Eraser';
  eraserBtn.setAttribute('aria-label', 'Toggle eraser');
  eraserBtn.addEventListener('click', () => {
    const active = eraserBtn.classList.toggle('active');
    onEraserToggle(active);
  });
  eraserGroup.appendChild(eraserBtn);

  toolbar.appendChild(eraserGroup);

  // ── Record button ──────────────────────────────────────────────────────
  const recordGroup = document.createElement('div');
  recordGroup.className = 'toolbar-group';

  const recordBtn = document.createElement('button');
  recordBtn.className = 'record-btn';
  recordBtn.textContent = 'Rec';
  recordBtn.setAttribute('aria-label', 'Toggle recording');
  recordBtn.addEventListener('click', () => {
    const active = recordBtn.classList.toggle('active');
    if (onRecordToggle) onRecordToggle(active);
  });
  recordGroup.appendChild(recordBtn);

  toolbar.appendChild(recordGroup);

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
