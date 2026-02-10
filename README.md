# Air DSA

Air writing tool for teaching **Data Structures and Algorithms** in Nepali, powered by MediaPipe Hands.

## Quick Start

```bash
# From the project root
npx serve public -l 3000 --cors
```

Then open **http://localhost:3000** in Chrome or Edge (best MediaPipe support).

> Camera permission is required. The app runs entirely in the browser — no data leaves your machine.

## Gestures

| Gesture | Action |
|---|---|
| **Index finger up** (pointing) | Draw on canvas |
| **Index finger down** (fist / relaxed) | Stop drawing (end stroke) |
| **Pinch** (thumb tip touches index tip) | Clear the entire canvas |

The pinch gesture requires ~8 consecutive frames to confirm, preventing accidental clears.

## Project Structure

```
air-dsa/
├── public/
│   ├── index.html          # Entry HTML — loads MediaPipe CDN + main.js
│   └── favicon.ico
├── src/
│   ├── core/
│   │   ├── camera.js       # Webcam initialisation & frame loop
│   │   ├── hands.js        # MediaPipe Hands wrapper
│   │   └── canvas.js       # Canvas drawing utilities
│   ├── gestures/
│   │   ├── fingerState.js  # Finger up/down detection
│   │   ├── pinch.js        # Pinch gesture detection
│   │   └── gestureMap.js   # Gesture → action mapping
│   ├── drawing/
│   │   ├── airWriter.js    # Stroke state management
│   │   ├── smoothing.js    # Moving-average jitter reduction
│   │   └── shapes.js       # (future) Shape detection
│   ├── ui/
│   │   ├── toolbar.js      # Colour / width / action toolbar
│   │   └── indicators.js   # Status badges
│   ├── config/
│   │   └── constants.js    # All tuneable parameters
│   └── main.js             # App entry point
├── styles/
│   └── main.css
├── README.md
└── package.json
```

## How It Works

1. The webcam feed is captured and drawn (mirrored) onto a background canvas at low opacity.
2. MediaPipe Hands detects 21 hand landmarks per frame.
3. The gesture module checks finger states and pinch distance each frame.
4. When the index finger is extended, the tip landmark is converted to canvas coordinates and added to the current stroke (with moving-average smoothing).
5. Strokes are rendered using quadratic Bezier curves for smooth lines.

## Configuration

All thresholds and defaults live in `src/config/constants.js`:

- `PINCH_THRESHOLD` — normalised distance to trigger pinch
- `PINCH_CONFIRM_FRAMES` — consecutive frames required
- `FINGER_UP_MARGIN` — how far above PIP the tip must be
- `DRAW.SMOOTHING_WINDOW` — number of points for moving average
- `DRAW.MIN_POINT_DISTANCE` — minimum pixel gap between recorded points

## Roadmap

### Phase 2 — DSA Visualisation
- [ ] Shape detection (rectangles for array cells, circles for tree nodes, arrows for pointers)
- [ ] Snap-to-grid for clean diagrams
- [ ] Template overlays (linked list, binary tree, stack, queue)

### Phase 3 — Nepali-First Teaching
- [ ] Nepali UI language toggle
- [ ] OCR for handwritten Nepali text recognition
- [ ] Voice narration sync (Nepali TTS)
- [ ] Lesson recording and playback

### Phase 4 — Interactive Learning
- [ ] Step-through algorithm animations (sorting, traversal)
- [ ] Student challenge mode (draw the correct structure)
- [ ] Export lessons as video / image sequences
- [ ] Multi-hand support for collaborative whiteboarding

## Browser Support

Tested on Chrome 120+ and Edge 120+. Firefox support depends on MediaPipe WASM compatibility.

## License

MIT
