# Stillwater

Stillwater is a browser-based painting studio for watching a landscape take shape, one brushstroke at a time. Choose a guided Bob Ross landscape study or open a photo from your device. Follow the brush as it mixes paint, lays in large shapes and turns onto its edge for branches, foam and other fine details.

![Stillwater showing the painting plan, a partially painted Quiet Pond, the reference and the wooden palette](studio.png)

## Run it

1. Download or clone the repository. If you downloaded a ZIP, extract it first.
2. Open [index.html](index.html) in a current browser with WebGL 2 enabled. Chrome is tested. The app needs no build step, account, API key or package installation.
3. Wait for the first picture to be analyzed. The opening canvas is a paused preview. Select **Play** to start on blank canvas.

For an existing local web server that serves this folder as **stillwater** on port 88, open [localhost:88/stillwater/](http://localhost:88/stillwater/). For a separate local preview, run the following from the repository root with Python 3 installed, then open [localhost:8000](http://localhost:8000/).

~~~sh
python -m http.server 8000 --bind 127.0.0.1
~~~

All scripts, sample images and brush resources are bundled. The app processes uploaded images in the browser tab. The credit links open Gallerix when selected. The first render can take tens of seconds while the browser initializes WebGL and plans the strokes. If WebGL 2 is unavailable, check hardware acceleration and reload.

## Paint along

| Control | What it does |
| --- | --- |
| Reference arrows | Switch between the three guided studies. |
| Upload photo | Start a general four-stage study from an image on your device. |
| Painting plan | Select a step to jump to its beginning. The active instruction stays in place until the next step. |
| Pause after each step | Stop at each boundary to try the technique yourself. Press Play to continue. |
| Play, pause and timeline | Watch or scrub through the same painting. Space toggles playback when the page has focus. |
| Speed | Try 1× to follow the brush or 20× for an overview. High speeds can skip brush positions while retaining the paint marks. |
| Restart | Begin a new variation with a fresh mixing and brush seed. |
| Save painting | Download the current canvas as a PNG without the controls or animated brush. |

## Three guided studies

Each study has **27 steps in four stages**. The plans are specific to these compositions. Follow the rows from left to right to see how the same amount of playback time reveals different features.

![Quiet Pond, Mt by the Sea and Misty Waterfall at 10, 25, 50, 75 and 100 percent of playback](progress.png)

- [Quiet Pond](https://gallerix.org/storeroom/1972648217/N/648787926/) starts with the meadow beneath the pond. Trace the shoreline, pull the trunks upward and add the smaller branches.
- [Mt by the Sea](https://gallerix.org/storeroom/1972648217/N/1583800376/) builds a violet ridge and broken snow faces before adding the headland, curling waves and white spray.
- [Misty Waterfall](https://gallerix.org/storeroom/1972648217/N/211759891/) places dark ledges over a river. Brush down through the channel, then turn sideways for the pool ripples.

![The three references and their four painting stages](study.png)

## How the painting works

1. **Analyze the reference.** [planner.js](planner.js) samples the image at up to 320 pixels along its longest edge. It uses local color changes to estimate stroke directions and tests corrections on a hidden simulation. The three examples also use authored paths and feature positions in the planner and [lessons.js](lessons.js).
2. **Plan the paint loads.** [pigment.js](pigment.js) groups similar colors within a lesson. A load has a fixed mix of up to four pigments. Wide and long strokes use more paint. When the brush needs a different color or runs low, it returns to the palette.
3. **Turn one flat brush.** [brush-model.js](brush-model.js) projects a fixed handle, ferrule and bristle tip. Wrist rotation and contact pressure determine the footprint. Broad areas require overlapping sweeps. A fine line uses the edge of the same brush.
4. **Lay down paint.** [media.js](media.js) renders local [p5.brush](https://github.com/acamposuribe/p5.brush) textures. It clips the paint to the area reached by the bristles, lets the underlying color show through and carries a trace of it along the stroke. A depleted brush leaves broken streaks.
5. **Replay the plan.** [studio.js](studio.js) coordinates the brush, palette, instructions and playback clock. Cached marks keep a run repeatable when seeking. The visible painting is assembled from strokes. The reference is never faded into the canvas.

### Current limitations

Uploaded photos use color, brightness and position heuristics. They do not get the hand-authored object recognition and steps of the three guided examples. The paint model approximates wet color pickup and thinning without simulating fluid dynamics or drying time. Fine details are limited by the reference and the analysis resolution. A square study exports at 1280 × 1280 pixels.

## Development and tests

Node.js, npm and an installed copy of Google Chrome are required for the browser tests only.

~~~sh
npm ci
npm test
~~~

The default test opens the local HTML file. To run the suite against the existing server in PowerShell, use:

~~~powershell
$env:STUDIO_URL = 'http://localhost:88/stillwater/'
npm test
~~~

The suite checks the lesson order, brush scale, paint loads, pause boundaries, seeking, PNG download, photo upload and mobile layout. It blocks external browser requests and regenerates the screenshots. Fresh runs vary, so review image changes before committing. See [the painting study guide](skills/painting-study/SKILL.md) for visual checks.

## Credits

The standalone [p5.brush 3.3.2](vendor/brush.js) distribution by Alejandro Campos Uribe is included under its [MIT license](vendor/p5.brush-LICENSE.md). The three 150-pixel Bob Ross reference previews come from the [Gallerix collection](https://gallerix.org/storeroom/1972648217/). Rights to the artwork remain with the respective rights holders.
