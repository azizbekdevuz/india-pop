# India Population Atlas

Interactive classroom presentation with 31 cues, including the team introduction and a closing screen.

## Present offline

Open **dist/index.html** in Chrome or Edge and choose **Start presentation**. The built file embeds the maps, charts, sound effects, and JavaScript. It does not require Node.js or internet access to present.

| Control | Action |
| --- | --- |
| Previous, Next, or arrow keys | Move between cues |
| 1–5 | Jump to a presenter’s first cue |
| Maximize controls beside the cue header | Enlarge the selected map, legend, figure, formula, or chart |
| Drag the map or globe | Rotate the view |
| Shift + drag, right-drag, or Pan in the enlarged map | Move the view |
| Reset 3D view | Restore the original orientation and position |
| Esc | Dismiss a selected detail or exit the enlarged view |
| Space, R, N, M, F | Pause/resume, replay, notes, sound, and fullscreen |

When the 3D scene has keyboard focus, arrow keys rotate it, Shift + arrows pan, and 0 resets the view.

## Edit team details

Edit **src/content/team.json**. Fill each empty `id` with the student’s ID as a string and update each `name` if needed. The optional `presenterLabel` controls the presenter header when it should use a longer name. Then rebuild.

```sh
npm ci
npm test
npm run build
npm start
```

Use Node.js 22 or newer. The development server listens on localhost:4173. The build replaces `dist/index.html`, so make edits in `src/`.

## Source layout

- `src/content/` holds the roster, cue descriptions, values, and source credits.
- `src/presentation/` manages cue navigation, the animation clock, notes, and presenter controls.
- `src/render/` draws the atlas and keeps geographic markers and interaction aligned in WebGL and Canvas fallback.
- `src/ui/` implements charts, drill-down details, state exploration, and the enlarged view.
- `src/audio/` manages sound permissions, cue timing, mixing, and button sounds.
- `src/assets/` contains the embedded geography, images, and sound bank.
- `src/styles/` contains the presentation and enlarged-view styles.
- `scripts/build.mjs` bundles the modules and embeds the stylesheet, assets, and licensed Three.js runtime.
