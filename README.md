# Short and long baselines: a uv-coverage animation

An interactive teaching page that shows what short and long baselines contribute to a radio interferometer image.

**[Open the animation](https://vinod-arumugam.github.io/uv-coverage-animation/uv_animation_interactive.html)**

It runs in the browser with nothing to install. To use it offline, download `uv_animation_interactive.html` and double-click it.

## What it shows

Four linked panels: the sky, the uv coverage, the dirty beam and the dirty image.

| Baselines removed | Dirty beam | Dirty image |
|---|---|---|
| Short | Core stays narrow, with a negative ring around it | The galaxy's disc disappears, but compact sources stay sharp |
| Long | Core becomes much wider | The broad disc stays, but sources blur and the close pair merges |

As a rule of thumb, the longest baseline sets the finest detail (about 1 / longest) and the shortest sets the largest structure you can recover (about 1 / shortest), with baselines in wavelengths and angles in radians.

## Using it

- **Play / Pause** runs the full loop. Drag the timeline beside it to jump to any moment.
- **Shortest baseline used**: drag right to remove short baselines.
- **Longest baseline used**: drag left to remove long baselines.
- **Use all baselines** resets both sliders.

In the uv panel, white tracks are in use and dark grey ones have been removed. In the other panels, orange is positive and blue is negative.

### A sequence for class

1. Pause, select **Use all baselines**, and compare the sky with the dirty image.
2. Ask what will happen without short baselines, then drag **Shortest** to the right.
3. Reset, then drag **Longest** slowly to the left and watch the close pair at the upper left merge.
4. Move both sliders inwards. Only structure between the two size limits survives.

## How it works

The sky is Fourier transformed, multiplied by a mask of the sampled uv cells within the chosen baseline limits, and transformed back. The dirty beam is the transform of the mask, scaled to a peak of 1.

Simplifications to keep in mind:

- The galaxy and the 24-antenna array are invented. They don't represent a real source or telescope.
- There is no noise, no primary beam and no CLEAN. Every sampled uv cell has equal weight.
- No baseline has zero length, so the total flux is never measured. This is why the background is slightly negative even with all baselines.
- Brightness has a square-root stretch to show faint emission, so sidelobes look stronger than on a linear scale.

## Files

| Path | Purpose |
|---|---|
| `uv_animation_interactive.html` | The finished page, self-contained |
| `uv-explorer/` | Source of the page (React and Vite) |
| `uv-explorer/src/params.json` | Settings: galaxy, array, timing, captions and colours |
| `uv-explorer/src/uvsim.js` | The simulation |
| `make_gif.py` | Makes a GIF version for slides, using a separate NumPy simulation with the same settings |

`uv-explorer/index.html` is a source file and is blank if opened directly.

## Making changes

Edit `uv-explorer/src/params.json`, then rebuild whichever version you need.

**Page** (needs Node.js 22.13 or later):

```bash
cd uv-explorer
npm install
npm run build
cp dist/index.html ../uv_animation_interactive.html
```

**GIF** (needs [uv](https://docs.astral.sh/uv/)), run from the top of the repo:

```bash
uv run make_gif.py
```

This writes `uv_coverage_animation.gif`, a 22.5-second loop of about 16 MB. It isn't stored in the repo because of its size.

## Credits

Inspired by a talk at the RAIN Workshop 2026. The simulation, images and code here are new and contain no material from the recording.

Built with the help of Claude.
